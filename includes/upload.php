
<?php

header('Content-Type: application/json');

$uploadDirectory = __DIR__ . '/../uploads/';

$allowedExtensions = [
    'pdf',
    'doc',
    'docx',
    'xls',
    'xlsx',
    'jpg',
    'jpeg',
    'png'
];

$maxFileSize = 10 * 1024 * 1024; // 10 MB

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid request method.'
    ]);
    exit;
}

if (!isset($_FILES['file'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Please select a file.'
    ]);
    exit;
}

$file = $_FILES['file'];

if ($file['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'File upload failed.'
    ]);
    exit;
}

if ($file['size'] > $maxFileSize) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Maximum file size is 10 MB.'
    ]);
    exit;
}

$extension = strtolower(
    pathinfo($file['name'], PATHINFO_EXTENSION)
);

if (!in_array($extension, $allowedExtensions, true)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'File type not supported.'
    ]);
    exit;
}

if (!is_uploaded_file($file['tmp_name'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid uploaded file.'
    ]);
    exit;
}

if (!is_dir($uploadDirectory)) {
    mkdir($uploadDirectory, 0755, true);
}

$newFileName = bin2hex(random_bytes(16)) . '.' . $extension;

$destination = $uploadDirectory . $newFileName;

if (move_uploaded_file($file['tmp_name'], $destination)) {

    echo json_encode([
        'success' => true,
        'message' => 'File uploaded successfully!',
        'filename' => $newFileName
    ]);

} else {

    http_response_code(500);

    echo json_encode([
        'success' => false,
        'message' => 'Could not save uploaded file.'
    ]);

}

?>
