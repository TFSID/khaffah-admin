<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('master_wisata_m', function (Blueprint $table) {
            $table->id();
            $table->string('nama_paket', 150);
            $table->string('slug', 120)->unique()->comment('Identifier untuk frontend, e.g. wisata-turki-7h6m');
            $table->unsignedSmallInteger('durasi_hari')->default(1);
            $table->unsignedSmallInteger('durasi_malam')->default(0);
            $table->unsignedBigInteger('harga_paket')->default(0)->comment('Harga paket (IDR)');
            $table->text('deskripsi')->nullable();
            $table->json('itinerary')->nullable()->comment('Array lokasi, contoh ["Istanbul","Cappadocia"]');
            $table->string('foto', 500)->nullable()->comment('Path file di storage public');
            $table->string('foto_url', 800)->nullable()->comment('Alternatif: URL gambar eksternal');
            $table->unsignedSmallInteger('urutan')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('master_wisata_m');
    }
};

