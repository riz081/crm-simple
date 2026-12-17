<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\FieldReportController;
use App\Http\Controllers\Api\HandoverController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('me', [AuthController::class, 'me']);
    Route::get('users', [AuthController::class, 'users']);
    Route::apiResource('projects', ProjectController::class);
    Route::get('dashboard', DashboardController::class);
    Route::get('my-tasks', [TaskController::class, 'mine']);
    Route::patch('tasks/{task}/status', [TaskController::class, 'updateStatus']);
    Route::post('field-reports', [FieldReportController::class, 'store']);
    Route::get('projects/{project}/field-reports', [FieldReportController::class, 'index']);
    Route::get('projects/{project}/handover-pdf', HandoverController::class);

    Route::scopeBindings()->prefix('projects/{project}/stages/{stage}')->group(function () {
        Route::get('tasks', [TaskController::class, 'index']);
        Route::post('tasks', [TaskController::class, 'store']);
        Route::patch('tasks/{task}', [TaskController::class, 'update']);
        Route::delete('tasks/{task}', [TaskController::class, 'destroy']);
    });
});
