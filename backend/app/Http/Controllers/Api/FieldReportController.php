<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\FieldReportRequest;
use App\Http\Resources\FieldReportResource;
use App\Models\FieldReport;
use App\Models\Project;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class FieldReportController extends Controller
{
    public function index(Project $project): AnonymousResourceCollection
    {
        Gate::authorize('viewReports', $project);

        return FieldReportResource::collection($project->fieldReports()
            ->with(['user', 'task', 'photos'])->orderByDesc('report_date')->orderByDesc('id')->paginate(10));
    }

    public function store(FieldReportRequest $request): FieldReportResource
    {
        $project = Project::findOrFail($request->integer('project_id'));
        Gate::authorize('create', [FieldReport::class, $project]);
        if ($request->filled('task_id') && ! $project->tasks()->where('tasks.id', $request->integer('task_id'))->exists()) {
            throw ValidationException::withMessages(['task_id' => 'Tugas tidak berada pada proyek ini.']);
        }

        $paths = [];
        try {
            $report = DB::transaction(function () use ($request, &$paths) {
                $report = $request->user()->fieldReports()->create([
                    ...$request->safe()->only(['project_id', 'task_id', 'notes']),
                    'report_date' => $request->input('report_date', today()->toDateString()),
                ]);
                foreach ($request->file('photos') as $photo) {
                    $path = $photo->store('reports/'.$report->id, 'public');
                    if ($path === false) {
                        throw new \RuntimeException('Foto gagal disimpan.');
                    }
                    $paths[] = $path;
                    $report->photos()->create(['path' => $path, 'original_name' => $photo->getClientOriginalName()]);
                }

                return $report;
            });
        } catch (Throwable $exception) {
            Storage::disk('public')->delete($paths);
            throw $exception;
        }

        return new FieldReportResource($report->load(['user', 'task', 'photos']));
    }
}
