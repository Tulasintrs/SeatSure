export default function SeatAvailabilityBar({
  totalCapacity,
  availableSeats,
  activeHoldsSeats = 0,
  confirmedBookingsSeats = 0,
  compact = false,
}) {
  const safeTotal = Math.max(totalCapacity || 1, 1);
  const confirmedPct = Math.min(100, (confirmedBookingsSeats / safeTotal) * 100);
  const holdsPct = Math.min(100 - confirmedPct, (activeHoldsSeats / safeTotal) * 100);
  const availablePct = Math.max(0, 100 - confirmedPct - holdsPct);

  return (
    <div className="space-y-1.5">
      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
        {confirmedPct > 0 && (
          <div
            style={{ width: `${confirmedPct}%` }}
            className="bg-indigo-600 transition-all duration-300"
            title={`Confirmed: ${confirmedBookingsSeats}`}
          />
        )}
        {holdsPct > 0 && (
          <div
            style={{ width: `${holdsPct}%` }}
            className="bg-amber-400 transition-all duration-300"
            title={`Active Holds: ${activeHoldsSeats}`}
          />
        )}
        {availablePct > 0 && (
          <div
            style={{ width: `${availablePct}%` }}
            className="bg-emerald-500 transition-all duration-300"
            title={`Available: ${availableSeats}`}
          />
        )}
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Available: <strong>{availableSeats}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Held: <strong>{activeHoldsSeats}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
            Booked: <strong>{confirmedBookingsSeats}</strong>
          </span>
        </div>
      )}
    </div>
  );
}
