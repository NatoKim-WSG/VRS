#!/bin/bash

# Tech5 Multi-Device Iris Scanner Setup Script
# This script helps set up the multi-device iris scanner system

set -e  # Exit on error

echo "========================================="
echo "Tech5 Multi-Device Iris Scanner Setup"
echo "========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Base directories
BASE_DIR="/opt/Tech5/T5-ABIS"
OLD_SDK_DIR="$BASE_DIR/ekemp tab sdk, iris,fingerprint etc/code"
NEW_PROJECT_DIR="$BASE_DIR/iris-multi-device"
ANDROID_APP_DIR="$NEW_PROJECT_DIR/android-app"
SERVER_DIR="$NEW_PROJECT_DIR/server"

# Function to print colored output
print_status() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_info() {
    echo -e "${YELLOW}[i]${NC} $1"
}

# Check if running from correct directory
if [ ! -d "$NEW_PROJECT_DIR" ]; then
    print_error "Project directory not found: $NEW_PROJECT_DIR"
    exit 1
fi

cd "$NEW_PROJECT_DIR"

# Step 1: Copy SDK Libraries
echo ""
echo "Step 1: Copying SDK Libraries"
echo "------------------------------"

if [ ! -d "$OLD_SDK_DIR/libs" ]; then
    print_error "Original SDK directory not found: $OLD_SDK_DIR"
    exit 1
fi

# Create libs directory if it doesn't exist
mkdir -p "$ANDROID_APP_DIR/app/libs"

# Copy JAR file
JAR_FILE="Iddk2000-android-v3.6.1.jar"
if [ -f "$OLD_SDK_DIR/libs/$JAR_FILE" ]; then
    cp "$OLD_SDK_DIR/libs/$JAR_FILE" "$ANDROID_APP_DIR/app/libs/"
    print_status "Copied $JAR_FILE"
else
    print_error "$JAR_FILE not found in $OLD_SDK_DIR/libs/"
fi

# Copy AAR file
AAR_FILE="Hub.aar"
if [ -f "$OLD_SDK_DIR/libs/$AAR_FILE" ]; then
    cp "$OLD_SDK_DIR/libs/$AAR_FILE" "$ANDROID_APP_DIR/app/libs/"
    print_status "Copied $AAR_FILE"
else
    print_error "$AAR_FILE not found in $OLD_SDK_DIR/libs/"
fi

# Step 2: Setup Server
echo ""
echo "Step 2: Setting Up Server"
echo "-------------------------"

cd "$SERVER_DIR"

if [ ! -f "package.json" ]; then
    print_error "package.json not found in $SERVER_DIR"
    exit 1
fi

print_info "Installing server dependencies..."
npm install

if [ $? -eq 0 ]; then
    print_status "Server dependencies installed"
else
    print_error "Failed to install server dependencies"
    exit 1
fi

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    print_info "Creating .env file..."
    cat > .env << EOF
PORT=3002
DB_HOST=localhost
DB_PORT=5432
DB_NAME=abis
DB_USER=postgres
DB_PASSWORD=tech123
EOF
    print_status "Created .env file"
else
    print_info ".env file already exists"
fi

# Step 3: Android App Setup
echo ""
echo "Step 3: Android App Setup"
echo "-------------------------"

cd "$ANDROID_APP_DIR"

if [ -f "gradlew" ]; then
    chmod +x gradlew
    print_status "Made gradlew executable"
fi

print_info "Android app is ready to build"
print_info "You can build it with: ./gradlew assembleDebug"

# Step 4: Summary
echo ""
echo "========================================="
echo "Setup Complete!"
echo "========================================="
echo ""
print_status "SDK libraries copied to Android app"
print_status "Server dependencies installed"
print_status "Configuration files created"
echo ""
echo "Next Steps:"
echo "-----------"
echo "1. Build Android app:"
echo "   cd $ANDROID_APP_DIR"
echo "   ./gradlew assembleDebug"
echo ""
echo "2. Start server:"
echo "   cd $SERVER_DIR"
echo "   npm start"
echo ""
echo "3. Access web dashboard:"
echo "   http://localhost:3002"
echo ""
echo "4. Install APK on tablets:"
echo "   APK location: $ANDROID_APP_DIR/app/build/outputs/apk/debug/app-debug.apk"
echo ""
print_info "See SETUP-INSTRUCTIONS.md for detailed setup guide"
print_info "See README.md for complete documentation"
echo ""
