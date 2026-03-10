"""
Configuration for Fingerprint Capture Service
"""

# Service Configuration
SERVICE_HOST = "127.0.0.1"  # localhost only for security
SERVICE_PORT = 8001

# Scanner Configuration
SCANNER_DLL_PATH = "./sdk/DTFScanner.dll"

# Capture Settings
CAPTURE_MODE = 1  # 0=Single Finger, 1=Two Thumbs, 2=Four Fingers
CAPTURE_DPI = 500  # Resolution
AUTO_CAPTURE = True  # Automatically capture when fingers detected
AUTO_DETECT = True  # Auto-detect finger placement
MIN_QUALITY = 60  # Minimum quality score (0-100)
CAPTURE_TIMEOUT = 10  # Timeout in seconds

# Image Settings
OUTPUT_FORMAT = "JPEG"
OUTPUT_QUALITY = 90  # JPEG quality (0-100)

# Logging
LOG_LEVEL = "INFO"
