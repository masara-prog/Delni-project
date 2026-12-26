import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/*
 * The screen shown when a page fails to open or does not exist: one small centred card with the logo,
 * a little bus on a dotted road, a short title, one line and the actions. Motion stops for reduced motion.
 */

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
  const [open, setOpen] = useState(false);

  return (
    <div dir={dir} className="relative min-h-screen overflow-hidden bg-[#F7F5F0] px-4 py-10 flex items-center justify-center">
      <div aria-hidden className="st-blob pointer-events-none absolute -top-40 -start-32 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(0,115,111,0.14),transparent_65%)]" />
      <div aria-hidden className="st-blob st-blob-b pointer-events-none absolute -bottom-48 -end-32 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(217,107,39,0.12),transparent_65%)]" />

      <div className="st-in relative w-full max-w-[400px] rounded-[28px] bg-white ring-1 ring-black/[0.05] shadow-[0_30px_80px_-40px_rgba(11,27,43,0.45)] px-7 pt-7 pb-6 text-center">
        <img loading="lazy" decoding="async" src="/logo.png" alt={isAr ? "دلّني" : "Delni"} className="mx-auto h-11 w-auto" />
        <div className="mt-3 flex justify-center">
          <RouteScene variant={variant} />
        </div>

        <p className="mt-2 inline-flex items-center rounded-full bg-[#E6F4F3] px-2.5 py-0.5 text-[10.5px] font-bold text-[#00736F]">{eyebrow}</p>
        <h1 className="mt-2.5 text-[19px] leading-snug font-extrabold text-[#0B1B2B]">{title}</h1>
        <p className="mt-1.5 text-[13px] leading-6 text-[#6B7A80]">{text}</p>

        <div className="mt-5 flex flex-col items-center gap-3">{actions}</div>

        {details && (
          <div className="mt-4">
            <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9AA5A9] hover:text-[#00736F] cursor-pointer">
              {isAr ? "تفاصيل للدعم الفني" : "Details for support"}
              <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && (
              <pre dir="ltr" className="mt-2 max-h-28 overflow-auto rounded-xl bg-[#0B1B2B] p-3 text-start text-[10.5px] leading-5 text-[#9FE3DE] whitespace-pre-wrap break-words">
                {details}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* A dotted road from a pin to a flag: the bus drives, stops at the gap in the road (error) or at a "?" sign
   (page not found), and the flag waves on. Pure SVG + CSS. */
function RouteScene({ variant }: { variant: "error" | "notfound" }) {
  return (
    <svg viewBox="0 0 320 92" className="w-full max-w-[260px] h-auto" role="img" aria-hidden>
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
