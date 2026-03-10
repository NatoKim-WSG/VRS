package com.tech5.irisclient;

import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Bundle;
import android.text.method.ScrollingMovementMethod;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.google.android.material.textfield.TextInputEditText;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class MainActivity extends AppCompatActivity {
    private static final String TAG = "MainActivity";
    private static final String PREFS_NAME = "IrisClientPrefs";
    private static final String PREF_SERVER_URL = "server_url";
    private static final String PREF_DEVICE_ID = "device_id";

    private TextInputEditText serverUrlInput;
    private TextInputEditText deviceIdInput;
    private Button connectButton;
    private Button scanButton;
    private TextView statusText;
    private TextView deviceInfoText;
    private TextView qualityText;
    private TextView logText;
    private ImageView irisPreview;

    private IrisScannerManager scannerManager;
    private ServerCommunicator serverCommunicator;

    private boolean isConnectedToServer = false;
    private String currentEncounterId = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        initializeViews();
        loadPreferences();
        initializeManagers();
        setupListeners();

        // Try to connect to scanner on startup
        scannerManager.scanAndOpenDevice();
    }

    private void initializeViews() {
        serverUrlInput = findViewById(R.id.serverUrlInput);
        deviceIdInput = findViewById(R.id.deviceIdInput);
        connectButton = findViewById(R.id.connectButton);
        scanButton = findViewById(R.id.scanButton);
        statusText = findViewById(R.id.statusText);
        deviceInfoText = findViewById(R.id.deviceInfoText);
        qualityText = findViewById(R.id.qualityText);
        logText = findViewById(R.id.logText);
        irisPreview = findViewById(R.id.irisPreview);

        logText.setMovementMethod(new ScrollingMovementMethod());
    }

    private void loadPreferences() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String savedUrl = prefs.getString(PREF_SERVER_URL, "");
        String savedDeviceId = prefs.getString(PREF_DEVICE_ID, "");

        serverUrlInput.setText(savedUrl);
        deviceIdInput.setText(savedDeviceId);
    }

    private void savePreferences() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        prefs.edit()
            .putString(PREF_SERVER_URL, serverUrlInput.getText().toString())
            .putString(PREF_DEVICE_ID, deviceIdInput.getText().toString())
            .apply();
    }

    private void initializeManagers() {
        // Initialize scanner manager
        scannerManager = new IrisScannerManager(this);
        scannerManager.setScanCallback(new IrisScannerManager.ScanCallback() {
            @Override
            public void onScanStarted() {
                runOnUiThread(() -> {
                    statusText.setText("Scanning...");
                    statusText.setTextColor(getColor(R.color.status_scanning));
                    qualityText.setText("");
                    addLog("Scan started");
                    scanButton.setEnabled(false);
                });
            }

            @Override
            public void onScanProgress(Bitmap previewImage, int quality) {
                runOnUiThread(() -> {
                    irisPreview.setImageBitmap(previewImage);
                    if (quality > 0) {
                        qualityText.setText("Quality: " + quality);
                    }
                });
            }

            @Override
            public void onScanCompleted(byte[] irisImage, byte[] irisTemplate, int quality) {
                runOnUiThread(() -> {
                    statusText.setText("Scan Complete");
                    statusText.setTextColor(getColor(R.color.status_connected));
                    qualityText.setText("Quality: " + quality);
                    addLog("Scan completed with quality: " + quality);
                    scanButton.setEnabled(true);

                    // Send to server if connected
                    if (isConnectedToServer && serverCommunicator != null) {
                        serverCommunicator.sendScanResult(currentEncounterId, irisImage, irisTemplate, quality);
                        currentEncounterId = "";
                    }
                });
            }

            @Override
            public void onScanError(String error) {
                runOnUiThread(() -> {
                    statusText.setText("Error: " + error);
                    statusText.setTextColor(getColor(R.color.status_disconnected));
                    addLog("ERROR: " + error);
                    Toast.makeText(MainActivity.this, error, Toast.LENGTH_LONG).show();
                    scanButton.setEnabled(true);
                });
            }

            @Override
            public void onDeviceStatusChanged(boolean connected, String deviceInfo) {
                runOnUiThread(() -> {
                    if (connected) {
                        deviceInfoText.setText(deviceInfo);
                        scanButton.setEnabled(isConnectedToServer);
                        addLog("Device connected: " + deviceInfo);
                    } else {
                        deviceInfoText.setText("No device connected");
                        scanButton.setEnabled(false);
                        addLog("Device disconnected");
                    }
                });
            }
        });

        // Initialize server communicator
        serverCommunicator = new ServerCommunicator();
        serverCommunicator.setCallback(new ServerCommunicator.ServerCallback() {
            @Override
            public void onConnected() {
                runOnUiThread(() -> {
                    isConnectedToServer = true;
                    statusText.setText("Connected to Server");
                    statusText.setTextColor(getColor(R.color.status_connected));
                    connectButton.setText(R.string.disconnect_server);
                    scanButton.setEnabled(scannerManager.isDeviceConnected());
                    addLog("Connected to server");
                    Toast.makeText(MainActivity.this, "Connected to server", Toast.LENGTH_SHORT).show();
                });
            }

            @Override
            public void onDisconnected() {
                runOnUiThread(() -> {
                    isConnectedToServer = false;
                    statusText.setText("Disconnected");
                    statusText.setTextColor(getColor(R.color.status_disconnected));
                    connectButton.setText(R.string.connect_server);
                    scanButton.setEnabled(false);
                    addLog("Disconnected from server");
                });
            }

            @Override
            public void onScanRequested(String encounterId) {
                runOnUiThread(() -> {
                    currentEncounterId = encounterId;
                    addLog("Server requested scan for encounter: " + encounterId);
                    Toast.makeText(MainActivity.this, "Scan requested", Toast.LENGTH_SHORT).show();

                    // Automatically start scan
                    if (scannerManager.isDeviceConnected()) {
                        scannerManager.startIrisScan();
                    } else {
                        addLog("ERROR: Cannot scan - no device connected");
                        serverCommunicator.updateStatus("error: no device");
                    }
                });
            }

            @Override
            public void onError(String error) {
                runOnUiThread(() -> {
                    addLog("Server error: " + error);
                    Toast.makeText(MainActivity.this, "Error: " + error, Toast.LENGTH_LONG).show();
                });
            }

            @Override
            public void onMessage(String message) {
                runOnUiThread(() -> {
                    addLog(message);
                    Toast.makeText(MainActivity.this, message, Toast.LENGTH_SHORT).show();
                });
            }
        });
    }

    private void setupListeners() {
        connectButton.setOnClickListener(v -> {
            if (isConnectedToServer) {
                disconnect();
            } else {
                connect();
            }
        });

        scanButton.setOnClickListener(v -> {
            if (!scannerManager.isCurrentlyScanning()) {
                scannerManager.startIrisScan();
            }
        });
    }

    private void connect() {
        String serverUrl = serverUrlInput.getText().toString().trim();
        String deviceId = deviceIdInput.getText().toString().trim();

        if (serverUrl.isEmpty() || deviceId.isEmpty()) {
            Toast.makeText(this, "Please enter server URL and device ID", Toast.LENGTH_SHORT).show();
            return;
        }

        savePreferences();
        addLog("Connecting to server: " + serverUrl);
        serverCommunicator.connect(serverUrl, deviceId);
    }

    private void disconnect() {
        addLog("Disconnecting from server");
        serverCommunicator.disconnect();
    }

    private void addLog(String message) {
        SimpleDateFormat sdf = new SimpleDateFormat("HH:mm:ss", Locale.getDefault());
        String timestamp = sdf.format(new Date());
        String logMessage = timestamp + " - " + message + "\n";

        String currentLog = logText.getText().toString();
        String newLog = logMessage + currentLog;

        // Keep only last 500 characters
        if (newLog.length() > 500) {
            newLog = newLog.substring(0, 500);
        }

        logText.setText(newLog);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (serverCommunicator != null) {
            serverCommunicator.disconnect();
            serverCommunicator.cleanup();
        }
        if (scannerManager != null) {
            scannerManager.cleanup();
        }
    }
}
