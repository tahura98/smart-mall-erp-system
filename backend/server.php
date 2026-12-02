<?php

/**
 * Total Office Center (TOC) - Laravel Development Server Router
 * Routes both `php artisan serve` and `php -S 127.0.0.1:8000 server.php`
 * directly through Laravel's public/index.php front controller so Sanctum,
 * FormRequests, Services, and EnsureRole RBAC middleware always execute.
 */

$publicPath = __DIR__ . '/public';

$uri = urldecode(
    parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? ''
);

if ($uri !== '/' && file_exists($publicPath . $uri)) {
    return false;
}

require_once $publicPath . '/index.php';
