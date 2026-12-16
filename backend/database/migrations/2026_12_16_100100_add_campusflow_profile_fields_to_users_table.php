<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('code', 40)->nullable()->unique()->after('id');
            $table->string('role', 24)->default('student')->index()->after('password');
            $table->string('gender', 12)->nullable()->index()->after('role');
            $table->string('department', 120)->nullable()->after('gender');
            $table->string('hostel_block', 64)->nullable()->index()->after('department');
            $table->string('room_number', 64)->nullable()->after('hostel_block');
            $table->string('floor', 64)->nullable()->after('room_number');
            $table->string('phone', 48)->nullable()->after('floor');
            $table->string('initials', 8)->nullable()->after('phone');
            $table->boolean('is_demo')->default(false)->after('initials');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'code',
                'role',
                'gender',
                'department',
                'hostel_block',
                'room_number',
                'floor',
                'phone',
                'initials',
                'is_demo',
            ]);
        });
    }
};
