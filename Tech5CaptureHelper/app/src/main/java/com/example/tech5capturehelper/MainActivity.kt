package com.example.tech5capturehelper

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import okhttp3.Call
import okhttp3.Callback
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException

class MainActivity : AppCompatActivity() {

    private enum class CaptureType { FINGERPRINT, FACE, IRIS }

    // Default backend URL (HTTPS)
    private var baseUrl = "http://103.38.173.74:5000"
    private val uploadUrl: String
        get() = "$baseUrl/api/upload-biometrics"

    private val client = OkHttpClient()

    private lateinit var txtPreviewTitle: TextView
    private lateinit var txtStatus: TextView
    private lateinit var layoutPreviewImages: LinearLayout
    private lateinit var btnRetake: Button
    private lateinit var btnSendToWeb: Button
    private lateinit var btnFinishSession: Button

    private var currentCaptureType: CaptureType? = null
    private val stagedImages = mutableListOf<ByteArray>()

    // Track uploads per modality so we can auto-close
    private var fingerprintUploadsExpected = 0
    private var fingerprintUploadsCompleted = 0
    private var faceUploadsExpected = 0
    private var faceUploadsCompleted = 0
    private var irisUploadsExpected = 0
    private var irisUploadsCompleted = 0

    // userId from tech5capture://capture?userId=...
    private var currentUserId: Int? = null
    private var instanceId: String = ""

    private fun logToFile(msg: String) {
        try {
            val dir = getExternalFilesDir(null) ?: return
            val f = File(dir, "fp_sessions.log")
            f.appendText("${System.currentTimeMillis()}: $msg\n")
        } catch (_: Exception) {
            // ignore
        }
    }

    private fun ensureStoragePermission(): Boolean {
        val permission = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            Manifest.permission.READ_MEDIA_IMAGES
        } else {
            Manifest.permission.READ_EXTERNAL_STORAGE
        }

        val granted = ContextCompat.checkSelfPermission(
            this,
            permission
        ) == PackageManager.PERMISSION_GRANTED

        if (!granted) {
            ActivityCompat.requestPermissions(this, arrayOf(permission), 1001)
        }

