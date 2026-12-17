<?php

namespace Database\Factories;

use App\Models\FieldReport;
use App\Models\ReportPhoto;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ReportPhoto>
 */
class ReportPhotoFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'field_report_id' => FieldReport::factory(),
            'path' => 'reports/example.jpg',
            'original_name' => 'example.jpg',
        ];
    }
}
