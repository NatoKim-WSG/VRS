// API Base URL
const API_BASE = 'http://localhost:3000/api';

// DOM Elements
const deviceIpInput = document.getElementById('deviceIp');
const btnConnect = document.getElementById('btnConnect');
const btnDisconnect = document.getElementById('btnDisconnect');
const btnCheckDevices = document.getElementById('btnCheckDevices');
const btnStartScan = document.getElementById('btnStartScan');
const btnStopScan = document.getElementById('btnStopScan');
const btnCheckApp = document.getElementById('btnCheckApp');
const btnListFiles = document.getElementById('btnListFiles');
const btnRefreshScans = document.getElementById('btnRefreshScans');
const btnClearLog = document.getElementById('btnClearLog');

const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const deviceInfo = document.getElementById('deviceInfo');
const scanStatus = document.getElementById('scanStatus');
const deviceFiles = document.getElementById('deviceFiles');
const savedScans = document.getElementById('savedScans');
const logContainer = document.getElementById('logContainer');

// State
let isConnected = false;
let currentDevice = '192.168.0.60:5555';
let scanInterval = null;

// Logging
function log(message, type = 'info') {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    logEntry.innerHTML = `
        <span class="log-time">[${timestamp}]</span>
        <span class="log-message">${message}</span>
    `;
    logContainer.insertBefore(logEntry, logContainer.firstChild);

    // Keep only last 100 entries
    while (logContainer.children.length > 100) {
        logContainer.removeChild(logContainer.lastChild);
    }
}

// Show info box
function showInfo(element, message, type = 'info') {
    element.className = `info-box show ${type}`;
    element.textContent = message;
}

// Hide info box
function hideInfo(element) {
    element.className = 'info-box';
}

// Update connection status
function updateConnectionStatus(connected) {
    isConnected = connected;
    if (connected) {
        statusIndicator.classList.add('connected');
        statusText.textContent = 'Connected';
    } else {
        statusIndicator.classList.remove('connected');
        statusText.textContent = 'Disconnected';
    }
}

// API Calls
async function connectDevice() {
    const deviceIp = deviceIpInput.value.trim();
    if (!deviceIp) {
        showInfo(deviceInfo, 'Please enter a device IP address', 'error');
        log('Connection failed: No IP address provided', 'error');
        return;
    }

    try {
        btnConnect.disabled = true;
        btnConnect.innerHTML = 'Connecting... <span class="loading"></span>';
        log(`Attempting to connect to ${deviceIp}...`, 'info');

        const response = await fetch(`${API_BASE}/connect`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deviceIp })
        });

        const data = await response.json();

        if (data.success) {
            currentDevice = deviceIp;
            updateConnectionStatus(true);
            showInfo(deviceInfo, `Connected to ${deviceIp}`, 'success');
            log(`Successfully connected to ${deviceIp}`, 'success');

            // Get device info
            await getDeviceInfo();
        } else {
            showInfo(deviceInfo, `Connection failed: ${data.error}`, 'error');
            log(`Connection failed: ${data.error}`, 'error');
        }
    } catch (error) {
        showInfo(deviceInfo, `Error: ${error.message}`, 'error');
        log(`Connection error: ${error.message}`, 'error');
    } finally {
        btnConnect.disabled = false;
        btnConnect.textContent = 'Connect Device';
    }
}

async function disconnectDevice() {
    const deviceIp = deviceIpInput.value.trim();

    try {
        btnDisconnect.disabled = true;
        log(`Disconnecting from ${deviceIp}...`, 'info');

        const response = await fetch(`${API_BASE}/disconnect`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deviceIp })
        });

        const data = await response.json();

        updateConnectionStatus(false);
        showInfo(deviceInfo, `Disconnected from ${deviceIp}`, 'warning');
        log(`Disconnected from ${deviceIp}`, 'warning');
    } catch (error) {
        showInfo(deviceInfo, `Error: ${error.message}`, 'error');
        log(`Disconnect error: ${error.message}`, 'error');
    } finally {
        btnDisconnect.disabled = false;
    }
}

