import { forwardRef, type ReactNode } from "react";
import { AppIcon, type AppIconName } from "@/components/AppIcon";

/**
 * The Delni e-ticket, one design for the tourist (their ticket) and the admin desk (the ticket being checked in).
 * It is drawn with fixed brand colours, not theme variables, so the printed copy looks the same as the screen.
 * printTicket() prints only this card, in its own frame, so the page around it never reaches the printer.
 */

export type ETicketStatus = "confirmed" | "pending" | "cancelled" | "completed";

export interface ETicketFact {
  icon: AppIconName;
  label: string;
  value: string;
  sub?: string;
}

export interface ETicketProps {
  code: string;
  tripName: string;
  kindLabel: string;
  status: ETicketStatus;
  statusLabel: string;
  passenger?: string;
  facts: ETicketFact[];
  seats: number;
  /** The line under the ticket code (where to show it). */
  codeHint?: string;
  /** Label of the count box: seats for trips, tickets for events. */
  countLabel?: { title: string; unit: (n: number) => string };
  total: string;
  /** Payment and attendance chips, shown under the seats line (the admin desk uses them). */
  chips?: { label: string; on: boolean }[];
  note?: string;
  /** Buttons under the card; never printed. */
  actions?: ReactNode;
}

const STATUS_STYLE: Record<ETicketStatus, { bg: string; fg: string; icon: AppIconName }> = {
  confirmed: { bg: "#D1FAE5", fg: "#065F46", icon: "check" },
  completed: { bg: "#E0F2F1", fg: "#00736F", icon: "check" },
  pending: { bg: "#FEF3C7", fg: "#92400E", icon: "hourglass" },
  cancelled: { bg: "#FEE2E2", fg: "#991B1B", icon: "x" },
};

