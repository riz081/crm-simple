<?php

namespace App\Models;

use Database\Factories\ProjectFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

#[Fillable(['name', 'customer_name', 'location', 'value', 'target_date', 'status', 'created_by'])]
class Project extends Model
{
    /** @use HasFactory<ProjectFactory> */
    use HasFactory;

    public const STAGES = ['Survei', 'Produksi', 'Kirim', 'Pasang', 'Serah terima'];

    protected function casts(): array
    {
        return ['value' => 'decimal:2', 'target_date' => 'date'];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function stages(): HasMany
    {
        return $this->hasMany(ProjectStage::class)->orderBy('order');
    }

    public function tasks(): HasManyThrough
    {
        return $this->hasManyThrough(Task::class, ProjectStage::class);
    }

    public function fieldReports(): HasMany
    {
        return $this->hasMany(FieldReport::class);
    }

    public function hasAssignee(User $user): bool
    {
        return $this->tasks()->where('assignee_id', $user->id)->exists();
    }

    public function isOverdue(): bool
    {
        return $this->status !== 'completed' && $this->target_date->lt(today());
    }
}
