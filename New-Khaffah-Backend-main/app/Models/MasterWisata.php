<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MasterWisata extends Model
{
    protected $table = 'master_wisata_m';

    protected $fillable = [
        'nama_paket',
        'slug',
        'durasi_hari',
        'durasi_malam',
        'harga_paket',
        'deskripsi',
        'itinerary',
        'foto',
        'foto_url',
        'urutan',
        'is_active',
    ];

    protected $casts = [
        'durasi_hari' => 'integer',
        'durasi_malam' => 'integer',
        'harga_paket' => 'integer',
        'itinerary' => 'array',
        'is_active' => 'boolean',
    ];
}

