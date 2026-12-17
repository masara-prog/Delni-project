import { useEffect, useState, type ReactNode } from "react";
import { Building2, ChevronDown, Compass, Landmark, Map as MapIcon, UtensilsCrossed } from "lucide-react";

/*
 * The screen shown when a page fails to open or does not exist. It keeps the visitor in Delni's world:
 * a small bus that lost its road on a dotted route, Libyan photos that change slowly, and short ways back
 * to the main sections. Motion stops for visitors who ask for reduced motion.
 */

const PHOTOS = [
  { src: "/assets/dest-ghadames-alleys.jpg", ar: "غدامس", en: "Ghadames" },
  { src: "/assets/dest-leptis-coast.jpg", ar: "لبدة الكبرى", en: "Leptis Magna" },
  { src: "/assets/dest-sabratha-coast.jpg", ar: "صبراتة", en: "Sabratha" },
];

const LINKS = [
  { href: "/trips", ar: "الرحلات", en: "Trips", icon: MapIcon },
  { href: "/landmarks", ar: "المعالم", en: "Landmarks", icon: Landmark },
  { href: "/hotels", ar: "الفنادق", en: "Hotels", icon: Building2 },
  { href: "/restaurants", ar: "المطاعم", en: "Restaurants", icon: UtensilsCrossed },
];

