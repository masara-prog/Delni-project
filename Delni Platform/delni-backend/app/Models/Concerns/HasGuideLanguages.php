<?php

namespace App\Models\Concerns;

use Illuminate\Support\Facades\DB;

/**
 * A guide's spoken languages are rows of guide_languages (license_number, language_code) instead of one yes/no
 * column per language. The old attributes speaks_english / speaks_french / speaks_italian keep working: they read
 * the rows, and setting them (create, update) writes the rows when the guide is saved.
 */
trait HasGuideLanguages
{
    public const LANGUAGES = ['speaks_english' => 'en', 'speaks_french' => 'fr', 'speaks_italian' => 'it'];

    protected ?array $languageCache = null;
    protected array $pendingLanguages = [];

    public static function bootHasGuideLanguages(): void
    {
        static::saved(function ($guide) {
            if (!$guide->pendingLanguages) {
                return;
            }
            $id = (string) $guide->getKey();
            foreach ($guide->pendingLanguages as $code => $on) {
                $where = ['license_number' => $id, 'language_code' => $code];
                $exists = DB::table('guide_languages')->where($where)->exists();
                if ($on && !$exists) {
                    DB::table('guide_languages')->insert($where);
                } elseif (!$on && $exists) {
                    DB::table('guide_languages')->where($where)->delete();
                }
            }
            $guide->languageCache = null;
            $guide->pendingLanguages = [];
        });
    }

    /** For query-builder lists: speaks_english / speaks_french / speaks_italian as 1 or 0, read from guide_languages. */
    public static function languageFlags(string $licenseExpr, string $prefix = ''): array
    {
        $out = [];
        foreach (self::LANGUAGES as $key => $code) {
            $out[] = DB::raw("CASE WHEN EXISTS (SELECT 1 FROM guide_languages gl_{$code} WHERE gl_{$code}.license_number = {$licenseExpr}"
                . " AND gl_{$code}.language_code = '{$code}') THEN 1 ELSE 0 END AS {$prefix}{$key}");
        }
        return $out;
    }

    /** Language codes of many guides at once: [license => [code, …]]. */
    public static function languagesOf(array $licenses): array
    {
        $out = [];
        foreach (array_chunk(array_values(array_unique($licenses)), 1000) as $chunk) {
            foreach (DB::table('guide_languages')->whereIn('license_number', $chunk)->get(['license_number', 'language_code']) as $r) {
                $out[(string) $r->license_number][] = $r->language_code;
            }
        }
        return $out;
    }

    public function newCollection(array $models = [])
    {
        if ($models) {
            $all = static::languagesOf(array_map(fn ($m) => (string) $m->getKey(), $models));
            foreach ($models as $m) {
                $m->languageCache = $all[(string) $m->getKey()] ?? [];
            }
        }
        return parent::newCollection($models);
    }

    protected function languageCodes(): array
    {
        if ($this->languageCache === null) {
            $this->languageCache = $this->exists ? (static::languagesOf([(string) $this->getKey()])[(string) $this->getKey()] ?? []) : [];
        }
        return $this->languageCache;
    }

    public function getAttribute($key)
    {
        if (is_string($key) && isset(self::LANGUAGES[$key])) {
            $code = self::LANGUAGES[$key];
            return array_key_exists($code, $this->pendingLanguages) ? $this->pendingLanguages[$code] : in_array($code, $this->languageCodes(), true);
        }
        return parent::getAttribute($key);
    }

    public function setAttribute($key, $value)
    {
        if (is_string($key) && isset(self::LANGUAGES[$key])) {
            $this->pendingLanguages[self::LANGUAGES[$key]] = filter_var($value, FILTER_VALIDATE_BOOLEAN);
            return $this;
        }
        return parent::setAttribute($key, $value);
    }

    public function attributesToArray()
    {
        $array = parent::attributesToArray();
        foreach (array_keys(self::LANGUAGES) as $key) {
            $array[$key] = $this->getAttribute($key);
        }
        return $array;
    }
}
