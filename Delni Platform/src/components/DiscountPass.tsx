import { BackClose } from "@/components/BackClose";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import QRCode from "qrcode";
import { BadgePercent, Clock3, Download, Loader2, LogIn, QrCode, ShieldCheck, Sparkles, X } from "lucide-react";
import { apiIssueDiscountPass, getStoredSession, type DiscountPass } from "@/lib/api";

const KIND_LABEL: Record<string, string> = { hotel: "فندق", restaurant: "مطعم / مقهى", event: "إعلان ترويجي" };

/**
 * «بطاقة خصم دلّني»: a hotel, restaurant or promoted event with a discount gives the signed-in tourist a QR card.
 * The place's staff scan it (or open its link) to see that the holder is a Delni user and the discount is valid.
 * The card is signed by the server and lasts 48 hours.
 */
export function DiscountPassButton({ kind, id, discount, compact = false }: { kind: "hotel" | "restaurant" | "event"; id: string; discount: number; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!(discount > 0) || !id) return null;
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={`group relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-2xl font-black text-white cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] bg-gradient-to-l from-[#D96B27] via-[#E08A3C] to-[#00736F] ${compact ? "h-10 px-4 text-xs" : "h-12 px-5 text-sm w-full"}`}
      >
        <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-l from-transparent via-white/30 to-transparent" aria-hidden="true" />
        <QrCode className="w-5 h-5" aria-hidden="true" />
        احصل على خصم {discount}% ببطاقة دلّني
      </button>
      {open && <DiscountPassModal kind={kind} id={id} discount={discount} onClose={() => setOpen(false)} />}
    </>
  );
}

/**
 * The same pass as a ticket inside a details window: the discount, how it works in one line, and the QR button.
 * Without a discount it says so in one quiet line, so the tourist knows where the pass would be.
 */
export function DiscountPassCard({ kind, id, discount }: { kind: "hotel" | "restaurant" | "event"; id: string; discount: number }) {
  const [open, setOpen] = useState(false);
  if (!(discount > 0) || !id) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl bg-slate-50 ring-1 ring-slate-200 px-3.5 py-3 text-[12px] font-bold text-slate-500">
        <span className="w-8 h-8 shrink-0 rounded-xl bg-white ring-1 ring-slate-200 grid place-items-center text-slate-400"><QrCode className="w-4 h-4" aria-hidden="true" /></span>
        لا يوجد خصم لرواد دلّني هنا حالياً. عند إضافة خصم تظهر هنا بطاقتك برمز QR.
      </div>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className="group relative w-full text-start overflow-hidden rounded-[22px] bg-[#0B1424] text-white cursor-pointer transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-20px_rgba(217,107,39,.8)] active:scale-[0.99]"
      >
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,107,39,0.6),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(0,115,111,0.65),transparent_55%)]" aria-hidden="true" />
        <span className="absolute inset-y-0 w-1/3 -translate-x-full group-hover:translate-x-[320%] transition-transform duration-1000 bg-gradient-to-l from-transparent via-white/15 to-transparent" aria-hidden="true" />
        <span className="relative flex items-stretch">
          <span className="flex-1 min-w-0 p-4">
            <span className="flex items-center gap-1 text-[11px] font-black text-amber-300"><Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> بطاقة رواد دلّني</span>
            <span className="mt-1 block text-[15px] font-black leading-snug">خصم {discount}% عند الدفع</span>
            <span className="mt-0.5 block text-[11.5px] font-semibold text-white/70">اعرض رمز QR على الموظف، صالح 48 ساعة</span>
            <span className="mt-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white text-[#0B1424] text-[12px] font-black transition group-hover:gap-2.5">
              <QrCode className="w-4 h-4" aria-hidden="true" /> اعرض بطاقتي
            </span>
          </span>
          {/* Ticket stub with the percentage */}
          <span className="relative w-[96px] shrink-0 grid place-items-center border-s-2 border-dashed border-white/25">
            <span className="absolute -top-3 -start-3 w-6 h-6 rounded-full bg-white" aria-hidden="true" />
            <span className="absolute -bottom-3 -start-3 w-6 h-6 rounded-full bg-white" aria-hidden="true" />
            <span className="text-center">
              <span className="block text-[30px] font-black leading-none tabular-nums">{discount}%</span>
              <span className="block text-[10.5px] font-bold text-white/70 mt-1">خصم</span>
            </span>
          </span>
        </span>
      </button>
      {open && <DiscountPassModal kind={kind} id={id} discount={discount} onClose={() => setOpen(false)} />}
    </>
  );
}

