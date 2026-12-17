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
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['admin_proyek', 'tim_lapangan'])->default('tim_lapangan');
        });

        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('customer_name');
            $table->text('location');
            $table->decimal('value', 18, 2);
            $table->date('target_date');
            $table->enum('status', ['active', 'completed'])->default('active');
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->index(['status', 'target_date']);
        });

        Schema::create('project_stages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->unsignedSmallInteger('order');
            $table->enum('status', ['todo', 'in_progress', 'done'])->default('todo');
            $table->timestamps();
            $table->unique(['project_id', 'order']);
        });

        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_stage_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->foreignId('assignee_id')->constrained('users')->restrictOnDelete();
            $table->date('due_date');
            $table->enum('status', ['todo', 'in_progress', 'done'])->default('todo');
            $table->timestamps();
            $table->index('project_stage_id');
            $table->index(['assignee_id', 'due_date']);
        });

        Schema::create('field_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('task_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->date('report_date');
            $table->text('notes');
            $table->timestamps();
            $table->index(['project_id', 'report_date']);
        });

        Schema::create('report_photos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('field_report_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->string('original_name');
            $table->timestamps();
            $table->index('field_report_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('report_photos');
        Schema::dropIfExists('field_reports');
        Schema::dropIfExists('tasks');
        Schema::dropIfExists('project_stages');
        Schema::dropIfExists('projects');
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('role'));
    }
};