        return granted
    }

    private val faceCaptureLauncher =

        registerForActivityResult(ActivityResultContracts.TakePicturePreview())
        { bitmap ->
            if (bitmap != null) {
                stagedImages.clear()
                stagedImages.add(bitmapToJpegBytes(bitmap))
                currentCaptureType = CaptureType.FACE
                updatePreview()
            } else {
                Toast.makeText(this, "Face capture cancelled",
                    Toast.LENGTH_SHORT).show()
            }
        }

    private val irisCaptureLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            if (!loadLatestIrisFromPictures()) {
                Toast.makeText(
                    this,
                    "No iris images found in Pictures",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        instanceId = "MainActivity@${System.identityHashCode(this)} taskId=$taskId"

        txtPreviewTitle = findViewById(R.id.txtPreviewTitle)
        txtStatus = findViewById(R.id.txtStatus)
        layoutPreviewImages = findViewById(R.id.layoutPreviewImages)
        btnRetake = findViewById(R.id.btnRetake)
        btnSendToWeb = findViewById(R.id.btnSendToWeb)
        btnFinishSession = findViewById(R.id.btnFinishSession)

        findViewById<Button>(R.id.btnFingerprintScan)
            .setOnClickListener { openFingerprintScanner() }

        findViewById<Button>(R.id.btnFaceScan)
            .setOnClickListener { openFaceScanner() }

        findViewById<Button>(R.id.btnIrisScan)
            .setOnClickListener { openIrisScanner() }

        btnRetake.setOnClickListener { retakeCurrentCapture() }
        btnSendToWeb.setOnClickListener { sendStagedImagesToWeb() }
        btnFinishSession.setOnClickListener { onFinishSessionClicked() }

        updatePreview()

        ensureStoragePermission()
        handleDeepLink(intent)
        logToFile("onCreate: $instanceId currentUserId=$currentUserId intent=$intent")
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleDeepLink(intent)
        logToFile("onNewIntent: $instanceId currentUserId=$currentUserId intent=$intent")
    }

    private fun handleDeepLink(intent: Intent?) {
        // tech5capture://capture?userId=123&backendBase=http%3A%2F%2F<VM-IP>%3A5000
        val dataUri = intent?.data

        val userIdFromScheme = dataUri?.getQueryParameter("userId")?.toIntOrNull()
        if (userIdFromScheme != null) {
            currentUserId = userIdFromScheme
        }

        val backendFromScheme = dataUri?.getQueryParameter("backendBase")
        if (!backendFromScheme.isNullOrBlank()) {
            if (backendFromScheme.startsWith("http://")) {
                baseUrl = backendFromScheme
                logToFile("handleDeepLink: backendBase from scheme = $baseUrl")
            } else {
                logToFile("handleDeepLink: ignoring non-http backendBase = $backendFromScheme")
            }
        }

        // Try to load latest fingerprints for this user from shared storage
        loadLatestFingerprintsFromDisk()
    }

    private fun openFingerprintScanner() {
        try {
            txtStatus.text =
                "Status: launching FpCapture (userId=$currentUserId)"
            logToFile("launch fp, userId=$currentUserId instance=$instanceId taskId=$taskId")



            val intent = Intent().apply {
                setClassName(
                    "com.example.fpcapture",
                    "com.example.fpcapture.MainActivity"
                )
                putExtra("request_type", "ten_fingers")
                putExtra("userId", currentUserId ?: -1)
            }
            startActivity(intent)
        } catch (e: Exception) {
            Toast.makeText(
                this,
                "Could not open FpCapture: ${e.message}",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    private fun openFaceScanner() {
        faceCaptureLauncher.launch(null)
    }

    private fun openIrisScanner() {
        try {
            val intent = Intent().apply {
                setClassName(
                    "com.iritech.iddk.demo",
                    "main.java.com.iritech.iddk.demo.IriShieldDemo"
                )
            }
            irisCaptureLauncher.launch(intent)
        } catch (e: Exception) {
            Toast.makeText(
                this,
                "Could not open Iris scanner: ${e.message}",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    private fun retakeCurrentCapture() {
        when (currentCaptureType) {
            CaptureType.FINGERPRINT -> openFingerprintScanner()
            CaptureType.FACE -> openFaceScanner()
            CaptureType.IRIS -> openIrisScanner()
            null -> Toast.makeText(this, "Nothing to retake yet",
                Toast.LENGTH_SHORT).show()
        }
    }

    private fun sendStagedImagesToWeb() {
        if (stagedImages.isEmpty() || currentCaptureType == null) {
            Toast.makeText(
                this,
                "No images to send",
                Toast.LENGTH_SHORT
            ).show()
            return
        }

        val type = currentCaptureType ?: return

        when (type) {
            CaptureType.FINGERPRINT -> {
                fingerprintUploadsExpected = stagedImages.size
                fingerprintUploadsCompleted = 0

                val fields = listOf(
                    "finger_pos1",
                    "finger_pos2",
                    "finger_pos3",
                    "finger_pos4",
                    "finger_pos5",
                    "finger_pos6",
                    "finger_pos7",
                    "finger_pos8",
                    "finger_pos9",
                    "finger_pos10"
                )
                stagedImages.forEachIndexed { index, bytes ->
                    val fieldName = fields.getOrNull(index)
                        ?: "finger_extra_$index"
                    uploadImage(
                        fieldName,
                        bytes,
                        "$fieldName.jpg",
                        CaptureType.FINGERPRINT,
                        fingerprintUploadsExpected
                    )
                }
            }

            CaptureType.FACE -> {
                faceUploadsExpected = 1
                faceUploadsCompleted = 0

                val bytes = stagedImages.first()
                // Backend expects field name "face"
                uploadImage(
                    "face",
                    bytes,
                    "face.jpg",
                    CaptureType.FACE,
                    faceUploadsExpected
                )
            }

            CaptureType.IRIS -> {
                irisUploadsExpected = stagedImages.size
                irisUploadsCompleted = 0

                stagedImages.forEachIndexed { index, bytes ->
                    val fieldName = if (index == 0) "iris_pos1"
                    else "iris_pos2"
                    uploadImage(
                        fieldName,
                        bytes,
                        "$fieldName.jpg",
                        CaptureType.IRIS,
                        irisUploadsExpected
                    )
                }
            }
        }

        Toast.makeText(
            this,
            "Uploading images to web app...",
            Toast.LENGTH_SHORT
        ).show()
    }

    private fun updatePreview() {
        layoutPreviewImages.removeAllViews()

        if (stagedImages.isEmpty() || currentCaptureType == null) {
            txtPreviewTitle.text = "No images captured yet"
            btnRetake.isEnabled = false
            btnSendToWeb.isEnabled = false
            return
        }

        val type = currentCaptureType ?: return

        val title = when (type) {
            CaptureType.FINGERPRINT ->
                "Fingerprint images: ${stagedImages.size} (Capture 1/1for this user)"
            CaptureType.FACE ->
                "Face image ready (Capture 1/1)"
            CaptureType.IRIS ->
                "Iris images: ${stagedImages.size} (Capture 1/1)"
        }
        txtPreviewTitle.text = title

        val density = resources.displayMetrics.density
        val imageSize = (96 * density).toInt()
        val margin = (4 * density).toInt()

        stagedImages.forEachIndexed { index, bytes ->
            val bmp = BitmapFactory.decodeByteArray(bytes, 0,
                bytes.size)
            if (bmp != null) {
                val iv = ImageView(this).apply {
                    layoutParams = LinearLayout.LayoutParams(imageSize,
                        imageSize).also {
                        it.setMargins(margin, margin, margin, margin)
                    }
                    scaleType = ImageView.ScaleType.CENTER_CROP
                    setImageBitmap(bmp)
                    contentDescription = "Preview $index"
                }
                layoutPreviewImages.addView(iv)
            }
        }

        btnRetake.isEnabled = true
        btnSendToWeb.isEnabled = true
    }

    private fun bitmapToJpegBytes(bitmap: Bitmap): ByteArray {
        val stream = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.JPEG, 90, stream)
        return stream.toByteArray()
    }

    private fun loadLatestIrisFromPictures(): Boolean {
        val picturesDir: File =
            Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES)

        if (!picturesDir.exists() || !picturesDir.isDirectory) {
            return false
        }

        // All PNG files under Pictures
        val allFiles = picturesDir
            .walkTopDown()
            .filter { it.isFile && it.name.endsWith(".png", ignoreCase = true) }
            .toList()

        val rightFile = allFiles
            .filter { it.name.endsWith("re.png", ignoreCase = true) }
            .maxByOrNull { it.lastModified() }

        val leftFile = allFiles
            .filter { it.name.endsWith("le.png", ignoreCase = true) }
            .maxByOrNull { it.lastModified() }

        if (rightFile == null && leftFile == null) {
            return false
        }

        stagedImages.clear()

        // Right eye first -> iris_pos1
        rightFile?.let { file ->
            val bmp = BitmapFactory.decodeFile(file.absolutePath)
            if (bmp != null) {
                stagedImages.add(bitmapToJpegBytes(bmp))
            }
        }

        // Left eye second -> iris_pos2
        leftFile?.let { file ->
            val bmp = BitmapFactory.decodeFile(file.absolutePath)
            if (bmp != null) {
                stagedImages.add(bitmapToJpegBytes(bmp))
            }
        }

        if (stagedImages.isEmpty()) {
            return false
        }

        currentCaptureType = CaptureType.IRIS
        updatePreview()
        return true
    }

    private fun loadLatestFingerprintsFromDisk(): Boolean {
        val userId = currentUserId ?: return false

        val picturesDir = Environment.getExternalStoragePublicDirectory(
            Environment.DIRECTORY_PICTURES
        )
        val targetDir = File(picturesDir, "FpCapture/Fingerprints/$userId")

        if (!targetDir.exists() || !targetDir.isDirectory) {
            logToFile("fp disk load: dir not found at ${targetDir.absolutePath}")
            return false
        }

        val allFiles = targetDir
            .walkTopDown()
            .filter {
                it.isFile && (
                        it.name.endsWith(".jpg", true) ||
                                it.name.endsWith(".jpeg", true) ||
                                it.name.endsWith(".png", true)
                        )
            }
            .toList()
        if (allFiles.isEmpty()) {
            logToFile("fp disk load: no image files in ${targetDir.absolutePath}")
            return false
        }

        val latestFiles = allFiles
            .sortedByDescending { it.lastModified() }
            .take(10)

        stagedImages.clear()

        latestFiles.forEach { file ->
            try {
                val bytes = file.readBytes()
                stagedImages.add(bytes)
            } catch (_: Exception) {
                // skip unreadable files
            }
        }

        if (stagedImages.isEmpty()) {
            logToFile("fp disk load: latest image files could not be read")
            return false
        }

        val count = stagedImages.size
        val statusMsg = if (count == 10) {
            "Status: recovered 10/10 fingerprint images from shared storage"
        } else {
            "Status: recovered $count/10 fingerprint images from shared storage"
        }
        txtStatus.text = statusMsg
        logToFile("fp disk load: recovered=$count files, staged=${stagedImages.size} from ${targetDir.absolutePath}")

        currentCaptureType = CaptureType.FINGERPRINT
        updatePreview()
        return true
    }

    private fun uploadImage(
        fieldName: String,
        imageBytes: ByteArray,
        filename: String,
        type: CaptureType,
        expectedForType: Int
    ) {
        logToFile("uploadImage: url=$uploadUrl")   // <--- add thi
        val mediaType = "image/jpeg".toMediaType()
        val fileBody = imageBytes.toRequestBody(mediaType)

        val bodyBuilder = MultipartBody.Builder()
            .setType(MultipartBody.FORM)
            .addFormDataPart(fieldName, filename, fileBody)

        // Include userId so backend stores this in the correct profile folder
        currentUserId?.let {
            bodyBuilder.addFormDataPart("userId", it.toString())
        }

        val body = bodyBuilder.build()

        val request = Request.Builder()
            .url(uploadUrl)
            .post(body)
            .build()

        client.newCall(request).enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                runOnUiThread {
                    Toast.makeText(
                        this@MainActivity,
                        "Upload failed: ${e.message}",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }

            override fun onResponse(call: Call, response: Response) {
                runOnUiThread {
                    Toast.makeText(
                        this@MainActivity,
                        "Upload OK: ${response.code}",
                        Toast.LENGTH_SHORT
                    ).show()

                    if (response.isSuccessful) {
                        when (type) {
                            CaptureType.FINGERPRINT -> {
                                fingerprintUploadsCompleted++
                                if (fingerprintUploadsCompleted >= expectedForType &&
                                    fingerprintUploadsExpected > 0
                                ) {
                                    maybeFinishIfAllUploadsComplete()
                                }
                            }

                            CaptureType.FACE -> {
                                faceUploadsCompleted++
                                if (faceUploadsCompleted >= expectedForType &&
                                    faceUploadsExpected > 0
                                ) {
                                    maybeFinishIfAllUploadsComplete()
                                }
                            }

                            CaptureType.IRIS -> {
                                irisUploadsCompleted++
                                if (irisUploadsCompleted >= expectedForType &&
                                    irisUploadsExpected > 0
                                ) {
                                    maybeFinishIfAllUploadsComplete()
                                }
                            }
                        }
                    }
                }
            }
        })
    }

    private fun maybeFinishIfAllUploadsComplete() {
        val fingerprintsDone =
            fingerprintUploadsExpected > 0 &&
                    fingerprintUploadsCompleted >= fingerprintUploadsExpected
        val faceDone =
            faceUploadsExpected > 0 &&
                    faceUploadsCompleted >= faceUploadsExpected
        val irisDone =
            irisUploadsExpected > 0 &&
                    irisUploadsCompleted >= irisUploadsExpected

        // Currently we no longer auto-close here; Finish Session button handles it.
        // This method is kept for possible future use.
    }

    private fun onFinishSessionClicked() {
        val fingerprintsDone =
            fingerprintUploadsExpected > 0 &&
                    fingerprintUploadsCompleted >= fingerprintUploadsExpected
        val faceDone =
            faceUploadsExpected > 0 &&
                    faceUploadsCompleted >= faceUploadsExpected
        val irisDone =
            irisUploadsExpected > 0 &&
                    irisUploadsCompleted >= irisUploadsExpected

        if (fingerprintsDone || faceDone || irisDone) {
            if (!(fingerprintsDone && faceDone && irisDone)) {
                Toast.makeText(
                    this,
                    "Finishing session (not all modalities uploaded)",
                    Toast.LENGTH_SHORT
                ).show()
            }

            // Best-effort: ask Android to kill background process of com.ekemp.t80demo
            try {
                val am =
                    getSystemService(android.content.Context.ACTIVITY_SERVICE) as android.app.ActivityManager
                am.killBackgroundProcesses("com.ekemp.t80demo")
            } catch (_: Exception) {
                // Ignore errors; helper app will still finish
            }

            closeHelperAppCompletely()
        } else {
            Toast.makeText(
                this,
                "No uploads yet – please send at least one modality before finishing",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    private fun closeHelperAppCompletely() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            // Remove task from Recents as well as finishing the activity
            finishAndRemoveTask()
        } else {
            finish()
        }
    }
}
