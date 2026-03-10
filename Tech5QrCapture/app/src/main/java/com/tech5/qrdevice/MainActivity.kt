package com.tech5.qrdevice

import android.Manifest
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.google.android.material.textfield.TextInputEditText
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import org.json.JSONObject
import java.nio.charset.StandardCharsets
import java.security.KeyFactory
import java.security.PrivateKey
import java.security.spec.PKCS8EncodedKeySpec
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

class MainActivity : AppCompatActivity() {

    private lateinit var baseUrlInput: TextInputEditText
    private lateinit var statusText: TextView
    private lateinit var payloadPreview: TextView
    private lateinit var openCaptureBtn: Button
    private lateinit var prefs: SharedPreferences

    private var lastPayloadJson: String? = null

    private val cameraPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            launchScanner()
        } else {
            setStatus("Camera permission is required to scan QR codes.")
        }
    }

    private val scanLauncher = registerForActivityResult(ScanContract()) { result ->
        if (result.contents == null) {
            setStatus("Scan canceled. Ready to try again.")
            return@registerForActivityResult
        }

        try {
            val payloadJson = decryptCompactPayload(result.contents)
            lastPayloadJson = payloadJson
            payloadPreview.text = payloadJson
            openCaptureBtn.isEnabled = true
            setStatus("QR decrypted. Open biometrics capture when ready.")
        } catch (ex: Exception) {
            lastPayloadJson = null
            openCaptureBtn.isEnabled = false
            payloadPreview.text = "Payload preview will appear here."
            setStatus("Failed to decrypt QR: ${ex.message}")
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        prefs = getSharedPreferences("tech5_qr_prefs", MODE_PRIVATE)

        baseUrlInput = findViewById(R.id.baseUrlInput)
        statusText = findViewById(R.id.statusText)
        payloadPreview = findViewById(R.id.payloadPreview)
        openCaptureBtn = findViewById(R.id.openCaptureBtn)

        val saveUrlBtn: Button = findViewById(R.id.saveUrlBtn)
        val scanBtn: Button = findViewById(R.id.scanBtn)

        val savedUrl = prefs.getString(KEY_CAPTURE_URL, DEFAULT_CAPTURE_URL)
        baseUrlInput.setText(savedUrl)

        saveUrlBtn.setOnClickListener {
            val url = baseUrlInput.text?.toString()?.trim().orEmpty()
            if (url.isBlank()) {
                Toast.makeText(this, "Enter a capture URL.", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            prefs.edit().putString(KEY_CAPTURE_URL, url).apply()
            setStatus("Capture URL saved.")
        }

        scanBtn.setOnClickListener { startScan() }

        openCaptureBtn.setOnClickListener {
            val payloadJson = lastPayloadJson
            if (payloadJson == null) {
                setStatus("Scan and decrypt a QR first.")
                return@setOnClickListener
            }
            val baseUrl = baseUrlInput.text?.toString()?.trim().orEmpty()
            if (baseUrl.isBlank()) {
                setStatus("Set the capture URL before continuing.")
                return@setOnClickListener
            }
            val captureUrl = buildCaptureUrl(baseUrl, payloadJson)
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(captureUrl))
            startActivity(intent)
        }
    }

    private fun startScan() {
        val permission = Manifest.permission.CAMERA
        if (ContextCompat.checkSelfPermission(this, permission) == PackageManager.PERMISSION_GRANTED) {
            launchScanner()
        } else {
            cameraPermissionLauncher.launch(permission)
        }
    }

    private fun launchScanner() {
        val options = ScanOptions()
        options.setDesiredBarcodeFormats(ScanOptions.QR_CODE)
        options.setPrompt("Scan the Tech5 registration QR")
        options.setBeepEnabled(false)
        options.setBarcodeImageEnabled(false)
        options.setCameraId(0)
        options.setOrientationLocked(false)
        options.setCaptureActivity(QrCaptureActivity::class.java)
        scanLauncher.launch(options)
    }

    private fun decryptCompactPayload(qrText: String): String {
        if (!qrText.startsWith(PAYLOAD_PREFIX)) {
            throw IllegalArgumentException("Unsupported QR format.")
        }

        val packed = qrText.removePrefix(PAYLOAD_PREFIX)
        val jsonBytes = base64UrlDecode(packed)
        val jsonText = String(jsonBytes, StandardCharsets.UTF_8)
        val obj = JSONObject(jsonText)

        val encryptedKey = base64UrlDecode(obj.getString("ek"))
        val iv = base64UrlDecode(obj.getString("iv"))
        val ciphertext = base64UrlDecode(obj.getString("ct"))

        val privateKey = loadPrivateKey()
        val aesKey = rsaDecrypt(encryptedKey, privateKey)
        val plaintext = aesGcmDecrypt(aesKey, iv, ciphertext)

        return String(plaintext, StandardCharsets.UTF_8)
    }

    private fun rsaDecrypt(encryptedKey: ByteArray, privateKey: PrivateKey): ByteArray {
        val cipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding")
        cipher.init(Cipher.DECRYPT_MODE, privateKey)
        return cipher.doFinal(encryptedKey)
    }

    private fun aesGcmDecrypt(aesKey: ByteArray, iv: ByteArray, ciphertext: ByteArray): ByteArray {
        val secretKey = SecretKeySpec(aesKey, "AES")
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        val spec = GCMParameterSpec(128, iv)
        cipher.init(Cipher.DECRYPT_MODE, secretKey, spec)
        return cipher.doFinal(ciphertext)
    }

    private fun loadPrivateKey(): PrivateKey {
        val pem = resources.openRawResource(R.raw.device_private_key)
            .bufferedReader()
            .use { it.readText() }
        val cleaned = pem
            .replace("-----BEGIN PRIVATE KEY-----", "")
            .replace("-----END PRIVATE KEY-----", "")
            .replace("\\s".toRegex(), "")
        val keyBytes = Base64.decode(cleaned, Base64.DEFAULT)
        val spec = PKCS8EncodedKeySpec(keyBytes)
        return KeyFactory.getInstance("RSA").generatePrivate(spec)
    }

    private fun buildCaptureUrl(baseUrl: String, payloadJson: String): String {
        val encoded = base64UrlEncode(payloadJson.toByteArray(StandardCharsets.UTF_8))
        val uri = Uri.parse(baseUrl)
        val builder = uri.buildUpon()
        val fragmentParams = Uri.Builder()
            .appendQueryParameter("format", "plain")
            .appendQueryParameter("data", encoded)
            .build()
            .encodedQuery
        builder.fragment(fragmentParams)
        return builder.build().toString()
    }

    private fun base64UrlEncode(bytes: ByteArray): String {
        return Base64.encodeToString(bytes, Base64.URL_SAFE or Base64.NO_WRAP)
    }

    private fun base64UrlDecode(text: String): ByteArray {
        val trimmed = text.trim()
        val padLength = (4 - (trimmed.length % 4)) % 4
        val padded = trimmed + "=".repeat(padLength)
        return Base64.decode(padded, Base64.URL_SAFE or Base64.NO_WRAP)
    }

    private fun setStatus(message: String) {
        statusText.text = "Status: $message"
    }

    companion object {
        private const val PAYLOAD_PREFIX = "T5QR1."
        private const val KEY_CAPTURE_URL = "capture_url"
        private const val DEFAULT_CAPTURE_URL = "http://10.0.2.2:3000/capture.html"
    }
}
