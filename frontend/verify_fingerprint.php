<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

/**
 * QUICK HEALTH CHECK
 * curl http://<server>:9001/verify_fingerprint.php?health=1
 */
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['health'])) {
  echo json_encode(['ok' => true, 'service' => 'verify_fingerprint', 'ts' => time()]);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['success'=>false,'message'=>'Method not allowed']);
  exit;
}

$raw = file_get_contents('php://input');
$input = json_decode($raw, true);
if (!$input || empty($input['fingerprints']) || !is_array($input['fingerprints'])) {
  http_response_code(400);
  echo json_encode(['success'=>false,'message'=>'Missing fingerprint images']);
  exit;
}

$threshold = isset($input['threshold']) ? floatval($input['threshold']) : 15000.0;
$fingerprints = $input['fingerprints'];

/* ABIS endpoint (env override supported) */
$abisBase = getenv('ABIS_BASE') ?: 'http://localhost:8080/T5CloudService/1.0';
$abisUrl  = rtrim($abisBase, '/').'/processRequest';

// Build finger_data array from input
// Expected input format: [{"pos": 1, "data": "base64..."}, {"pos": 2, "data": "base64..."}, ...]
$fingerData = [];
foreach ($fingerprints as $fp) {
  if (isset($fp['pos']) && isset($fp['data'])) {
    $fingerData[] = [
      'pos' => intval($fp['pos']),
      'data' => $fp['data']
    ];
  }
}

if (empty($fingerData)) {
  http_response_code(400);
  echo json_encode(['success'=>false,'message'=>'No valid fingerprint data provided']);
  exit;
}

$payload = [
  'tid' => 'FingerIdentification_'.time(),
  'request_type' => 'Identification',
  'response' => true,
  'faceThreshold' => 6.0,
  'fingerThreshold' => 15000.0,
  'irisThreshold' => 0.2,
  'maxResults' => 10.0,
  'finger_data' => [
    'live_scan_plain' => $fingerData
  ],
];

$ch = curl_init($abisUrl);
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
  CURLOPT_POSTFIELDS => json_encode($payload),
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 30,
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

// Debug logging disabled - uncomment if needed for troubleshooting
// $debugLog = '/tmp/abis_fingerprint_response.log';
// file_put_contents($debugLog, date('Y-m-d H:i:s') . " ABIS Response:\n" . json_encode($responseField, JSON_PRETTY_PRINT) . "\n\n", FILE_APPEND);

$fingerScores = null;
$matchedFingerPos = null;

if (is_array($responseField)) {
  // Check for fingerprint match scores in various possible locations
  if (isset($responseField['finger']['FINGER_PLAIN_MATCH'])) {
    $fingerScores = $responseField['finger']['FINGER_PLAIN_MATCH'];
  } elseif (isset($responseField['scores']['fused_scores'])) {
    $fingerScores = $responseField['scores']['fused_scores'];
  }

  // Try to find which finger position matched
  if (isset($responseField['finger'])) {
    foreach ($responseField['finger'] as $key => $value) {
      if (is_array($value) && !empty($value)) {
        $fingerScores = $value;
        $matchedFingerPos = $key;
        break;
      }
    }
  }
}

if (!$fingerScores || !is_array($fingerScores) || count($fingerScores) === 0) {
  echo json_encode(['success'=>false,'message'=>'No fingerprint matches']);
  exit;
}

/* lowest score = best match for fingerprints */
$bestEncounter = null;
$bestScore = INF;
$bestFingerPosition = null;

foreach ($fingerScores as $encounterId => $score) {
  $s = floatval($score);
  if ($s < $bestScore) {
    $bestScore = $s;
    $bestEncounter = $encounterId;
  }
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
    'encounterId'=>$bestEncounter,
    'fingerPosition'=>$matchedFingerPos
  ]);
  exit;
}

// Try to determine which finger position matched by analyzing the response
$fingerPositionInfo = 'Unknown';
$bestFingerName = 'Unknown finger';

