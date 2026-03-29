<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('hotel_m', function (Blueprint $table) {
            $table->enum('layanan_hotel', ['full_board', 'room_only', 'breakfast', 'half_board'])
                ->default('room_only')
                ->after('bintang');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('hotel_m', function (Blueprint $table) {
            $table->dropColumn('layanan_hotel');
        });
    }
};

