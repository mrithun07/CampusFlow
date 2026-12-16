<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('announcements', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 40)->nullable()->unique();
            $table->string('title', 180);
            $table->text('description');
            $table->date('effective_date')->index();
            $table->string('priority', 24)->default('medium')->index();
            $table->string('target_scope', 24)->default('all')->index();
            $table->json('target_blocks')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('created_by_name', 120)->default('Hostel Warden');
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });

        Schema::create('user_notification_reads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('notification_key', 120);
            $table->timestamp('read_at');
            $table->timestamps();

            $table->unique(['user_id', 'notification_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_notification_reads');
        Schema::dropIfExists('announcements');
    }
};
