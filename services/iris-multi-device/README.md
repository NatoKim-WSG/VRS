# Tech5 Multi-Device Iris Scanner System

## Overview

This is a **new implementation** that eliminates the need for ADB and VPN connections, allowing multiple tablets to connect simultaneously to a central server.

### Old System vs New System

| Feature | Old System (ADB/VPN) | New System (Multi-Device) |
|---------|---------------------|---------------------------|
| Connection Method | ADB over VPN | HTTP/REST API |
| Concurrent Devices | 1 device only | Unlimited devices |
| Network Requirements | VPN required | Standard WiFi/LAN |
| Server Architecture | Node.js + ADB commands | Node.js REST API |
| Client | Remote ADB control | Native Android app |
| Setup Complexity | Complex (ADB + VPN) | Simple (install APK) |

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Tablet 1       │     │  Tablet 2       │     │  Tablet 3       │
│  + Iris Scanner │────▶│  + Iris Scanner │────▶│  + Iris Scanner │
│  (Android App)  │     │  (Android App)  │     │  (Android App)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │                       │
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                          HTTP/REST API
                                 │
                     ┌───────────▼──────────┐
                     │  Central Server      │
                     │  (Node.js Express)   │
                     │  Port: 3002          │
                     └───────────┬──────────┘
                                 │
                     ┌───────────▼──────────┐
                     │  PostgreSQL DB       │
                     │  (biometrics table)  │
                     └──────────────────────┘
```

## Components

### 1. Android App (`android-app/`)
- Native Android application that runs on each tablet
- Uses IriTech IDDK 2000 SDK to control USB iris scanner
- Communicates with server via HTTP REST API
- Automatically receives scan commands from server

### 2. Multi-Device Server (`server/`)
- Node.js Express server
- Manages multiple tablet connections
- Stores biometric data in PostgreSQL database
- Provides web dashboard for monitoring

### 3. Web Dashboard (`server/public/`)
- Real-time device monitoring
- Scan control interface
- Recent scans display

## Installation Guide

### Prerequisites

- Android Studio (for building the app)
- Node.js 16+ and npm
- PostgreSQL database (already configured)
- IriTech IDDK 2000 SDK files

### Step 1: Prepare SDK Libraries

Copy the required SDK files to the Android app:

```bash
# From the original SDK location
cp "/opt/Tech5/T5-ABIS/ekemp tab sdk, iris,fingerprint etc/code/libs/Iddk2000-android-v3.6.1.jar" \
   /opt/Tech5/T5-ABIS/iris-multi-device/android-app/app/libs/

cp "/opt/Tech5/T5-ABIS/ekemp tab sdk, iris,fingerprint etc/code/libs/Hub.aar" \
   /opt/Tech5/T5-ABIS/iris-multi-device/android-app/app/libs/
```

### Step 2: Build Android App

```bash
cd /opt/Tech5/T5-ABIS/iris-multi-device/android-app

# Build with Gradle
./gradlew assembleDebug

# The APK will be at:
# app/build/outputs/apk/debug/app-debug.apk
```

### Step 3: Install App on Tablets

Transfer the APK to each tablet and install:

```bash
# Via ADB (one-time setup)
adb install app/build/outputs/apk/debug/app-debug.apk

# Or manually:
# - Copy APK to tablet via USB/Network
# - Enable "Install from Unknown Sources" in tablet settings
# - Tap APK file to install
```

### Step 4: Setup Multi-Device Server

```bash
cd /opt/Tech5/T5-ABIS/iris-multi-device/server

# Install dependencies
npm install

# Start server
npm start

# Or for development with auto-reload
npm run dev
```

The server will start on `http://localhost:3002`

### Step 5: Configure Tablets

On each tablet:

1. Connect the IriShield USB iris scanner
2. Open the Tech5 Iris Client app
3. Enter server URL: `http://YOUR_SERVER_IP:3002`
4. Enter unique Device ID: `TABLET-001`, `TABLET-002`, etc.
5. Tap "Connect to Server"

## Usage

### Web Dashboard

Open `http://YOUR_SERVER_IP:3002` in a browser to access the dashboard.

