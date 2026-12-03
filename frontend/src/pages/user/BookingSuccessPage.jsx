import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Printer, Download, Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import { extractErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, formatDateTime, formatTime } from '../../utils/formatters';

export default function BookingSuccessPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const [booking, setBooking] = useState(location.state?.booking || null);
  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!booking && bookingId) {
      bookingService
        .getBooking(bookingId)
        .then(setBooking)
        .catch((err) => setError(extractErrorMessage(err, 'Could not load booking confirmation.')))
        .finally(() => setLoading(false));
    }
  }, [booking, bookingId]);

  const handleDownloadTextReceipt = () => {
    if (!booking) return;
    const content = [
      'SEATSURE BOOKING CONFIRMATION',
      '=================================',
      `Booking Reference : ${booking.bookingReference}`,
      `Status            : ${booking.status}`,
      `Event             : ${booking.eventName}`,
      `Venue             : ${booking.eventVenue}`,
      `Event Date        : ${formatDate(booking.eventDate)} ${formatTime(booking.eventTime)}`,
      `Seats Reserved    : ${booking.seatsCount}`,
      `Booked By         : ${booking.userFullName} (${booking.userEmail})`,
      `Booked At         : ${formatDateTime(booking.bookedAt)}`,
      `Hold Reference    : ${booking.holdReference}`,
      `Cancellation      : ${booking.cancellationPolicy}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${booking.bookingReference}-confirmation.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Confirmation Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">{error || 'Booking not found.'}</p>
        <Link to="/my-bookings" className="mt-5 inline-block px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
          Go to My Bookings
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <div className="rounded-2xl bg-white border border-slate-200 shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-700 to-blue-600 text-white p-6 sm:p-8 text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white/20 mb-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-300" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Booking Confirmed!</h1>
          <p className="mt-1 text-sm text-indigo-100">
            Your seats are locked in and verified by SeatSure.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Booking Reference ID
              </p>
              <p className="text-2xl font-extrabold font-mono text-indigo-700 mt-0.5">
                {booking.bookingReference}
              </p>
            </div>
            <StatusBadge status={booking.status} />
          </div>

          <div className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">{booking.eventName}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-600" />
                <span><strong>{booking.seatsCount}</strong> Seat(s)</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-600" />
                <span>{formatDate(booking.eventDate)} at {formatTime(booking.eventTime)}</span>
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <MapPin className="h-4 w-4 text-indigo-600" />
                <span>{booking.eventVenue}{booking.eventLocation ? `, ${booking.eventLocation}` : ''}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-600 space-y-1">
            <p><strong>Booking Date:</strong> {formatDateTime(booking.bookedAt)}</p>
            <p><strong>Original Hold ID:</strong> {booking.holdReference}</p>
            <p><strong>Cancellation Policy:</strong> {booking.cancellationPolicy}</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2.5 px-4"
            >
              <Printer className="h-4 w-4" />
              Print Confirmation
            </button>
            <button
              type="button"
              onClick={handleDownloadTextReceipt}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm py-2.5 px-4"
            >
              <Download className="h-4 w-4" />
              Download Receipt
            </button>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-sm no-print">
            <Link to="/my-bookings" className="font-semibold text-indigo-600 hover:text-indigo-700">
              View All My Bookings
            </Link>
            <Link to="/events" className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900">
              Explore More Events <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
