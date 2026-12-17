<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'name' => $this->name,
            'order' => $this->order,
            'status' => $this->status,
            'tasks' => TaskResource::collection($this->whenLoaded('tasks')),
        ];
    }
}
