<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MallService extends Model
{
    protected $table = 'mall_services';
    // Composite key (mall_id, service): rows are replaced per mall through the relation
    protected $primaryKey = null;
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = ['mall_id', 'service'];

    public function mall()
    {
        return $this->belongsTo(Mall::class, 'mall_id', 'mall_id');
    }
}
