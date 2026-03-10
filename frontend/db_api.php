<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

// Database configuration
$host = 'localhost';
$dbname = 'abis';
$username = 'postgres';
$password = 'tech123';

try {
    $pdo = new PDO("pgsql:host=$host;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    die(json_encode(['success' => false, 'error' => 'Database connection failed: ' . $e->getMessage()]));
}

// Get request method and action
$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';
$table = isset($_GET['table']) ? $_GET['table'] : '';

// Whitelist of allowed tables for security
$allowedTables = ['voters', 'biometrics', 'person', 'encounter', 'documents'];

if ($table && !in_array($table, $allowedTables)) {
    die(json_encode(['success' => false, 'error' => 'Invalid table name']));
}

// Handle different actions
switch ($action) {
    case 'list':
        listRecords($pdo, $table);
        break;

    case 'get':
        getRecord($pdo, $table);
        break;

    case 'delete':
        deleteRecord($pdo, $table);
        break;

    case 'update':
        updateRecord($pdo, $table);
        break;

    case 'insert':
        insertRecord($pdo, $table);
        break;

    case 'columns':
        getTableColumns($pdo, $table);
        break;

    case 'search':
        searchRecords($pdo, $table);
        break;

    case 'check_abis_status':
        checkAbisStatus();
        break;

    case 'test_delete':
        testDeleteWithStatus($pdo, $table);
        break;

    default:
        echo json_encode(['success' => false, 'error' => 'Invalid action']);
}

function listRecords($pdo, $table) {
    try {
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
        $offset = ($page - 1) * $limit;

        // Get total count
        $countStmt = $pdo->query("SELECT COUNT(*) FROM $table");
        $total = $countStmt->fetchColumn();

        // Get paginated data
        $stmt = $pdo->prepare("SELECT * FROM $table ORDER BY 1 DESC LIMIT :limit OFFSET :offset");
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $records = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Process binary data for JSON compatibility
        $records = processBinaryData($records);

        echo json_encode([
            'success' => true,
            'data' => $records,
            'total' => $total,
            'page' => $page,
            'totalPages' => ceil($total / $limit)
        ]);
    } catch (PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

function getRecord($pdo, $table) {
    try {
        $id = isset($_GET['id']) ? $_GET['id'] : null;

        if (!$id) {
            echo json_encode(['success' => false, 'error' => 'ID is required']);
            return;
        }

        // Get primary key column name
        $pkColumn = getPrimaryKey($pdo, $table);

        $stmt = $pdo->prepare("SELECT * FROM $table WHERE $pkColumn = :id");
        $stmt->execute([':id' => $id]);

        $record = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($record) {
            // Process binary data for JSON compatibility
            $records = processBinaryData([$record]);
            echo json_encode(['success' => true, 'data' => $records[0]]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Record not found']);
        }
    } catch (PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

function deleteRecord($pdo, $table) {
    try {
        $data = json_decode(file_get_contents('php://input'), true);
        $id = $data['id'] ?? null;

        if (!$id) {
            echo json_encode(['success' => false, 'error' => 'ID is required']);
            return;
        }

        // Get encounter_id for ABIS deletion
        $encounterId = null;
        if ($table === 'voters') {
            $stmt = $pdo->prepare("SELECT encounter_id FROM voters WHERE voter_id = :id");
            $stmt->execute([':id' => $id]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            $encounterId = $row['encounter_id'] ?? null;
        } elseif ($table === 'encounter') {
            $encounterId = $id;
        } elseif ($table === 'biometrics') {
            $stmt = $pdo->prepare("SELECT encounterid FROM biometrics WHERE encounterid = :id LIMIT 1");
            $stmt->execute([':id' => $id]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            $encounterId = $row['encounterid'] ?? null;
        } elseif ($table === 'person') {
            // Get encounter_id from person
            $stmt = $pdo->prepare("SELECT id FROM encounter WHERE personid = :id LIMIT 1");
            $stmt->execute([':id' => $id]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            $encounterId = $row['id'] ?? null;
        }

        $abisDeleted = false;
        $abisError = null;

        // Step 1: Delete from ABIS service (if encounter_id exists)
        if ($encounterId) {
            $abisResult = deleteFromABIS($encounterId);
            $abisDeleted = $abisResult['success'];
            $abisError = $abisResult['error'] ?? null;
        }

        // Step 2: Delete from database (CASCADE handles related records)
        $pkColumn = getPrimaryKey($pdo, $table);
        $stmt = $pdo->prepare("DELETE FROM $table WHERE $pkColumn = :id");
        $stmt->execute([':id' => $id]);
        $deletedCount = $stmt->rowCount();

        if ($deletedCount > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Record deleted from entire system',
                'deleted_count' => $deletedCount,
                'abis_deleted' => $abisDeleted,
                'abis_error' => $abisError,
                'details' => [
                    'database' => 'Deleted (with CASCADE to related tables)',
                    'abis_service' => $abisDeleted ? 'Deleted from matcher engine' : ($abisError ?? 'No ABIS record found')
                ]
            ]);
        } else {
            echo json_encode(['success' => false, 'error' => 'No records found to delete']);
        }
    } catch (PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

function deleteFromABIS($encounterId) {
    try {
        $abisBase = getenv('ABIS_BASE') ?: 'http://localhost:8080/T5CloudService/1.0';
        $abisUrl = rtrim($abisBase, '/') . '/processRequest';

        $payload = [
            'tid' => 'Delete_' . time() . '_' . rand(1000, 9999),
            'encounter_id' => $encounterId,
            'response' => true,
            'request_type' => 'Delete'
        ];

        $ch = curl_init($abisUrl);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 10);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'Accept: application/json'
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);

        if ($curlError) {
            return ['success' => false, 'error' => 'ABIS connection error: ' . $curlError];
        }

        if ($httpCode !== 200) {
            return ['success' => false, 'error' => 'ABIS returned HTTP ' . $httpCode];
        }

        $result = json_decode($response, true);

        // ABIS delete is successful if deleted=true or error is null/empty
        $deleted = ($result['response']['deleted'] ?? false) === true ||
                   empty($result['error']) ||
                   $result['error'] === null;

        return [
            'success' => $deleted,
            'error' => $deleted ? null : ($result['error'] ?? 'Unknown ABIS error'),
            'response' => $result
        ];
    } catch (Exception $e) {
        return ['success' => false, 'error' => 'Exception: ' . $e->getMessage()];
    }
}

function updateRecord($pdo, $table) {
    try {
        $data = json_decode(file_get_contents('php://input'), true);
        $id = $data['id'] ?? null;

        if (!$id) {
            echo json_encode(['success' => false, 'error' => 'ID is required']);
            return;
        }

        unset($data['id']); // Remove id from update data

        // Build update query
        $setClause = [];
        foreach ($data as $key => $value) {
            $setClause[] = "$key = :$key";
        }

        // Get primary key column name
        $pkColumn = getPrimaryKey($pdo, $table);

        $sql = "UPDATE $table SET " . implode(', ', $setClause) . " WHERE $pkColumn = :id";
        $stmt = $pdo->prepare($sql);

        // Bind values
        foreach ($data as $key => $value) {
            $stmt->bindValue(":$key", $value);
        }
        $stmt->bindValue(':id', $id);

        $result = $stmt->execute();

        if ($result) {
            echo json_encode(['success' => true, 'message' => 'Record updated successfully']);
        } else {
            echo json_encode(['success' => false, 'error' => 'Failed to update record']);
        }
    } catch (PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

function insertRecord($pdo, $table) {
    try {
        $data = json_decode(file_get_contents('php://input'), true);

        if (empty($data)) {
            echo json_encode(['success' => false, 'error' => 'No data provided']);
            return;
        }

        // Build insert query
        $columns = array_keys($data);
        $placeholders = array_map(function($col) { return ":$col"; }, $columns);

        $sql = "INSERT INTO $table (" . implode(', ', $columns) . ") VALUES (" . implode(', ', $placeholders) . ")";
        $stmt = $pdo->prepare($sql);

        // Bind values
        foreach ($data as $key => $value) {
            $stmt->bindValue(":$key", $value);
        }

        $result = $stmt->execute();

        if ($result) {
            echo json_encode(['success' => true, 'message' => 'Record inserted successfully', 'id' => $pdo->lastInsertId()]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Failed to insert record']);
        }
    } catch (PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

function getTableColumns($pdo, $table) {
    try {
        $stmt = $pdo->prepare("
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns
            WHERE table_name = :table
            ORDER BY ordinal_position
        ");
        $stmt->execute([':table' => $table]);

        $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode(['success' => true, 'columns' => $columns]);
    } catch (PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

function searchRecords($pdo, $table) {
    try {
        $searchTerm = isset($_GET['term']) ? $_GET['term'] : '';
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
        $offset = ($page - 1) * $limit;

        if (empty($searchTerm)) {
            listRecords($pdo, $table);
            return;
        }

        // Get all column names
        $colStmt = $pdo->prepare("
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = :table
        ");
        $colStmt->execute([':table' => $table]);
        $columns = $colStmt->fetchAll(PDO::FETCH_COLUMN);

        // Build WHERE clause for search across all text columns
        $whereClauses = [];
        foreach ($columns as $col) {
            $whereClauses[] = "CAST($col AS TEXT) ILIKE :search";
        }

        $whereClause = implode(' OR ', $whereClauses);

        // Get total count
        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM $table WHERE $whereClause");
        $countStmt->execute([':search' => "%$searchTerm%"]);
        $total = $countStmt->fetchColumn();

        // Get paginated search results
        $stmt = $pdo->prepare("SELECT * FROM $table WHERE $whereClause ORDER BY 1 DESC LIMIT :limit OFFSET :offset");
        $stmt->bindValue(':search', "%$searchTerm%", PDO::PARAM_STR);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $records = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Process binary data for JSON compatibility
        $records = processBinaryData($records);

        echo json_encode([
            'success' => true,
            'data' => $records,
            'total' => $total,
            'page' => $page,
            'totalPages' => ceil($total / $limit)
        ]);
    } catch (PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

function processBinaryData($records) {
    // Handle binary data (bytea) that can't be JSON encoded
    foreach ($records as &$record) {
        foreach ($record as $key => &$value) {
            // Check if value is a resource (binary data from PostgreSQL)
            if (is_resource($value)) {
                // Read the stream content
                $content = stream_get_contents($value);
                // Show size instead of binary data
                $record[$key] = '[BINARY: ' . strlen($content) . ' bytes]';
            } elseif ($value !== null && is_string($value)) {
                // Check if contains null bytes or other binary indicators
                if (strpos($value, "\x00") !== false || !ctype_print(substr($value, 0, min(100, strlen($value))))) {
                    $record[$key] = '[BINARY: ' . strlen($value) . ' bytes]';
                }
            }
        }
    }
    return $records;
}

function getPrimaryKey($pdo, $table) {
    $stmt = $pdo->prepare("
        SELECT a.attname
        FROM pg_index i
        JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
        WHERE i.indrelid = :table::regclass AND i.indisprimary
    ");
    $stmt->execute([':table' => $table]);
    $result = $stmt->fetchColumn();

    return $result ?: 'id'; // Default to 'id' if no primary key found
}

function checkAbisStatus() {
    $abisUrl = 'http://103.38.173.74:8080/T5CloudService/1.0/getStatus';

    $ch = curl_init($abisUrl);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 5,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_HEADER => true,
        CURLOPT_NOBODY => false
    ]);

    $startTime = microtime(true);
    $response = curl_exec($ch);
    $responseTime = round((microtime(true) - $startTime) * 1000, 2); // ms

    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    $isUp = ($httpCode === 200);

    echo json_encode([
        'success' => true,
        'abis_status' => $isUp ? 'UP' : 'DOWN',
        'http_code' => $httpCode,
        'response_time_ms' => $responseTime,
        'url' => $abisUrl,
        'error' => $curlError ?: null,
        'can_delete' => $isUp
    ]);
}

function testDeleteWithStatus($pdo, $table) {
    // First check ABIS status
    $abisUrl = 'http://103.38.173.74:8080/T5CloudService/1.0/getStatus';

    $ch = curl_init($abisUrl);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 5,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_NOBODY => true
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($httpCode !== 200) {
        http_response_code(503);
        echo json_encode([
            'success' => false,
            'error' => 'ABIS system is DOWN. Cannot delete records safely.',
            'abis_status' => 'DOWN',
            'http_code' => $httpCode
        ]);
        return;
    }

    // ABIS is UP, proceed with delete
    deleteRecord($pdo, $table);
}
?>
