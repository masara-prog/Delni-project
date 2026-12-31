import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgePercent, CheckCircle2, Clock3, Loader2, MapPin, UserRound, XCircle } from "lucide-react";
import { Logo } from "@/components/Logo";
import { apiVerifyDiscountPass } from "@/lib/api";

export const Route = createFileRoute("/discount/verify")({
  head: () => ({
    meta: [
      { title: "التحقق من بطاقة خصم دلّني" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VerifyDiscountPage,
});

type Result = Awaited<ReturnType<typeof apiVerifyDiscountPass>>;

/**
 * Opened by the staff of a hotel, restaurant or event when they scan a tourist's «بطاقة خصم دلّني».
 * Shows in large type whether the card is valid, for whom, where and how much discount.
 */
function VerifyDiscountPage() {
  const [result, setResult] = useState<Result | undefined>(undefined);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("c") || "";
    if (!code) {
      setResult({ valid: false, reason: "لا يوجد رمز في الرابط. امسح رمز QR من بطاقة السائح." });
      return;
    }
    apiVerifyDiscountPass(code).then((r) => setResult(r ?? { valid: false, reason: "تعذر الاتصال بالخادم. أعد المحاولة." }));
  }, []);

  const d = result?.data;
  return (
    <div className="min-h-screen bg-[#F6F4EF] flex flex-col items-center px-4 py-10" dir="rtl">
      <Link to="/" className="mb-6"><Logo /></Link>
      <div className="w-full max-w-md">
        {result === undefined ? (
          <div className="bg-white rounded-[28px] p-10 text-center shadow-sm">
            <Loader2 className="w-10 h-10 mx-auto animate-spin text-[#00736F]" aria-hidden="true" />
            <p className="mt-3 font-bold text-slate-600">جارٍ التحقق من البطاقة…</p>
          </div>
        ) : result && result.valid && d ? (
          <div className="rounded-[28px] overflow-hidden shadow-xl bg-white" role="status">
            <div className="bg-gradient-to-b from-emerald-500 to-emerald-600 text-white text-center px-6 py-8">
              <CheckCircle2 className="w-20 h-20 mx-auto" aria-hidden="true" />
              <h1 className="mt-3 text-3xl font-black">بطاقة صالحة</h1>
              <p className="mt-1 text-white/85 text-sm">حامل البطاقة من رواد منصة دلّني</p>
              <div className="mt-5 inline-flex items-center gap-2 bg-white text-emerald-700 rounded-2xl px-6 py-3">
                <BadgePercent className="w-7 h-7" aria-hidden="true" />
                <span className="text-4xl font-black">{d.discount}%</span>
                <span className="text-sm font-black">خصم</span>
              </div>
            </div>
            <div className="p-5 space-y-2.5">
              {[
                { i: UserRound, l: "اسم السائح", v: d.tourist_name },
                { i: UserRound, l: "رقم الرائد", v: d.tourist_ref, ltr: true },
                { i: MapPin, l: d.place_kind || "المكان", v: `${d.place_name}${d.city ? ` · ${d.city}` : ""}` },
                { i: Clock3, l: "صالحة حتى", v: new Date(d.expires_at).toLocaleString("ar-LY", { dateStyle: "medium", timeStyle: "short" }) },
              ].map((r) => (
                <div key={r.l} className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-100 p-3">
                  <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 grid place-items-center shrink-0"><r.i className="w-4 h-4" aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-500">{r.l}</div>
                    <div className="font-black text-slate-900 break-words leading-snug" dir={r.ltr ? "ltr" : "auto"}>{r.v}</div>
                  </div>
                </div>
              ))}
              <p className="text-xs text-slate-500 text-center pt-2">تحقّق من اسم السائح مع هويته، ثم طبّق الخصم.</p>
            </div>
          </div>
        ) : (
          <div className="rounded-[28px] overflow-hidden shadow-xl bg-white" role="alert">
            <div className="bg-gradient-to-b from-red-500 to-red-600 text-white text-center px-6 py-8">
              <XCircle className="w-20 h-20 mx-auto" aria-hidden="true" />
              <h1 className="mt-3 text-3xl font-black">بطاقة غير صالحة</h1>
            </div>
            <p className="p-6 text-center font-bold text-slate-700 leading-relaxed">{result?.reason || "لا يمكن تطبيق الخصم."}</p>
          </div>
        )}
      </div>
    </div>
  );
}
