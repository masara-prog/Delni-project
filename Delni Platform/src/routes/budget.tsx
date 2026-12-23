import { createFileRoute } from "@tanstack/react-router";
import { BedDouble, Coins, Ticket, UtensilsCrossed, Wallet } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BudgetPlanner } from "@/components/BudgetPlanner";

export const Route = createFileRoute("/budget")({
  head: () => ({
    meta: [
      { title: "هل يكفي مصروفك؟ | منصة دلّني" },
      { name: "description", content: "قل لنا كم ستأخذ معك لرحلتك في ليبيا ولكم شخص، وأجب عن أسئلة قصيرة عن النوم والأكل واهتماماتك، ونقول لك هل يكفي مصروفك." },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { type?: string; trip?: string } => ({
    ...(typeof s.type === "string" ? { type: s.type } : {}),
    ...(s.trip !== undefined && s.trip !== "" ? { trip: String(s.trip) } : {}),
  }),
  component: BudgetPage,
});

function BudgetPage() {
  const { type, trip } = Route.useSearch();
  return (
    <div className="min-h-screen bg-[#F6F7F9]" dir="rtl">
      <Header />
      {/* Hero */}
      <section className="relative overflow-hidden pt-28 pb-24 sm:pb-28 text-white" style={{ background: "linear-gradient(140deg,#0B1424 0%,#0B4F57 55%,#00736F 100%)" }}>
        <img src="/assets/libya/leptis-severus-arch.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover opacity-20" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#F6F7F9] via-transparent to-transparent opacity-0" />
        {/* Floating price chips */}
        <div aria-hidden="true" className="hidden md:block">
          <span className="bp-float absolute top-32 left-[8%] rounded-2xl bg-white/10 backdrop-blur border border-white/15 px-4 py-3 text-sm font-black" style={{ ["--r" as any]: "-6deg" }}><BedDouble className="inline w-4 h-4 me-1 text-amber-300" />غرفة عادية · 280 د.ل</span>
          <span className="bp-float absolute top-56 left-[20%] rounded-2xl bg-white/10 backdrop-blur border border-white/15 px-4 py-3 text-sm font-black" style={{ animationDelay: "1.2s", ["--r" as any]: "4deg" }}><UtensilsCrossed className="inline w-4 h-4 me-1 text-amber-300" />غداء شعبي · 30 د.ل</span>
          <span className="bp-float absolute top-40 left-[34%] rounded-2xl bg-white/10 backdrop-blur border border-white/15 px-4 py-3 text-sm font-black" style={{ animationDelay: "2.4s", ["--r" as any]: "-3deg" }}><Ticket className="inline w-4 h-4 me-1 text-amber-300" />تذكرة متحف · 10 د.ل</span>
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <span className="inline-flex items-center gap-2 h-8 px-3.5 rounded-full bg-white/10 border border-white/20 text-xs font-black"><Wallet className="w-4 h-4 text-amber-300" />مصروف الرحلة</span>
          <h1 className="mt-4 text-4xl sm:text-6xl font-black tracking-tight leading-[1.05]">هل يكفي مصروفك؟</h1>
          <p className="mt-4 max-w-xl text-white/80 text-base sm:text-lg leading-relaxed">اكتب المبلغ الذي ستأخذه معك ولكم شخص، وأجب عن أسئلة قصيرة عن أسلوبك ونومك وأكلك. نقول لك هل يكفي، ونرتّب لك مصروفك يوماً بيوم.</p>
          <div className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-white/70"><Coins className="w-4 h-4" />أسعار تقديرية معتادة في ليبيا لعام 2026</div>
        </div>
      </section>
      <main className="relative max-w-6xl mx-auto px-4 sm:px-6 -mt-14 sm:-mt-16 pb-16">
        <BudgetPlanner initialTrip={trip ? { type: type || "daily", id: trip } : null} />
      </main>
      <Footer />
    </div>
  );
}
