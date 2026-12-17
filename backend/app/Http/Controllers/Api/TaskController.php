<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TaskRequest;
use App\Http\Requests\TaskStatusRequest;
use App\Http\Resources\TaskResource;
use App\Models\Project;
use App\Models\ProjectStage;
use App\Models\Task;
use App\Services\ProjectProgress;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class TaskController extends Controller
{
    public function __construct(private ProjectProgress $progress) {}

    public function index(Project $project, ProjectStage $stage): AnonymousResourceCollection
    {
        Gate::authorize('view', $project);

        return TaskResource::collection($stage->tasks()->with('assignee')->get());
    }

    public function store(TaskRequest $request, Project $project, ProjectStage $stage): TaskResource
    {
        $task = DB::transaction(function () use ($request, $stage) {
            $stage = ProjectStage::whereKey($stage->id)->lockForUpdate()->firstOrFail();
            $task = $stage->tasks()->create($request->validated());
            $this->progress->sync($stage);

            return $task;
        });

        return new TaskResource($task->load('assignee'));
    }

    public function update(TaskRequest $request, Project $project, ProjectStage $stage, Task $task): TaskResource
    {
        DB::transaction(function () use ($request, $stage, $task) {
            $stage = ProjectStage::whereKey($stage->id)->lockForUpdate()->firstOrFail();
            $task->update($request->validated());
            $this->progress->sync($stage);
        });

        return new TaskResource($task->fresh()->load('assignee'));
    }

    public function destroy(Project $project, ProjectStage $stage, Task $task): Response
    {
        Gate::authorize('delete', $task);
        DB::transaction(function () use ($stage, $task) {
            $stage = ProjectStage::whereKey($stage->id)->lockForUpdate()->firstOrFail();
            $task->delete();
            $this->progress->sync($stage);
        });

        return response()->noContent();
    }

    public function updateStatus(TaskStatusRequest $request, Task $task): TaskResource
    {
        DB::transaction(function () use ($request, $task) {
            $stage = ProjectStage::whereKey($task->project_stage_id)->lockForUpdate()->firstOrFail();
            $task->update($request->validated());
            $this->progress->sync($stage);
        });

        return new TaskResource($task->fresh()->load('assignee', 'stage.project'));
    }

    public function mine(Request $request): AnonymousResourceCollection
    {
        abort_unless($request->user()->role === 'tim_lapangan', 403);

        return TaskResource::collection($request->user()->tasks()
            ->with(['assignee', 'stage.project'])->latest('created_at')->latest('id')->get());
    }
}
