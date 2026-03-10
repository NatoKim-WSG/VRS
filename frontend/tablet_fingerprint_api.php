<?php
/**
 * Tablet Fingerprint Capture API
 * Interfaces with Android fingerprint capture app via ADB
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$action = $_GET['action'] ?? '';
$device = $_GET['device'] ?? '100.92.223.80:5555';

// Response helper
function sendResponse($success, $data = [], $message = '') {
    echo json_encode([
        'success' => $success,
        'data' => $data,
        'message' => $message
    ]);
    exit();
}

// Execute ADB command
function execAdb($device, $command) {
    $fullCommand = "adb -s " . escapeshellarg($device) . " " . $command . " 2>&1";
    exec($fullCommand, $output, $returnCode);
    return [
        'output' => implode("\n", $output),
        'returnCode' => $returnCode
    ];
}

// Check if device is connected
if ($action === 'check-device') {
    $result = execAdb($device, 'shell echo "connected"');
    if ($result['returnCode'] === 0 && strpos($result['output'], 'connected') !== false) {
        sendResponse(true, ['device' => $device], 'Device connected');
    } else {
        sendResponse(false, [], 'Device not connected');
    }
}

// Start fingerprint capture app
if ($action === 'start-app') {
    $result = execAdb($device, 'shell am start -n com.example.fpcapture/.MainActivity');
    if ($result['returnCode'] === 0) {
        sendResponse(true, [], 'Fingerprint app started');
    } else {
        sendResponse(false, [], 'Failed to start app: ' . $result['output']);
    }
}

// List available fingerprint captures (4-4-2 format)
if ($action === 'list-captures') {
    $basePath = '/sdcard/Android/data/com.example.fpcapture/files/Segments';
    $limit = isset($_GET['limit']) ? (int) $_GET['limit'] : 200;
    $limit = max(10, min($limit, 500));

    $command = "shell 'ls -t $basePath/*.png 2>/dev/null";
    if ($limit > 0) {
        $command .= " | head -$limit";
    }
    $command .= "'";

    $result = execAdb($device, $command);

    $files = [];
    if ($result['returnCode'] === 0 && !empty(trim($result['output']))) {
        $files = array_filter(explode("\n", trim($result['output'])));
    }

    if (empty($files)) {
        sendResponse(false, [], 'No fingerprint files found on device. Please capture fingerprints on the tablet first.');
    }

    // Group files by timestamp and type (4-4-2 capture format)
    // Left 4 fingers, Right 4 fingers, Both thumbs (2) = separate timestamps
    $leftSets = [];  // 4 left fingers
    $rightSets = []; // 4 right fingers
    $thumbSets = []; // 2 thumbs

    foreach ($files as $file) {
        if (preg_match('/fp_([LR])_(thumb|index|middle|ring|pinky)_(\d+)\.png/', basename($file), $matches)) {
            $hand = $matches[1];
            $finger = $matches[2];
            $timestamp = $matches[3];

            $fileData = [
                'path' => $file,
                'hand' => $hand,
                'finger' => $finger,
                'timestamp' => $timestamp
            ];

            if ($finger === 'thumb') {
                if (!isset($thumbSets[$timestamp])) {
                    $thumbSets[$timestamp] = [];
                }
                $thumbSets[$timestamp][] = $fileData;
            } elseif ($hand === 'L') {
                if (!isset($leftSets[$timestamp])) {
                    $leftSets[$timestamp] = [];
                }
                $leftSets[$timestamp][] = $fileData;
            } elseif ($hand === 'R') {
                if (!isset($rightSets[$timestamp])) {
                    $rightSets[$timestamp] = [];
                }
                $rightSets[$timestamp][] = $fileData;
            }
        }
    }

    // Sort by timestamp descending
    krsort($leftSets);
    krsort($rightSets);
    krsort($thumbSets);

    // Find most recent complete set (4 left + 4 right + 2 thumbs)
    $latestLeft = null;
    $latestRight = null;
    $latestThumbs = null;

    foreach ($leftSets as $ts => $set) {
        if (count($set) >= 4) {
            $latestLeft = ['timestamp' => $ts, 'files' => $set];
            break;
        }
    }

    foreach ($rightSets as $ts => $set) {
        if (count($set) >= 4) {
            $latestRight = ['timestamp' => $ts, 'files' => $set];
            break;
        }
    }

    foreach ($thumbSets as $ts => $set) {
        if (count($set) >= 2) {
            $latestThumbs = ['timestamp' => $ts, 'files' => $set];
            break;
        }
    }

    // Always return progress info
    $progressInfo = [
        'left' => $latestLeft,
        'right' => $latestRight,
        'thumbs' => $latestThumbs
    ];

    if (!$latestLeft || !$latestRight || !$latestThumbs) {
        sendResponse(false, $progressInfo, 'Incomplete 4-4-2 capture. Please complete: ' .
            (!$latestLeft ? 'Left 4 fingers, ' : '') .
            (!$latestRight ? 'Right 4 fingers, ' : '') .
            (!$latestThumbs ? 'Both thumbs' : '')
        );
    }

    // Combine all timestamps for the complete set
    $combinedFiles = array_merge($latestLeft['files'], $latestRight['files'], $latestThumbs['files']);

    sendResponse(true, [
        'latest' => [
            'timestamps' => [
                'left' => $latestLeft['timestamp'],
                'right' => $latestRight['timestamp'],
                'thumbs' => $latestThumbs['timestamp']
            ],
            'files' => $combinedFiles,
            'count' => count($combinedFiles)
        ]
    ], 'Found complete 4-4-2 capture (10 fingers)');
}

// Pull and convert fingerprints to base64 (4-4-2 format)
if ($action === 'pull-fingerprints') {
    // Accept multiple timestamps for 4-4-2 capture
    $leftTs = $_GET['left_timestamp'] ?? null;
    $rightTs = $_GET['right_timestamp'] ?? null;
    $thumbsTs = $_GET['thumbs_timestamp'] ?? null;

    // Legacy support: single timestamp
    if (!$leftTs && !$rightTs && !$thumbsTs) {
        $singleTs = $_GET['timestamp'] ?? null;
        if ($singleTs) {
            $leftTs = $rightTs = $thumbsTs = $singleTs;
        }
    }

    if (!$leftTs || !$rightTs || !$thumbsTs) {
        sendResponse(false, [], 'Timestamps required: left_timestamp, right_timestamp, thumbs_timestamp');
    }

    $basePath = '/sdcard/Android/data/com.example.fpcapture/files/Segments';
    $tempDir = '/tmp/fingerprints_' . time();

    // Create temp directory
    if (!file_exists($tempDir)) {
        mkdir($tempDir, 0755, true);
    }

    // Finger mapping: hand_finger => timestamp to use
    $fingerTimestampMap = [
        'R_thumb' => $thumbsTs,
        'R_index' => $rightTs,
        'R_middle' => $rightTs,
        'R_ring' => $rightTs,
        'R_pinky' => $rightTs,
        'L_thumb' => $thumbsTs,
        'L_index' => $leftTs,
        'L_middle' => $leftTs,
        'L_ring' => $leftTs,
        'L_pinky' => $leftTs
    ];

    $fingerprints = [];

    foreach ($fingerTimestampMap as $fingerKey => $timestamp) {
        list($hand, $finger) = explode('_', $fingerKey);
        $remoteFile = "$basePath/fp_{$hand}_{$finger}_{$timestamp}.png";
        $localFile = "$tempDir/{$fingerKey}.png";

        // Pull file from device
        $result = execAdb($device, "pull $remoteFile $localFile");

        if ($result['returnCode'] === 0 && file_exists($localFile)) {
            // Convert to base64
            $imageData = file_get_contents($localFile);
            $base64 = base64_encode($imageData);

            $fingerprints[] = [
                'hand' => $hand,
                'finger' => $finger,
                'base64' => $base64,
                'size' => filesize($localFile),
                'timestamp' => $timestamp
            ];

            // Clean up local file
            unlink($localFile);
        } else {
            // Log missing file
            error_log("Failed to pull: $remoteFile");
        }
    }

    // Clean up temp directory
    if (is_dir($tempDir)) {
        rmdir($tempDir);
    }

    if (count($fingerprints) === 10) {
        sendResponse(true, ['fingerprints' => $fingerprints], 'All 10 fingerprints pulled successfully from 4-4-2 capture');
    } else {
        sendResponse(false, ['fingerprints' => $fingerprints], 'Incomplete set: ' . count($fingerprints) . '/10 fingerprints');
    }
}

// Clear old captures
if ($action === 'clear-old') {
    $basePath = '/sdcard/Android/data/com.example.fpcapture/files/Segments';

    // Keep only the latest 3 sets (30 files = 3 sets of 10 fingers)
    $result = execAdb($device, "shell 'cd $basePath && ls -t *.png | tail -n +31 | xargs rm -f 2>/dev/null'");

    sendResponse(true, [], 'Old captures cleared');
}

sendResponse(false, [], 'Invalid action');
?>
