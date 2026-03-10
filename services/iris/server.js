const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const util = require('util');
const path = require('path');
const fs = require('fs');

const execPromise = util.promisify(exec);
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Configuration - device IP can be passed as query parameter
const DEVICE_IP = process.env.DEVICE_IP || null;
const IRIS_PACKAGE = 'com.iritech.iddk.demo';
const IRIS_ACTIVITY = 'main.java.com.iritech.iddk.demo.IriShieldDemo';
const SCANS_DIR = path.join(__dirname, 'iris_scans');

// Create scans directory if it doesn't exist
if (!fs.existsSync(SCANS_DIR)) {
  fs.mkdirSync(SCANS_DIR, { recursive: true });
}

// Helper function to execute ADB commands
async function executeADB(command) {
  try {
    const { stdout, stderr } = await execPromise(command);
    return { success: true, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (error) {
    return { success: false, error: error.message, stderr: error.stderr };
  }
}

// API Routes

// Check ADB connection
app.get('/api/devices', async (req, res) => {
  try {
    const result = await executeADB('adb devices');
    const devices = result.stdout
      .split('\n')
      .slice(1)
      .filter(line => line.trim() && line.includes('device'))
      .map(line => {
        const [id, status] = line.trim().split('\t');
        return { id, status };
      });

    res.json({ success: true, devices });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Connect to device wirelessly
app.post('/api/connect', async (req, res) => {
  try {
    const { deviceIp } = req.body;
    const ip = deviceIp || DEVICE_IP;

    const result = await executeADB(`adb connect ${ip}`);

    if (result.success) {
      res.json({
        success: true,
        message: `Connected to ${ip}`,
        output: result.stdout
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error || result.stderr
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Disconnect from device
app.post('/api/disconnect', async (req, res) => {
  try {
    const { deviceIp } = req.body;
    const ip = deviceIp || DEVICE_IP;

    const result = await executeADB(`adb disconnect ${ip}`);
    res.json({
      success: true,
      message: `Disconnected from ${ip}`,
      output: result.stdout
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Check if iris app is installed
app.get('/api/check-app', async (req, res) => {
  try {
    const device = req.query.device || DEVICE_IP;
    const result = await executeADB(`adb -s ${device} shell pm list packages | grep ${IRIS_PACKAGE}`);

    const isInstalled = result.stdout.includes(IRIS_PACKAGE);

    res.json({
      success: true,
      installed: isInstalled,
      package: IRIS_PACKAGE
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get iris app process ID
app.get('/api/app-pid', async (req, res) => {
  try {
    const device = req.query.device || DEVICE_IP;
    const result = await executeADB(`adb -s ${device} shell pidof ${IRIS_PACKAGE}`);

    if (result.success && result.stdout) {
      res.json({
        success: true,
        pid: result.stdout.trim(),
        running: true
      });
    } else {
      res.json({
        success: true,
        pid: null,
        running: false
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start iris scan
app.post('/api/start-scan', async (req, res) => {
  try {
    const device = req.query.device || DEVICE_IP;

    // Start the iris demo app
    const startCmd = `adb -s ${device} shell am start -n ${IRIS_PACKAGE}/${IRIS_ACTIVITY}`;
    const result = await executeADB(startCmd);

    if (result.success) {
      // Wait a moment for the app to start
      setTimeout(async () => {
        const pidResult = await executeADB(`adb -s ${device} shell pidof ${IRIS_PACKAGE}`);
        res.json({
          success: true,
          message: 'Iris scan started',
          pid: pidResult.stdout.trim(),
          output: result.stdout
        });
      }, 1000);
    } else {
      res.status(500).json({
        success: false,
        error: result.error || result.stderr
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Stop iris app
app.post('/api/stop-scan', async (req, res) => {
  try {
    const device = req.query.device || DEVICE_IP;

    const result = await executeADB(`adb -s ${device} shell am force-stop ${IRIS_PACKAGE}`);

    res.json({
      success: true,
      message: 'Iris app stopped',
      output: result.stdout
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// List files in device storage (common iris scan locations)
app.get('/api/device-files', async (req, res) => {
  try {
    const device = req.query.device || DEVICE_IP;
    const searchPaths = [
      '/sdcard/',
      '/sdcard/DCIM/',
      '/sdcard/Pictures/',
      '/sdcard/Download/',
      '/sdcard/IriTech/',
      '/sdcard/iris/',
      '/storage/emulated/0/',
      '/storage/emulated/0/DCIM/',
      '/storage/emulated/0/Pictures/',
      '/storage/emulated/0/Download/'
    ];

    const files = [];

    for (const searchPath of searchPaths) {
      const result = await executeADB(`adb -s ${device} shell ls ${searchPath}`);
      if (result.success && result.stdout && !result.stdout.includes('No such file')) {
        const fileList = result.stdout.split('\n').filter(f => f.trim());
        fileList.forEach(file => {
          if (file && !file.includes('Permission denied')) {
            files.push({
              path: searchPath,
              name: file.trim(),
              fullPath: `${searchPath}${file.trim()}`
            });
          }
        });
      }
    }

    res.json({ success: true, files });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Pull file from device
app.post('/api/pull-file', async (req, res) => {
  try {
    const device = req.query.device || DEVICE_IP;
    const { remotePath, fileName } = req.body;

    if (!remotePath || !fileName) {
      return res.status(400).json({
        success: false,
        error: 'remotePath and fileName are required'
      });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const localFileName = `iris_${timestamp}_${fileName}`;
    const localPath = path.join(SCANS_DIR, localFileName);

    const result = await executeADB(`adb -s ${device} pull "${remotePath}" "${localPath}"`);

    if (result.success) {
      res.json({
        success: true,
        message: 'File pulled successfully',
        localPath: localPath,
        fileName: localFileName,
        output: result.stdout
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error || result.stderr
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get saved scans
app.get('/api/saved-scans', async (req, res) => {
  try {
    const files = fs.readdirSync(SCANS_DIR);
    const scans = files.map(file => {
      const filePath = path.join(SCANS_DIR, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        path: filePath,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime
      };
    });

    scans.sort((a, b) => b.created - a.created);

    res.json({ success: true, scans });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get scan image as base64
app.get('/api/scan-base64/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(SCANS_DIR, filename);

    if (fs.existsSync(filePath)) {
      const imageBuffer = fs.readFileSync(filePath);
      const base64Image = imageBuffer.toString('base64');
      const ext = path.extname(filename).toLowerCase();
      let mimeType = 'image/jpeg';

      if (ext === '.png') mimeType = 'image/png';
      else if (ext === '.jpg' || ext === '.jpeg') mimeType = 'image/jpeg';
      else if (ext === '.bmp') mimeType = 'image/bmp';

      res.json({
        success: true,
        base64: `data:${mimeType};base64,${base64Image}`,
        filename: filename
      });
    } else {
      res.status(404).json({ success: false, error: 'File not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Download saved scan
app.get('/api/download/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(SCANS_DIR, filename);

    if (fs.existsSync(filePath)) {
      res.download(filePath);
    } else {
      res.status(404).json({ success: false, error: 'File not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete saved scan
app.delete('/api/delete/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(SCANS_DIR, filename);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      res.json({ success: true, message: 'File deleted successfully' });
    } else {
      res.status(404).json({ success: false, error: 'File not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get device info
app.get('/api/device-info', async (req, res) => {
  try {
    const device = req.query.device || DEVICE_IP;

    const modelResult = await executeADB(`adb -s ${device} shell getprop ro.product.model`);
    const manufacturerResult = await executeADB(`adb -s ${device} shell getprop ro.product.manufacturer`);
    const androidResult = await executeADB(`adb -s ${device} shell getprop ro.build.version.release`);

    res.json({
      success: true,
      info: {
        model: modelResult.stdout,
        manufacturer: manufacturerResult.stdout,
        androidVersion: androidResult.stdout
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Iris Scanner Service running on http://localhost:${PORT}`);
  console.log(`Iris scans will be saved to: ${SCANS_DIR}`);
});
