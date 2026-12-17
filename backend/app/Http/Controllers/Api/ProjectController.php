<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProjectRequest;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Models\ReportPhoto;
use App\Services\ProjectProgress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

class ProjectController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Project::class);

        return ProjectResource::collection(ProjectProgress::query()->latest('id')->paginate(12));
    }

    public function store(ProjectRequest $request): JsonResponse
    {
        $project = DB::transaction(function () use ($request) {
            $project = $request->user()->projects()->create($request->validated());
            foreach (Project::STAGES as $index => $name) {
                $project->stages()->create(['name' => $name, 'order' => $index + 1]);
            }

            return $project;
        });

        return $this->resource($project)->response()->setStatusCode(201);
    }

    public function show(Project $project): ProjectResource
    {
        Gate::authorize('view', $project);

        return $this->resource($project);
    }

    public function update(ProjectRequest $request, Project $project): ProjectResource
    {
        $project->update($request->validated());

        return $this->resource($project);
    }

    public function destroy(Project $project): Response
    {
        Gate::authorize('delete', $project);
        $paths = ReportPhoto::whereHas('fieldReport', fn ($query) => $query->where('project_id', $project->id))->pluck('path')->all();
        DB::transaction(fn () => $project->delete());
        Storage::disk('public')->delete($paths);

        return response()->noContent();
    }

    private function resource(Project $project): ProjectResource
    {
        return new ProjectResource(ProjectProgress::query()
            ->with('stages.tasks.assignee')
            ->findOrFail($project->id));
    }
}
