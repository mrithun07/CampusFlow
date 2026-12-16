<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('maintenance_categories', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->string('label', 80);
            $table->string('short_label', 40);
            $table->unsignedSmallInteger('sla_hours')->default(24);
            $table->string('description', 255)->nullable();
            $table->string('accent', 120)->nullable();
            $table->string('icon_tile', 120)->nullable();
            $table->string('bar_color', 80)->nullable();
            $table->string('chart_color', 24)->nullable();
            $table->timestamps();
        });

        Schema::create('staff_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('legacy_key', 40)->nullable()->unique();
            $table->string('staff_code', 40)->unique();
            $table->string('role_title', 120);
            $table->json('specialties');
            $table->json('blocks_covered')->nullable();
            $table->string('duty_status', 24)->default('on_duty')->index();
            $table->string('attendance_status', 24)->default('present')->index();
            $table->string('shift_label', 120)->nullable();
            $table->decimal('avg_resolution_hours', 5, 1)->default(4.0);
            $table->unsignedTinyInteger('sla_compliance')->default(94);
            $table->unsignedTinyInteger('max_concurrent_jobs')->default(4);
            $table->unsignedSmallInteger('baseline_resolved_month')->default(0);
            $table->decimal('rating', 3, 2)->default(4.80);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_profiles');
        Schema::dropIfExists('maintenance_categories');
    }
};
