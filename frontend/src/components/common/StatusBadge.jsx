const STATUS_STYLES = {
  OPEN: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  UPCOMING: 'bg-blue-100 text-blue-800 border-blue-200',
  FULL: 'bg-amber-100 text-amber-800 border-amber-200',
  CLOSED: 'bg-slate-200 text-slate-700 border-slate-300',
  COMPLETED: 'bg-slate-100 text-slate-600 border-slate-200',
  CANCELLED: 'bg-rose-100 text-rose-800 border-rose-200',
  ACTIVE: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  EXPIRED: 'bg-amber-100 text-amber-800 border-amber-200',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}
    >
      {status}
    </span>
  );
}