// Map position numbers/keys to human-readable names
$positionNames = [
  '1' => 'Right Thumb',
  '2' => 'Right Index',
  '3' => 'Right Middle',
  '4' => 'Right Ring',
  '5' => 'Right Little',
  '6' => 'Left Thumb',
  '7' => 'Left Index',
  '8' => 'Left Middle',
  '9' => 'Left Ring',
  '10' => 'Left Little',
  'pos_1' => 'Right Thumb',
  'pos_2' => 'Right Index',
  'pos_3' => 'Right Middle',
  'pos_4' => 'Right Ring',
  'pos_5' => 'Right Little',
  'pos_6' => 'Left Thumb',
  'pos_7' => 'Left Index',
  'pos_8' => 'Left Middle',
  'pos_9' => 'Left Ring',
  'pos_10' => 'Left Little',
];

// Try to find which specific finger position had the best match
if (isset($responseField['finger']) && is_array($responseField['finger'])) {
  $bestFingerScore = INF;
  $bestFingerPos = null;

  // Iterate through all finger positions in the response
  foreach ($responseField['finger'] as $posKey => $posData) {
    // Skip the summary/aggregate scores (anything containing "MATCH")
    if (strpos($posKey, 'MATCH') !== false || strpos($posKey, '_MATCH') !== false) {
      continue;
    }

    // Check if this position has scores for encounters
    if (is_array($posData)) {
      foreach ($posData as $encId => $score) {
        if ($encId === $bestEncounter) {
          $s = floatval($score);
          if ($s < $bestFingerScore) {
            $bestFingerScore = $s;
            $bestFingerPos = $posKey;
          }
        }
      }
    }
  }

  if ($bestFingerPos !== null) {
    $fingerPositionInfo = $bestFingerPos;
    $bestFingerName = $positionNames[$bestFingerPos] ?? "Position $bestFingerPos";
  }
}

// If still unknown, try to query the database to see which fingerprints this person has enrolled
if ($bestFingerName === 'Unknown finger') {
  try {
    // Connect to database to find which fingerprints the matched encounter has
    $dbHost = getenv('DB_HOST') ?: 'localhost';
    $dbName = getenv('DB_NAME') ?: 'abis';
    $dbUser = getenv('DB_USER') ?: 'postgres';
    $dbPass = getenv('DB_PASS') ?: 'tech123';

    $pdo = new PDO("pgsql:host=$dbHost;dbname=$dbName", $dbUser, $dbPass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Query biometrics table to find which fingerprint positions exist for this encounter
    $stmt = $pdo->prepare("SELECT DISTINCT biotype FROM biometrics WHERE encounterid = :encounterId AND modality = 'FINGER' ORDER BY biotype");
    $stmt->execute(['encounterId' => $bestEncounter]);
    $fingers = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // file_put_contents($debugLog, date('Y-m-d H:i:s') . " DB Query Result for $bestEncounter: " . json_encode($fingers) . "\n\n", FILE_APPEND);

    if (!empty($fingers)) {
      $fingerNames = [];
      foreach ($fingers as $finger) {
        $pos = strval($finger['biotype']);
        if (isset($positionNames[$pos])) {
          $fingerNames[] = $positionNames[$pos];
        }
      }

      // file_put_contents($debugLog, date('Y-m-d H:i:s') . " Finger names: " . json_encode($fingerNames) . "\n\n", FILE_APPEND);

      if (!empty($fingerNames)) {
        $bestFingerName = implode(', ', $fingerNames);
      } else {
        $bestFingerName = 'one or more fingerprints';
      }
    } else {
      $bestFingerName = 'one or more fingerprints';
    }
  } catch (Exception $e) {
    // If database query fails, use default
    // file_put_contents($debugLog, date('Y-m-d H:i:s') . " DB Query Error: " . $e->getMessage() . "\n\n", FILE_APPEND);
    $bestFingerName = 'one or more fingerprints';
  }
}

/* success payload */
$result = [
  'success'=>true,
  'encounterId'=>$bestEncounter,
  'personId'=>null,
  'score'=>number_format($bestScore, 2),
  'fingerPosition'=>$bestFingerName,
  'fingerPositionKey'=>$fingerPositionInfo,
  'matchType'=>'fingerprint'
];

// file_put_contents($debugLog, date('Y-m-d H:i:s') . " Final result: " . json_encode($result) . "\n\n", FILE_APPEND);

echo json_encode($result);
