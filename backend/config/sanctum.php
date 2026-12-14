<?php

use Laravel\Sanctum\Sanctum;

$extractHostWithPort = static function (?string $url): ?string {
    $trimmed = trim((string) $url);
    if ($trimmed === '') {
        return null;
    }

    if (!preg_match('#^https?://#i', $trimmed)) {
        return rtrim($trimmed, '/');
    }

    $host = parse_url($trimmed, PHP_URL_HOST);
    if (!$host) {
        return null;
    }

    $port = parse_url($trimmed, PHP_URL_PORT);
    return $port ? "{$host}:{$port}" : $host;
};

$envStateful = env('SANCTUM_STATEFUL_DOMAINS');

if (is_string($envStateful) && trim($envStateful) !== '') {
    $statefulDomains = array_values(array_unique(array_filter(array_map(
        static fn ($domain) => trim((string) $domain),
        explode(',', $envStateful)
    ))));
} else {
    $dynamicHosts = array_filter([
        $extractHostWithPort(env('APP_URL')),
        $extractHostWithPort(env('FRONTEND_URL')),
        ...array_map($extractHostWithPort, explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))),
        ...array_filter(explode(',', ltrim(Sanctum::currentApplicationUrlWithPort(), ','))),
    ]);

    $statefulDomains = array_values(array_unique(array_merge([
        'localhost',
        'localhost:3000',
        'localhost:4173',
        'localhost:5173',
        '127.0.0.1',
        '127.0.0.1:8000',
        '127.0.0.1:5173',
        '::1',
    ], $dynamicHosts)));
}

return [

    /*
    |--------------------------------------------------------------------------
    | Stateful Domains
    |--------------------------------------------------------------------------
    |
    | Requests from the following domains / hosts will receive stateful API
    | authentication cookies. Automatically includes APP_URL, FRONTEND_URL,
    | and CORS_ALLOWED_ORIGINS unless overridden via SANCTUM_STATEFUL_DOMAINS.
    |
    */

    'stateful' => $statefulDomains,

    /*
    |--------------------------------------------------------------------------
    | Sanctum Guards
    |--------------------------------------------------------------------------
    */

    'guard' => ['web'],

    /*
    |--------------------------------------------------------------------------
    | Expiration Minutes
    |--------------------------------------------------------------------------
    */

    'expiration' => env('SANCTUM_EXPIRATION', null),

    /*
    |--------------------------------------------------------------------------
    | Token Prefix
    |--------------------------------------------------------------------------
    */

    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', ''),

    /*
    |--------------------------------------------------------------------------
    | Sanctum Middleware
    |--------------------------------------------------------------------------
    */

    'middleware' => [
        'authenticate_session' => Laravel\Sanctum\Http\Middleware\AuthenticateSession::class,
        'encrypt_cookies' => Illuminate\Cookie\Middleware\EncryptCookies::class,
        'validate_csrf_token' => Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
    ],

];
