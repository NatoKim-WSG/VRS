<?php
/**
 * Save Voter Registration Data
 * API endpoint to store personal information in the voters table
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

// Extract data
$encounterId = $input['encounterId'] ?? null;
$personId = $input['personId'] ?? null;

// Validate required fields
$required = ['lastName', 'firstName', 'province', 'cityMunicipality', 'barangay', 
             'birthYear', 'birthMonth', 'birthDay', 'birthCityMunicipality', 'birthProvince',
             'citizenship', 'sex', 'civilStatus', 'fatherName', 'motherMaidenName'];

foreach ($required as $field) {
    if (empty($input[$field])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => "Missing required field: $field"]);
        exit;
    }
}

// Format birth date
$birthDate = sprintf('%04d-%02d-%02d', $input['birthYear'], $input['birthMonth'], $input['birthDay']);

// Get client IP
$clientIp = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown';

try {
    $sql = "INSERT INTO voters (
        encounter_id, person_id, last_name, first_name, middle_name, suffix,
        province, city_municipality, barangay, house_street,
        birth_date, birth_city_municipality, birth_province,
        citizenship, sex, civil_status, spouse_name,
        father_name, mother_maiden_name, occupation,
        residence_years_city, residence_months_city, residence_years_ph,
        contact_number, email,
        indigenous_people, illiterate, senior_citizen, pwd,
        registration_ip
    ) VALUES (
        :encounter_id, :person_id, :last_name, :first_name, :middle_name, :suffix,
        :province, :city_municipality, :barangay, :house_street,
        :birth_date, :birth_city_municipality, :birth_province,
        :citizenship, :sex, :civil_status, :spouse_name,
        :father_name, :mother_maiden_name, :occupation,
        :residence_years_city, :residence_months_city, :residence_years_ph,
        :contact_number, :email,
        :indigenous_people, :illiterate, :senior_citizen, :pwd,
        :registration_ip
    ) RETURNING voter_id, created_at";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ':encounter_id' => $encounterId,
        ':person_id' => $personId,
        ':last_name' => $input['lastName'],
        ':first_name' => $input['firstName'],
        ':middle_name' => $input['middleName'] ?: null,
        ':suffix' => $input['suffix'] ?: null,
        ':province' => $input['province'],
        ':city_municipality' => $input['cityMunicipality'],
        ':barangay' => $input['barangay'],
        ':house_street' => $input['houseStreet'] ?: null,
        ':birth_date' => $birthDate,
        ':birth_city_municipality' => $input['birthCityMunicipality'],
        ':birth_province' => $input['birthProvince'],
        ':citizenship' => $input['citizenship'],
        ':sex' => $input['sex'],
        ':civil_status' => $input['civilStatus'],
        ':spouse_name' => $input['spouseName'] ?: null,
        ':father_name' => $input['fatherName'],
        ':mother_maiden_name' => $input['motherMaidenName'],
        ':occupation' => $input['occupation'] ?: null,
        ':residence_years_city' => $input['residenceYearsCity'] ?: null,
        ':residence_months_city' => $input['residenceMonthsCity'] ?: null,
        ':residence_years_ph' => $input['residenceYearsPH'] ?: null,
        ':contact_number' => $input['contactNo'] ?: null,
        ':email' => $input['email'] ?: null,
        ':indigenous_people' => $input['indigenousPeople'] ? 't' : 'f',
        ':illiterate' => $input['illiterate'] ? 't' : 'f',
        ':senior_citizen' => $input['seniorCitizen'] ? 't' : 'f',
        ':pwd' => $input['pwd'] ? 't' : 'f',
        ':registration_ip' => $clientIp
    ]);

    $result = $stmt->fetch();

    http_response_code(200);
    echo json_encode([
        'success' => true,
        'voterId' => $result['voter_id'],
        'encounterId' => $encounterId,
        'registrationDate' => $result['created_at'],
        'message' => 'Voter data saved successfully'
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
