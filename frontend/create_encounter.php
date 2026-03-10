<?php
/**
 * Create Person and Encounter Records
 * This must be called BEFORE biometric enrollment to ensure foreign key constraints are satisfied
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Only allow POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// Database connection
try {
    $pdo = new PDO(
        "pgsql:host=127.0.0.1;port=5432;dbname=abis",
        "postgres",
        "tech123",
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database connection failed']);
    exit;
}

// Get JSON input
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid JSON']);
    exit;
}

// Extract required fields
$encounterId = $input['encounterId'] ?? null;
$personId = $input['personId'] ?? null;
$tenantCode = $input['tenantCode'] ?? 'tech5';

// Validate required fields
if (empty($encounterId) || empty($personId)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'encounterId and personId are required']);
    exit;
}

try {
    // Start transaction
    $pdo->beginTransaction();

    // Check if person record already exists
    $stmt = $pdo->prepare("SELECT personid FROM person WHERE personid = :personid");
    $stmt->execute([':personid' => $personId]);
    $existingPerson = $stmt->fetch();

    if (!$existingPerson) {
        // Create person record
        $personSql = "INSERT INTO person (personid, tenantcode, status, created, updated)
                      VALUES (:personid, :tenantcode, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)";

        $stmt = $pdo->prepare($personSql);
        $stmt->execute([
            ':personid' => $personId,
            ':tenantcode' => $tenantCode
        ]);
    }

    // Check if encounter record already exists
    $stmt = $pdo->prepare("SELECT id FROM encounter WHERE id = :id");
    $stmt->execute([':id' => $encounterId]);
    $existingEncounter = $stmt->fetch();

    if (!$existingEncounter) {
        // Create encounter record
        $encounterSql = "INSERT INTO encounter (id, personid, tenantcode, status, created, updated)
                         VALUES (:id, :personid, :tenantcode, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)";

        $stmt = $pdo->prepare($encounterSql);
        $stmt->execute([
            ':id' => $encounterId,
            ':personid' => $personId,
            ':tenantcode' => $tenantCode
        ]);
    }

    // Commit transaction
    $pdo->commit();

    http_response_code(200);
    echo json_encode([
        'success' => true,
        'personId' => $personId,
        'encounterId' => $encounterId,
        'message' => 'Person and encounter records created successfully'
    ]);

} catch (PDOException $e) {
    // Rollback transaction on error
    $pdo->rollBack();

    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
