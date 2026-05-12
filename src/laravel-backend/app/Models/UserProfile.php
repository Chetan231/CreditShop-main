<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserProfile extends Model
{
    protected $primaryKey = 'user_key';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'user_key',
        'name',
        'email',
        'credit_score',
        'available_credit',
        'total_purchases',
    ];

    protected $casts = [
        'credit_score' => 'integer',
        'available_credit' => 'integer',
        'total_purchases' => 'integer',
    ];
}