async function checkDevices() {
    try {
        log('Checking connected devices...', 'info');

        const response = await fetch(`${API_BASE}/devices`);
        const data = await response.json();

        if (data.success && data.devices.length > 0) {
            const deviceList = data.devices.map(d => `${d.id} (${d.status})`).join(', ');
            showInfo(deviceInfo, `Devices found: ${deviceList}`, 'success');
            log(`Devices found: ${deviceList}`, 'success');
        } else {
            showInfo(deviceInfo, 'No devices connected', 'warning');
            log('No devices found', 'warning');
        }
    } catch (error) {
        showInfo(deviceInfo, `Error: ${error.message}`, 'error');
        log(`Error checking devices: ${error.message}`, 'error');
    }
}

async function getDeviceInfo() {
    try {
        const response = await fetch(`${API_BASE}/device-info?device=${currentDevice}`);
        const data = await response.json();

        if (data.success) {
            const info = data.info;
            const infoText = `Device: ${info.manufacturer} ${info.model} (Android ${info.androidVersion})`;
            log(infoText, 'info');
        }
    } catch (error) {
        log(`Error getting device info: ${error.message}`, 'error');
    }
}

async function checkApp() {
    try {
        log('Checking iris app status...', 'info');

        const [appResponse, pidResponse] = await Promise.all([
            fetch(`${API_BASE}/check-app?device=${currentDevice}`),
            fetch(`${API_BASE}/app-pid?device=${currentDevice}`)
        ]);

        const appData = await appResponse.json();
        const pidData = await pidResponse.json();

        if (appData.success && appData.installed) {
            const status = pidData.running
                ? `App installed and running (PID: ${pidData.pid})`
                : 'App installed but not running';
            showInfo(scanStatus, status, pidData.running ? 'success' : 'warning');
            log(status, pidData.running ? 'success' : 'warning');
        } else {
            showInfo(scanStatus, 'Iris app not installed', 'error');
            log('Iris app not found on device', 'error');
        }
    } catch (error) {
        showInfo(scanStatus, `Error: ${error.message}`, 'error');
        log(`Error checking app: ${error.message}`, 'error');
    }
}

async function startScan() {
    try {
        btnStartScan.disabled = true;
        btnStartScan.innerHTML = 'Starting... <span class="loading"></span>';
        log('Starting iris scan...', 'info');

        const response = await fetch(`${API_BASE}/start-scan?device=${currentDevice}`, {
            method: 'POST'
        });

        const data = await response.json();

        if (data.success) {
            showInfo(scanStatus, `Iris scan started (PID: ${data.pid})`, 'success');
            log(`Iris scan started successfully (PID: ${data.pid})`, 'success');

            // Start monitoring for new files
            startFileMonitoring();
        } else {
            showInfo(scanStatus, `Failed to start scan: ${data.error}`, 'error');
            log(`Failed to start scan: ${data.error}`, 'error');
        }
    } catch (error) {
        showInfo(scanStatus, `Error: ${error.message}`, 'error');
        log(`Error starting scan: ${error.message}`, 'error');
    } finally {
        btnStartScan.disabled = false;
        btnStartScan.textContent = 'Start Iris Scan';
    }
}

async function stopScan() {
    try {
        btnStopScan.disabled = true;
        log('Stopping iris scan...', 'info');

        const response = await fetch(`${API_BASE}/stop-scan?device=${currentDevice}`, {
            method: 'POST'
        });

        const data = await response.json();

        if (data.success) {
            showInfo(scanStatus, 'Iris scan stopped', 'warning');
            log('Iris scan stopped', 'warning');
            stopFileMonitoring();
        }
    } catch (error) {
        showInfo(scanStatus, `Error: ${error.message}`, 'error');
        log(`Error stopping scan: ${error.message}`, 'error');
    } finally {
        btnStopScan.disabled = false;
    }
}

function startFileMonitoring() {
    if (scanInterval) return;

    log('Started monitoring for new scan files', 'info');
    scanInterval = setInterval(async () => {
        await listDeviceFiles(true);
    }, 3000);
}

function stopFileMonitoring() {
    if (scanInterval) {
        clearInterval(scanInterval);
        scanInterval = null;
        log('Stopped monitoring for scan files', 'info');
    }
}

async function listDeviceFiles(silent = false) {
    try {
        if (!silent) {
            log('Listing files on device...', 'info');
        }

        const response = await fetch(`${API_BASE}/device-files?device=${currentDevice}`);
        const data = await response.json();

        if (data.success) {
            if (data.files.length > 0) {
                if (!silent) {
                    log(`Found ${data.files.length} files on device`, 'success');
                }
                displayDeviceFiles(data.files);
            } else {
                deviceFiles.innerHTML = '<div class="empty-state">No files found on device</div>';
                if (!silent) {
                    log('No files found on device', 'warning');
                }
            }
        }
    } catch (error) {
        if (!silent) {
            log(`Error listing files: ${error.message}`, 'error');
        }
    }
}