function DiscountPassModal({ kind, id, discount, onClose }: { kind: "hotel" | "restaurant" | "event"; id: string; discount: number; onClose: () => void }) {
  const session = getStoredSession();
  const isTourist = !!session.token && session.role === "tourist";
  const [pass, setPass] = useState<DiscountPass | null>(null);
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!isTourist) return;
    let alive = true;
    apiIssueDiscountPass(kind, id).then(async (r) => {
      if (!alive) return;
      if (!r.ok || !r.data) {
        setError(r.error || "تعذر إصدار البطاقة");
        return;
      }
      setPass(r.data);
      // On localhost the server gives the computer's network address: the staff's phone cannot open "localhost"
      const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
      const url = (local && r.data.verify_url) || `${window.location.origin}${r.data.verify_path}`;
      setQr(await QRCode.toDataURL(url, { width: 360, margin: 1, errorCorrectionLevel: "M", color: { dark: "#0B1424", light: "#FFFFFF" } }));
    });
    return () => {
      alive = false;
    };
  }, [isTourist, kind, id]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const left = pass ? Math.max(0, new Date(pass.expires_at).getTime() - now) : 0;
  const hours = Math.floor(left / 3600000);
  const mins = Math.floor((left % 3600000) / 60000);

  const save = () => {
    if (!qr || !pass) return;
    const a = document.createElement("a");
    a.href = qr;
    a.download = `delni-discount-${pass.tourist_ref}.png`;
    a.click();
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] bg-slate-950/75 backdrop-blur-md grid place-items-center p-4 overflow-y-auto" dir="rtl" onClick={onClose}>
      <BackClose onClose={onClose} />
      <div className="relative w-full max-w-sm my-6 animate-in zoom-in-95" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="بطاقة خصم دلّني">
        <button type="button" onClick={onClose} aria-label="إغلاق" className="absolute -top-3 -left-3 z-20 w-9 h-9 rounded-full bg-white shadow-lg grid place-items-center cursor-pointer hover:scale-105 transition">
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {!isTourist ? (
          <div className="bg-white rounded-[28px] p-7 text-center space-y-4 shadow-2xl">
            <span className="mx-auto w-16 h-16 rounded-2xl bg-[#D96B27]/10 text-[#D96B27] grid place-items-center"><BadgePercent className="w-8 h-8" aria-hidden="true" /></span>
            <h3 className="text-xl font-black text-slate-900">خصم {discount}% لرواد دلّني</h3>
            <p className="text-sm text-slate-600 leading-relaxed">سجّل الدخول بحساب سائح لتحصل على بطاقة خصم برمز QR، تعرضها عند الاستقبال فيُطبّق الخصم مباشرة.</p>
            <Link to="/auth/login" className="h-11 px-6 rounded-full bg-[#00736F] text-white font-black text-sm inline-flex items-center gap-2">
              <LogIn className="w-4 h-4" aria-hidden="true" /> تسجيل الدخول
            </Link>
          </div>
        ) : error ? (
          <div className="bg-white rounded-[28px] p-7 text-center space-y-3 shadow-2xl">
            <span className="mx-auto w-14 h-14 rounded-2xl bg-red-50 text-red-600 grid place-items-center"><X className="w-7 h-7" aria-hidden="true" /></span>
            <p className="font-black text-slate-900">{error}</p>
          </div>
        ) : !pass || !qr ? (
          <div className="bg-white rounded-[28px] p-10 text-center shadow-2xl">
            <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#00736F]" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-slate-600">جارٍ إصدار بطاقتك…</p>
          </div>
        ) : (
          <div className="rounded-[28px] overflow-hidden shadow-2xl bg-white">
            {/* Top: brand and the discount */}
            <div className="relative bg-[#0B1424] text-white px-6 pt-6 pb-8 overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,107,39,0.55),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(0,115,111,0.6),transparent_55%)]" aria-hidden="true" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-black tracking-wide text-amber-300 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" aria-hidden="true" />بطاقة رواد دلّني</div>
                  <h3 className="mt-1 text-lg font-black leading-snug">{pass.place_name}</h3>
                  <p className="text-xs text-white/65">{KIND_LABEL[pass.place_kind] ?? pass.place_kind}{pass.city ? ` · ${pass.city}` : ""}</p>
                </div>
                <div className="text-center shrink-0 bg-white/10 backdrop-blur rounded-2xl px-3 py-2 border border-white/15">
                  <div className="text-3xl font-black leading-none">{pass.discount}%</div>
                  <div className="text-[10px] font-bold text-white/70 mt-0.5">خصم</div>
                </div>
              </div>
            </div>

            {/* Ticket notch */}
            <div className="relative h-0">
              <span className="absolute -top-4 -right-4 w-8 h-8 rounded-full bg-slate-950/75" aria-hidden="true" />
              <span className="absolute -top-4 -left-4 w-8 h-8 rounded-full bg-slate-950/75" aria-hidden="true" />
              <span className="absolute -top-px inset-x-6 border-t-2 border-dashed border-slate-200" aria-hidden="true" />
            </div>

            {/* QR */}
            <div className="px-6 pt-6 pb-5 text-center">
              <div className="relative mx-auto w-56 h-56 rounded-3xl p-3 bg-white ring-1 ring-slate-200 shadow-inner">
                <img loading="lazy" decoding="async" src={qr} alt="رمز QR لبطاقة الخصم" className="w-full h-full" />
                <span className="absolute inset-x-6 top-6 h-0.5 bg-gradient-to-l from-transparent via-[#00736F] to-transparent animate-[qrscan_2.4s_ease-in-out_infinite]" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-black text-slate-800">اعرض هذا الرمز عند الاستقبال</p>
              <p className="text-xs text-slate-500 mt-1">يمسحه الموظف بكاميرا الهاتف فيظهر له أنك من رواد دلّني.</p>

              <div className="mt-4 grid grid-cols-2 gap-2 text-right">
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3">
                  <div className="text-[10px] font-bold text-slate-500">حامل البطاقة</div>
                  <div className="text-sm font-black text-slate-900 truncate">{pass.tourist_name}</div>
                </div>
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3">
                  <div className="text-[10px] font-bold text-slate-500">رقم الرائد</div>
                  <div className="text-sm font-black text-slate-900 tabular-nums" dir="ltr">{pass.tourist_ref}</div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-emerald-50 border border-emerald-100 px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-xs font-black text-emerald-800"><ShieldCheck className="w-4 h-4" aria-hidden="true" />بطاقة صالحة</span>
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700"><Clock3 className="w-3.5 h-3.5" aria-hidden="true" />تنتهي بعد {hours} س {mins} د</span>
              </div>

              <button type="button" onClick={save} className="mt-4 w-full h-11 rounded-2xl bg-[#0B1424] hover:bg-[#16233a] text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer transition">
                <Download className="w-4 h-4" aria-hidden="true" /> حفظ الرمز على الهاتف
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
