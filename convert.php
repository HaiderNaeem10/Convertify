<?php

require_once __DIR__ . '/cors.php';
if (!configureApiCors()) {
    return;
}

const MAX_UPLOAD_SIZE = 25 * 1024 * 1024;
const CONVERSION_TIMEOUT_SECONDS = 120;

function respondWithError($status, $message)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => false,
        'message' => $message
    ]);
}

function findLibreOffice()
{
    $configuredPath = getenv('CONVERTIFY_SOFFICE_PATH');
    $candidates = [];

    if ($configuredPath !== false && $configuredPath !== '') {
        $candidates[] = $configuredPath;
    }

    $candidates[] = 'C:\\Program Files\\LibreOffice\\program\\soffice.com';
    $candidates[] = 'C:\\Program Files\\LibreOffice\\program\\soffice.exe';
    $candidates[] = 'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.com';
    $candidates[] = 'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe';

    foreach ($candidates as $candidate) {
        if (is_file($candidate)) {
            return $candidate;
        }
    }

    return null;
}

function removeTemporaryDirectory($directory)
{
    if (!is_dir($directory)) {
        return;
    }

    foreach (scandir($directory) as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }

        $path = $directory . DIRECTORY_SEPARATOR . $entry;
        if (is_dir($path)) {
            removeTemporaryDirectory($path);
        } else {
            unlink($path);
        }
    }

    rmdir($directory);
}

function runLibreOffice($executable, $inputPath, $outputDirectory, $profileDirectory, $format)
{
    $profilePath = str_replace('\\', '/', $profileDirectory);
    if (preg_match('/^[A-Za-z]:/', $profilePath)) {
        $profilePath = '/' . $profilePath;
    }

    $command = [
        $executable,
        '--headless',
        '-env:UserInstallation=file://' . str_replace(' ', '%20', $profilePath),
        '--convert-to',
        $format,
        '--outdir',
        $outputDirectory,
        $inputPath
    ];

    $pipes = [];
    $process = proc_open($command, [
        0 => ['pipe', 'r'],
        1 => ['pipe', 'w'],
        2 => ['pipe', 'w']
    ], $pipes, null, null, ['bypass_shell' => true]);

    if (!is_resource($process)) {
        throw new RuntimeException('The local document converter could not be started.');
    }

    fclose($pipes[0]);
    stream_set_blocking($pipes[1], false);
    stream_set_blocking($pipes[2], false);

    $output = '';
    $errors = '';
    $startedAt = microtime(true);
    $exitCode = null;

    do {
        $output .= stream_get_contents($pipes[1]);
        $errors .= stream_get_contents($pipes[2]);
        $status = proc_get_status($process);

        if (!$status['running']) {
            $exitCode = $status['exitcode'];
            break;
        }

        if (microtime(true) - $startedAt > CONVERSION_TIMEOUT_SECONDS) {
            proc_terminate($process);
            throw new RuntimeException('The conversion took too long. Your original file is unchanged; try a smaller document.');
        }

        usleep(100000);
    } while (true);

    $output .= stream_get_contents($pipes[1]);
    $errors .= stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);

    $closeCode = proc_close($process);
    if ($exitCode === null || $exitCode < 0) {
        $exitCode = $closeCode;
    }

    return $exitCode === 0;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respondWithError(405, 'Use POST to convert a file.');
    return;
}

if (!isset($_FILES['file']) || !isset($_POST['tool'])) {
    respondWithError(400, 'Choose a file and conversion tool first.');
    return;
}

$file = $_FILES['file'];
if ($file['error'] !== UPLOAD_ERR_OK) {
    $message = $file['error'] === UPLOAD_ERR_INI_SIZE || $file['error'] === UPLOAD_ERR_FORM_SIZE
        ? 'The file exceeds the server upload limit. Choose a smaller file.'
        : 'The file could not be received. Please try again.';
    respondWithError(400, $message);
    return;
}

if ($file['size'] < 1 || $file['size'] > MAX_UPLOAD_SIZE) {
    respondWithError(400, 'Choose a non-empty file smaller than 25 MB.');
    return;
}

if (!is_uploaded_file($file['tmp_name'])) {
    respondWithError(400, 'The uploaded file could not be verified.');
    return;
}

$extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$conversionFormats = [
    'word-pdf' => ['docx' => 'pdf'],
    'excel-pdf' => [
        'xlsx' => 'pdf',
        'xls' => 'pdf',
        'csv' => 'pdf'
    ],
    'ppt-pdf' => ['pptx' => 'pdf']
];

$tool = $_POST['tool'];
if (!isset($conversionFormats[$tool]) || !isset($conversionFormats[$tool][$extension])) {
    respondWithError(422, 'This conversion is not supported by the local document converter.');
    return;
}

$libreOffice = findLibreOffice();
if ($libreOffice === null) {
    respondWithError(503, 'LibreOffice was not found on this server. Install LibreOffice or set CONVERTIFY_SOFFICE_PATH.');
    return;
}

$temporaryRoot = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR);
$workDirectory = $temporaryRoot . DIRECTORY_SEPARATOR . 'convertify-' . bin2hex(random_bytes(16));
$inputDirectory = $workDirectory . DIRECTORY_SEPARATOR . 'input';
$outputDirectory = $workDirectory . DIRECTORY_SEPARATOR . 'output';
$profileDirectory = $workDirectory . DIRECTORY_SEPARATOR . 'profile';

if (!mkdir($inputDirectory, 0700, true)
    || !mkdir($outputDirectory, 0700, true)
    || !mkdir($profileDirectory, 0700, true)) {
    removeTemporaryDirectory($workDirectory);
    respondWithError(500, 'A temporary conversion workspace could not be created.');
    return;
}

try {
    $inputPath = $inputDirectory . DIRECTORY_SEPARATOR . 'source.' . $extension;
    if (!move_uploaded_file($file['tmp_name'], $inputPath)) {
        throw new RuntimeException('The uploaded file could not be moved into the temporary conversion workspace.');
    }

    $outputExtension = $conversionFormats[$tool][$extension];
    $outputPath = $outputDirectory . DIRECTORY_SEPARATOR . 'source.' . $outputExtension;
    if (!runLibreOffice($libreOffice, $inputPath, $outputDirectory, $profileDirectory, $outputExtension)
        || !is_file($outputPath)
        || filesize($outputPath) < 1) {
        throw new RuntimeException('LibreOffice could not convert this document. Your original file is unchanged; check the file and try again.');
    }

    $baseName = pathinfo(basename(str_replace('\\', '/', $file['name'])), PATHINFO_FILENAME);
    $downloadName = $baseName . '-converted.' . $outputExtension;
    $fallbackName = preg_replace('/[^A-Za-z0-9._-]/', '_', $downloadName);

    header('Content-Type: application/pdf');
    header('Content-Length: ' . filesize($outputPath));
    header('Content-Disposition: attachment; filename="' . $fallbackName . '"; filename*=UTF-8\'\'' . rawurlencode($downloadName));
    header('X-Content-Type-Options: nosniff');
    readfile($outputPath);
} catch (RuntimeException $error) {
    respondWithError(500, $error->getMessage());
} finally {
    removeTemporaryDirectory($workDirectory);
}
