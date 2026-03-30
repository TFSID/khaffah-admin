<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class FonnteService
{
    /**
     * Kirim teks WhatsApp via Fonnte API.
     *
     * @see https://docs.fonnte.com/api-send-message/
     */
    public function sendText(string $target, string $message): array
    {
        $token = FonnteAppConfig::token() ?? '';
        if ($token === '') {
            return ['status' => false, 'reason' => 'fonnte token empty'];
        }

        $url = (string) config('services.fonnte.send_url', 'https://api.fonnte.com/send');
        $timeout = (int) config('services.fonnte.timeout', 15);

        try {
            $response = Http::withHeaders(['Authorization' => $token])
                ->timeout($timeout)
                ->asForm()
                ->post($url, [
                    'target' => $target,
                    'message' => $message,
                    // Target sudah format internasional penuh (62...)
                    'countryCode' => '0',
                ]);

            $body = $response->json() ?? [];
            $ok = ($body['status'] ?? $body['Status'] ?? false) === true;
            if (! $ok) {
                Log::warning('Fonnte: pengiriman gagal', [
                    'http_status' => $response->status(),
                    'body' => $body,
                ]);
            }

            return is_array($body) ? $body : ['status' => false, 'reason' => 'invalid json'];
        } catch (\Throwable $e) {
            Log::warning('Fonnte: exception saat HTTP', ['error' => $e->getMessage()]);

            return ['status' => false, 'reason' => $e->getMessage()];
        }
    }
}
