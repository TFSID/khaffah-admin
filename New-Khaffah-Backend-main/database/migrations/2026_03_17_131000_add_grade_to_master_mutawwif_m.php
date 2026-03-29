<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('master_mutawwif_m', function (Blueprint $table) {
            $table->enum('grade', ['junior', 'profesional'])->default('junior')->after('status_pernikahan');
        });
    }

    public function down(): void
    {
        Schema::table('master_mutawwif_m', function (Blueprint $table) {
            $table->dropColumn('grade');
        });
    }
};

