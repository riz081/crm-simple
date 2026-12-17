<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $total = (int) $this->tasks_count;
        $done = (int) $this->done_tasks_count;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'customer_name' => $this->customer_name,
            'location' => $this->location,
            'value' => $this->value,
            'target_date' => $this->target_date->toDateString(),
            'status' => $this->status,
            'created_by' => $this->created_by,
            'tasks_count' => $total,
            'done_tasks_count' => $done,
            'progress' => $total > 0 ? round($done / $total * 100, 2) : 0,
            'is_overdue' => $this->isOverdue(),
            'stages' => StageResource::collection($this->whenLoaded('stages')),
        ];
    }
}
