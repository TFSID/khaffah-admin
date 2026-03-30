<?php

namespace App\Support;

use App\Services\FonnteAdminOrderNotifier;

/**
 * Antrekan notifikasi WhatsApp admin lewat Fonnte setelah response HTTP dikirim
 * (agar checkout tidak menunggu API Fonnte).
 */
class FonnteOrderNotification
{
    public static function dispatchForTransaksi(int $transaksiId): void
    {
        dispatch(function () use ($transaksiId) {
            app(FonnteAdminOrderNotifier::class)->notifyOrderCreated($transaksiId);
        })->afterResponse();
    }
}
