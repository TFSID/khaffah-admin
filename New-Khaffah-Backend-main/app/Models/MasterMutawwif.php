<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MasterMutawwif extends Model
{
    protected $table = 'master_mutawwif_m';

    protected $fillable = [
        'nama_lengkap',
        'jenis_kelamin',
        'status_pernikahan',
        'grade',
        'foto',
        'harga_per_hari',
        'keterangan',
        'urutan',
        'is_active',
    ];

    protected $casts = [
        'harga_per_hari' => 'integer',
        'is_active' => 'boolean',
    ];
}

