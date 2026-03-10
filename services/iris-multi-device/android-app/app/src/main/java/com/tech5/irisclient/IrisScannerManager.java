package com.tech5.irisclient;

import android.content.Context;
import android.graphics.Bitmap;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.util.Log;

import com.iritech.iddk.android.HIRICAMM;
import com.iritech.iddk.android.Iddk2000Apis;
import com.iritech.iddk.android.IddkCaptureStatus;
import com.iritech.iddk.android.IddkConfig;
import com.iritech.iddk.android.IddkCommStd;
import com.iritech.iddk.android.IddkDeviceConfig;
import com.iritech.iddk.android.IddkDeviceInfo;
import com.iritech.iddk.android.IddkImage;
import com.iritech.iddk.android.IddkImageFormat;
import com.iritech.iddk.android.IddkImageKind;
import com.iritech.iddk.android.IddkInteger;
import com.iritech.iddk.android.IddkIrisQuality;
import com.iritech.iddk.android.IddkResult;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;

public class IrisScannerManager {
    private static final String TAG = "IrisScannerManager";

    private Context context;
    private Iddk2000Apis apis;
    private HIRICAMM deviceHandle;
    private boolean isDeviceOpen = false;
    private boolean isScanning = false;
    private Handler mainHandler;

    private ScanCallback scanCallback;

    public interface ScanCallback {
        void onScanStarted();
        void onScanProgress(Bitmap previewImage, int quality);
        void onScanCompleted(byte[] irisImage, byte[] irisTemplate, int quality);
        void onScanError(String error);
        void onDeviceStatusChanged(boolean connected, String deviceInfo);
    }

    public IrisScannerManager(Context context) {
        this.context = context;
        this.mainHandler = new Handler(Looper.getMainLooper());
        initializeSDK();
    }

    private void initializeSDK() {
        try {
            // Get instance of IDDK library
            apis = Iddk2000Apis.getInstance(context);

            // Configure SDK for USB communication
            IddkConfig config = new IddkConfig();
            config.setCommStd(new IddkCommStd(IddkCommStd.IDDK_COMM_USB));
            config.setEnableLog(true);

            IddkResult result = Iddk2000Apis.setSdkConfig(config);
            if (result.getValue() == IddkResult.IDDK_OK) {
                Log.i(TAG, "SDK initialized successfully");
            } else {
                Log.e(TAG, "Failed to initialize SDK: " + result.getValue());
            }
        } catch (Exception e) {
            Log.e(TAG, "Error initializing SDK", e);
        }
    }

    public void setScanCallback(ScanCallback callback) {
        this.scanCallback = callback;
    }

    public boolean scanAndOpenDevice() {
        try {
            // Scan for connected devices
            ArrayList<String> deviceDescriptions = new ArrayList<>();
            IddkResult result = Iddk2000Apis.scanDevices(deviceDescriptions);

            if (result.getValue() != IddkResult.IDDK_OK || deviceDescriptions.isEmpty()) {
                notifyError("No IriShield device found");
                return false;
            }

            // Open first device found
            deviceHandle = new HIRICAMM();
            result = apis.openDevice(deviceDescriptions.get(0), deviceHandle);

            if (result.getValue() == IddkResult.IDDK_OK) {
                isDeviceOpen = true;

                // Get device info
                IddkDeviceInfo deviceInfo = new IddkDeviceInfo();
                apis.getDeviceInfo(deviceHandle, deviceInfo);

                String info = String.format("Device: %s, Serial: %s",
                    deviceInfo.getProductName(),
                    deviceInfo.getSerialNumber());

                notifyDeviceStatus(true, info);
                Log.i(TAG, "Device opened: " + info);
                return true;
            } else {
                notifyError("Failed to open device: " + result.getValue());
                return false;
            }
        } catch (Exception e) {
            Log.e(TAG, "Error scanning devices", e);
            notifyError("Error: " + e.getMessage());
            return false;
        }
    }

    public void closeDevice() {
        try {
            if (isDeviceOpen && deviceHandle != null) {
                apis.closeDevice(deviceHandle);
                isDeviceOpen = false;
                deviceHandle = null;
                notifyDeviceStatus(false, "Device closed");
                Log.i(TAG, "Device closed");
            }
        } catch (Exception e) {
            Log.e(TAG, "Error closing device", e);
        }
    }

