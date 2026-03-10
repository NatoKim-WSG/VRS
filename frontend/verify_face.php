<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

/**
 * QUICK HEALTH CHECK
 * curl http://<server>:9001/verify_face.php?health=1
 */
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['health'])) {
  echo json_encode(['ok' => true, 'service' => 'verify_face', 'ts' => time()]);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['success'=>false,'message'=>'Method not allowed']);
  exit;
}

$raw = file_get_contents('php://input');
$input = json_decode($raw, true);
if (!$input || empty($input['faceImage'])) {
  http_response_code(400);
  echo json_encode(['success'=>false,'message'=>'Missing face image']);
  exit;
}

$threshold = isset($input['threshold']) ? floatval($input['threshold']) : 15.0;
$face = $input['faceImage'];

/* ABIS endpoint (env override supported) */
$abisBase = getenv('ABIS_BASE') ?: 'http://localhost:8080/T5CloudService/1.0';
$abisUrl  = rtrim($abisBase, '/').'/processRequest';

$payload = [
  'tid' => 'Identification_'.time(),
  'request_type' => 'Identification',
  'response' => true,
  'faceThreshold' => 6.0,
  'fingerThreshold' => 0.2,
  'irisThreshold' => 0.2,
  'maxResults' => 10.0,
  'face_data' => [ [ 'pos' => 'F', 'data' => $face ] ],
];

$ch = curl_init($abisUrl);
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
  CURLOPT_POSTFIELDS => json_encode($payload),
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 25,
]);
$resp = curl_exec($ch);
$http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$err  = curl_error($ch);
curl_close($ch);

if ($resp === false || $http >= 400) {
  http_response_code(502);
  echo json_encode([
    'success'=>false,
    'message'=>'ABIS request failed',
    'detail'=>$err ?: ("HTTP ".$http)
  ]);
  exit;
}

/* ABIS sometimes returns JSON with "response" as a stringified JSON */
$data = json_decode($resp, true);
if (!is_array($data)) { $data = ['response' => $resp]; }
$responseField = $data['response'] ?? null;
if (is_string($responseField)) {
  $maybe = json_decode($responseField, true);
  if (json_last_error() === JSON_ERROR_NONE) { $responseField = $maybe; }
}

$faceScores = null;
if (is_array($responseField)) {
  if (isset($responseField['face']['FACE_OMNI_MATCH'])) {
    $faceScores = $responseField['face']['FACE_OMNI_MATCH'];
  } elseif (isset($responseField['scores']['fused_scores'])) {
    $faceScores = $responseField['scores']['fused_scores'];
  }
}

if (!$faceScores || !is_array($faceScores) || count($faceScores) === 0) {
  echo json_encode(['success'=>false,'message'=>'No face matches']);
  exit;
}

/* lowest score = best match */
$bestEncounter = null; $bestScore = INF;
foreach ($faceScores as $encounterId => $score) {
  $s = floatval($score);
  if ($s < $bestScore) { $bestScore = $s; $bestEncounter = $encounterId; }
}

if (!is_finite($bestScore)) {
  echo json_encode(['success'=>false,'message'=>'No valid scores']);
  exit;
}

if ($bestScore > $threshold) {
  echo json_encode([
    'success'=>false,
    'message'=>'Best score above threshold',
    'score'=>round($bestScore,2),
    'encounterId'=>$bestEncounter
  ]);
  exit;
}

/* success payload */
echo json_encode([
  'success'=>true,
  'encounterId'=>$bestEncounter,
  'personId'=>null,
  'score'=>number_format($bestScore, 2)
]);
