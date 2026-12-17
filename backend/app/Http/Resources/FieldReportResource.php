<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FieldReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'task_id' => $this->task_id,
            'task_title' => $this->whenLoaded('task', fn () => $this->task?->title),
            'user' => new UserResource($this->whenLoaded('user')),
            'report_date' => $this->report_date->toDateString(),
            'notes' => $this->notes,
            'photos' => $this->whenLoaded('photos', fn () => $this->photos->map(fn ($photo) => [
                'id' => $photo->id,
                'original_name' => $photo->original_name,
                'url' => '/storage/'.$photo->path,
            ])),
        ];
    }
}
