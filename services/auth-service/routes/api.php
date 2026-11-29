<?php

use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
        Route::get('users', [AuthController::class, 'users']);
        Route::post('users', [AuthController::class, 'storeUser']);
        Route::post('users/{user}/validate', [AuthController::class, 'validateUser']);
        Route::delete('users/{user}', [AuthController::class, 'destroyUser']);
    });
});