function displayDeviceFiles(files) {
    deviceFiles.innerHTML = '';

    files.forEach(file => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.innerHTML = `
            <div class="file-info">
                <div class="file-name">${file.name}</div>
                <div class="file-path">${file.fullPath}</div>
            </div>
            <button class="btn btn-primary btn-small" onclick="pullFile('${file.fullPath}', '${file.name}')">
                Download to Laptop
            </button>
        `;
        deviceFiles.appendChild(fileItem);
    });
}

async function pullFile(remotePath, fileName) {
    try {
        log(`Pulling file: ${fileName}...`, 'info');

        const response = await fetch(`${API_BASE}/pull-file?device=${currentDevice}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ remotePath, fileName })
        });

        const data = await response.json();

        if (data.success) {
            log(`File saved: ${data.fileName}`, 'success');
            showInfo(scanStatus, `File saved to laptop: ${data.fileName}`, 'success');

            // Refresh saved scans list
            await loadSavedScans();
        } else {
            log(`Failed to pull file: ${data.error}`, 'error');
        }
    } catch (error) {
        log(`Error pulling file: ${error.message}`, 'error');
    }
}

async function loadSavedScans() {
    try {
        const response = await fetch(`${API_BASE}/saved-scans`);
        const data = await response.json();

        if (data.success) {
            displaySavedScans(data.scans);
        }
    } catch (error) {
        log(`Error loading saved scans: ${error.message}`, 'error');
    }
}

function displaySavedScans(scans) {
    if (scans.length === 0) {
        savedScans.innerHTML = '<div class="empty-state">No saved scans yet</div>';
        return;
    }

    savedScans.innerHTML = '';

    scans.forEach(scan => {
        const scanItem = document.createElement('div');
        scanItem.className = 'scan-item';

        const date = new Date(scan.created).toLocaleString();
        const size = (scan.size / 1024).toFixed(2) + ' KB';

        scanItem.innerHTML = `
            <div class="scan-name">${scan.name}</div>
            <div class="scan-details">
                <div>Created: ${date}</div>
                <div>Size: ${size}</div>
            </div>
            <div class="scan-actions">
                <button class="btn btn-info" onclick="downloadScan('${scan.name}')">Download</button>
                <button class="btn btn-danger" onclick="deleteScan('${scan.name}')">Delete</button>
            </div>
        `;
        savedScans.appendChild(scanItem);
    });
}

async function downloadScan(filename) {
    try {
        window.open(`${API_BASE}/download/${filename}`, '_blank');
        log(`Downloading: ${filename}`, 'info');
    } catch (error) {
        log(`Error downloading scan: ${error.message}`, 'error');
    }
}

async function deleteScan(filename) {
    if (!confirm(`Are you sure you want to delete ${filename}?`)) {
        return;
    }

    try {
        log(`Deleting: ${filename}...`, 'info');

        const response = await fetch(`${API_BASE}/delete/${filename}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            log(`Deleted: ${filename}`, 'success');
            await loadSavedScans();
        } else {
            log(`Failed to delete: ${data.error}`, 'error');
        }
    } catch (error) {
        log(`Error deleting scan: ${error.message}`, 'error');
    }
}

function clearLog() {
    logContainer.innerHTML = '';
    log('Log cleared', 'info');
}

// Event Listeners
btnConnect.addEventListener('click', connectDevice);
btnDisconnect.addEventListener('click', disconnectDevice);
btnCheckDevices.addEventListener('click', checkDevices);
btnStartScan.addEventListener('click', startScan);
btnStopScan.addEventListener('click', stopScan);
btnCheckApp.addEventListener('click', checkApp);
btnListFiles.addEventListener('click', () => listDeviceFiles(false));
btnRefreshScans.addEventListener('click', loadSavedScans);
btnClearLog.addEventListener('click', clearLog);

// Initialize
log('Iris Scanner Control Panel initialized', 'success');
log('Ready to connect to device', 'info');
loadSavedScans();

// Auto-refresh saved scans every 10 seconds
setInterval(loadSavedScans, 10000);
