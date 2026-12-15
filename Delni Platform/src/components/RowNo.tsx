/** The "#" number of a card in a list (registration order, first registered = 1), like the numbers in the tables */
export function RowNo({ n }: { n?: number }) {
  if (!n) return null;
  return (
    <span
      className="inline-flex items-center justify-center min-w-7 h-6 px-1.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-black text-slate-500 tabular-nums flex-shrink-0"
      title="الترتيب حسب التسجيل"
    >
      {n}
    </span>
  );
}
