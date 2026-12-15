<?php

namespace App\Models\Concerns;

use App\Support\PhotoSlots;

/**
 * A model whose pictures are rows of its own photos table (see App\Support\PhotoSlots).
 * The old picture attributes (photo_1, hotel_photo_1, …) keep working: reading one returns the stored picture,
 * setting one (create, fill, update) saves it to the photos table with the model, and toArray() lists them.
 * The pictures of a whole query result are read in one query.
 */
trait HasPhotoSlots
{
    /** @var array<int, string|null> pictures read from the database, by order */
    protected ?array $photoCache = null;
    /** @var array<int, string|null> pictures set since the last save, by order */
    protected array $pendingPhotos = [];

    abstract public static function photoKind(): string;

    public static function bootHasPhotoSlots(): void
    {
        static::saved(function ($model) {
            if ($model->pendingPhotos) {
                PhotoSlots::replace(static::photoKind(), (string) $model->getKey(), $model->pendingPhotos);
                $model->photoCache = array_replace($model->photos(), $model->pendingPhotos);
                $model->pendingPhotos = [];
            }
        });
    }

    /** Batch-reads the pictures of every model in a query result. */
    public function newCollection(array $models = [])
    {
        if ($models) {
            $all = PhotoSlots::load(static::photoKind(), array_map(fn ($m) => (string) $m->getKey(), $models));
            foreach ($models as $m) {
                $m->photoCache = $all[(string) $m->getKey()] ?? [];
            }
        }
        return parent::newCollection($models);
    }

    /** The stored pictures by order. */
    public function photos(): array
    {
        if ($this->photoCache === null) {
            $this->photoCache = $this->exists ? (PhotoSlots::load(static::photoKind(), [(string) $this->getKey()])[(string) $this->getKey()] ?? []) : [];
        }
        return $this->photoCache;
    }

    public function getAttribute($key)
    {
        if (is_string($key) && ($n = PhotoSlots::order(static::photoKind(), $key)) !== null) {
            return array_key_exists($n, $this->pendingPhotos) ? $this->pendingPhotos[$n] : ($this->photos()[$n] ?? null);
        }
        return parent::getAttribute($key);
    }

    public function setAttribute($key, $value)
    {
        if (is_string($key) && ($n = PhotoSlots::order(static::photoKind(), $key)) !== null) {
            $this->pendingPhotos[$n] = $value;
            return $this;
        }
        return parent::setAttribute($key, $value);
    }

    public function attributesToArray()
    {
        $array = parent::attributesToArray();
        for ($n = 1; $n <= PhotoSlots::slots(static::photoKind()); $n++) {
            $array[PhotoSlots::key(static::photoKind(), $n)] = $this->getAttribute(PhotoSlots::key(static::photoKind(), $n));
        }
        return $array;
    }
}
