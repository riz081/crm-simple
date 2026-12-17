<?php

namespace App\Policies;

use App\Models\Project;
use App\Models\User;

class FieldReportPolicy
{
    public function create(User $user, Project $project): bool
    {
        return $user->role === 'tim_lapangan' && $project->hasAssignee($user);
    }
}
