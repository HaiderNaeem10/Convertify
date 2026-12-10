<?php

function configureApiCors()
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $requestMethod = $_SERVER['REQUEST_METHOD'] ?? '';
    $allowedOrigin = getenv('CONVERTIFY_ALLOWED_ORIGIN') ?: '';
    $scheme = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http';
    $sameOrigin = $origin !== ''
        && $origin === $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? '');
    $isAllowedOrigin = $sameOrigin || ($allowedOrigin !== '' && hash_equals($allowedOrigin, $origin));

    if ($origin !== '' && !$isAllowedOrigin) {
        http_response_code(403);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'message' => 'This origin is not allowed to use the conversion API.']);
        return false;
    }

    if ($origin !== '') {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
        header('Access-Control-Allow-Methods: POST, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type');
        header('Access-Control-Max-Age: 600');
    }

    if ($requestMethod === 'OPTIONS') {
        $requestedMethod = strtoupper($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_METHOD'] ?? '');
        if (!$isAllowedOrigin || ($requestedMethod !== '' && $requestedMethod !== 'POST')) {
            http_response_code(403);
            return false;
        }
        http_response_code(204);
        return false;
    }

    return true;
}
