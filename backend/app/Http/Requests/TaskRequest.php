<?php

namespace App\Http\Requests;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        $task = $this->route('task');

        return $task ? $this->user()->can('update', $task) : $this->user()->can('create', Task::class);
    }

    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'title' => [$required, 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'assignee_id' => [$required, 'required', 'integer', Rule::exists('users', 'id')->where('role', 'tim_lapangan')],
            'due_date' => [$required, 'required', 'date_format:Y-m-d'],
            'status' => ['sometimes', 'required', Rule::in(['todo', 'in_progress', 'done'])],
        ];
    }
}
