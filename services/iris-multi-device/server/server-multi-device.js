const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// PostgreSQL connection
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'abis',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'tech123',
});

// In-memory device registry
const devices = new Map(); // deviceId -> { status, lastSeen, info, pendingCommand }

// Structure:
// {
//   deviceId: string,
//   status: 'online' | 'offline' | 'scanning' | 'error',
//   lastSeen: Date,
//   info: string,
//   pendingCommand: { command: 'scan', encounterId: string } | null
// }

// ==================== DEVICE MANAGEMENT APIs ====================

// Register a device
app.post('/api/device/register', (req, res) => {
    const { deviceId, status } = req.body;

    if (!deviceId) {
        return res.status(400).json({ success: false, error: 'deviceId required' });
    }

    devices.set(deviceId, {
        deviceId,
        status: status || 'online',
        lastSeen: new Date(),
        info: '',
        pendingCommand: null
    });

    console.log(`[Device] ${deviceId} registered - Status: ${status || 'online'}`);
    res.json({ success: true, message: 'Device registered', deviceId });
});

// Unregister a device
app.post('/api/device/unregister', (req, res) => {
    const { deviceId } = req.body;

    if (devices.has(deviceId)) {
        devices.delete(deviceId);
        console.log(`[Device] ${deviceId} unregistered`);
    }

    res.json({ success: true, message: 'Device unregistered' });
});

// Update device status
app.post('/api/device/status', (req, res) => {
    const { deviceId, status } = req.body;

    if (!deviceId) {
        return res.status(400).json({ success: false, error: 'deviceId required' });
    }

    if (devices.has(deviceId)) {
        const device = devices.get(deviceId);
        device.status = status;
        device.lastSeen = new Date();
        console.log(`[Device] ${deviceId} status updated: ${status}`);
    }

    res.json({ success: true });
});

// Poll for commands (long polling)
app.get('/api/device/poll', (req, res) => {
    const { deviceId } = req.query;

    if (!deviceId || !devices.has(deviceId)) {
        return res.status(400).json({ success: false, error: 'Invalid deviceId' });
    }

    const device = devices.get(deviceId);
    device.lastSeen = new Date();

    if (device.pendingCommand) {
        const command = device.pendingCommand;
        device.pendingCommand = null; // Clear after sending
        return res.json({ success: true, command: command.command, encounterId: command.encounterId });
    }

    // No pending command
    res.json({ success: true });
});

// Receive scan result from device
app.post('/api/device/scan-result', async (req, res) => {
    const { deviceId, encounterId, irisImage, irisTemplate, quality } = req.body;

    console.log(`[Scan Result] Received from ${deviceId} for encounter ${encounterId}, quality: ${quality}`);

    try {
        // Decode base64 data
        const imageBuffer = irisImage ? Buffer.from(irisImage, 'base64') : null;
        const templateBuffer = irisTemplate ? Buffer.from(irisTemplate, 'base64') : null;

        // Store in database
        await pool.query(
            `INSERT INTO biometrics (encounterid, modality, biotype, quality, image, template, created)
             VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
            [encounterId, 'IRIS', 'IRIS', quality, imageBuffer, templateBuffer]
        );

        console.log(`[Database] Biometric data saved for encounter ${encounterId}`);

        // Update device status
        if (devices.has(deviceId)) {
            const device = devices.get(deviceId);
            device.status = 'online';
        }

        res.json({ success: true, message: 'Scan result saved' });
    } catch (error) {
        console.error('[Database Error]', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ==================== WEB UI / ADMIN APIs ====================

// Get all registered devices
app.get('/api/admin/devices', (req, res) => {
    const deviceList = Array.from(devices.values()).map(device => ({
        ...device,
        lastSeen: device.lastSeen.toISOString()
    }));

    res.json({ success: true, devices: deviceList });
});

// Request a specific device to scan
app.post('/api/admin/request-scan', (req, res) => {
    const { deviceId, encounterId } = req.body;

    if (!deviceId || !encounterId) {
        return res.status(400).json({ success: false, error: 'deviceId and encounterId required' });
    }

    if (!devices.has(deviceId)) {
        return res.status(404).json({ success: false, error: 'Device not found' });
    }

    const device = devices.get(deviceId);

    if (device.status !== 'online') {
        return res.status(400).json({ success: false, error: 'Device not online' });
    }

    // Queue the command
    device.pendingCommand = { command: 'scan', encounterId };
    device.status = 'scanning';

    console.log(`[Admin] Scan requested on ${deviceId} for encounter ${encounterId}`);

    res.json({ success: true, message: 'Scan request queued' });
});

// Broadcast scan request to all online devices (first available)
app.post('/api/admin/broadcast-scan', (req, res) => {
    const { encounterId } = req.body;

    if (!encounterId) {
        return res.status(400).json({ success: false, error: 'encounterId required' });
    }

    // Find first online device
    let assignedDevice = null;
    for (const [deviceId, device] of devices.entries()) {
        if (device.status === 'online') {
            device.pendingCommand = { command: 'scan', encounterId };
            device.status = 'scanning';
            assignedDevice = deviceId;
            break;
        }
    }

    if (assignedDevice) {
        console.log(`[Admin] Broadcast scan assigned to ${assignedDevice} for encounter ${encounterId}`);
        res.json({ success: true, message: 'Scan assigned', deviceId: assignedDevice });
    } else {
        res.status(503).json({ success: false, error: 'No devices available' });
    }
});

// Get recent scans
app.get('/api/admin/recent-scans', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const result = await pool.query(
            `SELECT encounterid, modality, biotype, quality, created
             FROM biometrics
             WHERE modality = 'IRIS'
             ORDER BY created DESC
             LIMIT $1`,
            [limit]
        );

        res.json({ success: true, scans: result.rows });
    } catch (error) {
        console.error('[Database Error]', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get scan by encounter ID
app.get('/api/admin/scan/:encounterId', async (req, res) => {
    try {
        const { encounterId } = req.params;
        const result = await pool.query(
            `SELECT encounterid, modality, biotype, quality, created,
                    encode(image, 'base64') as image_base64,
                    length(template) as template_size
             FROM biometrics
             WHERE encounterid = $1
             ORDER BY created DESC
             LIMIT 1`,
            [encounterId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Scan not found' });
        }

        res.json({ success: true, scan: result.rows[0] });
    } catch (error) {
        console.error('[Database Error]', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ==================== HEALTH CHECK ====================

app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        status: 'running',
        devices: devices.size,
        timestamp: new Date().toISOString()
    });
});

// ==================== CLEANUP ====================

// Remove stale devices (offline for more than 5 minutes)
setInterval(() => {
    const now = new Date();
    const staleThreshold = 5 * 60 * 1000; // 5 minutes

    for (const [deviceId, device] of devices.entries()) {
        const timeSinceLastSeen = now - device.lastSeen;
        if (timeSinceLastSeen > staleThreshold) {
            console.log(`[Cleanup] Removing stale device ${deviceId}`);
            devices.delete(deviceId);
        }
    }
}, 60000); // Check every minute

// ==================== START SERVER ====================

app.listen(PORT, () => {
    console.log(`========================================`);
    console.log(`Multi-Device Iris Server`);
    console.log(`Running on: http://localhost:${PORT}`);
    console.log(`========================================`);
    console.log(`Database: ${pool.options.database}@${pool.options.host}:${pool.options.port}`);
    console.log(`========================================`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    pool.end();
    process.exit(0);
});
