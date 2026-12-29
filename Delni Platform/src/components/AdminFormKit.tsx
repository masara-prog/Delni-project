import { BackClose } from "@/components/BackClose";
import { useRef, useState, type ComponentType, type ReactNode } from "react";
import { AlertCircle, Camera, Check, CloudUpload, CornerDownLeft, GripVertical, ImagePlus, Loader2, Star, Trash2, X } from "lucide-react";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";
import { enterToNextField } from "@/lib/formKeys";

/* Shared pieces of the admin's add / edit forms (hotel, landmark), built like the restaurant and mall forms:
   a coloured header with the progress, numbered sections that turn green, errors under each field,
   Enter to move on, a photo board with drag and drop, and a live preview on the side.
   The dialog closes only from its close and cancel buttons, so a stray click outside never loses what was typed. */

export const formInput =
  "w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold outline-none transition focus:border-[#00736F] focus:ring-4 focus:ring-[#00736F]/10";

export function FormField({ label, hint, required, error, children, className = "" }: { label: string; hint?: string; required?: boolean; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-xs font-black text-slate-800">
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </span>
      {children}
      {error ? (
        <span role="alert" className="ex-pop flex items-center gap-1 text-[11px] font-bold text-rose-600">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {error}
        </span>
      ) : hint ? (
        <span className="block text-[11px] text-slate-500">{hint}</span>
      ) : null}
    </label>
  );
}

export function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="ex-pop flex items-center gap-1 text-[11px] font-bold text-rose-600">
      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
      {text}
    </p>
  );
}

