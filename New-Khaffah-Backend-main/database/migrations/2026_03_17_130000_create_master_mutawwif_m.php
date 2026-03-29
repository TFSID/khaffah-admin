<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('master_mutawwif_m', function (Blueprint $table) {
            $table->id();
            $table->string('nama_lengkap', 150);
            $table->enum('jenis_kelamin', ['laki', 'perempuan']);
            $table->enum('status_pernikahan', ['lajang', 'menikah', 'janda', 'duda', 'lainnya']);
            $table->string('foto', 500)->nullable()->comment('Path file di storage public');
            $table->unsignedBigInteger('harga_per_hari')->default(0)->comment('Harga layanan per hari (IDR)');
            $table->text('keterangan')->nullable();
            $table->unsignedSmallInteger('urutan')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('master_mutawwif_m');
    }
};

