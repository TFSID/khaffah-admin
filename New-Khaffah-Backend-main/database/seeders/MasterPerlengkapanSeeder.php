<?php

namespace Database\Seeders;

use App\Models\MasterPerlengkapan;
use Illuminate\Database\Seeder;

class MasterPerlengkapanSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            [
                'nama_layanan' => 'Perlengkapan Laki-laki',
                'slug' => 'perlengkapan-laki',
                'jenis_perlengkapan' => 'laki',
                'deskripsi' => 'Paket perlengkapan untuk jamaah laki-laki.',
                'harga' => 0,
                'urutan' => 1,
                'is_active' => true,
            ],
            [
                'nama_layanan' => 'Perlengkapan Perempuan',
                'slug' => 'perlengkapan-perempuan',
                'jenis_perlengkapan' => 'perempuan',
                'deskripsi' => 'Paket perlengkapan untuk jamaah perempuan.',
                'harga' => 0,
                'urutan' => 2,
                'is_active' => true,
            ],
        ];

        foreach ($items as $item) {
            MasterPerlengkapan::updateOrCreate(
                ['slug' => $item['slug']],
                $item
            );
        }
    }
}

