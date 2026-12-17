<?php

namespace Tests\Feature;

use App\Models\FieldReport;
use App\Models\Project;
use App\Models\ProjectStage;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class HandoverTest extends TestCase
{
    use RefreshDatabase;

    #[TestWith(['jpg'])]
    #[TestWith(['png'])]
    #[TestWith(['webp'])]
    public function test_only_admin_downloads_pdf_after_handover_tasks_are_done(string $extension): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin_proyek']);
        $project = Project::factory()->for($admin, 'creator')->create();
        $stage = ProjectStage::factory()->for($project)->create(['name' => 'Serah terima', 'order' => 5]);
        $task = Task::factory()->for($stage, 'stage')->create();
        $url = "/api/projects/{$project->id}/handover-pdf";
        $this->getJson($url)->assertUnauthorized();
        $this->actingAs($task->assignee)->getJson($url)->assertForbidden();
        $this->actingAs($admin)->getJson($url)->assertUnprocessable()->assertJsonValidationErrors('stage');
        $this->patchJson("/api/tasks/{$task->id}/status", ['status' => 'done'])->assertOk();
        $report = FieldReport::factory()->for($project)->create();
        $name = 'pemasangan.'.$extension;
        $path = UploadedFile::fake()->image($name)->store('reports', 'public');
        $report->photos()->create(['path' => $path, 'original_name' => $name]);
        $response = $this->get($url)->assertOk()->assertHeader('Content-Type', 'application/pdf');
        $this->assertStringStartsWith('%PDF-', $response->getContent());
        $this->assertStringContainsString('/Subtype /Image', $response->getContent());
        Storage::disk('public')->assertExists($path);
    }

    public function test_empty_handover_stage_cannot_generate_pdf(): void
    {
        $admin = User::factory()->create(['role' => 'admin_proyek']);
        $project = Project::factory()->create();
        ProjectStage::factory()->for($project)->create(['name' => 'Serah terima', 'order' => 5]);
        $this->actingAs($admin)->getJson("/api/projects/{$project->id}/handover-pdf")
            ->assertUnprocessable()->assertJsonValidationErrors('stage');
    }

    public function test_pdf_template_escapes_project_and_report_input(): void
    {
        $project = Project::factory()->create(['name' => '<script>alert(1)</script>']);
        $project->load('creator', 'stages.tasks');
        $html = view('pdf.handover', ['project' => $project, 'photos' => collect()])->render();
        $this->assertStringNotContainsString('<script>alert(1)</script>', $html);
        $this->assertStringContainsString('&lt;script&gt;alert(1)&lt;/script&gt;', $html);
    }
}
