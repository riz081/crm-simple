<?php

namespace App\Http\Requests;

use App\Models\Project;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        $project = $this->route('project');

        return $project
            ? $this->user()->can('update', $project)
            : $this->user()->can('create', Project::class);
    }

    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$required, 'required', 'string', 'max:255'],
            'customer_name' => [$required, 'required', 'string', 'max:255'],
            'location' => [$required, 'required', 'string', 'max:2000'],
            'value' => [$required, 'required', 'numeric', 'min:0', 'max:9999999999999999.99', 'decimal:0,2'],
            'target_date' => [$required, 'required', 'date_format:Y-m-d'],
            'status' => ['sometimes', 'required', Rule::in(['active', 'completed'])],
        ];
    }
}
