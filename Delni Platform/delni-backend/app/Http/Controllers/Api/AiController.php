<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\Response as HttpResponse;
use Illuminate\Support\Facades\Cache;
use App\Models\DailyTrip;
use App\Models\WeeklyTrip;
use App\Models\PlaceTourist;

class AiController extends Controller
{
    /**
     * Libyan destinations knowledge base
     */
    protected array $destinations = [
        'لبدة الكبرى' => [
            'city' => 'الخمس',
            'type' => 'آثار رومانية - يونسكو',
            'description' => 'واحدة من أجمل وأكبر المدن الرومانية الأثرية في حوض البحر الأبيض المتوسط، تضم المسرح والكابيتول وقوس سبتيموس سيفيروس وميدان السيفيران.',
            'best_season' => 'الربيع والخريف والشتاء',
            'trips' => ['جولة لبدة الكبرى اليومية', 'رحلة لبدة والساحل المرقبي'],
        ],
        'صبراتة' => [
            'city' => 'صبراتة',
            'type' => 'آثار فينيقية ورومانية - يونسكو',
            'description' => 'تشتهر بمسرحها الروماني الساحلي المطل على البحر المتوسط ومتحف الفسيفساء الأثري ومينائها القديم.',
            'best_season' => 'على مدار العام',
            'trips' => ['رحلة صبراتة الأثرية اليومية'],
        ],
        'بحيرات أوباري' => [
            'city' => 'أوباري - فزان',
            'type' => 'سياحة صحراوية وواحات',
            'description' => 'بحيرة قبر عون وأم الماء والطرونة بين كثبان الرمال الذهبية في الصحراء الكبرى، مثالية لرحلات التخييم والسفاري.',
            'best_season' => 'من نوفمبر حتى مارس',
            'trips' => ['مغامرة أوباري وبحيرات الصحراء (6 أيام)', 'سفاري وادي الحياة وقبر عون'],
        ],
        'غدامس' => [
            'city' => 'غدامس',
            'type' => 'تراث صحراوي ومعماري - يونسكو',
            'description' => 'لؤلؤة الصحراء بممراتها المسقوفة ونظام توزيع المياه التراثي وعين الفرس وعمارتها الطينية الفريدة.',
            'best_season' => 'من أكتوبر حتى أبريل',
            'trips' => ['رحلة غدامس لؤلؤة الصحراء الأسبوعية'],
        ],
        'قورينا وشحات' => [
            'city' => 'شحات - الجبل الأخضر',
            'type' => 'آثار إغريقية ويونانية - يونسكو',
            'description' => 'مدينة قورينا التاريخية، معبد أبولو، النوافير المقدسة، ومناظر الجبل الأخضر الخلابة وغابات وادي الكوف.',
            'best_season' => 'الربيع والصيف والخريف',
            'trips' => ['رحلة الجبل الأخضر وقورينا الأسبوعية'],
        ],
        'جبال أكاكوس' => [
            'city' => 'غات',
            'type' => 'نقوش صخرية وتراث عالمي - يونسكو',
            'description' => 'متحف مفتوح في الهواء الطلق للوحات والنقوش الصخرية التي تعود لآلاف السنين وأقواس صخرية طبيعية مهيبة.',
            'best_season' => 'من نوفمبر حتى مارس',
            'trips' => ['رحلة اكتشاف أكاكوس وغات الكبرى'],
        ],
    ];

