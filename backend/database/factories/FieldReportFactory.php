<?php

namespace Database\Factories;

use App\Models\FieldReport;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FieldReport>
 */
class FieldReportFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'task_id' => null,
            'user_id' => User::factory()->state(['role' => 'tim_lapangan']),
            'report_date' => today(),
            'notes' => fake()->paragraph(),
        ];
    }
}
