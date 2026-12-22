import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Gift, Landmark, TrendingDown, TrendingUp, UtensilsCrossed, Wallet } from "lucide-react";

// Three sample trips the little wallet cycles through: what the tourist carries against what the trip needs
const SAMPLES = [
  { title: "يوم في لبدة الكبرى · شخصان", have: 600, need: 470 },
  { title: "ثلاثة أيام في غدامس · عائلة", have: 2500, need: 3140 },
  { title: "أسبوع في الجنوب · أصدقاء", have: 7000, need: 6760 },
] as const;

/** Home page: a short, eye-catching invitation to «هل يكفي مصروفك؟» (/budget). */
export function BudgetTeaser() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % SAMPLES.length), 3800);
    return () => clearInterval(t);
  }, []);
  const s = SAMPLES[i];
  const ok = s.have >= s.need;
  const max = Math.max(s.have, s.need);
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14" dir="rtl" aria-label="هل يكفي مصروفك؟">
      <div className="relative overflow-hidden rounded-[36px] text-white p-6 sm:p-10 lg:p-12 grid lg:grid-cols-[1.1fr_.9fr] gap-8 items-center" style={{ background: "linear-gradient(130deg,#0B1424 0%,#0B4F57 55%,#00736F 100%)" }}>
        <span aria-hidden="true" className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#D96B27]/30 blur-3xl" />
        <span aria-hidden="true" className="absolute -bottom-28 right-1/3 w-72 h-72 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 h-8 px-3.5 rounded-full bg-white/10 border border-white/20 text-xs font-black"><Wallet className="w-4 h-4 text-amber-300" aria-hidden="true" />مصروف الرحلة</span>
          <h2 className="mt-4 text-2xl sm:text-4xl font-black tracking-tight leading-[1.1]">هل يكفي مصروفك؟<br /><span className="text-amber-300">اعرف قبل أن تسافر.</span></h2>
          <p className="mt-4 text-white/80 max-w-lg leading-relaxed">قل لنا كم ستأخذ معك ولكم شخص، وأجب عن أسئلة قصيرة عن نومك وأكلك واهتماماتك. نقول لك هل يكفي، وكم ينقصك، أو كم يفضل معك.</p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold text-white/85">
            {[[Wallet, "مبلغك"], [UtensilsCrossed, "أكلك"], [Landmark, "اهتماماتك"], [Gift, "هداياك"]].map(([Icon, label]: any) => (
              <span key={label} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/10"><Icon className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />{label}</span>
            ))}
          </div>
          <Link to="/budget" className="mt-7 inline-flex items-center gap-2 h-14 px-8 rounded-2xl text-white text-base font-black shadow-xl shadow-[#D96B27]/35 hover:brightness-105 active:scale-[.98] transition" style={{ background: "linear-gradient(120deg,#C2410C,#D96B27 50%,#F59E0B)" }}>
            جرّب الآن <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>
        </div>

        {/* A little wallet that cycles through sample trips */}
        <div className="relative" aria-hidden="true">
          <div className="relative mx-auto max-w-sm rounded-[28px] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,.55)] rotate-[-2deg] transition-[background] duration-700" style={{ background: ok ? "linear-gradient(135deg,#ffffff,#ECFDF5)" : "linear-gradient(135deg,#ffffff,#FFF7ED)" }}>
            <div key={i} className="text-[#0F172A]" style={{ animation: "bp-in-next .45s cubic-bezier(.2,.8,.2,1) both" }}>
              <div className="text-[11px] font-black text-[#D96B27]">مثال</div>
              <div className="font-black text-sm">{s.title}</div>
              {[
                { label: "معك", v: s.have, c: "#0B4F57" },
                { label: "تحتاج", v: s.need, c: "#D96B27" },
              ].map((r, k) => (
                <div key={r.label} className="mt-3">
                  <div className="flex justify-between text-xs"><span className="text-slate-600 font-bold">{r.label}</span><span className="font-black tabular-nums">{r.v.toLocaleString("en")} د.ل</span></div>
                  <div className="mt-1 h-2.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(r.v / max) * 100}%`, background: r.c, animation: `bt-bar .9s ${0.15 + k * 0.15}s cubic-bezier(.2,.8,.2,1) both` }} /></div>
                </div>
              ))}
              <div className={`mt-4 rounded-xl text-xs font-black px-3 py-2 inline-flex items-center gap-1.5 ${ok ? "bg-emerald-50 text-emerald-800" : "bg-orange-50 text-orange-800"}`}>
                {ok ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                {ok ? `يكفي، ويفضل ${(s.have - s.need).toLocaleString("en")} د.ل` : `ينقصك ${(s.need - s.have).toLocaleString("en")} د.ل`}
              </div>
            </div>
          </div>
          <span className="bp-float absolute -top-4 left-4 sm:left-10 rounded-2xl bg-amber-300 text-[#0B1424] text-xs font-black px-3 py-2 shadow-lg" style={{ ["--r" as any]: "6deg" }}>+ احتياط للطوارئ</span>
        </div>
      </div>
    </section>
  );
}
