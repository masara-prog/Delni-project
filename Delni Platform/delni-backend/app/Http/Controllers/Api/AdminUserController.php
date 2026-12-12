<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Actor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

/**
 * Super-admin only endpoints for managing admin accounts and per-section permissions.
 */
class AdminUserController extends Controller
{
    private const ALLOWED_SECTIONS = [
        'scanner', 'companies', 'drivers', 'guides', 'tourists',
        'trips', 'vehicles', 'bookings', 'offers', 'private_trips',
        'hotels', 'restaurants', 'landmarks', 'reviews', 'analytics', 'inquiries_chat',
    ];

    private function ensureSuperAdmin()
    {
        $actor = Actor::user();
        $isSuper = $actor && ($actor->is_super_admin || strtolower((string) $actor->email) === 'masara2002@gmail.com');
        if (!$isSuper) {
            return response()->json([
                'status' => 'error',
                'message' => 'هذا الإجراء متاح لمدير النظام الرئيسي (مسرة) فقط.',
            ], 403);
        }
        return null;
    }

    public function index(Request $request)
    {
        if ($denied = $this->ensureSuperAdmin()) {
            return $denied;
        }

        $admins = User::orderByDesc('is_super_admin')->orderBy('id')->get()->map(fn (User $u) => [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'is_super_admin' => (bool) ($u->is_super_admin || strtolower((string) $u->email) === 'masara2002@gmail.com'),
            'permissions' => $u->permissions,
            'created_at' => $u->created_at?->toIso8601String(),
        ]);

        return response()->json(['status' => 'success', 'data' => $admins]);
    }

    public function store(Request $request)
    {
        if ($denied = $this->ensureSuperAdmin()) {
            return $denied;
        }

        $validated = $request->validate([
            'name' => 'required|string|min:2|max:120',
            'email' => 'required|email|max:150|unique:users,email',
            'password' => 'required|string|min:8|max:100',
            'permissions' => 'required|array|min:1',
            'permissions.*' => 'string',
        ], [
            'name.required' => 'اسم المشرف مطلوب',
            'email.required' => 'البريد الإلكتروني مطلوب',
            'email.email' => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.unique' => 'هذا البريد الإلكتروني مسجل مسبقاً كمشرف',
            'password.required' => 'كلمة المرور مطلوبة',
            'password.min' => 'كلمة المرور يجب ألا تقل عن 8 خانات',
            'permissions.required' => 'يرجى تحديد صلاحية واحدة على الأقل للمشرف الجديد',
            'permissions.min' => 'يرجى تحديد صلاحية واحدة على الأقل للمشرف الجديد',
        ]);

        $cleanPermissions = array_values(array_intersect($validated['permissions'], self::ALLOWED_SECTIONS));
        if (!$cleanPermissions) {
            return response()->json(['status' => 'error', 'message' => 'يرجى اختيار صلاحيات صالحة للمشرف'], 422);
        }

        $admin = User::create([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'password' => Hash::make($validated['password']),
            'is_super_admin' => false,
            'permissions' => $cleanPermissions,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => "تمت إضافة المشرف ({$admin->name}) وتحديد صلاحياته بنجاح.",
            'data' => [
                'id' => $admin->id,
                'name' => $admin->name,
                'email' => $admin->email,
                'is_super_admin' => false,
                'permissions' => $admin->permissions,
            ],
        ], 201);
    }

    public function updatePermissions(Request $request, int $id)
    {
        if ($denied = $this->ensureSuperAdmin()) {
            return $denied;
        }

        $target = User::find($id);
        if (!$target) {
            return response()->json(['status' => 'error', 'message' => 'المشرف غير موجود'], 404);
        }
        if ($target->is_super_admin || strtolower((string) $target->email) === 'masara2002@gmail.com') {
            return response()->json(['status' => 'error', 'message' => 'لا يمكن تقييد صلاحيات مدير النظام الرئيسي'], 422);
        }

        $validated = $request->validate([
            'permissions' => 'required|array|min:1',
            'permissions.*' => 'string',
        ], [
            'permissions.required' => 'يرجى تحديد صلاحية واحدة على الأقل',
            'permissions.min' => 'يرجى تحديد صلاحية واحدة على الأقل',
        ]);

        $cleanPermissions = array_values(array_intersect($validated['permissions'], self::ALLOWED_SECTIONS));
        $target->permissions = $cleanPermissions;
        $target->save();

        return response()->json([
            'status' => 'success',
            'message' => "تم تحديث صلاحيات المشرف ({$target->name}) بنجاح.",
            'data' => [
                'id' => $target->id,
                'name' => $target->name,
                'email' => $target->email,
                'is_super_admin' => false,
                'permissions' => $target->permissions,
            ],
        ]);
    }

    public function destroy(Request $request, int $id)
    {
        if ($denied = $this->ensureSuperAdmin()) {
            return $denied;
        }

        $target = User::find($id);
        if (!$target) {
            return response()->json(['status' => 'error', 'message' => 'المشرف غير موجود'], 404);
        }
        $actor = Actor::user();
        if ($target->is_super_admin || strtolower((string) $target->email) === 'masara2002@gmail.com' || ($actor && $target->id === $actor->id)) {
            return response()->json(['status' => 'error', 'message' => 'لا يمكن حذف حساب مدير النظام الرئيسي'], 422);
        }

        $name = $target->name;
        $target->tokens()->delete();
        $target->delete();

        return response()->json(['status' => 'success', 'message' => "تم حذف حساب المشرف ({$name}) بنجاح."]);
    }
}
