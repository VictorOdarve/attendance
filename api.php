<?php
require_once 'config.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);

switch($method) {
    case 'GET':
        if (isset($_GET['action'])) {
            switch($_GET['action']) {
                case 'students':
                    getStudents();
                    break;
                case 'subjects':
                    getSubjects();
                    break;
                case 'reports':
                    getReports();
                    break;
                default:
                    getAttendance();
            }
        } else {
            getAttendance();
        }
        break;
    case 'POST':
        if (isset($input['action'])) {
            switch($input['action']) {
                case 'subject':
                    createSubject($input);
                    break;
                case 'student':
                    createStudent($input);
                    break;
                default:
                    createAttendance($input);
            }
        } else {
            // Handle attendance marking without action parameter
            createAttendance($input);
        }
        break;
    case 'PUT':
        updateAttendance($input);
        break;
    case 'DELETE':
        deleteAttendance();
        break;
}

// Function 1: Create Subject
function createSubject($data) {
    global $pdo;
    try {
        $stmt = $pdo->prepare("INSERT INTO subjects (name, code) VALUES (?, ?)");
        $stmt->execute([$data['name'], $data['code']]);
        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
    } catch(PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

// Function 2: Create Student
function createStudent($data) {
    global $pdo;
    try {
        $stmt = $pdo->prepare("INSERT INTO students (name, email, subject_id) VALUES (?, ?, ?)");
        $stmt->execute([$data['name'], $data['email'], $data['subject_id']]);
        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
    } catch(PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

// Function 3: Create/Mark Attendance
function createAttendance($data) {
    global $pdo;
    try {
        // Add error logging
        error_log("Creating attendance with data: " . json_encode($data));
        
        if (!isset($data['student_id']) || !isset($data['date']) || !isset($data['status'])) {
            echo json_encode(['success' => false, 'error' => 'Missing required fields']);
            return;
        }
        
        $stmt = $pdo->prepare("INSERT INTO attendance (student_id, date, status) VALUES (?, ?, ?) 
                              ON DUPLICATE KEY UPDATE status = VALUES(status)");
        $result = $stmt->execute([$data['student_id'], $data['date'], $data['status']]);
        
        if ($result) {
            echo json_encode(['success' => true], JSON_UNESCAPED_UNICODE);
        } else {
            echo json_encode(['success' => false, 'error' => 'Database insert failed'], JSON_UNESCAPED_UNICODE);
        }
    } catch(PDOException $e) {
        error_log("Database error: " . $e->getMessage());
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

// Function 4: Get Subjects
function getSubjects() {
    global $pdo;
    try {
        $stmt = $pdo->query("SELECT * FROM subjects ORDER BY name");
        $subjects = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode($subjects, JSON_UNESCAPED_UNICODE);
    } catch(PDOException $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
}

function getStudents() {
    global $pdo;
    try {
        $subject_id = isset($_GET['subject_id']) ? $_GET['subject_id'] : null;
        if ($subject_id) {
            $stmt = $pdo->prepare("SELECT s.*, sub.name as subject_name, sub.code as subject_code 
                                  FROM students s 
                                  JOIN subjects sub ON s.subject_id = sub.id 
                                  WHERE s.subject_id = ? 
                                  ORDER BY s.name");
            $stmt->execute([$subject_id]);
        } else {
            $stmt = $pdo->query("SELECT s.*, sub.name as subject_name, sub.code as subject_code 
                                FROM students s 
                                JOIN subjects sub ON s.subject_id = sub.id 
                                ORDER BY s.name");
        }
        $students = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode($students, JSON_UNESCAPED_UNICODE);
    } catch(PDOException $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
}

function getAttendance() {
    global $pdo;
    try {
        $date = isset($_GET['date']) ? $_GET['date'] : null;
        $subject_id = isset($_GET['subject_id']) ? $_GET['subject_id'] : null;
        $search = isset($_GET['search']) ? $_GET['search'] : null;
        
        if ($date && $subject_id) {
            // Get all students for specific subject and date with their attendance status
            $sql = "SELECT s.id as student_id, s.name, s.email, sub.name as subject_name, sub.code as subject_code,
                           COALESCE(a.id, NULL) as attendance_id,
                           COALESCE(a.status, 'not_marked') as status,
                           ? as date
                    FROM students s 
                    JOIN subjects sub ON s.subject_id = sub.id 
                    LEFT JOIN attendance a ON s.id = a.student_id AND a.date = ?
                    WHERE s.subject_id = ?";
            $params = [$date, $date, $subject_id];
            
            if ($search) {
                $sql .= " AND s.name LIKE ?";
                $params[] = "%$search%";
            }
            
            $sql .= " ORDER BY s.name";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
        } else {
            // Get all attendance records
            $sql = "SELECT a.*, s.name, s.email, sub.name as subject_name, sub.code as subject_code
                    FROM attendance a 
                    JOIN students s ON a.student_id = s.id 
                    JOIN subjects sub ON s.subject_id = sub.id";
            $params = [];
            
            if ($search) {
                $sql .= " WHERE s.name LIKE ?";
                $params[] = "%$search%";
            }
            
            $sql .= " ORDER BY a.date DESC, s.name";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
        }
        
        $attendance = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode($attendance, JSON_UNESCAPED_UNICODE);
    } catch(PDOException $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
}

function updateAttendance($data) {
    global $pdo;
    try {
        $stmt = $pdo->prepare("UPDATE attendance SET status = ? WHERE id = ?");
        $stmt->execute([$data['status'], $data['id']]);
        echo json_encode(['success' => true]);
    } catch(PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}

function deleteAttendance() {
    global $pdo;
    try {
        $id = $_GET['id'];
        $type = isset($_GET['type']) ? $_GET['type'] : 'attendance';
        
        if ($type === 'student') {
            $stmt = $pdo->prepare("DELETE FROM students WHERE id = ?");
        } else {
            $stmt = $pdo->prepare("DELETE FROM attendance WHERE id = ?");
        }
        
        $stmt->execute([$id]);
        echo json_encode(['success' => true], JSON_UNESCAPED_UNICODE);
    } catch(PDOException $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
    }
}

function getReports() {
    global $pdo;
    try {
        $date = isset($_GET['date']) ? $_GET['date'] : null;
        $subject_id = isset($_GET['subject_id']) ? $_GET['subject_id'] : null;
        
        if ($date && $subject_id) {
            $sql = "SELECT 
                        COUNT(CASE WHEN a.status = 'present' THEN 1 END) as present_count,
                        COUNT(CASE WHEN a.status = 'late' THEN 1 END) as late_count,
                        COUNT(CASE WHEN a.status = 'absent' THEN 1 END) as absent_count,
                        COUNT(s.id) - COUNT(a.id) as not_marked_count,
                        COUNT(s.id) as total_students
                    FROM students s
                    LEFT JOIN attendance a ON s.id = a.student_id AND a.date = ?
                    WHERE s.subject_id = ?";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$date, $subject_id]);
        } else {
            echo json_encode(['error' => 'Date and subject_id required'], JSON_UNESCAPED_UNICODE);
            return;
        }
        
        $report = $stmt->fetch(PDO::FETCH_ASSOC);
        echo json_encode($report, JSON_UNESCAPED_UNICODE);
    } catch(PDOException $e) {
        echo json_encode(['error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
    }
}
?>