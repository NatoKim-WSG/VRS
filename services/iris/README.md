# Iris Scanner Control Service

A web-based control panel for managing EKEMP T80 iris scanner via ADB connection. This application allows you to connect to the device, trigger iris scans, and save the scan data directly to your laptop.

## Features

- **Device Connection**: Connect to EKEMP T80 via USB or wireless ADB
- **Iris Scan Control**: Start and stop iris scanning remotely
- **File Transfer**: Automatically detect and download iris scans from device to laptop
- **Saved Scans Management**: View, download, and manage saved iris scans
- **Real-time Status**: Monitor device connection and app status
- **Activity Log**: Track all operations and events

## Prerequisites

- Node.js (v14 or higher)
- ADB (Android Debug Bridge) installed and in system PATH
- EKEMP T80 device with IriTech demo app installed (`com.iritech.iddk.demo`)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Verify ADB is installed:
```bash
adb version
```

## Device Setup

### USB Connection
```bash
adb devices
```
You should see your device listed (e.g., `T80F240814499`)

### Wireless Connection
```bash
adb connect 192.168.0.60:5555
```
Replace `192.168.0.60:5555` with your device's IP address and port.

## Usage

1. Start the server:
```bash
npm start
```

2. Open your browser and navigate to:
```
http://localhost:3000
```

3. Use the web interface to:
   - **Connect Device**: Enter device IP and click "Connect Device"
   - **Start Scan**: Click "Start Iris Scan" to launch the iris scanning app
   - **List Files**: Click "List Device Files" to see available scans on the device
   - **Download Scans**: Click "Download to Laptop" next to any file to save it locally
   - **View Saved Scans**: All downloaded scans appear in the "Saved Iris Scans" section

## Configuration

Edit `server.js` to change default settings:

```javascript
const DEVICE_IP = '192.168.0.60:5555';  // Default device IP
const IRIS_PACKAGE = 'com.iritech.iddk.demo';  // Iris app package name
const PORT = 3000;  // Web server port
```

## File Storage

All iris scans are saved to the `iris_scans` directory in the project root. Each file is timestamped to prevent overwriting.

Example: `iris_2025-11-12T10-30-45-123Z_scan.jpg`

## API Endpoints

- `GET /api/devices` - List connected devices
- `POST /api/connect` - Connect to device
- `POST /api/disconnect` - Disconnect from device
- `GET /api/check-app` - Check if iris app is installed
- `GET /api/app-pid` - Get iris app process ID
- `POST /api/start-scan` - Start iris scanning
- `POST /api/stop-scan` - Stop iris app
- `GET /api/device-files` - List files on device
- `POST /api/pull-file` - Download file from device
- `GET /api/saved-scans` - List saved scans on laptop
- `GET /api/download/:filename` - Download saved scan
- `DELETE /api/delete/:filename` - Delete saved scan

## Troubleshooting

### Device not connecting
- Ensure ADB is in system PATH
- Check device is in developer mode with USB debugging enabled
- For wireless, ensure device and laptop are on same network

### Iris app not starting
- Verify app package name: `adb shell pm list packages | findstr iritech`
- Check app is installed: `com.iritech.iddk.demo`

### Files not found
- The app searches common storage locations
- Files may be saved in app-specific directories that require root access

### ADB commands not working
- Restart ADB server: `adb kill-server` then `adb start-server`
- Check device authorization on device screen

## Development

Run in development mode with auto-reload:
```bash
npm run dev
```

## Project Structure

```
iris/
├── server.js           # Backend server with ADB integration
├── package.json        # Node.js dependencies
├── public/
│   ├── index.html      # Web interface
│   ├── styles.css      # Styling
│   └── app.js          # Frontend JavaScript
├── iris_scans/         # Saved iris scans (created automatically)
└── README.md           # This file
```

## Security Notes

- This application executes ADB commands on your system
- Only use with trusted devices
- Do not expose this service to the public internet
- Consider adding authentication for production use

## License

ISC