export function StatusScreen({
  dir,
  variant,
  eyebrow,
  title,
  text,
  actions,
  details,
}: {
  dir: "rtl" | "ltr";
  variant: "error" | "notfound";
  eyebrow: string;
  title: string;
  text: string;
  actions: ReactNode;
  details?: string;
}) {
  const isAr = dir === "rtl";
  const [shot, setShot] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setShot((s) => (s + 1) % PHOTOS.length), 5000);
    return () => window.clearInterval(t);
  }, []);

  return (
    <div dir={dir} className="relative min-h-screen overflow-hidden bg-[#F7F5F0] px-4 py-10 flex items-center justify-center">
      <div aria-hidden className="st-blob pointer-events-none absolute -top-40 -start-32 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(0,115,111,0.16),transparent_65%)]" />
      <div aria-hidden className="st-blob st-blob-b pointer-events-none absolute -bottom-48 -end-32 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(217,107,39,0.14),transparent_65%)]" />

      <div className="st-in relative w-full max-w-[880px] grid md:grid-cols-[1fr_1.05fr] overflow-hidden rounded-[32px] bg-white ring-1 ring-black/[0.05] shadow-[0_40px_90px_-40px_rgba(11,27,43,0.45)]">
        {/* Libya, still waiting: photos that change slowly */}
        <div className="relative h-52 md:h-auto min-h-[220px] overflow-hidden bg-[#0B2A3A]">
          {PHOTOS.map((p, i) => (
            <img
              key={p.src}
              src={p.src}
              alt=""
              className={`st-photo absolute inset-0 h-full w-full object-cover transition-opacity duration-[1400ms] ${i === shot ? "opacity-100" : "opacity-0"}`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1B2B]/85 via-[#0B1B2B]/25 to-transparent" />
          <div className="absolute top-4 start-4 rounded-2xl bg-white/95 backdrop-blur px-3 py-2 shadow-[0_10px_30px_-12px_rgba(0,0,0,.5)]">
            <img src="/logo.png" alt={isAr ? "دلّني" : "Delni"} className="h-12 w-auto" />
          </div>
          <div className="absolute bottom-0 inset-x-0 p-5 text-white">
            <p className="text-[11px] font-bold tracking-wide text-white/70">{isAr ? "ليبيا ما زالت بانتظارك" : "Libya is still waiting for you"}</p>
            <p key={shot} className="st-caption mt-1 text-xl font-extrabold">{isAr ? PHOTOS[shot].ar : PHOTOS[shot].en}</p>
            <div className="mt-3 flex gap-1.5">
              {PHOTOS.map((p, i) => (
                <button
                  key={p.src}
                  type="button"
                  aria-label={isAr ? p.ar : p.en}
                  onClick={() => setShot(i)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${i === shot ? "w-6 bg-[#F59E0B]" : "w-1.5 bg-white/50 hover:bg-white/80"}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* The message */}
        <div className="px-6 sm:px-9 pt-7 pb-8 text-start">
          <RouteScene variant={variant} />

          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F3] px-3 py-1 text-[11.5px] font-bold text-[#00736F]">
            <Compass className="st-spin h-3.5 w-3.5" strokeWidth={2.4} /> {eyebrow}
          </p>
          <h1 className="mt-3 text-[26px] sm:text-[30px] leading-[1.2] font-extrabold tracking-[-0.01em] text-[#0B1B2B]">{title}</h1>
          <p className="mt-2.5 text-[14.5px] leading-7 text-[#5B6B70]">{text}</p>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">{actions}</div>

          <div className="mt-7 border-t border-slate-100 pt-5">
            <p className="text-[12px] font-bold text-[#8A9599]">{isAr ? "أو تابع من هنا" : "Or carry on from here"}</p>
            <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LINKS.map((l, i) => (
                <a
                  key={l.href}
                  href={l.href}
                  style={{ animationDelay: `${260 + i * 70}ms` }}
                  className="st-chip group flex items-center gap-2 rounded-2xl bg-[#F7F5F0] px-3 py-2.5 text-[13px] font-bold text-[#0B1B2B] ring-1 ring-transparent transition hover:bg-white hover:ring-[#00736F]/25 hover:shadow-[0_10px_24px_-16px_rgba(0,115,111,.6)] active:scale-[0.97]"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-white text-[#00736F] shadow-sm transition group-hover:bg-[#00736F] group-hover:text-white">
                    <l.icon className="h-3.5 w-3.5" strokeWidth={2.4} />
                  </span>
                  {isAr ? l.ar : l.en}
                </a>
              ))}
            </div>
          </div>

          {details && (
            <div className="mt-4">
              <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#8A9599] hover:text-[#00736F] cursor-pointer">
                {isAr ? "تفاصيل الخطأ للدعم الفني" : "Error details for support"}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
              {open && (
                <pre dir="ltr" className="mt-2 max-h-28 overflow-auto rounded-xl bg-[#0B1B2B] p-3 text-[11px] leading-5 text-[#9FE3DE] whitespace-pre-wrap break-words">
                  {details}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* A dotted road from a pin to a flag: the bus drives, stops at the gap in the road (error) or at a "?" sign
   (page not found), and the flag waves on. Pure SVG + CSS. */
function RouteScene({ variant }: { variant: "error" | "notfound" }) {
  return (
    <svg viewBox="0 0 320 92" className="w-full max-w-[340px] h-auto" role="img" aria-hidden>
      <defs>
        <linearGradient id="st-road" x1="0" x2="1">
          <stop offset="0" stopColor="#00736F" />
          <stop offset="1" stopColor="#D96B27" />
        </linearGradient>
      </defs>
      {/* road: drawn, with a gap in the middle */}
      <path d="M20 66 C 70 66, 80 30, 135 34" fill="none" stroke="url(#st-road)" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 8" className="st-draw" />
      <path d="M185 38 C 235 42, 250 70, 300 60" fill="none" stroke="#D96B27" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 8" className="st-draw st-draw-b" />
      {/* start pin */}
      <g transform="translate(20 66)">
        <circle r="10" fill="#00736F" opacity=".15" className="st-ping" />
        <circle r="5" fill="#00736F" />
      </g>
      {/* the obstacle */}
      {variant === "error" ? (
        <g transform="translate(160 36)"><g className="st-sign">
          <rect x="-15" y="-7" width="30" height="14" rx="4" fill="#fff" stroke="#D96B27" strokeWidth="2" />
          <path d="M-10 -7 l6 14 M-1 -7 l6 14 M8 -7 l6 14" stroke="#D96B27" strokeWidth="3" />
          <path d="M-11 7 v10 M11 7 v10" stroke="#5B6B70" strokeWidth="2" strokeLinecap="round" />
        </g></g>
      ) : (
        <g transform="translate(160 34)"><g className="st-sign">
          <circle r="13" fill="#FFF2E8" stroke="#D96B27" strokeWidth="2" />
          <text y="5.5" textAnchor="middle" fontSize="16" fontWeight="800" fill="#D96B27">?</text>
        </g></g>
      )}
      {/* the bus, driving to the obstacle and waiting there */}
      <g className="st-bus">
        <g transform="translate(-14 -22)">
          <rect x="0" y="0" width="30" height="17" rx="5" fill="#00736F" />
          <rect x="4" y="4" width="7" height="5" rx="1.5" fill="#E6F4F3" />
          <rect x="13" y="4" width="7" height="5" rx="1.5" fill="#E6F4F3" />
          <rect x="22" y="4" width="5" height="7" rx="1.5" fill="#E6F4F3" />
          <circle cx="8" cy="18" r="3.2" fill="#0B1B2B" />
          <circle cx="23" cy="18" r="3.2" fill="#0B1B2B" />
        </g>
      </g>
      {/* destination flag */}
      <g transform="translate(300 60)">
        <path d="M0 0 V-30" stroke="#0B1B2B" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M0 -30 h18 l-5 6 l5 6 h-18z" fill="#F59E0B" className="st-flag" />
        <ellipse cx="0" cy="1" rx="7" ry="2" fill="#0B1B2B" opacity=".12" />
      </g>
    </svg>
  );
}
