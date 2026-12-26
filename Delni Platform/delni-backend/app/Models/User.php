<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, HasApiTokens;

    protected $fillable = [
        'name',
        'email',
        'password',
        'is_super_admin',
        'permissions',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
    ];

    // No "remember me" sessions: admins sign in with API tokens, and the users table has no remember_token column
    protected $rememberTokenName = '';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'is_super_admin' => 'boolean',
        ];
    }

    /*
     * An admin's sections are rows of admin_permissions (one per section), not a list kept in one field.
     * $user->permissions reads them as an array; assigning an array (also through create()) is written
     * to that table when the user is saved.
     */
    protected $appends = ['permissions'];

    private ?array $pendingPermissions = null;

    /**
     * null = no admin_permissions rows: the original admin account with every section, as the old empty
     * permissions field meant (a sub-admin is always created with at least one section).
     */
    public function getPermissionsAttribute(): ?array
    {
        if ($this->pendingPermissions !== null) {
            return $this->pendingPermissions;
        }
        if (!$this->exists) {
            return [];
        }
        $rows = \Illuminate\Support\Facades\DB::table('admin_permissions')->where('user_id', $this->getKey())
            ->orderBy('permission')->pluck('permission')->all();
        return $rows === [] ? null : $rows;
    }

    public function setPermissionsAttribute($value): void
    {
        $list = is_string($value) ? (json_decode($value, true) ?: []) : (array) $value;
        $this->pendingPermissions = array_values(array_unique(array_filter(array_map(
            fn ($p) => mb_substr(trim((string) $p), 0, 60), $list), fn ($p) => $p !== '')));
    }

    protected static function booted(): void
    {
        static::saved(function (User $user) {
            if ($user->pendingPermissions === null) {
                return;
            }
            \Illuminate\Support\Facades\DB::transaction(function () use ($user) {
                \Illuminate\Support\Facades\DB::table('admin_permissions')->where('user_id', $user->getKey())->delete();
                foreach ($user->pendingPermissions as $permission) {
                    \Illuminate\Support\Facades\DB::table('admin_permissions')->insert(['user_id' => $user->getKey(), 'permission' => $permission]);
                }
            });
            $user->pendingPermissions = null;
        });
    }
}
