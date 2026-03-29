<?php

namespace Database\Seeders;

use App\Models\MasterMutawwif;
use Illuminate\Database\Seeder;

class MasterMutawwifSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            [
                'nama_lengkap' => 'Mutawwif Laki-laki (Sample)',
                'jenis_kelamin' => 'laki',
                'status_pernikahan' => 'menikah',
                'grade' => 'profesional',
                'harga_per_hari' => 350000,
                'keterangan' => 'Contoh data awal master mutawwif.',
                'urutan' => 1,
                'is_active' => true,
            ],
            [
                'nama_lengkap' => 'Mutawwif Perempuan (Sample)',
                'jenis_kelamin' => 'perempuan',
                'status_pernikahan' => 'lajang',
                'grade' => 'junior',
                'harga_per_hari' => 350000,
                'keterangan' => 'Contoh data awal master mutawwif.',
                'urutan' => 2,
                'is_active' => true,
            ],
        ];

        foreach ($items as $row) {
            MasterMutawwif::firstOrCreate(
                ['nama_lengkap' => $row['nama_lengkap']],
                $row
            );
        }
    }
}

