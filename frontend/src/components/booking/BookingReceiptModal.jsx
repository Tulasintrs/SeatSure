import { X, Printer, CheckCircle2, Calendar, MapPin, Users, Hash } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { formatDate, formatDateTime, formatTime } from '../../utils/formatters';

export default function BookingReceiptModal({ booking, onClose }) {
  if (!booking) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-indigo-50/60 no-print">
          <div className="flex items-center gap-2 text-indigo-800 font-bold">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>Booking Confirmation Receipt</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                Booking Reference
              </p>
              <p className="text-xl font-extrabold font-mono text-indigo-700 mt-0.5">
                {booking.bookingReference}
              </p>
            </div>
            <StatusBadge status={booking.status} />
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-900">{booking.eventName}</h3>
            <div className="mt-3 space-y-2 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-500 shrink-0" />
                <span>
                  {booking.eventVenue}
                  {booking.eventLocation ? `, ${booking.eventLocation}` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-500 shrink-0" />
                <span>
                  {formatDate(booking.eventDate)} at {formatTime(booking.eventTime)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-500 shrink-0" />
                <span>
                  <strong>{booking.seatsCount}</strong> Reserved Seat(s)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Hash className="h-4 w-4 text-indigo-500 shrink-0" />
                <span>Hold Reference: {booking.holdReference}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 space-y-1">
            <p>
              <strong>Attendee:</strong> {booking.userFullName} ({booking.userEmail})
            </p>
            <p>
              <strong>Booked On:</strong> {formatDateTime(booking.bookedAt)}
            </p>
            <p>
              <strong>Cancellation Policy:</strong> {booking.cancellationPolicy}
            </p>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-sm font-semibold px-4 py-2"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