export function FormStep({ n, title, sub, done, bad, children }: { n: number; title: string; sub: string; done: boolean; bad?: boolean; children: ReactNode }) {
  return (
    <section
      className={`ex-sec rounded-3xl bg-white p-4 sm:p-5 space-y-4 ring-1 transition-shadow ${bad ? "ring-rose-200 shadow-[0_12px_30px_-22px_rgba(225,29,72,.6)]" : "ring-slate-200/70"}`}
      style={{ animationDelay: `${n * 60}ms` }}
    >
      <div className="flex items-start gap-3">
        <span className={`w-8 h-8 shrink-0 rounded-full grid place-items-center text-xs font-black transition-colors duration-300 ${done ? "bg-emerald-500 text-white" : bad ? "bg-rose-100 text-rose-600" : "bg-slate-100 text-slate-500"}`}>
          {done ? <Check className="w-4 h-4" strokeWidth={3} aria-hidden="true" /> : n}
        </span>
        <div>
          <h4 className="font-black text-sm text-slate-900">{title}</h4>
          <p className="text-[11px] text-slate-500">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

type IconType = ComponentType<{ className?: string; "aria-hidden"?: boolean | "true"; style?: React.CSSProperties }>;

/** The dialog frame: header with title and progress, scrolling body with an optional preview aside, and the footer. */
export function FormDialog({
  formRef,
  label,
  title,
  sub,
  icon: Icon,
  decoIcon: Deco,
  gradient,
  steps,
  readyText,
  pendingText,
  onClose,
  onSubmit,
  aside,
  liveError,
  shake,
  saving,
  submitText,
  submitTone = "bg-[#00736F] hover:bg-teal-900",
  children,
}: {
  formRef: React.RefObject<HTMLFormElement | null>;
  label: string;
  title: string;
  sub: string;
  icon: IconType;
  decoIcon?: IconType;
  gradient: string;
  steps: boolean[];
  readyText?: string;
  pendingText: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  aside?: ReactNode;
  liveError?: string | null;
  shake: number;
  saving: boolean;
  submitText: string;
  submitTone?: string;
  children: ReactNode;
}) {
  const done = steps.filter(Boolean).length;
  return (
    <div className="fixed inset-0 z-50 bg-[#0B1424]/70 backdrop-blur-md grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl">
      <BackClose onClose={onClose} />
      <form
        ref={formRef}
        onSubmit={onSubmit}
        onKeyDown={enterToNextField}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="w-full max-w-5xl bg-[#F4F6F8] rounded-[28px] overflow-hidden my-6 animate-dialog-in text-right shadow-[0_40px_100px_-30px_rgba(0,0,0,.6)]"
      >
        <div className="relative overflow-hidden text-white" style={{ background: gradient }}>
          <Icon aria-hidden="true" className="mf-float absolute -left-6 -top-6 w-40 h-40 text-white/[0.07]" />
          {Deco && <Deco aria-hidden="true" className="mf-float absolute left-44 -bottom-8 w-28 h-28 text-white/[0.06]" style={{ animationDelay: "1.5s" }} />}
          <div className="relative p-5 sm:p-6 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <span className="w-12 h-12 rounded-2xl bg-white/15 ring-1 ring-white/25 grid place-items-center"><Icon className="w-6 h-6" aria-hidden="true" /></span>
              <div>
                <h3 className="text-xl font-black tracking-[-0.01em]">{title}</h3>
                <p className="text-xs text-white/80 mt-0.5">{sub}</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center cursor-pointer transition"><X className="w-4 h-4" aria-hidden="true" /></button>
          </div>
          <div className="relative px-5 sm:px-6 pb-5">
            <div className="flex items-center justify-between text-[11px] font-bold text-white/85 mb-1.5">
              <span>اكتمل {done} من {steps.length}</span>
              <span>{done === steps.length ? readyText ?? "جاهز للحفظ" : pendingText}</span>
            </div>
            <div className="flex gap-1.5">
              {steps.map((s, i) => (
                <span key={i} className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
                  <span className="block h-full rounded-full bg-white transition-[width] duration-500" style={{ width: s ? "100%" : "0%" }} />
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className={`grid ${aside ? "lg:grid-cols-[1fr_300px]" : ""} gap-4 p-4 sm:p-5 max-h-[68vh] overflow-y-auto`}>
          <div className="space-y-4 min-w-0">{children}</div>
          {aside && <aside className="lg:sticky lg:top-0 self-start space-y-3">{aside}</aside>}
        </div>

        <div className="p-4 sm:p-5 bg-white border-t border-slate-200 space-y-3">
          {liveError && (
            <div key={shake} role="alert" className="ef-shake p-3 rounded-xl bg-rose-50 text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              {liveError}
            </div>
          )}
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:items-center sm:justify-between">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" /> Enter للحقل التالي · يُغلق النموذج من زر الإغلاق أو «إلغاء»
            </span>
            <div className="flex flex-col-reverse sm:flex-row gap-2">
              <button type="button" onClick={onClose} className="h-11 px-6 rounded-xl bg-[#F4F6F8] hover:bg-slate-200 text-slate-700 text-sm font-black cursor-pointer">إلغاء</button>
              <button type="submit" disabled={saving} className={`h-11 px-8 rounded-xl text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.98] transition ${submitTone}`}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Check className="w-4 h-4" strokeWidth={3} aria-hidden="true" />}
                {submitText}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

/** Photo board: drop or pick files, drag to reorder, the first is the main one. */
export function PhotoBoard({
  photos,
  onChange,
  max = 5,
  bad,
  onTouched,
  accent = "#00736F",
}: {
  photos: string[];
  onChange: (next: string[] | ((p: string[]) => string[])) => void;
  max?: number;
  bad?: boolean;
  onTouched?: () => void;
  accent?: string;
}) {
  const [dragOver, setDragOver] = useState(false);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    // With one slot a new picture replaces the old one
    const room = max === 1 ? 1 : max - photos.length;
    const picked = Array.from(files).filter((x) => x.type.startsWith("image/")).slice(0, room);
    const data = (await Promise.all(picked.map((file) => fileToCompressedDataUrl(file).catch(() => "")))).filter(Boolean);
    if (!data.length) return;
    onChange((p) => (max === 1 ? data.slice(0, 1) : [...p, ...data].slice(0, max)));
    onTouched?.();
  };
  const move = (from: number, to: number) =>
    onChange((list) => {
      if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
      const next = [...list];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  const cols = max === 1 ? "grid-cols-1" : "grid-cols-3 sm:grid-cols-5";

  return (
    <>
      <div
        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragOver(true); } }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); } }}
        className={`rounded-2xl transition ${dragOver ? "ring-2 ring-offset-2 ring-[#00736F] bg-teal-50/60" : ""}`}
      >
        <div className={`grid ${cols} gap-2.5`}>
          {photos.map((p, i) => (
            <div
              key={p.slice(-48) + i}
              draggable={max > 1}
              onDragStart={(e) => { setDragFrom(i); e.dataTransfer.effectAllowed = "move"; }}
              onDragOver={(e) => { if (dragFrom !== null) e.preventDefault(); }}
              onDrop={(e) => { if (dragFrom !== null) { e.preventDefault(); e.stopPropagation(); move(dragFrom, i); setDragFrom(null); } }}
              onDragEnd={() => setDragFrom(null)}
              className={`ex-pop group relative ${max === 1 ? "aspect-[16/9] max-h-64" : "aspect-[4/3]"} rounded-xl overflow-hidden bg-slate-200 ring-1 ring-black/5 ${max > 1 ? "cursor-grab active:cursor-grabbing" : ""} transition ${dragFrom === i ? "opacity-40 scale-95" : ""}`}
              style={i === 0 && max > 1 ? { boxShadow: `0 0 0 2px ${accent}` } : undefined}
            >
              <img loading="lazy" decoding="async" src={p} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 pointer-events-none" />
              {max > 1 && <span className="absolute top-1 start-1 w-6 h-6 rounded-md bg-black/45 text-white grid place-items-center opacity-0 group-hover:opacity-100 transition"><GripVertical className="w-3.5 h-3.5" aria-hidden="true" /></span>}
              {i === 0 && max > 1 && <span className="absolute bottom-1 start-1 text-[10px] font-black text-white px-1.5 py-0.5 rounded-md" style={{ background: accent }}>الغلاف</span>}
              <div className="absolute top-1 end-1 flex gap-1">
                {i > 0 && (
                  <button type="button" onClick={() => move(i, 0)} title="اجعلها الغلاف" className="w-7 h-7 rounded-lg bg-white/95 text-slate-700 grid place-items-center cursor-pointer hover:text-[#00736F]">
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">اجعلها الغلاف</span>
                  </button>
                )}
                {max === 1 && (
                  <button type="button" onClick={() => fileRef.current?.click()} title="تغيير الصورة" className="h-7 px-2 rounded-lg bg-white/95 text-slate-700 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer hover:text-[#00736F]">
                    <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" /> تغيير
                  </button>
                )}
                <button type="button" onClick={() => { onChange((x) => x.filter((_, j) => j !== i)); onTouched?.(); }} title="حذف الصورة" className="w-7 h-7 rounded-lg bg-white/95 text-rose-600 grid place-items-center cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">حذف الصورة</span>
                </button>
              </div>
            </div>
          ))}
          {photos.length < max && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-invalid={bad || undefined}
              className={`rounded-xl border-2 border-dashed grid place-items-center cursor-pointer transition ${bad ? "border-rose-300 bg-rose-50 text-rose-500" : "border-slate-300 hover:border-[#00736F] bg-white text-slate-500 hover:text-[#00736F]"} ${photos.length === 0 ? `${max === 1 ? "" : "col-span-3 sm:col-span-5"} h-36` : "aspect-[4/3]"}`}
            >
              <span className="text-center px-2">
                {photos.length === 0 ? <CloudUpload className="w-7 h-7 mx-auto" aria-hidden="true" /> : <ImagePlus className="w-6 h-6 mx-auto" aria-hidden="true" />}
                <span className="block text-[12px] font-black mt-1">{photos.length === 0 ? (max === 1 ? "اسحب الصورة إلى هنا أو اضغط للاختيار" : "اسحب الصور إلى هنا أو اضغط للاختيار") : `إضافة صور (${max - photos.length} متبقية)`}</span>
                {photos.length === 0 && <span className="block text-[11px] font-bold opacity-70">JPG أو PNG أو WEBP{max > 1 ? `، حتى ${max} صور` : ""}</span>}
              </span>
            </button>
          )}
        </div>
      </div>
      {max > 1 && <CoverPicker photos={photos} onPick={(i) => { move(i, 0); onTouched?.(); }} accent={accent} />}
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
    </>
  );
}

