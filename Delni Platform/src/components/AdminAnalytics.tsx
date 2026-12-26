import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BadgePercent,
  Banknote,
  Building2,
  CalendarCheck2,
  ChevronLeft,
  Crown,
  Headphones,
  Loader2,
  MapPin,
  Megaphone,
  RefreshCw,
  Star,
  Ticket,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { laravelRequest } from "@/lib/api";

/**
 * The admin's statistics page: what needs attention now, the period's headline numbers against the period before,
 * revenue and bookings over time, where the money comes from, what sells, the private-trip funnel, partners'
 * contracts, people, ads, support and ratings. One request (/admin/stats); every card that points at a section opens it.
 */

type Stats = {
  period: { days: number; from: string; to: string };
  kpis: Record<string, number | null>;
  previous: Record<string, number | null>;
  series: { step: "day" | "week" | "month"; points: { key: string; revenue: number; bookings: number; seats: number; tickets: number; tourists: number; cancelled: number }[] };
  mix: { key: string; label: string; revenue: number; count: number }[];
  top_trips: { kind: string; id: string; title: string; city: string; bookings: number; seats: number; revenue: number }[];
  top_cities: { city: string; seats: number; revenue: number }[];
  weekdays: { day: string; count: number }[];
  private_funnel: { label: string; n: number }[];
  partners: { label: string; tab: string; total: number; active: number; expiring: number; expired: number }[];
  people: Record<string, Record<string, number>>;
  ads: Record<string, number>;
  support: Record<string, number>;
  ratings: { count: number; average: number | null; distribution: { stars: number; n: number }[] };
  actions: { key: string; label: string; n: number; tab: string; tone: string }[];
};

const PERIODS = [
  { days: 7, label: "7 أيام" },
  { days: 30, label: "30 يوماً" },
  { days: 90, label: "3 أشهر" },
  { days: 365, label: "سنة" },
];
const MIX_COLORS: Record<string, string> = { daily: "#00736F", multi: "#D96B27", private: "#7C3AED", events: "#0EA5E9" };
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const DOT: Record<string, string> = { orange: "bg-orange-500", amber: "bg-amber-500", rose: "bg-rose-500", teal: "bg-teal-600" };

const money = (n: number) => `${Math.round(n).toLocaleString("en-US")} د.ل`;
const num = (n: number | null | undefined) => (n == null ? "—" : Number(n).toLocaleString("en-US"));

function pointLabel(key: string, step: Stats["series"]["step"]) {
  if (step === "month") {
    const [, m] = key.split("-").map(Number);
    return MONTHS[m - 1] ?? key;
  }
  const [, m, d] = key.split("-").map(Number);
  return `${d}/${m}`;
}

/** % change against the previous period; null when there was nothing before */
function change(cur?: number | null, prev?: number | null): number | "new" | null {
  if (cur == null || prev == null) return null;
  if (prev === 0) return cur > 0 ? "new" : null;
  return Math.round(((cur - prev) / prev) * 100);
}

