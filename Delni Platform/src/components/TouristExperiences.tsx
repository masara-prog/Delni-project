import { BackClose } from "@/components/BackClose";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Camera, ChevronLeft, ChevronRight, ImagePlus, Loader2, LogIn, MessageSquareQuote, Send, Trash2, X } from "lucide-react";
import { apiAddExperience, apiGetExperiences, getStoredSession, type ExperienceItemType, type TouristExperience } from "@/lib/api";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";
import { platformNotify } from "@/components/PlatformAlert";

const MAX_PHOTOS = 6;

/**
 * «تجارب السياح» button for a trip, hotel, restaurant, mall or promotional ad. It shows how many experiences there are
 * and a few of their photos; it opens a window with every experience (photos and comments, like visitors' photos on
 * Google) and a form where a signed-in tourist shares their own (several photos, an optional comment).
 */
export function ExperiencesButton({ type, id, title, className = "" }: { type: ExperienceItemType; id: string; title: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<TouristExperience[] | null>(null);
  const load = () => apiGetExperiences(type, id).then(setItems);
  useEffect(() => {
    if (id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, id]);
  if (!id) return null;
  const photos = (items ?? []).flatMap((e) => e.photos).slice(0, 3);
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={`group w-full flex items-center gap-3 rounded-2xl border border-slate-200 bg-white hover:border-[#00736F]/50 hover:shadow-md p-3 text-right transition cursor-pointer ${className}`}
      >
        <span className="flex -space-x-3 rtl:space-x-reverse shrink-0">
          {photos.length ? (
            photos.map((p, i) => <img loading="lazy" decoding="async" key={p + i} src={p} alt="" className="w-11 h-11 rounded-xl object-cover ring-2 ring-white" />)
          ) : (
            <span className="w-11 h-11 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><Camera className="w-5 h-5" aria-hidden="true" /></span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-black text-slate-900">تجارب السياح</span>
          <span className="block text-xs text-slate-500">
            {items === null ? "…" : items.length ? `${items.length} تجربة بالصور من زوار حقيقيين` : "كن أول من يشارك صوره وتجربته"}
          </span>
        </span>
        <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-[#00736F] shrink-0 ltr:rotate-180" aria-hidden="true" />
      </button>
      {open && <ExperiencesModal type={type} id={id} title={title} items={items} onClose={() => setOpen(false)} onAdded={load} />}
    </>
  );
}

function ExperiencesModal({ type, id, title, items, onClose, onAdded }: {
  type: ExperienceItemType; id: string; title: string; items: TouristExperience[] | null; onClose: () => void; onAdded: () => void;
}) {
  const [sharing, setSharing] = useState(false);
  const [viewer, setViewer] = useState<{ photos: string[]; i: number } | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (viewer ? setViewer(null) : onClose());
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, viewer]);
  const allPhotos = (items ?? []).flatMap((e) => e.photos);

  return createPortal(
    <div className="fixed inset-0 z-[150] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto" dir="rtl" onClick={onClose}>
      <BackClose onClose={onClose} />
      <div className="w-full max-w-3xl my-auto bg-[#F7F8FA] rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="تجارب السياح">
        <div className="p-5 bg-[#0B1424] text-white flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-black text-amber-300 flex items-center gap-1"><Camera className="w-3.5 h-3.5" aria-hidden="true" />تجارب السياح</div>
            <h3 className="text-lg font-black mt-0.5">{title}</h3>
            <p className="text-xs text-white/65">{items?.length ?? 0} تجربة · {allPhotos.length} صورة</p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {sharing ? (
            <ShareForm type={type} id={id} onCancel={() => setSharing(false)} onDone={() => { setSharing(false); onAdded(); }} />
          ) : (
            <button type="button" onClick={() => setSharing(true)} className="w-full h-12 rounded-2xl bg-gradient-to-l from-[#00736F] to-[#0E8C74] text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 shadow-sm">
              <ImagePlus className="w-5 h-5" aria-hidden="true" /> شارك تجربتك وصورك
            </button>
          )}

          {allPhotos.length > 0 && (
            // Same-size tiles side by side: as many columns as photos (up to 4), then further rows
            <div className={`grid gap-1.5 rounded-2xl overflow-hidden ${["grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-3 sm:grid-cols-4"][Math.min(allPhotos.length, 4) - 1]}`}>
              {allPhotos.slice(0, 8).map((p, i) => (
                <button key={p + i} type="button" onClick={() => setViewer({ photos: allPhotos, i })} className={`relative bg-slate-200 cursor-pointer overflow-hidden ${allPhotos.length === 1 ? "aspect-[16/9]" : "aspect-square"}`}>
                  <img src={p} alt="" className="w-full h-full object-cover hover:scale-105 transition duration-500" loading="lazy" />
                  {i === 7 && allPhotos.length > 8 && <span className="absolute inset-0 bg-black/55 text-white font-black grid place-items-center">+{allPhotos.length - 8}</span>}
                </button>
              ))}
            </div>
          )}

          {items === null ? (
            <div className="py-10 text-center"><Loader2 className="w-6 h-6 mx-auto animate-spin text-[#00736F]" /></div>
          ) : items.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              <MessageSquareQuote className="w-10 h-10 mx-auto text-slate-300 mb-2" aria-hidden="true" />
              لا توجد تجارب بعد. شارك صورك وكن أول من يُلهم الزوار.
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((e) => (
                <li key={e.experience_id} className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[#00736F] to-[#D96B27] text-white font-black grid place-items-center">{e.tourist_name.slice(0, 1)}</span>
                    <div>
                      <div className="text-sm font-black text-slate-900">{e.tourist_name}{e.mine && <span className="text-[10px] text-[#00736F] font-bold ms-1.5">(أنت)</span>}</div>
                      <div className="text-[11px] text-slate-500">{formatWhen(e.created_at)}</div>
                    </div>
                  </div>
                  {e.comment_text && <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{e.comment_text}</p>}
                  {e.photos.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {e.photos.map((p, i) => (
                        <button key={p + i} type="button" onClick={() => setViewer({ photos: e.photos, i })} className="shrink-0 w-28 h-28 rounded-xl overflow-hidden bg-slate-100 cursor-pointer">
                          <img src={p} alt="" className="w-full h-full object-cover hover:scale-105 transition" loading="lazy" />
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {viewer && (
        <div className="fixed inset-0 z-[160] bg-black/95 flex items-center justify-center" onClick={(ev) => { ev.stopPropagation(); setViewer(null); }}>
          <BackClose onClose={() => setViewer(null)} />
          <img loading="lazy" decoding="async" src={viewer.photos[viewer.i]} alt="" className="max-w-[92vw] max-h-[85vh] object-contain rounded-xl" onClick={(ev) => ev.stopPropagation()} />
          <button type="button" onClick={(ev) => { ev.stopPropagation(); setViewer(null); }} aria-label="إغلاق" className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/15 text-white grid place-items-center cursor-pointer"><X className="w-5 h-5" /></button>
          {viewer.photos.length > 1 && (
            <>
              <button type="button" aria-label="السابقة" onClick={(ev) => { ev.stopPropagation(); setViewer((v) => v && { ...v, i: (v.i - 1 + v.photos.length) % v.photos.length }); }} className="absolute right-4 w-11 h-11 rounded-full bg-white/15 text-white grid place-items-center cursor-pointer"><ChevronRight className="w-6 h-6" /></button>
              <button type="button" aria-label="التالية" onClick={(ev) => { ev.stopPropagation(); setViewer((v) => v && { ...v, i: (v.i + 1) % v.photos.length }); }} className="absolute left-4 w-11 h-11 rounded-full bg-white/15 text-white grid place-items-center cursor-pointer"><ChevronLeft className="w-6 h-6" /></button>
              <span className="absolute bottom-5 text-white/80 text-sm font-bold">{viewer.i + 1} / {viewer.photos.length}</span>
            </>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}

function ShareForm({ type, id, onCancel, onDone }: { type: ExperienceItemType; id: string; onCancel: () => void; onDone: () => void }) {
  const session = getStoredSession();
  const isTourist = !!session.token && session.role === "tourist";
  const [photos, setPhotos] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isTourist) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center space-y-3">
        <p className="text-sm font-bold text-slate-700">مشاركة التجارب متاحة لحسابات السياح. سجّل الدخول لتضيف صورك.</p>
        <div className="flex justify-center gap-2">
          <Link to="/auth/login" className="h-10 px-5 rounded-xl bg-[#00736F] text-white text-sm font-black inline-flex items-center gap-1.5"><LogIn className="w-4 h-4" />تسجيل الدخول</Link>
          <button type="button" onClick={onCancel} className="h-10 px-5 rounded-xl bg-slate-100 text-sm font-black cursor-pointer">رجوع</button>
        </div>
      </div>
    );
  }

  const add = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).slice(0, MAX_PHOTOS - photos.length);
    const data = await Promise.all(picked.map((f) => fileToCompressedDataUrl(f, { maxSide: 1400, quality: 0.78 }).catch(() => "")));
    setPhotos((p) => [...p, ...data.filter(Boolean)].slice(0, MAX_PHOTOS));
  };
  const submit = async () => {
    if (!photos.length && !comment.trim()) return setError("أضف صورة واحدة على الأقل أو اكتب تعليقاً.");
    setError("");
    setSending(true);
    const r = await apiAddExperience({ type, item_id: id, comment_text: comment.trim() || undefined, photos });
    setSending(false);
    if (!r.ok) return setError(r.error || "تعذر النشر");
    platformNotify(r.message || "نُشرت تجربتك بنجاح");
    onDone();
  };

  return (
    <div className="rounded-2xl bg-white border border-[#00736F]/25 p-4 space-y-3">
      <div className="text-sm font-black text-slate-900">شارك تجربتك</div>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {photos.map((p, i) => (
          <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-slate-100">
            <img loading="lazy" decoding="async" src={p} alt="" className="w-full h-full object-cover" />
            <button type="button" onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} aria-label="حذف الصورة" className="absolute top-1 left-1 w-7 h-7 rounded-lg bg-white/95 text-rose-600 grid place-items-center cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button type="button" onClick={() => fileRef.current?.click()} className="aspect-square rounded-xl border-2 border-dashed border-slate-300 hover:border-[#00736F] text-slate-500 hover:text-[#00736F] grid place-items-center cursor-pointer transition">
            <span className="text-center"><ImagePlus className="w-6 h-6 mx-auto" /><span className="text-[10px] font-black">أضف صور</span></span>
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} rows={3} placeholder="اكتب تعليقاً عن تجربتك (اختياري)…" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15 resize-none" />
      {error && <p role="alert" className="text-xs font-bold text-rose-700">{error}</p>}
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="h-10 px-5 rounded-xl bg-slate-100 text-sm font-black cursor-pointer">إلغاء</button>
        <button type="button" onClick={submit} disabled={sending} className="h-10 px-6 rounded-xl bg-[#00736F] text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer disabled:opacity-60">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} نشر التجربة
        </button>
      </div>
    </div>
  );
}

function formatWhen(value: string): string {
  const d = new Date(value.replace(" ", "T"));
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString("ar-LY", { year: "numeric", month: "long", day: "numeric" });
}
