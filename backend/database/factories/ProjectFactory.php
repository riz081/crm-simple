<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Project>
 */
class ProjectFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->company(),
            'customer_name' => fake()->company(),
            'location' => fake()->address(),
            'value' => '25000000.00',
            'target_date' => today()->addDays(14),
            'status' => 'active',
            'created_by' => User::factory()->state(['role' => 'admin_proyek']),
        ];
    }
}
