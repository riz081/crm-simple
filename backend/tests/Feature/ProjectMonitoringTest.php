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

class ProjectMonitoringTest extends TestCase
{
    use RefreshDatabase;

    public function test_protected_endpoints_return_401_without_authentication(): void
    {
        $this->getJson('/api/projects')->assertUnauthorized();
        $this->getJson('/api/my-tasks')->assertUnauthorized();
        $this->getJson('/api/dashboard')->assertUnauthorized();
    }

    #[TestWith(['admin_proyek'])]
    #[TestWith(['tim_lapangan'])]
    public function test_both_roles_can_login_and_logout(string $role): void
    {
        $user = User::factory()->create(['role' => $role, 'password' => 'Password123!']);
        $this->withHeader('Origin', 'http://localhost:3000')
            ->postJson('/api/login', ['email' => $user->email, 'password' => 'Password123!'])
            ->assertOk()->assertJsonPath('data.role', $role)->assertJsonMissingPath('data.password');
        $this->getJson('/api/me')->assertOk()->assertJsonPath('data.id', $user->id);
        $this->postJson('/api/logout')->assertOk();
        $this->assertGuest('web');
    }

    public function test_invalid_login_returns_validation_error(): void
    {
        $this->withHeader('Origin', 'http://localhost:3000')
            ->postJson('/api/login', ['email' => 'missing@crm.test', 'password' => 'wrong'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_login_is_rate_limited_and_requires_stateful_origin(): void
    {
        $this->postJson('/api/login', ['email' => 'origin@crm.test', 'password' => 'wrong'])->assertStatus(419);
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->withHeader('Origin', 'http://localhost:3000')
                ->postJson('/api/login', ['email' => 'limited@crm.test', 'password' => 'wrong'])->assertUnprocessable();
        }
        $this->postJson('/api/login', ['email' => 'limited@crm.test', 'password' => 'wrong'])->assertTooManyRequests();
    }

    #[TestWith(['todo', 'todo'])]
    #[TestWith(['in_progress', 'in_progress'])]
    #[TestWith(['done', 'in_progress'])]
    public function test_stage_status_is_derived_from_all_its_tasks(string $newStatus, string $expected): void
    {
        $task = Task::factory()->create();
        Task::factory()->for($task->stage, 'stage')->create(['status' => 'todo']);
        $this->actingAs($task->assignee)->patchJson("/api/tasks/{$task->id}/status", ['status' => $newStatus])->assertOk();
        $this->assertDatabaseHas('project_stages', ['id' => $task->project_stage_id, 'status' => $expected]);
        $this->patchJson("/api/tasks/{$task->id}/status", ['status' => 'invalid'])->assertUnprocessable()->assertJsonValidationErrors('status');
    }

    public function test_admin_creates_project_with_five_ordered_stages_and_zero_progress(): void
    {
        $admin = User::factory()->create(['role' => 'admin_proyek']);
        $response = $this->actingAs($admin)->postJson('/api/projects', [
            'name' => 'Kantor Baru', 'customer_name' => 'PT Contoh', 'location' => 'Jakarta',
            'value' => '125000000.50', 'target_date' => '2027-01-31', 'created_by' => 999,
        ])->assertCreated()->assertJsonPath('data.progress', 0)
            ->assertJsonPath('data.created_by', $admin->id)
            ->assertJsonPath('data.value', '125000000.50')
            ->assertJsonCount(5, 'data.stages');
        $this->assertSame(Project::STAGES, array_column($response->json('data.stages'), 'name'));
        $this->assertSame([1, 2, 3, 4, 5], array_column($response->json('data.stages'), 'order'));
        $this->assertDatabaseCount('projects', 1);
        $this->assertDatabaseCount('project_stages', 5);
    }

    public function test_field_team_cannot_manage_projects_tasks_users_or_dashboard(): void
    {
        $team = User::factory()->create(['role' => 'tim_lapangan']);
        $task = Task::factory()->create();
        $project = $task->stage->project;
        $url = "/api/projects/{$project->id}/stages/{$task->project_stage_id}/tasks";
        $this->actingAs($team)->getJson('/api/projects')->assertForbidden();
        $this->getJson("/api/projects/{$project->id}")->assertForbidden();
        $this->postJson('/api/projects', [])->assertForbidden();
        $this->patchJson("/api/projects/{$project->id}", ['name' => 'Hacked'])->assertForbidden();
        $this->deleteJson("/api/projects/{$project->id}")->assertForbidden();
        $this->getJson('/api/dashboard')->assertForbidden();
        $this->getJson('/api/users')->assertForbidden();
        $this->getJson($url)->assertForbidden();
        $this->postJson($url, [])->assertForbidden();
        $this->patchJson($url."/{$task->id}", ['title' => 'Hacked'])->assertForbidden();
        $this->deleteJson($url."/{$task->id}")->assertForbidden();
    }

    public function test_only_pic_or_admin_updates_status_and_mine_excludes_other_users(): void
    {
        $owner = User::factory()->create(['role' => 'tim_lapangan']);
        $other = User::factory()->create(['role' => 'tim_lapangan']);
        $task = Task::factory()->for($owner, 'assignee')->create();
        Task::factory()->for($other, 'assignee')->create();
        $this->actingAs($other)->patchJson("/api/tasks/{$task->id}/status", ['status' => 'done'])->assertForbidden();
        $this->actingAs($owner)->getJson('/api/my-tasks')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $task->id);
        $this->patchJson("/api/tasks/{$task->id}/status", ['status' => 'done', 'assignee_id' => $other->id])->assertOk();
        $this->assertDatabaseHas('tasks', ['id' => $task->id, 'status' => 'done', 'assignee_id' => $owner->id]);
        $this->assertDatabaseHas('project_stages', ['id' => $task->project_stage_id, 'status' => 'done']);
        $admin = User::factory()->create(['role' => 'admin_proyek']);
        $this->actingAs($admin)->patchJson("/api/tasks/{$task->id}/status", ['status' => 'todo'])->assertOk();
        $this->assertDatabaseHas('project_stages', ['id' => $task->project_stage_id, 'status' => 'todo']);
    }

    public function test_my_tasks_returns_newest_created_first_with_descending_id_for_ties(): void
    {
        $this->travelTo(now()->setDate(2026, 12, 17)->setTime(10, 0));
        $owner = User::factory()->create(['role' => 'tim_lapangan']);
        $first = Task::factory()->for($owner, 'assignee')->create([
            'created_at' => now()->subDay(), 'due_date' => today()->addDays(5),
        ]);
        $second = Task::factory()->for($owner, 'assignee')->create([
            'created_at' => now()->subDay(), 'due_date' => today()->addDays(10),
        ]);
        $older = Task::factory()->for($owner, 'assignee')->create([
            'created_at' => now()->subDays(2), 'updated_at' => now(), 'due_date' => today(),
        ]);
        Task::factory()->create(['created_at' => now()]);

        $response = $this->actingAs($owner)->getJson('/api/my-tasks')
            ->assertOk()->assertJsonCount(3, 'data');

        $this->assertSame([$second->id, $first->id, $older->id], array_column($response->json('data'), 'id'));
    }

    public function test_nested_task_crud_enforces_scope_and_recalculates_stage(): void
    {
        $admin = User::factory()->create(['role' => 'admin_proyek']);
        $pic = User::factory()->create(['role' => 'tim_lapangan']);
        $stage = ProjectStage::factory()->create();
        $url = "/api/projects/{$stage->project_id}/stages/{$stage->id}/tasks";
        $data = ['title' => 'Ukur lokasi', 'description' => 'Gunakan meteran', 'assignee_id' => $pic->id, 'due_date' => '2027-01-10'];
        $id = $this->actingAs($admin)->postJson($url, $data)->assertCreated()->json('data.id');
        $this->getJson($url)->assertOk()->assertJsonCount(1, 'data');
        $this->patchJson($url."/{$id}", ['title' => 'Ukur ulang', 'status' => 'in_progress'])->assertOk()->assertJsonPath('data.title', 'Ukur ulang');
        $this->assertDatabaseHas('project_stages', ['id' => $stage->id, 'status' => 'in_progress']);
        $foreign = ProjectStage::factory()->create();
        $this->patchJson("/api/projects/{$foreign->project_id}/stages/{$stage->id}/tasks/{$id}", ['title' => 'Wrong project'])->assertNotFound();
        $this->patchJson("/api/projects/{$foreign->project_id}/stages/{$foreign->id}/tasks/{$id}", ['title' => 'Wrong stage'])->assertNotFound();
        $this->deleteJson($url."/{$id}")->assertNoContent();
        $this->assertDatabaseMissing('tasks', ['id' => $id]);
        $this->assertDatabaseHas('project_stages', ['id' => $stage->id, 'status' => 'todo']);
    }

    public function test_project_and_task_validation_rejects_invalid_input(): void
    {
        $admin = User::factory()->create(['role' => 'admin_proyek']);
        $this->actingAs($admin)->postJson('/api/projects', [])->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'customer_name', 'location', 'value', 'target_date']);
        $project = Project::factory()->create();
        $this->patchJson("/api/projects/{$project->id}", ['value' => -1, 'status' => 'invalid'])->assertUnprocessable()->assertJsonValidationErrors(['value', 'status']);
        $stage = ProjectStage::factory()->for($project)->create();
        $this->postJson("/api/projects/{$project->id}/stages/{$stage->id}/tasks", [
            'title' => 'Test', 'assignee_id' => $admin->id, 'due_date' => 'invalid', 'status' => 'invalid',
        ])->assertUnprocessable()->assertJsonValidationErrors(['assignee_id', 'due_date', 'status']);
    }

    public function test_dashboard_counts_progress_and_overdue_using_business_date(): void
    {
        $this->travelTo(now()->setDate(2026, 12, 17)->setTime(10, 0));
        $admin = User::factory()->create(['role' => 'admin_proyek']);
        $project = Project::factory()->create(['target_date' => '2026-12-16']);
        $stage = ProjectStage::factory()->for($project)->create();
        Task::factory()->count(4)->for($stage, 'stage')->sequence(['status' => 'done'], ['status' => 'todo'], ['status' => 'todo'], ['status' => 'todo'])->create();
        Project::factory()->create(['target_date' => '2026-12-01', 'status' => 'completed']);
        Project::factory()->create(['target_date' => '2026-12-17']);
        $this->actingAs($admin)->getJson('/api/dashboard')->assertOk()
            ->assertJsonPath('data.active_projects', 2)->assertJsonPath('data.completed_projects', 1)
            ->assertJsonPath('data.overdue_count', 1)->assertJsonPath('data.overdue_projects.0.id', $project->id)
            ->assertJsonPath('data.overdue_projects.0.progress', 25);
        $this->getJson("/api/projects/{$project->id}")->assertOk()->assertJsonPath('data.progress', 25);
    }

    public function test_assigned_team_uploads_multiple_photos_and_admin_reads_them(): void
    {
        Storage::fake('public');
        $task = Task::factory()->create();
        $this->actingAs($task->assignee);
        $response = $this->post('/api/field-reports', [
            'project_id' => $task->stage->project_id, 'task_id' => $task->id,
            'notes' => 'Pemasangan sisi depan selesai.',
            'photos' => [UploadedFile::fake()->image('depan.jpg'), UploadedFile::fake()->image('samping.png')],
        ], ['Accept' => 'application/json'])->assertCreated()->assertJsonCount(2, 'data.photos');
        $this->assertDatabaseHas('field_reports', ['id' => $response->json('data.id'), 'user_id' => $task->assignee_id, 'task_id' => $task->id]);
        $this->assertDatabaseCount('report_photos', 2);
        Storage::disk('public')->assertExists(FieldReport::first()->photos->pluck('path')->all());
        $admin = User::factory()->create(['role' => 'admin_proyek']);
        $this->actingAs($admin)->getJson("/api/projects/{$task->stage->project_id}/field-reports")
            ->assertOk()->assertJsonPath('data.0.notes', 'Pemasangan sisi depan selesai.')->assertJsonCount(2, 'data.0.photos');
    }

    public function test_report_without_task_is_allowed_for_assigned_project(): void
    {
        Storage::fake('public');
        $task = Task::factory()->create();
        $this->actingAs($task->assignee)->postJson('/api/field-reports', [
            'project_id' => $task->stage->project_id, 'notes' => 'Laporan proyek harian',
            'photos' => [UploadedFile::fake()->image('lokasi.jpg')],
        ])->assertCreated()->assertJsonPath('data.task_id', null);
        Storage::disk('public')->assertExists(FieldReport::first()->photos->first()->path);
    }

    public function test_reports_reject_foreign_projects_tasks_invalid_photos_and_future_dates(): void
    {
        Storage::fake('public');
        $task = Task::factory()->create();
        $other = Task::factory()->for($task->assignee, 'assignee')->create();
        $stranger = User::factory()->create(['role' => 'tim_lapangan']);
        $payload = ['project_id' => $task->stage->project_id, 'notes' => 'Test', 'photos' => [UploadedFile::fake()->image('foto.jpg')]];
        $this->actingAs($stranger)->postJson('/api/field-reports', $payload)->assertForbidden();
        $this->getJson("/api/projects/{$task->stage->project_id}/field-reports")->assertForbidden();
        $this->actingAs($task->assignee)->postJson('/api/field-reports', [...$payload, 'task_id' => $other->id])->assertUnprocessable()->assertJsonValidationErrors('task_id');
        $this->postJson('/api/field-reports', [...$payload, 'photos' => [UploadedFile::fake()->create('bad.svg', 1, 'image/svg+xml')]])
            ->assertUnprocessable()->assertJsonValidationErrors('photos.0');
        $this->postJson('/api/field-reports', [...$payload, 'photos' => [UploadedFile::fake()->image('large.jpg')->size(5121)]])
            ->assertUnprocessable()->assertJsonValidationErrors('photos.0');
        $this->postJson('/api/field-reports', [...$payload, 'photos' => []])->assertUnprocessable()->assertJsonValidationErrors('photos');
        $this->postJson('/api/field-reports', [...$payload, 'report_date' => today()->addDay()->toDateString()])->assertUnprocessable()->assertJsonValidationErrors('report_date');
        $this->assertDatabaseCount('field_reports', 0);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_admin_updates_and_deletes_project_with_cascaded_records_and_files(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin_proyek']);
        $task = Task::factory()->create();
        $report = FieldReport::factory()->create(['project_id' => $task->stage->project_id, 'task_id' => $task->id]);
        Storage::disk('public')->put('reports/test.jpg', 'test');
        $report->photos()->create(['path' => 'reports/test.jpg', 'original_name' => 'test.jpg']);
        $this->actingAs($admin)->patchJson("/api/projects/{$task->stage->project_id}", ['name' => 'Revisi', 'status' => 'completed'])
            ->assertOk()->assertJsonPath('data.name', 'Revisi')->assertJsonPath('data.status', 'completed');
        $this->deleteJson("/api/projects/{$task->stage->project_id}")->assertNoContent();
        $this->assertDatabaseMissing('projects', ['id' => $task->stage->project_id]);
        $this->assertDatabaseMissing('tasks', ['id' => $task->id]);
        $this->assertDatabaseMissing('field_reports', ['id' => $report->id]);
        $this->assertDatabaseCount('report_photos', 0);
        Storage::disk('public')->assertMissing('reports/test.jpg');
    }

    public function test_seeder_is_idempotent_and_creates_complete_demo(): void
    {
        $this->seed();
        $this->seed();
        $this->assertDatabaseCount('users', 3);
        $this->assertDatabaseCount('projects', 3);
        $this->assertDatabaseCount('project_stages', 15);
        $this->assertDatabaseCount('tasks', 30);
        $this->assertSame(1, Project::where('status', 'active')->whereDate('target_date', '<', today())->count());
    }
}
