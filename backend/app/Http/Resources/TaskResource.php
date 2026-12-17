<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_stage_id' => $this->project_stage_id,
            'title' => $this->title,
            'description' => $this->description,
            'assignee_id' => $this->assignee_id,
            'assignee' => new UserResource($this->whenLoaded('assignee')),
            'due_date' => $this->due_date->toDateString(),
            'status' => $this->status,
            'stage' => $this->whenLoaded('stage', fn () => [
                'id' => $this->stage->id,
                'name' => $this->stage->name,
                'order' => $this->stage->order,
            ]),
            'project' => $this->whenLoaded('stage', fn () => [
                'id' => $this->stage->project->id,
                'name' => $this->stage->project->name,
                'location' => $this->stage->project->location,
            ]),
        ];
    }
}
