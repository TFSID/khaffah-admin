<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MasterPerlengkapan extends Model
{
    protected $table = 'master_perlengkapan_m';

    protected $fillable = [
        'nama_layanan',
        'slug',
        'jenis_perlengkapan',
        'deskripsi',
        'harga',
        'urutan',
        'is_active',
    ];

    protected $casts = [
        'harga' => 'integer',
        'is_active' => 'boolean',
    ];
}