#### Dashboard Features:
- **Device Status**: View all connected tablets in real-time
- **Request Scan**: Send scan command to a specific tablet
- **Auto-Assign Scan**: Broadcast scan to first available tablet
- **Recent Scans**: View latest biometric captures

### Scanning Workflow

**Method 1: Broadcast Scan (Recommended)**
1. Open web dashboard
2. Enter Encounter ID in the "Scan Control" panel
3. Click "Scan (Auto-assign)"
4. First available tablet will automatically start scanning

**Method 2: Device-Specific Scan**
1. Open web dashboard
2. Find the device in the device list
3. Click "Request Scan" button for that device
4. Enter Encounter ID
5. That specific tablet will start scanning

**Method 3: Manual Scan from Tablet**
1. On the tablet, ensure it's connected to the server
2. Tap "Start Iris Scan" button
3. Scan will be uploaded to server automatically

## API Endpoints

### Device Management

**Register Device**
```
POST /api/device/register
Body: { "deviceId": "TABLET-001", "status": "online" }
```

**Poll for Commands**
```
GET /api/device/poll?deviceId=TABLET-001
Response: { "success": true, "command": "scan", "encounterId": "ENC123" }
```

**Send Scan Result**
```
POST /api/device/scan-result
Body: {
  "deviceId": "TABLET-001",
  "encounterId": "ENC123",
  "irisImage": "base64...",
  "irisTemplate": "base64...",
  "quality": 85
}
```

### Admin/Web Dashboard

**Get All Devices**
```
GET /api/admin/devices
```

**Request Scan on Specific Device**
```
POST /api/admin/request-scan
Body: { "deviceId": "TABLET-001", "encounterId": "ENC123" }
```

**Broadcast Scan (Auto-assign)**
```
POST /api/admin/broadcast-scan
Body: { "encounterId": "ENC123" }
```

**Get Recent Scans**
```
GET /api/admin/recent-scans?limit=20
```

## Configuration

### Server Environment Variables

Create a `.env` file in the server directory:

```env
PORT=3002
DB_HOST=localhost
DB_PORT=5432
DB_NAME=abis
DB_USER=postgres
DB_PASSWORD=tech123
```

### Android App Settings

Settings are stored locally on each tablet:
- Server URL
- Device ID

These persist across app restarts.

## Database Schema

Biometric data is stored in the existing `biometrics` table:

```sql
INSERT INTO biometrics (
  encounterid,
  modality,
  biotype,
  quality,
  image,
  template,
  created
) VALUES (...)
```

## Troubleshooting

### Tablet Can't Connect to Server

1. Check server is running: `http://YOUR_SERVER_IP:3002/api/health`
2. Ensure tablet and server are on same network
3. Check firewall settings allow port 3002
4. Verify server URL in app is correct

### Iris Scanner Not Detected

1. Check USB connection is secure
2. Ensure USB OTG is enabled on tablet
3. Try reconnecting the iris scanner
4. Check device permissions in Android settings

### Scan Not Uploading

1. Verify tablet is connected to server (status shows "Connected")
2. Check network connectivity
3. View app logs for error messages
4. Ensure encounter ID is valid

## Migration from Old System

The old ADB-based system is still available at:
- `/opt/Tech5/T5-ABIS/iris/iris service/`

Both systems can run simultaneously on different ports:
- Old system: Port 3001
- New system: Port 3002

To migrate:
1. Install new Android app on tablets
2. Start new multi-device server (port 3002)
3. Test with one tablet first
4. Gradually migrate all tablets
5. Keep old system as backup

## Benefits of New System

✅ **No VPN Required** - Standard HTTP over WiFi/LAN
✅ **Multiple Devices** - Support unlimited concurrent tablets
✅ **Auto-Assignment** - Server automatically assigns scans to available devices
✅ **Real-Time Dashboard** - Monitor all devices from web browser
✅ **Simpler Setup** - Just install APK, no ADB configuration
✅ **Better Scalability** - Easy to add more tablets
✅ **Device Independence** - Each tablet operates independently

## Support

For issues or questions, check:
- Application logs on the tablet
- Server logs in the terminal
- Web dashboard device status
- Database entries in PostgreSQL

---

**Version**: 1.0.0
**Last Updated**: 2025-11-17
