<?php

namespace App\Services;

use App\Models\Transaksi;
use Illuminate\Support\Facades\Log;

class FonnteAdminOrderNotifier
{
    public function __construct(
        protected FonnteService $fonnte
    ) {}

    /**
     * Dipanggil setelah transaksi/ order baru berhasil disimpan.
     */
    public function notifyOrderCreated(int $transaksiId): void
    {
        if (! $this->isConfigured()) {
            return;
        }

        try {
            $transaksi = Transaksi::with('jenisTransaksi')->find($transaksiId);
            if (! $transaksi) {
                return;
            }

            $target = FonnteAppConfig::notificationTargetDigits();
            if ($target === '') {
                Log::warning('Fonnte: nomor penerima tidak dikonfigurasi (pengaturan notifikasi / WhatsApp admin / FONNTE_ADMIN_TARGET)');

                return;
            }

            $message = $this->buildMessage($transaksi);
            $this->fonnte->sendText($target, $message);
        } catch (\Throwable $e) {
            Log::warning('Fonnte: gagal notifikasi order', [
                'transaksi_id' => $transaksiId,
                'error' => $e->getMessage(),
            ]);
        }
    }

    protected function isConfigured(): bool
    {
        if (! FonnteAppConfig::isEnabled()) {
            return false;
        }
        $token = FonnteAppConfig::token();

        return $token !== null && $token !== '';
    }

    protected function buildMessage(Transaksi $t): string
    {
        $jenis = 'Order';
        if ($t->jenisTransaksi) {
            $jenis = (string) ($t->jenisTransaksi->nama ?: $t->jenisTransaksi->kode);
        }

        $snap = is_array($t->snapshot_produk) ? $t->snapshot_produk : [];
        $namaPaket = (string) ($snap['nama_paket'] ?? $snap['tipe'] ?? $snap['kategori_paket'] ?? '');
        $total = $t->total_biaya !== null
            ? 'Rp '.number_format((float) $t->total_biaya, 0, ',', '.')
            : '-';

        $lines = [
            '🔔 *Pesanan baru*',
            '',
            'Jenis: '.$jenis,
            'Kode: '.($t->kode_transaksi ?? '-'),
            'Nama: '.($t->nama_lengkap ?: '-'),
            'WA pemesan: '.($t->no_whatsapp ?: '-'),
        ];
        if (trim($namaPaket) !== '') {
            $lines[] = 'Paket / ringkas: '.trim($namaPaket);
        }
        $lines[] = 'Total: '.$total;
        $lines[] = '';
        $lines[] = 'Silakan cek di panel admin untuk detail lengkap.';

        return implode("\n", $lines);
    }
}
