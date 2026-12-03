import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Users,
  Printer,
  XCircle,
  ExternalLink,
  Ticket,
} from 'lucide-react';
import { holdService } from '../../services/holdService';
import { bookingService } from '../../services/bookingService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import HoldCountdownBanner from '../../components/booking/HoldCountdownBanner';
import BookingReceiptModal from '../../components/booking/BookingReceiptModal';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { formatDate, formatDateTime, formatTime } from '../../utils/formatters';

const TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE_HOLDS', label: 'Active Holds' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'EXPIRED', label: 'Expired' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export default function MyBookingsPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('ALL');
  const [holds, setHolds] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [receiptBooking, setReceiptBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [h, b] = await Promise.all([
        holdService.getMyHolds(),
        bookingService.getMyBookings(),
      ]);
      setHolds(h || []);
      setBookings(b || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load your bookings.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConfirmBookingCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await bookingService.cancelBooking(cancelTarget.id, 'Cancelled by attendee');
      toast.success('Booking cancelled and seats returned to inventory.');
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to cancel booking.'));
    } finally {
      setCancelling(false);
    }
  };

  const activeHolds = useMemo(
    () => holds.filter((h) => h.status === 'ACTIVE'),
    [holds]
  );
  const expiredHolds = useMemo(
    () => holds.filter((h) => h.status === 'EXPIRED'),
    [holds]
  );
  const cancelledHolds = useMemo(
    () => holds.filter((h) => h.status === 'CANCELLED'),
    [holds]
  );
  const confirmedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'CONFIRMED'),
    [bookings]
  );
  const cancelledBookings = useMemo(
    () => bookings.filter((b) => b.status === 'CANCELLED'),
    [bookings]
  );

  const showActiveHolds = activeTab === 'ALL' || activeTab === 'ACTIVE_HOLDS';
  const showConfirmed = activeTab === 'ALL' || activeTab === 'CONFIRMED';
  const showExpired = activeTab === 'ALL' || activeTab === 'EXPIRED';
  const showCancelled = activeTab === 'ALL' || activeTab === 'CANCELLED';

  const hasAnyVisible =
    (showActiveHolds && activeHolds.length > 0) ||
    (showConfirmed && confirmedBookings.length > 0) ||
    (showExpired && expiredHolds.length > 0) ||
    (showCancelled && (cancelledBookings.length > 0 || cancelledHolds.length > 0));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          My Bookings & Seat Holds
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your active 2-minute holds, confirmed tickets, and cancellations.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              activeTab === tab.key
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : !hasAnyVisible ? (
        <EmptyState
          icon={Ticket}
          title="Nothing to show in this tab"
          description="Explore upcoming events and hold seats to see them appear here."
          action={
            <Link
              to="/events"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Explore Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Active Holds with Countdown */}
          {showActiveHolds && activeHolds.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Active Holds ({activeHolds.length})
              </h2>
              {activeHolds.map((hold) => (
                <HoldCountdownBanner
                  key={hold.id}
                  hold={hold}
                  onConfirmed={(booking) =>
                    navigate(`/booking-success/${booking.id}`, { state: { booking } })
                  }
                  onReleased={loadData}
                />
              ))}
            </div>
          )}

          {/* Confirmed & Cancelled Bookings */}
          {(showConfirmed || showCancelled) &&
            (showConfirmed ? confirmedBookings : [])
              .concat(showCancelled ? cancelledBookings : [])
              .map((booking) => (
                <article
                  key={`b-${booking.id}`}
                  className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col md:flex-row gap-4"
                >
                  <img
                    src={booking.eventBannerUrl || DEFAULT_EVENT_IMAGE}
                    alt={booking.eventName}
                    className="h-36 md:h-auto md:w-44 rounded-xl object-cover shrink-0 bg-slate-200"
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_EVENT_IMAGE;
                    }}
                  />

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                            {booking.bookingReference}
                          </span>
                          <span className="text-slate-500">
                            Hold: {booking.holdReference}
                          </span>
                        </div>
                        <StatusBadge status={booking.status} />
                      </div>

                      <h3 className="mt-2 text-lg font-bold text-slate-900">
                        {booking.eventName}
                      </h3>

                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs sm:text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-indigo-500" />
                          {formatDate(booking.eventDate)} {formatTime(booking.eventTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-indigo-500" />
                          {booking.eventVenue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-4 w-4 text-indigo-500" />
                          <strong>{booking.seatsCount}</strong> seat(s)
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs text-slate-500">
                        Booked on {formatDateTime(booking.bookedAt)}
                        {booking.cancelledAt && ` • Cancelled on ${formatDateTime(booking.cancelledAt)}`}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      <Link
                        to={`/events/${booking.eventId}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View Details
                      </Link>

                      {booking.status === 'CONFIRMED' && (
                        <button
                          type="button"
                          onClick={() => setReceiptBooking(booking)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Print Confirmation
                        </button>
                      )}

                      {booking.status === 'CONFIRMED' && booking.cancellableNow && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(booking)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}

          {/* Expired or Cancelled Holds */}
          {(showExpired ? expiredHolds : [])
            .concat(showCancelled ? cancelledHolds : [])
            .map((hold) => (
              <article
                key={`h-${hold.id}`}
                className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      {hold.holdReference}
                    </span>
                    <StatusBadge status={hold.status} />
                  </div>
                  <h3 className="font-bold text-slate-900">{hold.eventName}</h3>
                  <p className="text-xs text-slate-500">
                    {hold.seatsCount} seat(s) • Event: {formatDate(hold.eventDate)} • Created{' '}
                    {formatDateTime(hold.createdAt)}
                  </p>
                </div>
                <Link
                  to={`/events/${hold.eventId}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                >
                  View Event
                </Link>
              </article>
            ))}
        </div>
      )}

      <BookingReceiptModal
        booking={receiptBooking}
        onClose={() => setReceiptBooking(null)}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Confirmed Booking?"
        message={`Are you sure you want to cancel booking ${cancelTarget?.bookingReference} for ${cancelTarget?.seatsCount} seat(s)? Your seats will be released immediately.`}
        confirmLabel="Yes, Cancel Booking"
        loading={cancelling}
        onConfirm={handleConfirmBookingCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
