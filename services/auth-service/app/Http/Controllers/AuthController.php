<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    // Inscription publique : le compte créé a toujours le rôle "agent"
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
        ]);

        // Inscription publique : le compte est en attente de validation par l'administrateur
        $user = User::create($data + ['role' => 'agent']);

        return response()->json(['user' => $user, 'pending' => true], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Identifiants incorrects'], 401);
        }

        if (! $user->validated_at) {
            return response()->json(['message' => 'Compte en attente de validation par l\'administrateur.'], 403);
        }

        $token = $user->createToken('api')->plainTextToken;

        return response()->json(['user' => $user, 'token' => $token]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Déconnecté']);
    }

    public function me(Request $request)
    {
        return response()->json($request->user());
    }

    // Réservé à l'administrateur
    public function users(Request $request)
    {
        $this->onlyAdmin($request);

        return response()->json(User::orderBy('name')->get());
    }

    // Réservé à l'administrateur : crée un utilisateur avec le rôle voulu
    public function storeUser(Request $request)
    {
        $this->onlyAdmin($request);

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
            'role' => ['required', Rule::in(User::ROLES)],
            'service_id' => 'nullable|integer',
        ]);

        // Les comptes créés par l'administrateur sont actifs immédiatement
        $data['validated_at'] = now();

        return response()->json(User::create($data), 201);
    }

    // Réservé à l'administrateur : active un compte en attente
    public function validateUser(Request $request, User $user)
    {
        $this->onlyAdmin($request);

        $user->validated_at = now();
        $user->save();

        return response()->json($user);
    }

    // Réservé à l'administrateur : supprime un compte (refus d'accès)
    public function destroyUser(Request $request, User $user)
    {
        $this->onlyAdmin($request);

        abort_if($user->role === 'admin' || $user->id === $request->user()->id, 403, 'Suppression impossible');

        $user->delete();

        return response()->json(['message' => 'Compte supprimé']);
    }

    private function onlyAdmin(Request $request): void
    {
        abort_unless($request->user()->role === 'admin', 403, 'Accès réservé à l\'administrateur');
    }
}