    public void startIrisScan() {
        if (!isDeviceOpen) {
            notifyError("No device connected");
            return;
        }

        if (isScanning) {
            Log.w(TAG, "Scan already in progress");
            return;
        }

        new Thread(() -> {
            try {
                isScanning = true;
                notifyScanStarted();

                // Initialize camera
                IddkInteger imageWidth = new IddkInteger();
                IddkInteger imageHeight = new IddkInteger();
                IddkResult result = apis.initCamera(deviceHandle, imageWidth, imageHeight);

                if (result.getValue() != IddkResult.IDDK_OK) {
                    notifyError("Failed to initialize camera");
                    isScanning = false;
                    return;
                }

                // Start capture
                result = apis.startCapture(deviceHandle,
                    new IddkInteger(640), // image width
                    new IddkInteger(480), // image height
                    new IddkImageFormat(IddkImageFormat.IDDK_IFORMAT_MONO_RAW));

                if (result.getValue() != IddkResult.IDDK_OK) {
                    notifyError("Failed to start capture");
                    apis.deinitCamera(deviceHandle);
                    isScanning = false;
                    return;
                }

                // Monitor capture status
                IddkCaptureStatus captureStatus = new IddkCaptureStatus();
                IddkImage[] streamImages = new IddkImage[2];

                while (isScanning) {
                    result = apis.getStreamImage(deviceHandle, streamImages, captureStatus);

                    if (result.getValue() == IddkResult.IDDK_OK) {
                        int status = captureStatus.getValue();

                        if (status == IddkCaptureStatus.IDDK_CAPTURING) {
                            // Show preview
                            if (streamImages[0] != null) {
                                Bitmap preview = convertToBitmap(streamImages[0]);
                                if (preview != null) {
                                    notifyScanProgress(preview, 0);
                                }
                            }
                        } else if (status == IddkCaptureStatus.IDDK_COMPLETE) {
                            // Capture completed successfully
                            Log.i(TAG, "Capture completed");

                            // Get result image
                            IddkImage resultImage = new IddkImage();
                            result = apis.getResultImage(deviceHandle,
                                new IddkImageKind(IddkImageKind.IDDK_IIMAGE_TYPE_CROPPED),
                                new IddkImageFormat(IddkImageFormat.IDDK_IFORMAT_MONO_RAW),
                                (byte)0, resultImage);

                            // Get template
                            byte[] template = new byte[2048];
                            result = apis.getResultTemplate(deviceHandle, template);

                            // Get quality
                            IddkIrisQuality quality = new IddkIrisQuality();
                            apis.getResultQuality(deviceHandle, quality);
                            int qualityScore = quality.getTotalScore();

                            // Convert image to bytes
                            byte[] imageData = null;
                            if (resultImage != null) {
                                imageData = new byte[resultImage.getImageData().capacity()];
                                resultImage.getImageData().get(imageData);
                            }

                            notifyScanCompleted(imageData, template, qualityScore);
                            break;
                        } else if (status == IddkCaptureStatus.IDDK_ABORT) {
                            notifyError("Capture aborted");
                            break;
                        }
                    }

                    Thread.sleep(100);
                }

                // Stop capture and cleanup
                apis.stopCapture(deviceHandle);
                apis.deinitCamera(deviceHandle);
                isScanning = false;

            } catch (Exception e) {
                Log.e(TAG, "Error during scan", e);
                notifyError("Scan error: " + e.getMessage());
                isScanning = false;
            }
        }).start();
    }

    public void stopScan() {
        isScanning = false;
    }

    private Bitmap convertToBitmap(IddkImage iddkImage) {
        try {
            int width = iddkImage.getWidth();
            int height = iddkImage.getHeight();

            byte[] imageData = new byte[iddkImage.getImageData().capacity()];
            iddkImage.getImageData().get(imageData);

            // Convert grayscale to ARGB bitmap
            int[] pixels = new int[width * height];
            for (int i = 0; i < imageData.length && i < pixels.length; i++) {
                int gray = imageData[i] & 0xFF;
                pixels[i] = 0xFF000000 | (gray << 16) | (gray << 8) | gray;
            }

            return Bitmap.createBitmap(pixels, width, height, Bitmap.Config.ARGB_8888);
        } catch (Exception e) {
            Log.e(TAG, "Error converting to bitmap", e);
            return null;
        }
    }

    public boolean isDeviceConnected() {
        return isDeviceOpen;
    }

    public boolean isCurrentlyScanning() {
        return isScanning;
    }

    // Notification methods
    private void notifyScanStarted() {
        if (scanCallback != null) {
            mainHandler.post(() -> scanCallback.onScanStarted());
        }
    }

    private void notifyScanProgress(Bitmap preview, int quality) {
        if (scanCallback != null) {
            mainHandler.post(() -> scanCallback.onScanProgress(preview, quality));
        }
    }

    private void notifyScanCompleted(byte[] image, byte[] template, int quality) {
        if (scanCallback != null) {
            mainHandler.post(() -> scanCallback.onScanCompleted(image, template, quality));
        }
    }

    private void notifyError(String error) {
        if (scanCallback != null) {
            mainHandler.post(() -> scanCallback.onScanError(error));
        }
    }

    private void notifyDeviceStatus(boolean connected, String info) {
        if (scanCallback != null) {
            mainHandler.post(() -> scanCallback.onDeviceStatusChanged(connected, info));
        }
    }

    public void cleanup() {
        stopScan();
        closeDevice();
    }
}
