# Fingerprint Capture Service for DF500 Scanner

Windows service that captures fingerprints from DF500 scanner and provides them via HTTP API to the web application.

## Architecture

```
Browser (Web App) → HTTP POST → Fingerprint Service (Port 8001) → DLL → USB → DF500 Scanner
                                  ↓
                            Returns Base64 JPEG
```

## Prerequisites

1. **Windows PC** (where DF500 scanner is connected)
2. **Python 3.10+** - [Download here](https://www.python.org/downloads/)
3. **DF500 Scanner** - Connected via USB 2.0
4. **DF500 Driver** - Installed (from SDK package)

## Installation

### Step 1: Copy SDK Files

Copy all DLL files from the DF500 SDK to `sdk/` folder:

```
fingerprint-service/
├── sdk/
│   ├── DTFScanner.dll
│   ├── DTFinger.dll
│   ├── DTRFP.dll
│   ├── opencv_core310.dll
│   ├── opencv_highgui310.dll
│   ├── opencv_imgcodecs310.dll
│   ├── opencv_ml310.dll
│   ├── commonf.dll
│   ├── Commonfc.dll
│   ├── cximagedt.dll
│   ├── NFIQ2.dll
│   ├── rfml.bin
│   └── 500ftab.bin
```

### Step 2: Install Python Dependencies

Double-click `install_dependencies.bat` or run:

```bash
pip install -r requirements.txt
```

### Step 3: Install DF500 Driver

1. Extract the driver from SDK: `Drivers/Subpixel Device Driver V1.1.exe`
2. Run the installer
3. Restart your computer
4. Connect DF500 scanner via USB 2.0 port
5. Verify in Device Manager (should see "Subpixel Device" or similar)

## Usage

### Start the Service

**Option 1: Double-click** `start_service.bat`

**Option 2: Command Line**
```bash
python fingerprint_service.py
```

The service will start on http://localhost:8001

### Test the Service

1. Open browser: http://localhost:8001/test
2. Click "Check Health" to verify scanner connection
3. Click "Capture Fingerprint"
4. Place fingers on scanner
5. Scanner LED will light up and auto-capture

### API Endpoints

#### GET /health
Check service and scanner status
```json
{
    "status": "ok",
    "scanner": "connected",
    "dll_loaded": true,
    "timestamp": "2025-10-21T10:30:00"
}
```

#### POST /capture
Capture fingerprint from scanner

**Response:**
```json
{
    "success": true,
    "image": "base64_encoded_jpeg_string...",
    "width": 1024,
    "height": 768,
    "quality": 85,
    "timestamp": "2025-10-21T10:30:15"
}
```

#### GET /test
Interactive test page for manual testing

## Integration with Web App

Your web application (running in browser) will call this service:

```javascript
// Capture fingerprint
async function captureFingerprint() {
    const response = await fetch('http://localhost:8001/capture', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'}
    });

    const data = await response.json();

    if (data.success) {
        const fingerprintBase64 = data.image;
        // Use the base64 image in your form
    }
}
```

## Troubleshooting

### Scanner Not Detected

1. Check USB connection (use USB 2.0 port, not 3.0)
2. Verify driver installation in Device Manager
3. Restart the service
4. Check scanner LED (should be blue when ready)

### DLL Load Failed

1. Ensure all SDK DLL files are in `sdk/` folder
2. Install Visual C++ 2010 Runtime: `vc2010runtime.rar` from SDK
3. Check DLL path in logs

### Capture Timeout

1. Ensure fingers are properly placed on scanner
2. Clean scanner surface
3. Increase timeout in `config.py`

### CORS Errors (from browser)

- Service allows all origins by default
- For production, restrict CORS in `fingerprint_service.py`

## Configuration

Edit `config.py` to customize:

```python
CAPTURE_MODE = 1        # 0=Single, 1=Two Thumbs, 2=Four Fingers
CAPTURE_DPI = 500       # Resolution
MIN_QUALITY = 60        # Minimum quality (0-100)
CAPTURE_TIMEOUT = 10    # Timeout in seconds
OUTPUT_QUALITY = 90     # JPEG quality
```

## Security Notes

- Service runs on **localhost only** (127.0.0.1)
- Not accessible from network
- Only browser on same PC can access it
- For production, consider adding authentication

## Log Files

Logs are displayed in console window. To save logs:

```bash
python fingerprint_service.py > service.log 2>&1
```

## Running as Windows Service (Optional)

For production deployment:

1. Install NSSM: https://nssm.cc/download
2. Run as administrator:
```
nssm install FingerprintService "C:\Python310\python.exe" "C:\EnrollmentStation\fingerprint_service.py"
nssm start FingerprintService
```

## Support

For issues:
- Check logs in console
- Verify scanner connection
- Test with SDK demo first
- Contact Tech5 support

---

**Version:** 1.0.0
**Last Updated:** October 21, 2025
