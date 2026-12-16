<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('complaints', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_code', 32)->unique();
            $table->string('title', 180);
            $table->text('description');
            $table->string('category', 40)->index();
            $table->string('priority', 24)->default('medium')->index();
            $table->string('status', 32)->default('submitted')->index();
            $table->foreignId('hostel_block_id')->nullable()->constrained('hostel_blocks')->nullOnDelete();
            $table->string('hostel_block', 64)->index();
            $table->string('room_number', 64);
            $table->string('floor', 64)->default('Configurable');
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('assigned_staff_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('preferred_slot', 80)->default('Anytime');
            $table->json('parts_used')->nullable();
            $table->timestamp('sla_due_at')->nullable()->index();
            $table->timestamp('resolved_at')->nullable();
            $table->string('approval_status', 24)->default('none')->index();
            $table->text('approval_reason')->nullable();
            $table->text('approval_note')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->unsignedTinyInteger('rating')->nullable();
            $table->text('student_feedback')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });

        Schema::create('complaint_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->string('file_name', 180);
            $table->string('file_path', 255)->nullable();
            $table->string('mime_type', 100)->nullable();
            $table->unsignedInteger('size_bytes')->default(0);
            $table->longText('external_url')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });

        Schema::create('complaint_timeline_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->string('status', 32);
            $table->string('label', 160);
            $table->text('note');
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name', 120);
            $table->boolean('is_demo')->default(false);
            $table->timestamp('event_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('complaint_timeline_events');
        Schema::dropIfExists('complaint_attachments');
        Schema::dropIfExists('complaints');
    }
};
