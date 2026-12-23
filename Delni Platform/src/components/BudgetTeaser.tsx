import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Wallet } from "lucide-react";

// The sample the slider is measured against: a day at Leptis Magna for two (seats, lunch, tickets, a coffee)
const SAMPLE = { title: "يوم في لبدة الكبرى لشخصين", need: 470 };
const MIN = 100;
const MAX = 1200;

/**
 * Home page: «هل يكفي مصروفك؟» in one light card. The visitor drags the amount and the ring answers at once;
 * the button opens the full planner (/budget).
 */
export function BudgetTeaser() {
  const [have, setHave] = useState(350);
  const pct = Math.min(100, (have / SAMPLE.need) * 100);
  const diff = have - SAMPLE.need;
  const ok = diff >= 0;
  const tone = ok ? "#00736F" : pct >= 75 ? "#D97706" : "#D96B27";
  const R = 46;
  const C = 2 * Math.PI * R;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14" dir="rtl" aria-label="هل يكفي مصروفك؟">
      <div className="relative overflow-hidden rounded-[32px] bg-white ring-1 ring-slate-200/80 shadow-[0_30px_70px_-45px_rgba(11,20,36,.55)] grid md:grid-cols-[1.15fr_.85fr]">
        <span aria-hidden="true" className="absolute -top-24 -start-24 w-64 h-64 rounded-full bg-[#00736F]/[0.07] blur-2xl" />

        <div className="relative p-6 sm:p-9">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-black text-[#D96B27]"><Wallet className="w-4 h-4" aria-hidden="true" /> مصروف الرحلة</span>
          <h2 className="mt-2 text-2xl sm:text-[34px] font-black tracking-tight leading-[1.15] text-[#0B132B]">هل يكفي مصروفك؟</h2>
          <p className="mt-2.5 text-[14.5px] text-slate-500 leading-relaxed max-w-md">حرّك المبلغ وشاهد الجواب. في الصفحة الكاملة نسألك عن أسلوبك ونومك وأكلك، ونرتّب لك مصروفك يوماً بيوم.</p>

          <label className="mt-6 block max-w-md">
            <span className="flex items-baseline justify-between">
              <span className="text-[12px] font-black text-slate-500">معك لـ{SAMPLE.title}</span>
              <span className="text-2xl font-black tabular-nums text-[#0B132B]">{have.toLocaleString("en")} <span className="text-sm text-slate-400">د.ل</span></span>
            </span>
            <input
              type="range"
              min={MIN}
              max={MAX}
              step={10}
              value={have}
              onChange={(e) => setHave(Number(e.target.value))}
              aria-label="المبلغ الذي معك"
              className="mt-2 w-full cursor-pointer"
              style={{ accentColor: tone }}
            />
          </label>

          <Link
            to="/budget"
            className="group mt-6 inline-flex items-center gap-2 h-12 px-6 rounded-full bg-[#0B132B] text-white text-sm font-black transition hover:bg-[#00736F] active:scale-[.98]"
          >
            <CalendarDays className="w-4 h-4" aria-hidden="true" /> خطّط مصروف رحلتك
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        {/* The answer: a ring that fills as the amount grows */}
        <div className="relative p-6 sm:p-9 bg-[#F6F8F7] grid place-items-center border-t md:border-t-0 md:border-s border-slate-100">
          <div className="text-center">
            <div className="relative w-44 h-44 mx-auto">
              <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle cx="55" cy="55" r={R} fill="none" stroke="#E5E9EC" strokeWidth="10" />
                <circle cx="55" cy="55" r={R} fill="none" stroke={tone} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(pct / 100) * C} ${C}`} style={{ transition: "stroke-dasharray .45s cubic-bezier(.2,.8,.2,1), stroke .3s" }} />
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <div>
                  <div className="text-[34px] font-black tabular-nums leading-none" style={{ color: tone }}>{Math.round(pct)}%</div>
                  <div className="mt-1 text-[11px] font-bold text-slate-500">من المطلوب</div>
                </div>
              </div>
            </div>
            <p aria-live="polite" className="mt-4 text-[15px] font-black text-[#0B132B]">
              {ok ? `يكفي، ويفضل معك ${diff.toLocaleString("en")} د.ل` : `ينقصك ${Math.abs(diff).toLocaleString("en")} د.ل`}
            </p>
            <p className="mt-1 text-[11.5px] font-bold text-slate-400">يحتاج هذا اليوم نحو {SAMPLE.need} د.ل</p>
          </div>
        </div>
      </div>
    </section>
  );
}
