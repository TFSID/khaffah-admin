<?php

namespace App\Services;

use App\Http\Controllers\Setting\PageContentController;
use App\Models\PageContent;
use Illuminate\Support\Facades\Crypt;

/**
 * Konfigurasi Fonnte dari Pengaturan Aplikasi (DB) dengan fallback .env.
 */
class FonnteAppConfig
{
    public static function mergedSettings(): array
    {
        $row = PageContent::where('slug', PageContentController::SLUG_APP_SETTINGS)->first();
        if ($row && is_array($row->content)) {
            return array_merge(PageContentController::defaultAppSettings(), $row->content);
        }

        return PageContentController::defaultAppSettings();
    }

    public static function token(): ?string
    {
        $c = self::mergedSettings();
        if (! empty($c['fonnte_token_enc'])) {
            try {
                return Crypt::decryptString($c['fonnte_token_enc']);
            } catch (\Throwable) {
                // APP_KEY berubah atau data rusak
            }
        }
        $t = config('services.fonnte.token');
        if (is_string($t) && trim($t) !== '') {
            return trim($t);
        }

        return null;
    }

    public static function isEnabled(): bool
    {
        if (! filter_var(config('services.fonnte.enabled'), FILTER_VALIDATE_BOOLEAN)) {
            return false;
        }
        $c = self::mergedSettings();

        return filter_var($c['fonnte_enabled'] ?? true, FILTER_VALIDATE_BOOLEAN);
    }

    /**
     * Nomnotifikasi Fonnte (62...). Urutan: env FONNTE_ADMIN_TARGET → fonnte_notification_phone → whatsapp_admin.
     */
    public static function notificationTargetDigits(): string
    {
        $env = config('services.fonnte.admin_target');
        if (is_string($env) && trim($env) !== '') {
            return self::normalizeIdWa($env);
        }
        $c = self::mergedSettings();
        $specific = (string) ($c['fonnte_notification_phone'] ?? '');
        if (trim($specific) !== '') {
            return self::normalizeIdWa($specific);
        }
        $wa = (string) ($c['whatsapp_admin'] ?? '');

        return self::normalizeIdWa($wa);
    }

    private static function normalizeIdWa(string $raw): string
    {
        $digits = preg_replace('/\D/', '', $raw) ?? '';
        if ($digits === '') {
            return '';
        }
        if (str_starts_with($digits, '0')) {
            return '62'.substr($digits, 1);
        }
        if (! str_starts_with($digits, '62')) {
            return '62'.$digits;
        }

        return $digits;
    }
}