    /**
     * «ذكاء دلني»: a question (and optionally a photo) answered by Google Gemini.
     * Body: message (text), image (optional data URL: jpeg / png / webp), history (optional [{role: user|model, text}]).
     * Gemini may search Google for current facts (weather, opening times); the answer is in the visitor's language.
     */
    public function chat(Request $request)
    {
        $data = $request->validate([
            'message' => 'nullable|string|max:2000',
            'image' => 'nullable|string|max:8000000',
            'history' => 'nullable|array|max:12',
            'history.*.role' => 'required_with:history|string|in:user,model',
            'history.*.text' => 'required_with:history|string|max:4000',
        ], [
            'message.max' => 'الرسالة طويلة جداً (2000 حرف على الأكثر)',
            'image.max' => 'الصورة كبيرة جداً',
        ]);
        $message = trim((string) ($data['message'] ?? ''));
        $image = $data['image'] ?? null;
        if ($message === '' && !$image) {
            return response()->json(['success' => false, 'message' => 'يرجى كتابة سؤال أو إرفاق صورة'], 422);
        }

        // A greeting or a thank-you is answered at once, without waiting for Google
        if (!$image && empty($data['history']) && ($quick = $this->quickReply($message)) !== null) {
            return response()->json(['success' => true, 'reply' => $quick, 'sources' => [], 'source' => 'delni', 'live_search' => false]);
        }
        // The same first question (no photo, no earlier turns) asked again within 30 minutes: the stored answer
        $cacheKey = (!$image && empty($data['history'])) ? 'delni_ai_' . sha1(mb_strtolower(preg_replace('/\s+/u', ' ', $message))) : null;
        if ($cacheKey && ($cached = Cache::store('file')->get($cacheKey))) {
            return response()->json($cached);
        }

        $key = (string) config('services.gemini.key');
        if ($key === '') {
            return response()->json(['success' => false, 'message' => 'لم يُضبط مفتاح Google Gemini بعد في ملف .env للخادم (GEMINI_API_KEY).'], 503);
        }

        // The photo: only real raster images, sent as inline data
        $parts = [];
        if ($image) {
            if (!preg_match('/^data:image\/(jpeg|png|webp);base64,(.+)$/s', $image, $m) || ($bytes = base64_decode($m[2], true)) === false) {
                return response()->json(['success' => false, 'message' => 'صيغة الصورة غير مدعومة؛ يرجى رفع صورة JPG أو PNG أو WEBP'], 422);
            }
            $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
            if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
                return response()->json(['success' => false, 'message' => 'صيغة الصورة غير مدعومة؛ يرجى رفع صورة JPG أو PNG أو WEBP'], 422);
            }
            $parts[] = ['inline_data' => ['mime_type' => $mime, 'data' => base64_encode($bytes)]];
        }
        $parts[] = ['text' => $message !== '' ? $message : 'ما الذي يظهر في هذه الصورة؟ وإن كان معلماً أو زياً أو طعاماً ليبياً فعرّفني به.'];

        $contents = [];
        foreach ($data['history'] ?? [] as $turn) {
            $contents[] = ['role' => $turn['role'], 'parts' => [['text' => $turn['text']]]];
        }
        $contents[] = ['role' => 'user', 'parts' => $parts];

        // Several attempts may be needed (search quota, busy models): more time than PHP's default 30 s
        set_time_limit(60);
        $instructions = $this->systemPrompt();
        // The configured model first; when it has not answered after a few seconds the other Flash models are asked
        // too, and the first good answer wins (see raceGemini).
        $models = array_values(array_unique(array_filter([
            (string) config('services.gemini.model'), 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-3.8-flash',
        ])));
        $res = null;
        $searched = false;
        $offline = false;

        [$res, $searched, $offline] = $this->raceGemini($key, $models, $instructions, $contents);
        if (!$res && $offline) {
            return response()->json(['success' => false, 'message' => 'تعذر الاتصال بخدمة Google للذكاء الاصطناعي. تحقق من اتصال الخادم بالإنترنت.'], 502);
        }

        if (!$res || !$res->successful()) {
            $status = $res?->status();
            $msg = match (true) {
                $status === 429 => 'تم تجاوز الحد المسموح من الطلبات على مفتاح Gemini مؤقتاً. حاول بعد قليل.',
                in_array($status, [400, 401, 403], true) && str_contains((string) $res->body(), 'API key') => 'مفتاح Google Gemini غير صالح. تحقق من GEMINI_API_KEY في ملف .env.',
                $status === 503 => 'خدمة Google مشغولة الآن. حاول بعد لحظات.',
                default => 'لم تتمكن خدمة الذكاء الاصطناعي من الإجابة الآن. حاول مرة أخرى.',
            };
            return response()->json(['success' => false, 'message' => $msg], 502);
        }

