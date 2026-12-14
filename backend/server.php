<?php

/**
 * Total Office Center (TOC) - Laravel Development Server Router
 * Routes both `php artisan serve` and `php -S 127.0.0.1:8000 server.php`
 * directly through Laravel's public/index.php front controller while properly
 * serving `/storage/*` and public static assets with correct MIME types.
 */

$publicPath = __DIR__ . '/public';
$storagePublicRoot = realpath(__DIR__ . '/storage/app/public');

$uri = urldecode(
    parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? ''
);

// Explicitly serve uploaded proof images/PDFs under /storage/*
if (str_starts_with($uri, '/storage/') && $storagePublicRoot !== false) {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
    header('Access-Control-Allow-Origin: ' . ($origin !== '' ? $origin : '*'));
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, HEAD, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin');
    header('Vary: Origin');

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }

    $relative = ltrim(substr($uri, strlen('/storage/')), '/');
    $candidate = realpath($storagePublicRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relative));

    if ($candidate !== false && str_starts_with($candidate, $storagePublicRoot) && is_file($candidate)) {
        $ext = strtolower(pathinfo($candidate, PATHINFO_EXTENSION));
        $mimeMap = [
            'jpg' => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            'gif' => 'image/gif',
            'pdf' => 'application/pdf',
        ];
        $contentType = $mimeMap[$ext] ?? (function_exists('mime_content_type') ? mime_content_type($candidate) : 'application/octet-stream');

        header('Content-Type: ' . $contentType);
        header('Content-Length: ' . filesize($candidate));
        header('Cache-Control: public, max-age=86400');
        readfile($candidate);
        exit;
    }
}

// Serve other public static files directly when they exist inside /public
if ($uri !== '/') {
    $publicCandidate = realpath($publicPath . str_replace('/', DIRECTORY_SEPARATOR, $uri));
    $publicRootReal = realpath($publicPath);
    if (
        $publicCandidate !== false &&
        $publicRootReal !== false &&
        str_starts_with($publicCandidate, $publicRootReal) &&
        is_file($publicCandidate)
    ) {
        return false;
    }
}

require_once $publicPath . '/index.php';
