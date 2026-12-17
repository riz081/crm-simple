<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Services\ProjectProgress;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        Gate::authorize('viewAny', Project::class);
        $projects = ProjectProgress::query()->orderBy('target_date')->get();
        $overdue = $projects->filter(fn (Project $project) => $project->isOverdue())->values();

        return response()->json(['data' => [
            'active_projects' => $projects->where('status', 'active')->count(),
            'completed_projects' => $projects->where('status', 'completed')->count(),
            'overdue_count' => $overdue->count(),
            'projects' => ProjectResource::collection($projects),
            'overdue_projects' => ProjectResource::collection($overdue),
        ]]);
    }
}
