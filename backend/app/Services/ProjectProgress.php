<?php

namespace App\Services;

use App\Models\Project;
use App\Models\ProjectStage;
use Illuminate\Database\Eloquent\Builder;

class ProjectProgress
{
    public static function query(): Builder
    {
        return Project::query()->withCount([
            'tasks',
            'tasks as done_tasks_count' => fn (Builder $query) => $query->where('tasks.status', 'done'),
        ]);
    }

    /** Called inside the same transaction as the task mutation. */
    public function sync(ProjectStage $stage): void
    {
        $statuses = $stage->tasks()->pluck('status');
        $status = match (true) {
            $statuses->isEmpty(), $statuses->every(fn ($status) => $status === 'todo') => 'todo',
            $statuses->every(fn ($status) => $status === 'done') => 'done',
            default => 'in_progress',
        };
        $stage->update(['status' => $status]);
    }
}