export const ETicket = forwardRef<HTMLDivElement, ETicketProps>(function ETicket(
  { code, tripName, kindLabel, status, statusLabel, passenger, facts, seats, countLabel, codeHint, total, chips, note, actions },
  ref,
) {
  const st = STATUS_STYLE[status];
  const cancelled = status === "cancelled";
  return (
    <div dir="rtl" className="text-right">
      <div
        ref={ref}
        className="eticket relative mx-auto max-w-[720px] overflow-hidden rounded-[28px] bg-white shadow-[0_24px_60px_-28px_rgba(15,23,42,0.55)] ring-1 ring-[#E8E2D6]"
      >
        {/* Header: logo, ticket kind and status, then the trip name */}
        <div className="relative overflow-hidden bg-[#0B3B4A] px-6 pt-5 pb-6 text-white sm:px-8">
          <div aria-hidden="true" className="absolute -left-16 -top-24 h-64 w-64 rounded-full bg-[#00736F] opacity-60 blur-2xl" />
          <div aria-hidden="true" className="absolute -bottom-28 right-1/3 h-56 w-56 rounded-full bg-[#2DBFB3] opacity-20 blur-2xl" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white p-1.5 shadow-sm">
                <img loading="lazy" decoding="async" src="/logo.png" alt="دلّني" className="h-full w-full object-contain" />
              </span>
              <div className="leading-tight">
                <div className="text-lg font-black tracking-tight">دلّني</div>
                <div className="text-[11px] font-semibold text-[#B7E8E2]">دليلك لاكتشاف ليبيا</div>
              </div>
            </div>
            <span
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-black"
              style={{ backgroundColor: st.bg, color: st.fg }}
            >
              <AppIcon name={st.icon} /> {statusLabel}
            </span>
          </div>
          <div className="relative mt-5">
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#B7E8E2]">
              <AppIcon name="ticket" /> تذكرة إلكترونية
              <span className="h-1 w-1 rounded-full bg-[#B7E8E2]/60" />
              {kindLabel}
            </div>
            <h3 className="mt-1.5 text-xl font-black leading-snug sm:text-2xl">{tripName}</h3>
            {passenger && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white/85">
                <AppIcon name="user" /> {passenger}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row">
          {/* Trip facts */}
          <div className="min-w-0 flex-1 px-6 py-6 sm:px-8">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
              {facts.map((f) => (
                <div key={f.label} className="min-w-0">
                  <dt className="flex items-center gap-1.5 text-[11px] font-bold text-[#64748B]">
                    <span className="text-[#00736F]"><AppIcon name={f.icon} /></span>
                    {f.label}
                  </dt>
                  <dd className="mt-1 break-words text-[15px] font-black leading-snug text-[#0F172A]">{f.value}</dd>
                  {f.sub && <dd className="text-xs font-semibold text-[#64748B]">{f.sub}</dd>}
                </div>
              ))}
            </dl>
            <div className="mt-6 flex items-center justify-between rounded-2xl bg-[#FAF8F5] px-4 py-3 ring-1 ring-[#E8E2D6]">
              <div>
                <div className="text-[11px] font-bold text-[#64748B]">{countLabel?.title ?? "المقاعد"}</div>
                <div className="text-base font-black text-[#0F172A]">
                  {seats} {countLabel ? countLabel.unit(seats) : seats === 1 ? "مقعد" : seats === 2 ? "مقعدان" : seats <= 10 ? "مقاعد" : "مقعداً"}
                </div>
              </div>
              <div className="text-left">
                <div className="text-[11px] font-bold text-[#64748B]">الإجمالي</div>
                <div className="text-base font-black text-[#00736F]">{total}</div>
              </div>
            </div>
            {chips && chips.length > 0 && !cancelled && (
              <div className="mt-3 flex flex-wrap gap-2">
                {chips.map((c) => (
                  <span
                    key={c.label}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ${
                      c.on ? "bg-[#ECFDF5] text-[#065F46] ring-[#A7F3D0]" : "bg-[#FFFBEB] text-[#92400E] ring-[#FDE68A]"
                    }`}
                  >
                    <AppIcon name={c.on ? "check" : "hourglass"} /> {c.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Tear line between the facts and the stub */}
          <div aria-hidden="true" className="relative mx-6 border-t-2 border-dashed border-[#E8E2D6] sm:mx-0 sm:my-6 sm:border-t-0 sm:border-r-2">
            <span className="absolute -right-9 -top-3 h-6 w-6 rounded-full bg-[#F3ECE1] sm:-right-3 sm:-top-9" />
            <span className="absolute -left-9 -top-3 h-6 w-6 rounded-full bg-[#F3ECE1] sm:-bottom-9 sm:-right-3 sm:left-auto sm:top-auto" />
          </div>

          {/* Stub: the ticket number is what the desk checks */}
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-6 text-center sm:w-60">
            <div className="text-[11px] font-bold text-[#64748B]">رقم التذكرة</div>
            <div
              dir="ltr"
              className={`w-full select-all break-all rounded-2xl bg-[#F0F7F6] px-3 py-4 font-mono text-[17px] font-black tracking-wider text-[#00736F] ring-1 ring-[#CBE7E4] ${
                cancelled ? "line-through opacity-50" : ""
              }`}
            >
              {code}
            </div>
            <p className="text-[11px] font-semibold leading-relaxed text-[#64748B]">
              {cancelled ? "هذه التذكرة ملغاة ولا يمكن استخدامها." : codeHint ?? "اذكر هذا الرقم عند نقطة الانطلاق لتأكيد حضورك."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-[#EFEAE0] bg-[#FAF8F5] px-6 py-3.5 text-[11px] font-semibold text-[#64748B] sm:px-8">
          <AppIcon name="clock" />
          {note || "يُرجى الحضور إلى نقطة الانطلاق قبل الموعد بثلاثين دقيقة."}
        </div>
      </div>
      {actions && <div className="no-print mx-auto mt-4 flex max-w-[720px] flex-wrap items-center justify-end gap-2">{actions}</div>}
    </div>
  );
});

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

/**
 * Print one ticket. The card is copied, with the page's stylesheets, into a hidden frame and printed from there,
 * so the dashboard behind it is not printed. The print dialog also offers "Save as PDF".
 */
export function printTicket(el: HTMLElement | null, title = "تذكرة دلّني") {
  if (!el) return;
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  Object.assign(frame.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" });
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) { frame.remove(); return; }
  const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style')).map((n) => n.outerHTML).join("");
  doc.open();
  doc.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(title)}</title>
<base href="${location.origin}/">${styles}
<style>
@page { size: A4 portrait; margin: 14mm; }
html, body { background: #fff !important; margin: 0; }
body { font-family: "Cairo", system-ui, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; padding: 8mm 0; }
.eticket { box-shadow: none !important; border: 1px solid #E8E2D6; break-inside: avoid; }
.eticket div[aria-hidden] > span { background: #fff !important; box-shadow: inset 0 0 0 1px #E8E2D6; }
.no-print { display: none !important; }
</style></head><body>${el.outerHTML}</body></html>`);
  doc.close();

  let done = false;
  const go = async () => {
    if (done) return;
    done = true;
    try {
      await Promise.race([
        Promise.all([
          (doc as Document & { fonts?: FontFaceSet }).fonts?.ready,
          ...Array.from(doc.images).map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))),
        ]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    } catch { /* print anyway */ }
    win.focus();
    win.print();
    setTimeout(() => frame.remove(), 1000);
  };
  if (doc.readyState === "complete") setTimeout(go, 150);
  else frame.addEventListener("load", () => setTimeout(go, 150));
  setTimeout(go, 3000);
}