export function AdminAnalytics({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = (d = days) => {
    setLoading(true);
    setError(null);
    laravelRequest<Stats>("GET", `/admin/stats?days=${d}`).then((res) => {
      setLoading(false);
      if (res.ok && res.body?.data) {
        setData(res.body.data as Stats);
        setUpdatedAt(new Date());
      } else setError(res.ok ? "تعذّر قراءة الإحصائيات" : res.error);
    });
  };
  useEffect(() => {
    load(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const series = useMemo(() => (data ? data.series.points.map((p) => ({ ...p, label: pointLabel(p.key, data.series.step) })) : []), [data]);
  const mixTotal = data ? data.mix.reduce((s, m) => s + m.revenue, 0) : 0;

  return (
    <div className="space-y-5 text-right" dir="rtl">
      {/* Header: period and refresh */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-900">إحصائيات النظام</h2>
          <p className="text-xs text-slate-500 mt-1">
            {data ? `من ${data.period.from} إلى ${data.period.to} · مقارنةً بالفترة التي قبلها` : "كل أرقام المنصة في مكان واحد"}
            {updatedAt && <span className="text-slate-400"> · آخر تحديث {updatedAt.toLocaleTimeString("ar-LY", { hour: "2-digit", minute: "2-digit" })}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex p-1 rounded-xl bg-white ring-1 ring-slate-200 shadow-sm" role="radiogroup" aria-label="فترة الإحصائيات">
            {PERIODS.map((p) => (
              <button key={p.days} type="button" role="radio" aria-checked={days === p.days} onClick={() => setDays(p.days)}
                className={`h-9 px-3.5 rounded-lg text-xs font-black transition cursor-pointer ${days === p.days ? "bg-[#0B1424] text-white shadow" : "text-slate-500 hover:text-slate-900"}`}>
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => load()} aria-label="تحديث الإحصائيات" title="تحديث"
            className="h-11 w-11 rounded-xl bg-white ring-1 ring-slate-200 shadow-sm grid place-items-center text-slate-600 hover:text-[#00736F] cursor-pointer transition active:scale-95">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error && !data && (
        <div role="alert" className="p-6 rounded-2xl bg-rose-50 ring-1 ring-rose-200 text-rose-800 text-sm font-bold flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => load()} className="h-9 px-4 rounded-xl bg-rose-600 text-white text-xs font-black cursor-pointer">إعادة المحاولة</button>
        </div>
      )}
      {!data && !error && <Skeleton />}

      {data && (
        <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {/* What needs the admin now */}
          {data.actions.length > 0 ? (
            <div className="rounded-3xl bg-[#0B1424] p-4 sm:p-5 text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(217,107,39,0.35),transparent_55%)]" aria-hidden="true" />
              <div className="relative">
                <div className="flex items-center gap-2 text-sm font-black">
                  <AlertTriangle className="w-4 h-4 text-amber-300" aria-hidden="true" /> يحتاج انتباهك الآن
                  <span className="text-[11px] font-bold text-white/50">· {data.actions.reduce((s, a) => s + a.n, 0)} عنصر</span>
                </div>
                <div className="mt-3 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
                  {data.actions.map((a) => (
                    <button key={a.key} type="button" onClick={() => onNavigate(a.tab)}
                      className="group text-right p-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/10 transition cursor-pointer active:scale-[0.98]">
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-black tabular-nums">{a.n}</span>
                        <span className={`w-2 h-2 rounded-full ${DOT[a.tone] ?? "bg-white"} animate-pulse`} aria-hidden="true" />
                      </div>
                      <div className="mt-1 text-[11.5px] font-bold text-white/75 leading-snug">{a.label}</div>
                      <div className="mt-2 text-[11px] font-black text-amber-300 inline-flex items-center gap-1 opacity-80 group-hover:opacity-100">
                        افتح القسم <ChevronLeft className="w-3.5 h-3.5 transition group-hover:-translate-x-0.5" aria-hidden="true" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-emerald-50 ring-1 ring-emerald-200 text-emerald-800 text-sm font-black">لا يوجد ما ينتظرك الآن. كل الطلبات والمراجعات منجزة.</div>
          )}

          {/* Headline numbers */}
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            <Kpi icon={<Banknote />} tone="#00736F" label="الإيرادات المؤكدة" value={money(Number(data.kpis.revenue))} delta={change(data.kpis.revenue, data.previous.revenue)}
              foot={<Progress value={Number(data.kpis.revenue) ? (100 * Number(data.kpis.collected)) / Number(data.kpis.revenue) : 0} label={`محصّل ${money(Number(data.kpis.collected))}`} />} />
            <Kpi icon={<CalendarCheck2 />} tone="#D96B27" label="حجوزات مؤكدة" value={num(data.kpis.bookings)} delta={change(data.kpis.bookings, data.previous.bookings)}
              foot={<span>{num(data.kpis.seats)} مقعداً</span>} onClick={() => onNavigate("bookings")} />
            <Kpi icon={<UserPlus />} tone="#2563EB" label="سياح جدد" value={num(data.kpis.new_tourists)} delta={change(data.kpis.new_tourists, data.previous.new_tourists)}
              foot={<span>{num(data.people.tourists?.active_30)} نشط آخر 30 يوماً</span>} onClick={() => onNavigate("tourists")} />
            <Kpi icon={<Ticket />} tone="#0EA5E9" label="تذاكر الفعاليات" value={num(data.kpis.tickets)} delta={change(data.kpis.tickets, data.previous.tickets)}
              foot={<span>{num(data.ads.live)} إعلان ظاهر الآن</span>} onClick={() => onNavigate("events")} />
            <Kpi icon={<Crown />} tone="#7C3AED" label="رحلات خاصة" value={`${num(data.kpis.private_confirmed)} / ${num(data.kpis.private_requests)}`} delta={change(data.kpis.private_requests, data.previous.private_requests)}
              foot={<span>مؤكدة من الطلبات</span>} onClick={() => onNavigate("private_trips")} />
            <Kpi icon={<XCircle />} tone="#E11D48" label="نسبة الإلغاء" value={`${num(data.kpis.cancel_rate)}%`} delta={change(data.kpis.cancel_rate, data.previous.cancel_rate)} invert
              foot={<span>الحضور {data.kpis.attendance_rate == null ? "—" : `${data.kpis.attendance_rate}%`}</span>} />
          </div>

          {/* Revenue over time + where it comes from */}
          <div className="grid xl:grid-cols-3 gap-4">
            <Card className="xl:col-span-2" title="الإيرادات والحجوزات عبر الوقت" sub={data.series.step === "day" ? "يومياً" : data.series.step === "week" ? "أسبوعياً" : "شهرياً"}>
              <div className="h-[280px] -mx-2" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={series} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00736F" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#00736F" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#EEF2F6" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18} />
                    <YAxis yAxisId="r" tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} width={48} />
                    <YAxis yAxisId="b" orientation="right" tick={{ fontSize: 11, fill: "#94A3B8" }} tickLine={false} axisLine={false} width={28} allowDecimals={false} />
                    <Tooltip content={<SeriesTip />} cursor={{ fill: "rgba(0,115,111,0.06)" }} />
                    <Bar yAxisId="b" dataKey="bookings" fill="#D96B27" radius={[6, 6, 0, 0]} maxBarSize={18} />
                    <Area yAxisId="r" type="monotone" dataKey="revenue" stroke="#00736F" strokeWidth={2.5} fill="url(#rev)" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center gap-4 text-[11px] font-bold text-slate-500">
                <Legend color="#00736F" label="الإيرادات (د.ل)" />
                <Legend color="#D96B27" label="حجوزات مؤكدة" />
              </div>
            </Card>

            <Card title="مصدر الإيرادات" sub={money(mixTotal)}>
              {mixTotal === 0 ? (
                <Empty text="لا توجد إيرادات مؤكدة في هذه الفترة." />
              ) : (
                <>
                  <div className="h-[170px]" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={data.mix.filter((m) => m.revenue > 0)} dataKey="revenue" nameKey="label" innerRadius={52} outerRadius={78} paddingAngle={3} stroke="none">
                          {data.mix.filter((m) => m.revenue > 0).map((m) => <Cell key={m.key} fill={MIX_COLORS[m.key]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => money(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-2 space-y-2">
                    {data.mix.map((m) => (
                      <li key={m.key} className="flex items-center gap-2 text-xs">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: MIX_COLORS[m.key] }} aria-hidden="true" />
                        <span className="font-bold text-slate-700 flex-1">{m.label}</span>
                        <span className="text-slate-400 tabular-nums">{m.count}</span>
                        <span className="font-black text-slate-900 tabular-nums w-24 text-left">{money(m.revenue)}</span>
                        <span className="text-[11px] font-black tabular-nums w-10 text-left" style={{ color: MIX_COLORS[m.key] }}>{mixTotal ? Math.round((100 * m.revenue) / mixTotal) : 0}%</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </div>

          {/* What sells */}
          <div className="grid xl:grid-cols-3 gap-4">
            <Card className="xl:col-span-2" title="الرحلات الأعلى دخلاً" sub="في الفترة المختارة" action={<LinkBtn onClick={() => onNavigate("trips")}>كل الرحلات</LinkBtn>}>
              {data.top_trips.length === 0 ? (
                <Empty text="لا توجد حجوزات مؤكدة في هذه الفترة." />
              ) : (
                <ol className="space-y-2">
                  {data.top_trips.map((t, i) => {
                    const max = data.top_trips[0].revenue || 1;
                    return (
                      <li key={`${t.kind}-${t.id}`} className="relative p-3 rounded-2xl bg-slate-50/80 hover:bg-slate-100/80 transition overflow-hidden">
                        <div className="absolute inset-y-0 right-0 bg-gradient-to-l from-[#00736F]/10 to-transparent" style={{ width: `${(100 * t.revenue) / max}%` }} aria-hidden="true" />
                        <div className="relative flex items-center gap-3">
                          <span className={`w-8 h-8 rounded-xl grid place-items-center text-xs font-black shrink-0 ${i === 0 ? "bg-amber-400 text-amber-950" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>{i + 1}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-black text-slate-900 truncate">{t.title}</div>
                            <div className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" aria-hidden="true" />{t.city} · {t.kind === "daily" ? "يومية" : "متعددة الأيام"} · {t.seats} مقعداً
                            </div>
                          </div>
                          <span className="text-sm font-black text-[#00736F] tabular-nums">{money(t.revenue)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Card>

            <div className="space-y-4">
              <Card title="أكثر مدن الانطلاق حجزاً">
                {data.top_cities.length === 0 ? (
                  <Empty text="لا توجد حجوزات بعد." />
                ) : (
                  <ul className="space-y-2.5">
                    {data.top_cities.map((c) => (
                      <li key={c.city}>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span className="text-slate-700">{c.city}</span>
                          <span className="text-slate-500 tabular-nums">{c.seats} مقعداً</span>
                        </div>
                        <Progress value={(100 * c.seats) / (data.top_cities[0].seats || 1)} color="#D96B27" />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card title="أيام الحجز" sub="متى يحجز السياح">
                <div className="h-[120px]" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[...data.weekdays].reverse()} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                      <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#64748B" }} tickLine={false} axisLine={false} interval={0} />
                      <Tooltip formatter={(v: number) => [`${v} حجز`, ""]} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                      <Bar dataKey="count" radius={[6, 6, 6, 6]} maxBarSize={22}>
                        {[...data.weekdays].reverse().map((d, i, arr) => (
                          <Cell key={d.day} fill={d.count === Math.max(...arr.map((x) => x.count)) && d.count > 0 ? "#00736F" : "#CBD5E1"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          </div>

          {/* Funnel, partners, people */}
          <div className="grid xl:grid-cols-3 gap-4">
            <Card title="مسار الرحلات الخاصة" sub="من الطلب إلى التأكيد" action={<LinkBtn onClick={() => onNavigate("private_trips")}>الطلبات</LinkBtn>}>
              {!data.private_funnel.length || data.private_funnel[0].n === 0 ? (
                <Empty text="لا توجد طلبات رحلات خاصة في هذه الفترة." />
              ) : (
                <ol className="space-y-2">
                  {data.private_funnel.map((s, i) => {
                    const top = data.private_funnel[0].n || 1;
                    const pct = Math.round((100 * s.n) / top);
                    return (
                      <li key={s.label}>
                        <div className="flex justify-between text-[11.5px] font-bold mb-1">
                          <span className="text-slate-700">{s.label}</span>
                          <span className="tabular-nums text-slate-900">{s.n} <span className="text-slate-400">· {pct}%</span></span>
                        </div>
                        <div className="h-7 rounded-xl bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-xl transition-all duration-700" style={{ width: `${Math.max(pct, 4)}%`, background: ["#0B1424", "#0B4F57", "#00736F", "#10B981"][i] }} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Card>

            <Card title="الشركاء والعقود" sub="اضغط على أي صف لفتح قسمه">
              <div className="divide-y divide-slate-100 -my-1">
                {data.partners.map((p) => (
                  <button key={p.tab} type="button" onClick={() => onNavigate(p.tab)} className="w-full py-2.5 flex items-center gap-2 text-right hover:bg-slate-50 rounded-lg px-1 transition cursor-pointer">
                    <Building2 className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <span className="flex-1 text-xs font-black text-slate-800">{p.label}</span>
                    <span className="text-[11px] font-bold text-slate-500 tabular-nums">{p.active}/{p.total} نشط</span>
                    {p.expiring > 0 && <span className="text-[10.5px] font-black px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">{p.expiring} ينتهي قريباً</span>}
                    {p.expired > 0 && <span className="text-[10.5px] font-black px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700">{p.expired} منتهٍ</span>}
                  </button>
                ))}
              </div>
            </Card>

            <Card title="المستخدمون والفريق">
              <div className="grid grid-cols-2 gap-2.5">
                <Mini icon={<Users />} label="السياح" value={num(data.people.tourists?.total)} sub={`${num(data.people.tourists?.restricted)} مقيّد`} onClick={() => onNavigate("tourists")} />
                <Mini icon={<Users />} label="المرشدون" value={num(data.people.guides?.verified)} sub={`${num(data.people.guides?.pending)} بانتظار التوثيق`} onClick={() => onNavigate("guides")} />
                <Mini icon={<Users />} label="السائقون" value={num(data.people.drivers?.active)} sub={`من ${num(data.people.drivers?.total)}`} onClick={() => onNavigate("drivers")} />
                <Mini icon={<Megaphone />} label="المعلنون" value={num(data.people.advertisers?.total)} sub={`${num(data.people.advertisers?.restricted)} مقيّد`} onClick={() => onNavigate("advertisers")} />
                <Mini icon={<CalendarCheck2 />} label="رحلات نشطة" value={num((data.people.trips?.daily ?? 0) + (data.people.trips?.multi ?? 0))} sub={`${num(data.people.trips?.daily)} يومية · ${num(data.people.trips?.multi)} متعددة`} onClick={() => onNavigate("trips")} />
                <Mini icon={<BadgePercent />} label="مركبات" value={num(data.people.vehicles?.total)} sub="في الأسطول" onClick={() => onNavigate("vehicles")} />
              </div>
            </Card>
          </div>

          {/* Ads, support, ratings */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card title="الإعلانات والفعاليات" action={<LinkBtn onClick={() => onNavigate("events")}>إدارة</LinkBtn>}>
              <div className="grid grid-cols-2 gap-2.5">
                <Stat label="ظاهرة الآن" value={num(data.ads.live)} />
                <Stat label="بانتظار المراجعة" value={num(data.ads.pending)} warn={Number(data.ads.pending) > 0} />
                <Stat label="تنتهي خلال 3 أيام" value={num(data.ads.ending)} warn={Number(data.ads.ending) > 0} />
                <Stat label="تذاكر دخلت / بيعت" value={`${num(data.ads.tickets_entered)} / ${num(data.ads.tickets_sold)}`} />
              </div>
            </Card>
            <Card title="الدعم الفني" action={<LinkBtn onClick={() => onNavigate("inquiries_chat")}>المحادثات</LinkBtn>}>
              <div className="flex items-center gap-4">
                <span className={`w-14 h-14 rounded-2xl grid place-items-center ${Number(data.support.waiting) > 0 ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                  <Headphones className="w-6 h-6" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-2xl font-black text-slate-900 tabular-nums">{num(data.support.waiting)}</div>
                  <div className="text-xs font-bold text-slate-500">محادثة تنتظر ردك</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <Stat label="كل المحادثات" value={num(data.support.conversations)} />
                <Stat label="رسائل في الفترة" value={num(data.support.messages)} />
              </div>
            </Card>
            <Card title="تقييمات السياح" action={<LinkBtn onClick={() => onNavigate("reviews")}>التقييمات</LinkBtn>}>
              {data.ratings.count === 0 ? (
                <Empty text="لا توجد تقييمات بعد." />
              ) : (
                <div className="flex gap-4 items-center">
                  <div className="text-center">
                    <div className="text-3xl font-black text-slate-900 tabular-nums">{data.ratings.average?.toFixed(1)}</div>
                    <div className="flex justify-center text-amber-400 mt-0.5">{[1, 2, 3, 4, 5].map((s) => <Star key={s} className={`w-3.5 h-3.5 ${s <= Math.round(data.ratings.average ?? 0) ? "fill-current" : ""}`} aria-hidden="true" />)}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{data.ratings.count} تقييم</div>
                  </div>
                  <ul className="flex-1 space-y-1">
                    {data.ratings.distribution.map((d) => (
                      <li key={d.stars} className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
                        <span className="w-3 tabular-nums">{d.stars}</span>
                        <div className="flex-1"><Progress value={(100 * d.n) / (data.ratings.count || 1)} color="#F59E0B" /></div>
                        <span className="w-5 text-left tabular-nums">{d.n}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Pieces ---------- */

function Card({ title, sub, action, className = "", children }: { title: string; sub?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`bg-white rounded-3xl ring-1 ring-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-16px_rgba(15,23,42,0.12)] p-4 sm:p-5 ${className}`}>
      <header className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-black text-slate-900">{title}</h3>
          {sub && <p className="text-[11px] font-bold text-slate-400 mt-0.5">{sub}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function Kpi({ icon, tone, label, value, delta, foot, invert, onClick }: { icon: ReactNode; tone: string; label: string; value: string; delta: number | "new" | null; foot?: ReactNode; invert?: boolean; onClick?: () => void }) {
  const good = delta == null || delta === "new" ? null : invert ? delta <= 0 : delta >= 0;
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick}
      className={`group text-right bg-white rounded-3xl ring-1 ring-slate-200/80 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition ${onClick ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(15,23,42,0.35)] active:scale-[0.99]" : ""}`}>
      <div className="flex items-center justify-between">
        <span className="w-9 h-9 rounded-xl grid place-items-center [&>svg]:w-[18px] [&>svg]:h-[18px]" style={{ background: `${tone}14`, color: tone }}>{icon}</span>
        {delta === "new" && (
          <span className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-600" title="لا توجد بيانات في الفترة السابقة للمقارنة">جديد</span>
        )}
        {typeof delta === "number" && (
          <span className={`inline-flex items-center gap-0.5 text-[11px] font-black px-1.5 py-0.5 rounded-full ${good ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
            {delta >= 0 ? <ArrowUpRight className="w-3 h-3" aria-hidden="true" /> : <ArrowDownRight className="w-3 h-3" aria-hidden="true" />}
            {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="mt-3 text-[11.5px] font-bold text-slate-500">{label}</div>
      <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5 truncate">{value}</div>
      {foot && <div className="mt-2 text-[11px] font-bold text-slate-400">{foot}</div>}
    </Tag>
  );
}

function Progress({ value, color = "#00736F", label }: { value: number; color?: string; label?: string }) {
  return (
    <div>
      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
      </div>
      {label && <div className="mt-1">{label}</div>}
    </div>
  );
}

function Mini({ icon, label, value, sub, onClick }: { icon: ReactNode; label: string; value: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="text-right p-3 rounded-2xl bg-slate-50 hover:bg-[#00736F]/[0.06] ring-1 ring-transparent hover:ring-[#00736F]/20 transition cursor-pointer">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 [&>svg]:w-3.5 [&>svg]:h-3.5">{icon}{label}</div>
      <div className="text-lg font-black text-slate-900 tabular-nums">{value}</div>
      <div className="text-[10.5px] font-bold text-slate-400 truncate">{sub}</div>
    </button>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`p-3 rounded-2xl ${warn ? "bg-amber-50 ring-1 ring-amber-200" : "bg-slate-50"}`}>
      <div className={`text-lg font-black tabular-nums ${warn ? "text-amber-800" : "text-slate-900"}`}>{value}</div>
      <div className="text-[11px] font-bold text-slate-500">{label}</div>
    </div>
  );
}

function LinkBtn({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="text-[11px] font-black text-[#00736F] hover:underline inline-flex items-center gap-0.5 cursor-pointer">
      {children} <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
    </button>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="py-8 text-center text-xs font-bold text-slate-400 rounded-2xl border border-dashed border-slate-200">{text}</div>;
}

function SeriesTip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div dir="rtl" className="rounded-xl bg-[#0B1424] text-white px-3 py-2 text-[11px] font-bold shadow-xl space-y-0.5">
      <div className="text-white/60">{label}</div>
      <div>الإيرادات: <span className="font-black">{money(p.revenue)}</span></div>
      <div>حجوزات مؤكدة: <span className="font-black">{p.bookings}</span> ({p.seats} مقعداً)</div>
      {p.tickets > 0 && <div>تذاكر: <span className="font-black">{p.tickets}</span></div>}
      {p.cancelled > 0 && <div className="text-rose-300">إلغاءات: {p.cancelled}</div>}
      {p.tourists > 0 && <div className="text-sky-300">سياح جدد: {p.tourists}</div>}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="جارٍ تحميل الإحصائيات">
      <div className="h-32 rounded-3xl bg-slate-200/60 animate-pulse" />
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-32 rounded-3xl bg-slate-200/50 animate-pulse" />)}</div>
      <div className="grid xl:grid-cols-3 gap-4"><div className="xl:col-span-2 h-80 rounded-3xl bg-slate-200/50 animate-pulse" /><div className="h-80 rounded-3xl bg-slate-200/50 animate-pulse" /></div>
      <div className="flex justify-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /></div>
    </div>
  );
}
