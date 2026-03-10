<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');


if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'GET') { http_response_code(405); echo json_encode(['success'=>false,'error'=>'Method not allowed']); exit; }


$enc = $_GET['encounter_id'] ?? '';
if ($enc === '') { http_response_code(400); echo json_encode(['success'=>false,'error'=>'Missing encounter_id']); exit; }


try {
$pdo = new PDO("pgsql:host=127.0.0.1;port=5432;dbname=abis", 'postgres', 'tech123', [
PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);


$stmt = $pdo->prepare('SELECT * FROM voters WHERE encounter_id = :enc LIMIT 1');
$stmt->execute([':enc' => $enc]);
$row = $stmt->fetch();


echo json_encode(['success'=>true, 'record'=>$row ?: null]);
} catch (PDOException $e) {
http_response_code(500);
echo json_encode(['success'=>false,'error'=>'Database error: '.$e->getMessage()]);
}