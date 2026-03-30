<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'mailgun' => [
        'domain' => env('MAILGUN_DOMAIN'),
        'secret' => env('MAILGUN_SECRET'),
        'endpoint' => env('MAILGUN_ENDPOINT', 'api.mailgun.net'),
        'scheme' => 'https',
    ],

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'moota' => [
        'secret' => env('MOOTA_WEBHOOK_SECRET'),
    ],

    'google' => [
        'client_id'     => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        // Fallback dari APP_URL jika GOOGLE_REDIRECT_URI kosong (agar redirect_uri selalu terkirim ke Google)
        'redirect'      => env('GOOGLE_REDIRECT_URI') ?: (rtrim(config('app.url'), '/') . '/api/auth/google/callback'),
    ],

    /*
    | Notifikasi order baru ke WhatsApp admin (Fonnte).
    | Token & nomor utama: Pengaturan Aplikasi (admin). ENV di bawah = fallback / override darurat.
    */
    'fonnte' => [
        'token' => env('FONNTE_TOKEN'),
        'enabled' => filter_var(env('FONNTE_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
        'admin_target' => env('FONNTE_ADMIN_TARGET'),
        'send_url' => env('FONNTE_SEND_URL', 'https://api.fonnte.com/send'),
        'timeout' => (int) env('FONNTE_TIMEOUT', 15),
    ],

];
