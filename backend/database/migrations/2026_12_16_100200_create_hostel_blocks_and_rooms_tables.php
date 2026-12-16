<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hostel_blocks', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->string('name', 64)->unique();
            $table->string('code', 64);
            $table->string('gender', 12)->index(); // boys | girls
            $table->string('desk_label', 100);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('hostel_rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('hostel_block_id')->constrained('hostel_blocks')->cascadeOnDelete();
            $table->string('room_number', 64);
            $table->string('floor', 64)->default('Configurable');
            $table->string('room_type', 32)->default('student_room');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['hostel_block_id', 'room_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hostel_rooms');
        Schema::dropIfExists('hostel_blocks');
    }
};
