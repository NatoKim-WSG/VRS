<?php
// proxy_enroll_finger.php (tolerant multipart + diagnostics)

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

function out($code, $arr) { http_response_code($code); echo json_encode($arr); exit; }

$method = $_SERVER['REQUEST_METHOD'];

// Health and diagnostics
if ($method === 'GET') {
    if (isset($_GET['health'])) {
        out(200, ['ok'=>true,'service'=>'proxy_enroll_finger','ts'=>time()]);
    }
    if (isset($_GET['diag'])) {
        out(200, [
            'ok'=>true,
            'content_type'=>($_SERVER['CONTENT_TYPE'] ?? ''),
            'files_keys'=>array_keys($_FILES),
            'post_keys'=>array_keys($_POST),
            'get_keys'=>array_keys($_GET),
        ]);
    }
    out(200, ['ok'=>true,'service'=>'proxy_enroll_finger','usage'=>'POST form-data: file=<file>, pos=1, encounter_id=... OR POST binary (application/octet-stream) OR JSON with fileBase64']);
}

// Parameters
$posRaw = $_POST['pos'] ?? $_GET['pos'] ?? '1';
$posList = array_values(array_filter(array_map('trim', preg_split('/[,\s]+/', (string)$posRaw))));
if (!$posList) { $posList = ['1']; }
$encounterId  = $_POST['encounter_id'] ?? $_GET['encounter_id'] ?? null;
$tid          = $_POST['tid'] ?? $_GET['tid'] ?? ('Enroll_'.time());
$rolled       = (($_POST['rolled'] ?? $_GET['rolled'] ?? 'false') === 'true');
$tenantCode   = $_POST['tenant'] ?? $_GET['tenant'] ?? null;
// ABIS base (query/body/env)
$abisBase     = $_GET['abis_base'] ?? $_POST['abis_base'] ?? getenv('ABIS_BASE') ?? 'http://localhost:8080/T5CloudService/1.0';

$base64 = null;
$ctype  = $_SERVER['CONTENT_TYPE'] ?? '';

// 1) multipart/form-data
if (stripos($ctype, 'multipart/form-data') !== false) {
    // accept common field names
    $candidates = ['file','image','finger','upload','file0'];
    $fileKey = null;
    foreach ($candidates as $k) {
        if (isset($_FILES[$k]) && !empty($_FILES[$k]['tmp_name']) && file_exists($_FILES[$k]['tmp_name'])) {
            $fileKey = $k; break;
        }
    }
    // also support array-style file[field][]
    if ($fileKey === null) {
        foreach ($_FILES as $k => $info) {
            if (is_array($info) && isset($info['tmp_name'])) {
                // normalize PHP's array upload format
                if (is_array($info['tmp_name']) && !empty($info['tmp_name'][0]) && file_exists($info['tmp_name'][0])) {
                    $tmp = $info['tmp_name'][0];
                    $bytes = file_get_contents($tmp);
                    if ($bytes !== false && strlen($bytes)) { $base64 = base64_encode($bytes); break; }
                }
            }
        }
    }
    if ($fileKey !== null && $base64 === null) {
        $tmp = $_FILES[$fileKey]['tmp_name'];
        $bytes = @file_get_contents($tmp);
        if ($bytes === false || $bytes === '') {
            out(400, ['success'=>false,'message'=>'Uploaded file is empty','file_key'=>$fileKey,'content_type'=>$ctype]);
        }
        $base64 = base64_encode($bytes);
    }
}
// 2) binary
elseif (stripos($ctype, 'application/octet-stream') !== false) {
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') out(400, ['success'=>false,'message'=>'Binary body is empty']);
    $base64 = base64_encode($raw);
}
// 3) JSON
elseif (stripos($ctype, 'application/json') !== false) {
    $raw = file_get_contents('php://input');
    $j = json_decode($raw, true);
    if (!is_array($j)) out(400, ['success'=>false,'message'=>'Invalid JSON body']);
    $pos         = $j['pos'] ?? $pos;
    $encounterId = $j['encounter_id'] ?? $encounterId;
    $tid         = $j['tid'] ?? $tid;
    $rolled      = isset($j['rolled']) ? (bool)$j['rolled'] : $rolled;
    $b64 = $j['fileBase64'] ?? $j['data'] ?? $j['image'] ?? null;
    if (!$b64) out(400, ['success'=>false,'message'=>'JSON must include "fileBase64" (or "data"/"image")']);
    if (strpos($b64, 'base64,') !== false) $b64 = substr($b64, strpos($b64, 'base64,') + 7);
    $base64 = $b64;
}
// Unsupported
else {
    out(400, ['success'=>false,'message'=>'Unsupported Content-Type','content_type'=>$ctype]);
}

if (!$base64) {
    // Extra diagnostics when multipart didn’t populate
    out(400, [
        'success'=>false,
        'message'=>'No uploaded file field found (expected key "file")',
        'content_type'=>$ctype,
        'files_keys'=>array_keys($_FILES),
        'post_keys'=>array_keys($_POST)
    ]);
}

if (!$encounterId) $encounterId = sprintf('%s_FINGER', date('YmdHis'));

// ABIS payload
$scanKey = $rolled ? 'live_scan_rolled' : 'live_scan_plain';
$entries = [];
foreach ($posList as $p) {
    $entries[] = ['pos' => (string)$p, 'data' => $base64];
}

$payload = [
    'tid'             => $tid,
    'encounter_id'    => $encounterId,
    'request_type'    => 'Enroll',
    'response'        => true,
    'faceThreshold'   => 6.0,
    'fingerThreshold' => 0.2,
    'irisThreshold'   => 0.2,
    'maxResults'      => 10.0,
    'finger_data'     => [ $scanKey => $entries ],
];
if ($tenantCode) $payload['tenantCode'] = $tenantCode;

$abisUrl = rtrim($abisBase, '/') . '/processRequest';

// Forward to ABIS
$ch = curl_init($abisUrl);
curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
    CURLOPT_POSTFIELDS     => json_encode($payload),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_TIMEOUT        => 60,
]);
$resp = curl_exec($ch);
$http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$err  = curl_error($ch);
curl_close($ch);

if ($resp === false || $http >= 400) {
    out(502, [
        'success'=>false,
        'message'=>'ABIS request failed',
        'http'=>$http,
        'curl'=>$err,
        'abis_url'=>$abisUrl
    ]);
}

$decoded = json_decode($resp, true);
if (json_last_error() === JSON_ERROR_NONE) {
    out(200, ['success'=>true, 'abis'=>$decoded]);
} else {
    out(200, ['success'=>true, 'raw'=>$resp]);
}
