<?php

namespace Database\Factories;

use App\Models\ProjectStage;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_stage_id' => ProjectStage::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'assignee_id' => User::factory()->state(['role' => 'tim_lapangan']),
            'due_date' => today()->addDays(7),
            'status' => 'todo',
        ];
    }
}
