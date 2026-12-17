<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class FieldReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->role === 'tim_lapangan';
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'task_id' => ['nullable', 'integer', Rule::exists('tasks', 'id')->where('assignee_id', $this->user()->id)],
            'report_date' => ['sometimes', 'required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'notes' => ['required', 'string', 'max:10000'],
            'photos' => ['required', 'array', 'min:1', 'max:10'],
            'photos.*' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:5120'],
        ];
    }
}