/**
 * «صورة الغلاف»: with two photos or more, a row of thumbnails to pick the one tourists see first
 * (on the card, at the top of the details window and in the ads). The picked photo moves to the first place.
 */
export function CoverPicker({ photos, onPick, accent = "#00736F" }: { photos: string[]; onPick: (index: number) => void; accent?: string }) {
  if (photos.length < 2) return null;
  return (
    <div className="mt-3 rounded-2xl bg-white ring-1 ring-slate-200 p-3" role="radiogroup" aria-label="صورة الغلاف">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-black text-slate-800">
          <span className="w-6 h-6 rounded-lg grid place-items-center text-white" style={{ background: accent }}><Star className="w-3.5 h-3.5 fill-white" aria-hidden="true" /></span>
          صورة الغلاف
        </span>
        <span className="text-[11px] font-bold text-slate-500">اضغط على الصورة التي تظهر أولاً للسياح</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {photos.map((p, i) => {
          const on = i === 0;
          return (
            <button
              key={p.slice(-40) + i}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={on ? `الصورة ${i + 1}، هي الغلاف` : `اجعل الصورة ${i + 1} غلافاً`}
              onClick={() => !on && onPick(i)}
              className={`group relative shrink-0 w-[92px] h-[64px] rounded-xl overflow-hidden cursor-pointer transition active:scale-95 ${on ? "ring-[3px] ring-offset-2" : "ring-1 ring-slate-200 opacity-80 hover:opacity-100 hover:-translate-y-0.5"}`}
              style={on ? ({ ["--tw-ring-color" as string]: accent } as React.CSSProperties) : undefined}
            >
              <img loading="lazy" decoding="async" src={p} alt="" className="w-full h-full object-cover" />
              {on ? (
                <span className="absolute inset-x-0 bottom-0 py-0.5 text-[10px] font-black text-white text-center" style={{ background: accent }}>الغلاف</span>
              ) : (
                <span className="absolute inset-0 bg-black/45 text-white text-[10.5px] font-black grid place-items-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition">اجعلها الغلاف</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Visible / suspended switch used in the preview column. */
export function VisibilitySwitch({ value, onChange, label = "حالة الظهور" }: { value: "نشط" | "موقوف"; onChange: (v: "نشط" | "موقوف") => void; label?: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
      <p className="text-[12px] font-black text-slate-700 mb-2">{label}</p>
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
        {(["نشط", "موقوف"] as const).map((s) => (
          <button key={s} type="button" aria-pressed={value === s} onClick={() => onChange(s)}
            className={`h-9 rounded-lg text-xs font-black cursor-pointer transition ${value === s ? (s === "نشط" ? "bg-white text-emerald-700 shadow-sm" : "bg-white text-rose-700 shadow-sm") : "text-slate-500"}`}>
            {s === "نشط" ? "ظاهر للسياح" : "موقوف"}
          </button>
        ))}
      </div>
    </div>
  );
}
