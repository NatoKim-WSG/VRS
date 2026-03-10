# Quick Setup Instructions

## 1. Copy SDK Libraries

Before building the Android app, you need to copy the IriTech SDK libraries:

```bash
# Copy JAR file
cp "/opt/Tech5/T5-ABIS/ekemp tab sdk, iris,fingerprint etc/code/libs/Iddk2000-android-v3.6.1.jar" \
   /opt/Tech5/T5-ABIS/iris-multi-device/android-app/app/libs/

# Copy AAR file
cp "/opt/Tech5/T5-ABIS/ekemp tab sdk, iris,fingerprint etc/code/libs/Hub.aar" \
   /opt/Tech5/T5-ABIS/iris-multi-device/android-app/app/libs/
```

## 2. Build Android App

### Option A: Using Android Studio
1. Open Android Studio
2. Open project: `/opt/Tech5/T5-ABIS/iris-multi-device/android-app`
3. Let Gradle sync
4. Build > Build Bundle(s) / APK(s) > Build APK(s)
5. APK location: `app/build/outputs/apk/debug/app-debug.apk`

### Option B: Using Command Line
```bash
cd /opt/Tech5/T5-ABIS/iris-multi-device/android-app

# Make gradlew executable (if needed)
chmod +x gradlew

# Build
./gradlew assembleDebug
```

## 3. Install Server Dependencies

```bash
cd /opt/Tech5/T5-ABIS/iris-multi-device/server
npm install
```

## 4. Start the Server

```bash
cd /opt/Tech5/T5-ABIS/iris-multi-device/server
npm start
```

Server will be available at: `http://localhost:3002`

## 5. Install App on Tablets

### Method 1: Via ADB
```bash
# Connect tablet via USB or ADB over network
adb connect TABLET_IP:5555

# Install APK
adb install /opt/Tech5/T5-ABIS/iris-multi-device/android-app/app/build/outputs/apk/debug/app-debug.apk
```

### Method 2: Manual Installation
1. Copy APK file to tablet (via USB, email, or network share)
2. On tablet: Settings > Security > Enable "Install from Unknown Sources"
3. Use a file manager to locate and tap the APK file
4. Tap "Install"

## 6. Configure Each Tablet

1. Connect USB iris scanner to tablet
2. Open "Tech5 Iris Client" app
3. Enter:
   - **Server URL**: `http://YOUR_SERVER_IP:3002` (e.g., `http://192.168.1.100:3002`)
   - **Device ID**: Unique ID for this tablet (e.g., `TABLET-001`, `TABLET-002`, etc.)
4. Tap "Connect to Server"
5. Status should show "Connected to Server" in green

## 7. Test the System

### From Web Dashboard:
1. Open browser: `http://YOUR_SERVER_IP:3002`
2. You should see connected devices
3. Enter an Encounter ID (e.g., `TEST001`)
4. Click "Scan (Auto-assign)"
5. First available tablet will start scanning

### From Tablet:
1. Ensure tablet is connected to server
2. Tap "Start Iris Scan" button
3. Position eye in front of iris scanner
4. Wait for capture to complete
5. Result will be uploaded to server automatically

## Verification Checklist

- [ ] SDK libraries copied to `android-app/app/libs/`
- [ ] Android app builds without errors
- [ ] Server starts and shows "Running on: http://localhost:3002"
- [ ] Web dashboard loads at server URL
- [ ] Tablet app installs successfully
- [ ] Iris scanner detected by tablet (USB connection)
- [ ] Tablet connects to server (shows green "Connected" status)
- [ ] Tablet appears in web dashboard device list
- [ ] Scan can be triggered from web dashboard
- [ ] Scan result appears in database

## Common Issues

### "SDK libraries not found" during build
- Ensure you copied both JAR and AAR files to `app/libs/` directory
- Check file names match exactly

### Server won't start
- Run `npm install` first
- Check PostgreSQL is running
- Verify port 3002 is not already in use

### Tablet can't connect to server
- Ensure tablet and server are on same network
- Use server's IP address, not "localhost"
- Check firewall allows port 3002
- Try accessing `http://SERVER_IP:3002` from tablet's browser first

### Iris scanner not detected
- Check USB cable is firmly connected
- Ensure USB OTG is supported/enabled on tablet
- Try unplugging and reconnecting scanner
- Check Android USB permissions

## Network Configuration

### Find Server IP Address:
```bash
# On Linux
hostname -I | awk '{print $1}'

# Or
ip addr show | grep "inet " | grep -v 127.0.0.1
```

### Make Server Accessible from Network:
The server binds to all interfaces by default (0.0.0.0), so it should be accessible from the network.

If using a firewall, allow port 3002:
```bash
# UFW (Ubuntu)
sudo ufw allow 3002/tcp

# Firewalld (CentOS/RHEL)
sudo firewall-cmd --add-port=3002/tcp --permanent
sudo firewall-cmd --reload
```

## Production Deployment

For production use:

1. **Use PM2 to run server**:
```bash
npm install -g pm2
cd /opt/Tech5/T5-ABIS/iris-multi-device/server
pm2 start server-multi-device.js --name iris-multi-device
pm2 save
pm2 startup  # Follow instructions to enable on boot
```

2. **Use environment variables**:
Create `/opt/Tech5/T5-ABIS/iris-multi-device/server/.env`:
```env
PORT=3002
DB_HOST=localhost
DB_PORT=5432
DB_NAME=abis
DB_USER=postgres
DB_PASSWORD=tech123
```

3. **Build release APK** (signed):
```bash
cd /opt/Tech5/T5-ABIS/iris-multi-device/android-app
./gradlew assembleRelease
# Configure signing in build.gradle first
```

4. **Use HTTPS** (optional but recommended):
- Set up reverse proxy with Nginx
- Use Let's Encrypt SSL certificate
- Update tablet apps with HTTPS URL

---

Need help? Check the main README.md for detailed documentation.
