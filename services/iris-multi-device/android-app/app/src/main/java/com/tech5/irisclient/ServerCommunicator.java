package com.tech5.irisclient;

import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.util.Log;

import com.google.gson.Gson;
import com.google.gson.JsonObject;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

import okhttp3.Call;
import okhttp3.Callback;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

public class ServerCommunicator {
    private static final String TAG = "ServerCommunicator";
    private static final MediaType JSON = MediaType.get("application/json; charset=utf-8");

    private OkHttpClient httpClient;
    private Gson gson;
    private String serverUrl;
    private String deviceId;
    private Handler mainHandler;
    private Handler pollingHandler;
    private Runnable pollingRunnable;
    private boolean isPolling = false;

    private ServerCallback callback;

    public interface ServerCallback {
        void onConnected();
        void onDisconnected();
        void onScanRequested(String encounterId);
        void onError(String error);
        void onMessage(String message);
    }

    public ServerCommunicator() {
        this.httpClient = new OkHttpClient.Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .writeTimeout(30, TimeUnit.SECONDS)
            .build();
        this.gson = new Gson();
        this.mainHandler = new Handler(Looper.getMainLooper());
        this.pollingHandler = new Handler(Looper.getMainLooper());
    }

    public void setCallback(ServerCallback callback) {
        this.callback = callback;
    }

    public void connect(String serverUrl, String deviceId) {
        this.serverUrl = serverUrl.endsWith("/") ? serverUrl.substring(0, serverUrl.length() - 1) : serverUrl;
        this.deviceId = deviceId;

        // Register device with server
        JsonObject payload = new JsonObject();
        payload.addProperty("deviceId", deviceId);
        payload.addProperty("status", "online");

        String json = gson.toJson(payload);
        RequestBody body = RequestBody.create(json, JSON);

        Request request = new Request.Builder()
            .url(this.serverUrl + "/api/device/register")
            .post(body)
            .build();

        httpClient.newCall(request).enqueue(new Callback() {
            @Override
            public void onFailure(Call call, IOException e) {
                Log.e(TAG, "Failed to connect to server", e);
                notifyError("Connection failed: " + e.getMessage());
            }

            @Override
            public void onResponse(Call call, Response response) throws IOException {
                if (response.isSuccessful()) {
                    Log.i(TAG, "Connected to server successfully");
                    notifyConnected();
                    startPolling();
                } else {
                    Log.e(TAG, "Server responded with error: " + response.code());
                    notifyError("Server error: " + response.code());
                }
                response.close();
            }
        });
    }

    public void disconnect() {
        stopPolling();

        if (serverUrl != null && deviceId != null) {
            JsonObject payload = new JsonObject();
            payload.addProperty("deviceId", deviceId);
            payload.addProperty("status", "offline");

            String json = gson.toJson(payload);
            RequestBody body = RequestBody.create(json, JSON);

            Request request = new Request.Builder()
                .url(serverUrl + "/api/device/unregister")
                .post(body)
                .build();

            try {
                Response response = httpClient.newCall(request).execute();
                response.close();
                Log.i(TAG, "Disconnected from server");
            } catch (IOException e) {
                Log.e(TAG, "Error disconnecting", e);
            }
        }

        notifyDisconnected();
    }

    private void startPolling() {
        if (isPolling) return;

        isPolling = true;
        pollingRunnable = new Runnable() {
            @Override
            public void run() {
                if (isPolling) {
                    pollForCommands();
                    pollingHandler.postDelayed(this, 2000); // Poll every 2 seconds
                }
            }
        };
        pollingHandler.post(pollingRunnable);
        Log.i(TAG, "Started polling for commands");
    }

    private void stopPolling() {
        isPolling = false;
        if (pollingRunnable != null) {
            pollingHandler.removeCallbacks(pollingRunnable);
        }
        Log.i(TAG, "Stopped polling");
    }

