<?php

namespace Database\Seeders;

use App\Models\Project;
use App\Models\User;
use App\Services\ProjectProgress;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $admin = User::firstOrCreate(['email' => 'admin@crm.test'], [
                'name' => 'Admin Proyek', 'password' => 'Password123!', 'role' => 'admin_proyek',
            ]);
            $team = collect([
                ['name' => 'Budi Santoso', 'email' => 'budi@crm.test'],
                ['name' => 'Siti Rahma', 'email' => 'siti@crm.test'],
            ])->map(fn ($user) => User::firstOrCreate(['email' => $user['email']], [
                ...$user, 'password' => 'Password123!', 'role' => 'tim_lapangan',
            ]));

            $examples = [
                ['name' => 'Interior Kantor Nusantara', 'customer_name' => 'PT Nusantara Digital', 'location' => 'Jl. Sudirman No. 24, Jakarta', 'value' => '185000000', 'target_date' => today()->addDays(21), 'status' => 'active', 'done' => 3],
                ['name' => 'Signage Toko Merdeka', 'customer_name' => 'Toko Merdeka', 'location' => 'Jl. Merdeka No. 8, Bandung', 'value' => '45000000', 'target_date' => today()->subDays(5), 'status' => 'active', 'done' => 2],
                ['name' => 'Partisi Klinik Sehat', 'customer_name' => 'Klinik Sehat Bersama', 'location' => 'Jl. Pemuda No. 12, Bekasi', 'value' => '78000000', 'target_date' => today()->subDays(2), 'status' => 'completed', 'done' => 10],
            ];
            $titles = [
                ['Ukur lokasi dan dokumentasi', 'Konfirmasi ukuran dengan pelanggan'],
                ['Siapkan material produksi', 'Periksa kualitas hasil produksi'],
                ['Kemas material dengan aman', 'Kirim material ke lokasi'],
                ['Pasang material sesuai gambar', 'Periksa kerapian pemasangan'],
                ['Inspeksi bersama pelanggan', 'Selesaikan serah terima pemasangan'],
            ];
            foreach ($examples as $example) {
                if (Project::where('name', $example['name'])->where('created_by', $admin->id)->exists()) {
                    continue;
                }
                $done = $example['done'];
                unset($example['done']);
                $project = $admin->projects()->create($example);
                foreach (Project::STAGES as $index => $name) {
                    $stage = $project->stages()->create(['name' => $name, 'order' => $index + 1]);
                    foreach ($titles[$index] as $taskIndex => $title) {
                        $position = $index * 2 + $taskIndex;
                        $stage->tasks()->create([
                            'title' => $title,
                            'description' => 'Kerjakan sesuai hasil penawaran dan standar pemasangan. Dokumentasikan hasil di laporan lapangan.',
                            'assignee_id' => $team[$taskIndex]->id,
                            'due_date' => $project->target_date->copy()->subDays((4 - $index) * 2),
                            'status' => $position < $done ? 'done' : ($position === $done ? 'in_progress' : 'todo'),
                        ]);
                    }
                    app(ProjectProgress::class)->sync($stage);
                }
            }
        });
    }
}
