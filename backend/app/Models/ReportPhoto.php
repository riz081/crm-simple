<?php

namespace App\Models;

use Database\Factories\ReportPhotoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['path', 'original_name'])]
class ReportPhoto extends Model
{
    /** @use HasFactory<ReportPhotoFactory> */
    use HasFactory;

    public function fieldReport(): BelongsTo
    {
        return $this->belongsTo(FieldReport::class);
    }
}
