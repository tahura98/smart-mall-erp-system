<?php

$normalizeOrigin = static function (?string $origin): ?string {
    $trimmed = trim((string) $origin);
    if ($trimmed === '') {
        return null;
    }

    return rtrim($trimmed, '/');
};

$envOrigins = array_merge(
    [$normalizeOrigin(env('FRONTEND_URL'))],
    array_map($normalizeOrigin, explode(',', (string) env('CORS_ALLOWED_ORIGINS', '')))
);

$defaultOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    'http://localhost:8000',
    'http://127.0.0.1:8000',
];

$envPatterns = array_values(array_filter(array_map(
    static fn ($pattern) => trim((string) $pattern),
    explode(',', (string) env('CORS_ALLOWED_ORIGIN_PATTERNS', ''))
)));

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Permits local Vite/React origins as well as production Vercel/Netlify/
    | Cloudflare Pages/Render frontend deployments and explicit FRONTEND_URL /
    | CORS_ALLOWED_ORIGINS origins with Sanctum Bearer tokens & credentials.
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'storage/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_unique(array_filter(array_merge(
        $defaultOrigins,
        $envOrigins
    )))),

    'allowed_origins_patterns' => array_values(array_unique(array_merge([
        '#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#i',
        '#^https://[a-z0-9-]+(\.[a-z0-9-]+)*\.vercel\.app$#i',
        '#^https://[a-z0-9-]+(\.[a-z0-9-]+)*\.netlify\.app$#i',
        '#^https://[a-z0-9-]+(\.[a-z0-9-]+)*\.pages\.dev$#i',
        '#^https://[a-z0-9-]+(\.[a-z0-9-]+)*\.onrender\.com$#i',
    ], $envPatterns))),

    'allowed_headers' => ['*'],

    'exposed_headers' => ['Authorization', 'Content-Disposition'],

    'max_age' => 86400,

    'supports_credentials' => true,

];
