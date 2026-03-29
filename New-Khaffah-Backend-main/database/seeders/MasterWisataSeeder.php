<?php

namespace Database\Seeders;

use App\Models\MasterWisata;
use Illuminate\Database\Seeder;

class MasterWisataSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            [
                'nama_paket' => 'Wisata Turki',
                'slug' => 'wisata-turki',
                'durasi_hari' => 7,
                'durasi_malam' => 6,
                'harga_paket' => 0,
                'deskripsi' => 'Paket wisata Turki (contoh). Silakan sesuaikan detail & harga.',
                'itinerary' => ['Istanbul', 'Bursa', 'Cappadocia'],
                'foto' => null,
                'foto_url' => null,
                'urutan' => 1,
                'is_active' => true,
            ],
            [
                'nama_paket' => 'Wisata Dubai',
                'slug' => 'wisata-dubai',
                'durasi_hari' => 5,
                'durasi_malam' => 4,
                'harga_paket' => 0,
                'deskripsi' => 'Paket wisata Dubai (contoh). Silakan sesuaikan detail & harga.',
                'itinerary' => ['Dubai City Tour', 'Desert Safari', 'Abu Dhabi'],
                'foto' => null,
                'foto_url' => null,
                'urutan' => 2,
                'is_active' => true,
            ],
        ];

        foreach ($items as $item) {
            MasterWisata::updateOrCreate(
                ['slug' => $item['slug']],
                $item
            );
        }
    }
}

