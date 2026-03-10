"""
Fingerprint Capture Service for DF500 Scanner
Runs on Windows PC where the scanner is physically connected
Port: 8001 (localhost only)
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
import uvicorn
import ctypes
from ctypes import *
import base64
from io import BytesIO
from PIL import Image
import logging
import asyncio
import threading
from datetime import datetime

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI(title="Fingerprint Capture Service", version="1.0.0")

# Enable CORS for localhost
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables
scanner_dll = None
scanner_handle = None
captured_image_data = None
capture_lock = threading.Lock()
capture_event = threading.Event()

# DLL Structures (based on DF500 SDK)
class ImageData(Structure):
    _fields_ = [
        ("Width", c_int),
        ("Height", c_int),
        ("Resolution", c_int),
        ("Quality", c_int),
        ("Buffer", POINTER(c_ubyte)),
        ("BufferSize", c_int)
    ]

class ObjectInfo(Structure):
    _fields_ = [
        ("Left", c_int),
        ("Top", c_int),
        ("Right", c_int),
        ("Bottom", c_int),
        ("Quality", c_int)
    ]

# Callback function type
CALLBACK_FUNC = CFUNCTYPE(None, c_void_p, c_int, POINTER(ImageData), c_int, POINTER(ObjectInfo))

# Constants from SDK
FLAT_SINGLE_FINGER = 0
FLAT_TWO_THUMBS = 1
FLAT_FOUR_FINGERS = 2
ROLL_SINGLE_FINGER = 3

def load_scanner_dll():
    """Load the DF500 scanner DLL"""
    global scanner_dll

    try:
        # Try to load the DLL (must be in same directory or system PATH)
        scanner_dll = ctypes.WinDLL("./sdk/DTFScanner.dll")
        logger.info("Successfully loaded DTFScanner.dll")

        # Define function signatures
        # M_Main_Initialize(int deviceType, HANDLE* pHandle)
        scanner_dll.M_Main_Initialize.argtypes = [c_int, POINTER(c_void_p)]
        scanner_dll.M_Main_Initialize.restype = c_int

        # M_Main_Terminate(HANDLE handle)
        scanner_dll.M_Main_Terminate.argtypes = [c_void_p]
        scanner_dll.M_Main_Terminate.restype = c_int

        # M_Capture_SetMode(...)
        scanner_dll.M_Capture_SetMode.argtypes = [
            c_void_p, c_int, c_int, c_bool, c_bool, c_bool, c_bool, c_int, c_int
        ]
        scanner_dll.M_Capture_SetMode.restype = c_int

        # M_Capture_RegisterCallbackResultImage(HANDLE handle, CALLBACK_FUNC callback, void* context)
        scanner_dll.M_Capture_RegisterCallbackResultImage.argtypes = [
            c_void_p, CALLBACK_FUNC, c_void_p
        ]
        scanner_dll.M_Capture_RegisterCallbackResultImage.restype = c_int

        # M_Capture_Start(HANDLE handle, int timeout, BOOL bAsync)
        scanner_dll.M_Capture_Start.argtypes = [c_void_p, c_int, c_bool]
        scanner_dll.M_Capture_Start.restype = c_int

        # M_Capture_Stop(HANDLE handle)
        scanner_dll.M_Capture_Stop.argtypes = [c_void_p]
        scanner_dll.M_Capture_Stop.restype = c_int

        return True
    except Exception as e:
        logger.error(f"Failed to load scanner DLL: {e}")
        return False

def initialize_scanner():
    """Initialize the scanner hardware"""
    global scanner_handle, scanner_dll

    if scanner_dll is None:
        if not load_scanner_dll():
            return False

    try:
        handle = c_void_p()
        result = scanner_dll.M_Main_Initialize(0, byref(handle))

        if result == 0:  # Success
            scanner_handle = handle
            logger.info("Scanner initialized successfully")
            return True
        else:
            logger.error(f"Failed to initialize scanner. Error code: {result}")
            return False
    except Exception as e:
        logger.error(f"Error initializing scanner: {e}")
        return False

def terminate_scanner():
    """Terminate the scanner"""
    global scanner_handle, scanner_dll

    if scanner_handle and scanner_dll:
        try:
            scanner_dll.M_Main_Terminate(scanner_handle)
            scanner_handle = None
            logger.info("Scanner terminated")
        except Exception as e:
            logger.error(f"Error terminating scanner: {e}")

def image_callback(context, status, image_data_ptr, image_type, objects_ptr):
    """Callback function called when fingerprint is captured"""
    global captured_image_data, capture_event

    logger.info(f"Callback triggered - Status: {status}")

    if status == 0 and image_data_ptr:  # Success
        try:
            image_data = image_data_ptr.contents

            # Extract image information
            width = image_data.Width
            height = image_data.Height
            quality = image_data.Quality
            buffer_size = image_data.BufferSize

            logger.info(f"Image captured: {width}x{height}, Quality: {quality}, Size: {buffer_size}")

            # Convert buffer to bytes
            buffer_array = ctypes.cast(
                image_data.Buffer,
                ctypes.POINTER(ctypes.c_ubyte * buffer_size)
            ).contents

            image_bytes = bytes(buffer_array)

            # Convert to PIL Image (assuming grayscale BMP format)
            try:
                # The SDK returns BMP format, try to load it
                img = Image.open(BytesIO(image_bytes))
            except:
                # If BMP loading fails, try raw grayscale
                img = Image.frombytes('L', (width, height), image_bytes)

            # Convert to JPEG and base64
            buffer = BytesIO()
            img.save(buffer, format='JPEG', quality=90)
            base64_str = base64.b64encode(buffer.getvalue()).decode('utf-8')

            # Store the result
            captured_image_data = {
                "success": True,
                "image": base64_str,
                "width": width,
                "height": height,
                "quality": quality,
                "timestamp": datetime.now().isoformat()
            }

            logger.info("Image converted to base64 successfully")

        except Exception as e:
            logger.error(f"Error processing image: {e}")
            captured_image_data = {
                "success": False,
                "error": str(e)
            }
    else:
        logger.error(f"Capture failed with status: {status}")
        captured_image_data = {
            "success": False,
            "error": f"Capture failed with status code: {status}"
        }

    # Signal that capture is complete
    capture_event.set()

# Create callback instance (must persist)
callback_instance = CALLBACK_FUNC(image_callback)

@app.on_event("startup")
async def startup_event():
    """Initialize scanner on startup"""
    logger.info("Starting Fingerprint Capture Service...")
    if initialize_scanner():
        logger.info("Service ready to capture fingerprints")
    else:
        logger.warning("Scanner initialization failed - service running in demo mode")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("Shutting down...")
    terminate_scanner()

@app.get("/", response_class=HTMLResponse)
async def root():
    """Simple test page"""
    return """
    <html>
        <head><title>Fingerprint Service</title></head>
        <body>
            <h1>Fingerprint Capture Service</h1>
            <p>Status: Running on port 8001</p>
            <p><a href="/health">Check Health</a></p>
            <p><a href="/test">Test Page</a></p>
        </body>
    </html>
    """

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    scanner_status = "connected" if scanner_handle else "disconnected"
    return {
        "status": "ok",
        "scanner": scanner_status,
        "dll_loaded": scanner_dll is not None,
        "timestamp": datetime.now().isoformat()
    }

@app.post("/capture")
async def capture_fingerprint():
    """
    Capture fingerprint from DF500 scanner
    Returns base64 encoded JPEG image
    """
    global captured_image_data, capture_event, scanner_handle, scanner_dll

    if not scanner_handle or not scanner_dll:
        raise HTTPException(
            status_code=503,
            detail="Scanner not initialized. Please check scanner connection and restart service."
        )

    with capture_lock:
        try:
            # Reset capture state
            captured_image_data = None
            capture_event.clear()

            logger.info("Starting fingerprint capture...")

            # Set capture mode (Two Thumbs, Auto-capture)
            mode_result = scanner_dll.M_Capture_SetMode(
                scanner_handle,
                FLAT_TWO_THUMBS,  # Capture mode
                500,              # DPI
                True,             # Auto-capture
                True,             # Auto-detect
                False,            # Not roll capture
                True,             # Quality check
                60,               # Minimum quality
                10                # Timeout in seconds
            )

            if mode_result != 0:
                logger.error(f"Failed to set capture mode. Error: {mode_result}")
                raise HTTPException(status_code=500, detail="Failed to configure scanner")

            # Register callback
            callback_result = scanner_dll.M_Capture_RegisterCallbackResultImage(
                scanner_handle,
                callback_instance,
                None
            )

            if callback_result != 0:
                logger.error(f"Failed to register callback. Error: {callback_result}")
                raise HTTPException(status_code=500, detail="Failed to setup scanner callback")

            # Start capture (blocks until fingers detected or timeout)
            logger.info("Waiting for fingerprint placement...")
            start_result = scanner_dll.M_Capture_Start(
                scanner_handle,
                10,   # Timeout in seconds
                False # Synchronous mode (wait for completion)
            )

            if start_result != 0:
                logger.error(f"Capture failed. Error: {start_result}")
                raise HTTPException(
                    status_code=500,
                    detail=f"Fingerprint capture failed. Error code: {start_result}"
                )

            # Wait for callback to complete (with timeout)
            if not capture_event.wait(timeout=15):
                logger.error("Timeout waiting for capture callback")
                raise HTTPException(status_code=408, detail="Capture timeout - no response from scanner")

            # Return captured image data
            if captured_image_data and captured_image_data.get("success"):
                logger.info("Fingerprint captured successfully")
                return captured_image_data
            else:
                error_msg = captured_image_data.get("error", "Unknown error") if captured_image_data else "No data received"
                logger.error(f"Capture failed: {error_msg}")
                raise HTTPException(status_code=500, detail=error_msg)

        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Unexpected error during capture: {e}")
            raise HTTPException(status_code=500, detail=str(e))

@app.post("/capture/start")
async def start_capture():
    """Alternative endpoint - start async capture"""
    # This could be used for async capture mode
    return {"message": "Async capture not yet implemented"}

@app.post("/capture/stop")
async def stop_capture():
    """Stop ongoing capture"""
    if scanner_handle and scanner_dll:
        try:
            scanner_dll.M_Capture_Stop(scanner_handle)
            return {"message": "Capture stopped"}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    else:
        raise HTTPException(status_code=503, detail="Scanner not initialized")

@app.get("/test", response_class=HTMLResponse)
async def test_page():
    """Test page for fingerprint capture"""
    return """
    <!DOCTYPE html>
    <html>
    <head>
        <title>Fingerprint Capture Test</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                max-width: 800px;
                margin: 50px auto;
                padding: 20px;
            }
            button {
                background: #007bff;
                color: white;
                border: none;
                padding: 10px 20px;
                font-size: 16px;
                cursor: pointer;
                border-radius: 4px;
            }
            button:hover { background: #0056b3; }
            button:disabled { background: #ccc; cursor: not-allowed; }
            #preview { margin-top: 20px; max-width: 100%; }
            .status { padding: 10px; margin: 10px 0; border-radius: 4px; }
            .success { background: #d4edda; color: #155724; }
            .error { background: #f8d7da; color: #721c24; }
            .info { background: #d1ecf1; color: #0c5460; }
        </style>
    </head>
    <body>
        <h1>Fingerprint Capture Test</h1>

        <button id="captureBtn" onclick="captureFingerprint()">Capture Fingerprint</button>
        <button onclick="checkHealth()">Check Health</button>

        <div id="status"></div>
        <div id="imageContainer"></div>

        <script>
            function showStatus(message, type = 'info') {
                document.getElementById('status').innerHTML =
                    `<div class="status ${type}">${message}</div>`;
            }

            async function checkHealth() {
                showStatus('Checking scanner status...');
                try {
                    const response = await fetch('/health');
                    const data = await response.json();
                    showStatus(`Status: ${data.status}<br>Scanner: ${data.scanner}<br>DLL Loaded: ${data.dll_loaded}`, 'success');
                } catch (error) {
                    showStatus('Error: ' + error.message, 'error');
                }
            }

            async function captureFingerprint() {
                const btn = document.getElementById('captureBtn');
                btn.disabled = true;
                showStatus('Please place your fingers on the scanner...');
                document.getElementById('imageContainer').innerHTML = '';

                try {
                    const response = await fetch('/capture', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'}
                    });

                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
                    }

                    const data = await response.json();

                    if (data.success) {
                        showStatus(
                            `Capture successful!<br>` +
                            `Size: ${data.width}x${data.height}<br>` +
                            `Quality: ${data.quality}<br>` +
                            `Timestamp: ${data.timestamp}`,
                            'success'
                        );

                        document.getElementById('imageContainer').innerHTML =
                            `<img id="preview" src="data:image/jpeg;base64,${data.image}" alt="Captured Fingerprint">`;
                    } else {
                        showStatus('Capture failed: ' + (data.error || 'Unknown error'), 'error');
                    }
                } catch (error) {
                    showStatus('Error: ' + error.message, 'error');
                } finally {
                    btn.disabled = false;
                }
            }

            // Check health on load
            window.onload = checkHealth;
        </script>
    </body>
    </html>
    """

if __name__ == "__main__":
    print("=" * 60)
    print("Fingerprint Capture Service")
    print("=" * 60)
    print("Starting server on http://localhost:8001")
    print("API Docs: http://localhost:8001/docs")
    print("Test Page: http://localhost:8001/test")
    print("=" * 60)

    uvicorn.run(app, host="127.0.0.1", port=8001, log_level="info")