    private void pollForCommands() {
        Request request = new Request.Builder()
            .url(serverUrl + "/api/device/poll?deviceId=" + deviceId)
            .get()
            .build();

        httpClient.newCall(request).enqueue(new Callback() {
            @Override
            public void onFailure(Call call, IOException e) {
                Log.e(TAG, "Poll failed", e);
            }

            @Override
            public void onResponse(Call call, Response response) throws IOException {
                if (response.isSuccessful()) {
                    String responseBody = response.body().string();
                    try {
                        JsonObject json = gson.fromJson(responseBody, JsonObject.class);
                        if (json.has("command")) {
                            String command = json.get("command").getAsString();
                            if ("scan".equals(command)) {
                                String encounterId = json.has("encounterId") ?
                                    json.get("encounterId").getAsString() : "";
                                notifyScanRequested(encounterId);
                            }
                        }
                    } catch (Exception e) {
                        Log.e(TAG, "Error parsing poll response", e);
                    }
                }
                response.close();
            }
        });
    }

    public void sendScanResult(String encounterId, byte[] irisImage, byte[] irisTemplate, int quality) {
        JsonObject payload = new JsonObject();
        payload.addProperty("deviceId", deviceId);
        payload.addProperty("encounterId", encounterId);
        payload.addProperty("quality", quality);

        if (irisImage != null) {
            String imageBase64 = Base64.encodeToString(irisImage, Base64.NO_WRAP);
            payload.addProperty("irisImage", imageBase64);
        }

        if (irisTemplate != null) {
            String templateBase64 = Base64.encodeToString(irisTemplate, Base64.NO_WRAP);
            payload.addProperty("irisTemplate", templateBase64);
        }

        String json = gson.toJson(payload);
        RequestBody body = RequestBody.create(json, JSON);

        Request request = new Request.Builder()
            .url(serverUrl + "/api/device/scan-result")
            .post(body)
            .build();

        httpClient.newCall(request).enqueue(new Callback() {
            @Override
            public void onFailure(Call call, IOException e) {
                Log.e(TAG, "Failed to send scan result", e);
                notifyError("Failed to send result: " + e.getMessage());
            }

            @Override
            public void onResponse(Call call, Response response) throws IOException {
                if (response.isSuccessful()) {
                    Log.i(TAG, "Scan result sent successfully");
                    notifyMessage("Scan result uploaded successfully");
                } else {
                    Log.e(TAG, "Server error sending result: " + response.code());
                    notifyError("Server error: " + response.code());
                }
                response.close();
            }
        });
    }

    public void updateStatus(String status) {
        if (serverUrl == null || deviceId == null) return;

        JsonObject payload = new JsonObject();
        payload.addProperty("deviceId", deviceId);
        payload.addProperty("status", status);

        String json = gson.toJson(payload);
        RequestBody body = RequestBody.create(json, JSON);

        Request request = new Request.Builder()
            .url(serverUrl + "/api/device/status")
            .post(body)
            .build();

        httpClient.newCall(request).enqueue(new Callback() {
            @Override
            public void onFailure(Call call, IOException e) {
                Log.e(TAG, "Failed to update status", e);
            }

            @Override
            public void onResponse(Call call, Response response) throws IOException {
                response.close();
            }
        });
    }

    // Notification methods
    private void notifyConnected() {
        if (callback != null) {
            mainHandler.post(() -> callback.onConnected());
        }
    }

    private void notifyDisconnected() {
        if (callback != null) {
            mainHandler.post(() -> callback.onDisconnected());
        }
    }

    private void notifyScanRequested(String encounterId) {
        if (callback != null) {
            mainHandler.post(() -> callback.onScanRequested(encounterId));
        }
    }

    private void notifyError(String error) {
        if (callback != null) {
            mainHandler.post(() -> callback.onError(error));
        }
    }

    private void notifyMessage(String message) {
        if (callback != null) {
            mainHandler.post(() -> callback.onMessage(message));
        }
    }

    public void cleanup() {
        stopPolling();
    }
}