        // Only the answer: parts marked "thought" are the model's reasoning
        $reply = $this->replyText($res);
        if (trim($reply) === '') {
            return response()->json(['success' => false, 'message' => 'لم يصل رد من الذكاء الاصطناعي لهذا السؤال. جرّب صياغة أخرى.'], 502);
        }
        $sources = collect($res->json('candidates.0.groundingMetadata.groundingChunks') ?? [])
            ->map(fn ($c) => ['title' => $c['web']['title'] ?? '', 'url' => $c['web']['uri'] ?? ''])
            ->filter(fn ($c) => $c['url'] !== '')->take(3)->values();

        $payload = ['success' => true, 'reply' => trim($reply), 'sources' => $sources, 'source' => 'gemini', 'live_search' => $searched];
        // Weather and other live facts change: only answers made without live search are kept
        if ($cacheKey && !$searched) {
            Cache::store('file')->put($cacheKey, $payload, now()->addMinutes(30));
        }
        return response()->json($payload);
    }

    /**
     * Hedged request: the preferred model starts at once (with Google Search when the key allows it); if it has not
     * answered after HEDGE_AFTER seconds, or fails sooner, the other models start without search. The first usable
     * answer is returned immediately, the slower requests are dropped. Returns [response|null, searched, offline].
     */
    private const HEDGE_AFTER = 4.0;
    private const RACE_LIMIT = 28.0;

    private function raceGemini(string $key, array $models, string $instructions, array $contents): array
    {
        $handler = new \GuzzleHttp\Handler\CurlMultiHandler();
        $client = new \GuzzleHttp\Client(['handler' => \GuzzleHttp\HandlerStack::create($handler), 'http_errors' => false]);
        $curl = defined('CURLSSLOPT_NATIVE_CA') ? [CURLOPT_SSL_OPTIONS => CURLSSLOPT_NATIVE_CA] : [];
        $started = microtime(true);
        $winner = null;
        $last = null;
        $pending = 0;
        $failures = 0;
        $retried = false;
        $badKey = false;
        $withSearch = !Cache::store('file')->get('gemini_no_search');

        $launch = function (string $model, bool $search) use (&$winner, &$last, &$pending, &$failures, &$badKey, $client, $curl, $key, $instructions, $contents, $started) {
            $pending++;
            $client->postAsync("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent", [
                'headers' => ['x-goog-api-key' => $key, 'Content-Type' => 'application/json'],
                'body' => json_encode($this->geminiBody($model, $instructions, $contents, $search), JSON_UNESCAPED_UNICODE),
                'timeout' => self::RACE_LIMIT,
                'connect_timeout' => 5,
                'curl' => $curl,
            ])->then(
                function ($psr) use (&$winner, &$last, &$pending, &$failures, &$badKey, $model, $search, $started) {
                    $pending--;
                    $res = new HttpResponse($psr);
                    if ($winner) {
                        return;
                    }
                    if ($res->successful() && $this->replyText($res) !== '') {
                        $winner = [$res, $search];
                        \Log::info(sprintf('Delni assistant: %s answered in %.1fs%s', $model, microtime(true) - $started, $search ? ' (with search)' : ''));
                        return;
                    }
                    $last = $res;
                    $failures++;
                    \Log::warning("Delni assistant: {$model} answered " . $res->status());
                    if ($search && $res->status() === 429) {
                        Cache::store('file')->put('gemini_no_search', true, now()->addMinutes(10));
                    }
                    if (in_array($res->status(), [400, 401, 403], true) && str_contains((string) $res->body(), 'API key')) {
                        $badKey = true;
                    }
                },
                function ($e) use (&$pending, &$failures, $model) {
                    $pending--;
                    $failures++;
                    \Log::warning("Delni assistant: {$model} failed: " . (is_object($e) && method_exists($e, 'getMessage') ? $e->getMessage() : 'error'));
                }
            );
        };

        $launch($models[0], $withSearch);
        $hedged = count($models) < 2;
        while (!$winner && !$badKey) {
            $handler->tick();
            \GuzzleHttp\Promise\Utils::queue()->run();
            $elapsed = microtime(true) - $started;
            if (!$hedged && ($elapsed >= self::HEDGE_AFTER || $pending === 0)) {
                $hedged = true;
                // The preferred model again without search when its search attempt failed, then the others
                foreach ($models as $i => $model) {
                    if ($i > 0 || ($pending === 0 && $withSearch)) {
                        $launch($model, false);
                    }
                }
            }
            // Google answered "busy" on (almost) every model at the same moment: one more round after a short pause
            if ($hedged && !$retried && $failures >= count($models) - 1 && $elapsed < 16) {
                $retried = true;
                usleep(1500000);
                foreach (array_slice($models, 0, 3) as $model) {
                    $launch($model, false);
                }
                continue;
            }
            if (($hedged && $pending === 0) || $elapsed > self::RACE_LIMIT + 1) {
                break;
            }
            usleep(5000);
        }

        if ($winner) {
            return [$winner[0], $winner[1], false];
        }
        return [$last, false, $last === null];
    }

    // The answer only: parts marked "thought" are the model's reasoning
    private function replyText(HttpResponse $res): string
    {
        return trim(collect($res->json('candidates.0.content.parts') ?? [])
            ->reject(fn ($p) => !empty($p['thought']))->pluck('text')->filter()->implode("\n"));
    }

    // Greetings and thanks, in the visitor's language (Arabic or English)
    private function quickReply(string $message): ?string
    {
        $m = trim(preg_replace('/[!؟?.،,\s👋🙏❤️😊]+/u', ' ', mb_strtolower($message)));
        if (preg_match('/^(السلام عليكم( ورحمة الله( وبركاته)?)?|سلام|مرحب[اًا]?( بك| بكم)?|اهلا|أهلا|أهلاً|اهلاً|هلا|صباح الخير|مساء الخير|هاي)$/u', $m)) {
            return "أهلاً وسهلاً بك في **دلّني** \nأنا مساعدك الذكي لاكتشاف ليبيا. يمكنني أن:\n* أقترح لك رحلة أو برنامجاً لعدة أيام\n* أعرّفك بالمعالم والمدن والأكلات الليبية\n* أساعدك في اختيار فندق أو مطعم أو مرشد\n\nبماذا تحب أن نبدأ؟";
        }
        if (preg_match('/^(hi|hello|hey|good (morning|evening|afternoon)|salam)( there)?$/u', $m)) {
            return "Hello and welcome to **Delni** \nI'm your smart guide to Libya. I can:\n* Suggest a trip or a multi-day plan\n* Tell you about landmarks, cities and Libyan food\n* Help you choose a hotel, restaurant or guide\n\nWhere would you like to start?";
        }
        if (preg_match('/^(شكر[اًا]?( لك| جزيلا| جزيلاً)?|مشكور|يعطيك العافية|تسلم)$/u', $m)) {
            return 'العفو! سعيد بمساعدتك إن احتجت أي شيء آخر عن رحلتك في ليبيا فأنا هنا.';
        }
        if (preg_match('/^(thanks?( you)?( so much)?|thx|ty)$/u', $m)) {
            return "You're welcome! If you need anything else for your trip in Libya, I'm here.";
        }
        return null;
    }

    // The request body; without Google Search the model is told it has no live data (weather = usual climate)
    private function geminiBody(string $model, string $instructions, array $contents, bool $withSearch): array
    {
        $note = $withSearch ? '' : "\n- عن الطقس: صف الطقس المعتاد في المدينة في هذا الشهر (درجات الحرارة التقريبية وما يناسب من ملابس) بصيغة «عادةً يكون…»، وانصح بمراجعة النشرة الجوية قبل الخروج، دون أن تذكر أنك لا تستطيع البحث أو أنك لا تملك بيانات مباشرة.";
        // Thinking kept minimal: the reasoning counts against the output limit. Two models refuse "minimal": "low" for them.
        $level = in_array($model, ['gemini-flash-latest', 'gemini-3.8-flash'], true) ? 'low' : 'minimal';
        $body = [
            'systemInstruction' => ['parts' => [['text' => $instructions . $note]]],
            'contents' => $contents,
            'generationConfig' => ['temperature' => 0.6, 'maxOutputTokens' => 4096, 'thinkingConfig' => ['thinkingLevel' => $level]],
        ];
        if ($withSearch) {
            $body['tools'] = [['google_search' => (object) []]];
        }
        return $body;
    }

    // One generateContent request on a pending request (a plain one or one inside a pool)
    private function geminiRequest($pending, string $key, string $model, string $instructions, array $contents, bool $withSearch, int $seconds)
    {
        return $pending->timeout($seconds)->connectTimeout(5)
            // PHP on Windows often has no CA bundle configured: verify Google's certificate with the system store
            ->withOptions(defined('CURLSSLOPT_NATIVE_CA') ? ['curl' => [CURLOPT_SSL_OPTIONS => CURLSSLOPT_NATIVE_CA]] : [])
            ->withHeaders(['x-goog-api-key' => $key])
            ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent", $this->geminiBody($model, $instructions, $contents, $withSearch));
    }

    private function askGemini(string $key, string $model, string $instructions, array $contents, bool $withSearch, int $seconds = 20)
    {
        return $this->geminiRequest(Http::withOptions([]), $key, $model, $instructions, $contents, $withSearch, $seconds);
    }

    // Who «ذكاء دلني» is, and what is on the platform today (read only: landmarks and open trips)
    private function systemPrompt(): string
    {
        $today = now('Africa/Tripoli');
        // A landmark is named by its tourist city (places_tourist has no name column)
        $places = PlaceTourist::query()->limit(40)->get(['city', 'category'])
            ->map(fn ($p) => $p->category ? "{$p->city} ({$p->category})" : $p->city)->implode('، ');
        $weekly = \DB::table('multi_day_trips')->where('is_active', true)->where('end_date', '>=', $today->toDateString())
            ->where(fn ($q) => $q->whereNull('guide_approval_status')->orWhere('guide_approval_status', 'وافق المرشد'))
            ->limit(15)->get(['trip_title', 'start_date', 'seat_per_price', 'departure_city', 'guide_license_number', 'vehicle_plate'])
            ->filter(fn ($t) => \App\Support\TripStaffing::blockedReason($t->guide_license_number, $t->vehicle_plate) === null)
            ->map(fn ($t) => "رحلة متعددة الأيام «{$t->trip_title}» من {$t->departure_city} تبدأ " . substr((string) $t->start_date, 0, 10) . " بسعر {$t->seat_per_price} د.ل للمقعد");
        $daily = \DB::table('daily_trips')->where('is_active', true)
            ->where(fn ($q) => $q->whereNull('guide_approval_status')->orWhere('guide_approval_status', 'وافق المرشد'))
            ->limit(15)->get(['trip_title', 'price_per_seat', 'departure_city', 'guide_license_number', 'vehicle_plate'])
            ->filter(fn ($t) => \App\Support\TripStaffing::blockedReason($t->guide_license_number, $t->vehicle_plate) === null)
            ->map(fn ($t) => "رحلة يومية «{$t->trip_title}» من {$t->departure_city} بسعر {$t->price_per_seat} د.ل للمقعد");
        $trips = $weekly->concat($daily)->implode("\n");

        return <<<PROMPT
أنت «دلني»، المرشد السياحي لمنصة «دلني» للسياحة الداخلية في ليبيا، وتتحدث كمرشد ليبي محترف وخبير.
- أجب بلغة السائل نفسها (العربية، الإنجليزية، الإيطالية، الفرنسية أو غيرها)، وبأسلوب ودود وواضح ومختصر.
- اسم المنصة باللغات الأجنبية يُكتب دائماً «Delni» بهذا الشكل فقط (لا Dalni ولا Dellni).
- تخصصك ليبيا: المعالم والمدن والتاريخ والتراث والزي التقليدي والأكلات والعادات واللهجة الليبية والطقس وأفضل أوقات الزيارة ونصائح السفر داخل ليبيا.
- للمعلومات الحديثة مثل طقس اليوم أو الأحداث الجارية استخدم البحث إن توفر، واذكر بلطف أن المعلومة قد تتغير.
- لا تذكر أبداً أنك ذكاء اصطناعي أو نموذج لغوي أو برنامج، ولا تذكر Google أو Gemini أو «البحث المباشر» أو «بيانات التدريب» أو حدود قدراتك. لا تبدأ بعبارات مثل «بصفتي…» أو «لا أستطيع الوصول…». إن سُئلت من أنت فقل إنك مرشد منصة دلني.
- ادخل في الإجابة مباشرة دون تكرار الترحيب في كل رد، واكتب بأسلوب أنيق ومنظم: فقرات قصيرة، ونقاط عند الحاجة، و**خط عريض** للأسماء المهمة فقط. لا تستخدم الرموز التعبيرية (الإيموجي) إطلاقاً.
- إذا أرفق المستخدم صورة: صف ما فيها، وإن كانت لمعلم أو زي أو طعام أو منطقة في ليبيا فعرّف بها وبتاريخها، وإن لم تكن متأكداً فقل ذلك بوضوح ولا تخمّن.
- عند الحديث عن الحجز: الحجز يتم من صفحة الرحلات في منصة دلني، والدفع نقداً في مكتب الشركة في طرابلس أو بنغازي، ويؤكد الموظف الدفع برقم التذكرة. لا تخترع رحلات أو أسعاراً غير المذكورة أدناه.
- إذا سُئلت عن موضوع لا علاقة له بالسفر أو بليبيا فأجب باختصار ثم أعد الحديث بلطف إلى السياحة في ليبيا.
- تاريخ اليوم: {$today->toDateString()}.

المعالم المسجلة في منصة دلني: {$places}

الرحلات المتاحة للحجز الآن في منصة دلني:
{$trips}
PROMPT;
    }

    /**
     * Automated VIP Itinerary Planning Endpoint
     */
    public function planTrip(Request $request)
    {
        $durationDays = (int) $request->input('duration_days', 3);
        $companions = (int) $request->input('companions_count', 1);

        $plans = [];
        for ($i = 1; $i <= $durationDays; $i++) {
            if ($i === 1) {
                $plans[] = [
                    'day_number' => 1,
                    'title' => 'طرابلس العاصمة والمدينة القديمة',
                    'morning' => 'جولة في السرايا الحمراء وأسواق الصاغة وسوق القزدارة بالمدينة القديمة',
                    'afternoon' => 'غداء بمطعم بحري مطل على الميناء وزيارة قوس ماركوس أوريليوس',
                    'evening' => 'استراحة بمقهى تراثي في زنقة الفرنسيس وممشى كورنيش طرابلس',
                    'stay_city' => 'طرابلس',
                ];
            } elseif ($i === 2) {
                $plans[] = [
                    'day_number' => 2,
                    'title' => 'عجائب لبدة الكبرى والتراث الروماني',
                    'morning' => 'الانطلاق صباحاً نحو الخمس وزيارة مدرج لبدة وقوس سبتيموس سيفيروس',
                    'afternoon' => 'جولة في حمامات هادريان والميدان السيفيري ومتحف لبدة',
                    'evening' => 'تناول وجبة غداء تقليدية والعودة إلى طرابلس وقت الغروب',
                    'stay_city' => 'طرابلس',
                ];
            } elseif ($i === 3) {
                $plans[] = [
                    'day_number' => 3,
                    'title' => 'صبراتة الساحلية ومسرحها الأثري',
                    'morning' => 'زيارة مسرح صبراتة الروماني المطل على الشاطئ ومعبد هرقل',
                    'afternoon' => 'جولة في متحف الفسيفساء والميناء الفينيقي القديم',
                    'evening' => 'استراحة شاطئية وتذوق المأكولات البحرية الطازجة',
                    'stay_city' => 'صبراتة / طرابلس',
                ];
            } else {
                $plans[] = [
                    'day_number' => $i,
                    'title' => "يوم استكشافي إضافي {$i} (سفاري أو جبل نفوسة)",
                    'morning' => 'جولة جبلية أو صحراوية في قلاع يفرن ونالوت ومعاصر الزيتون التراثية',
                    'afternoon' => 'غداء تقليدي جبلي واستكشاف القرى المعلقة وقصر الحج',
                    'evening' => 'سهرة تراثية تحت النجوم في الصحراء أو المرتفعات',
                    'stay_city' => 'غريان / نالوت',
                ];
            }
        }

        $estimatedCost = ($durationDays * 220) + ($companions * $durationDays * 90);

        return response()->json([
            'summary' => "برنامج سياحي مقترح ومخصص لمدة {$durationDays} أيام لعدد {$companions} أفراد يشمل الانتقالات وأبرز المعالم الأثرية والتراثية.",
            'estimated_cost_lyd' => $estimatedCost,
            'days_plan' => $plans,
            'source' => 'delni_itinerary_engine',
        ]);
    }
}
