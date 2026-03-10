<?php
// Proxy for LiveScanner.Web service to bypass Chrome Private Network Access

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$livescannerUrl = 'https://localhost:5001';

// Determine the target endpoint
$endpoint = $_GET['endpoint'] ?? '/send';

// Build full URL
$targetUrl = $livescannerUrl . $endpoint;

// Initialize cURL
$ch = curl_init($targetUrl);

// Set options
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); // For self-signed certs
curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);

// Forward method
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    curl_setopt($ch, CURLOPT_POST, true);
    $postData = file_get_contents('php://input');
    curl_setopt($ch, CURLOPT_POSTFIELDS, $postData);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Content-Length: ' . strlen($postData)
    ]);
}

// Execute
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);

if (curl_errno($ch)) {
    http_response_code(502);
    echo json_encode(['error' => 'Failed to connect to LiveScanner: ' . curl_error($ch)]);
    curl_close($ch);
    exit;
}

curl_close($ch);

// Forward response
http_response_code($httpCode);
if ($contentType) {
    header('Content-Type: ' . $contentType);
}

echo $response;
?>
