import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  UserCheck,
  Share2,
  RefreshCw,
  ShieldCheck,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { eventService } from '../../services/eventService';
import { holdService } from '../../services/holdService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import SeatAvailabilityBar from '../../components/events/SeatAvailabilityBar';
import HoldCountdownBanner from '../../components/booking/HoldCountdownBanner';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import {
  formatCategoryLabel,
  formatDate,
  formatDateTime,
  formatTime,
} from '../../utils/formatters';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isOrganizer } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [seatsCount, setSeatsCount] = useState(1);
  const [holding, setHolding] = useState(false);
  const [activeHold, setActiveHold] = useState(null);

  const loadEventAndAvailability = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError('');
      try {
        const [ev, avail] = await Promise.all([
          eventService.getEvent(id),
          eventService.getAvailability(id),
        ]);
        setEvent(ev);
        setAvailability(avail);
      } catch (err) {
        setError(extractErrorMessage(err, 'Event could not be loaded.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadEventAndAvailability(false);
    const interval = setInterval(() => {
      loadEventAndAvailability(true);
    }, 12000);
    return () => clearInterval(interval);
  }, [loadEventAndAvailability]);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Event link copied to clipboard!');
    } catch {
      toast.info(`Share link: ${url}`);
    }
  };

  const handleHoldSeats = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to hold seats.');
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    setHolding(true);
    try {
      const hold = await holdService.createHold(id, Number(seatsCount));
      setActiveHold(hold);
      toast.success(`Held ${hold.seatsCount} seat(s) for 2 minutes!`);
      await loadEventAndAvailability(true);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not hold seats.');
      toast.error(msg);
      await loadEventAndAvailability(true);
    } finally {
      setHolding(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
        <div className="h-72 rounded-2xl bg-slate-200 animate-pulse" />
        <div className="h-48 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Event Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">{error || 'Event not found.'}</p>
        <Link
          to="/events"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Events
        </Link>
      </div>
    );
  }

  const availSeats = availability?.availableSeats ?? event.availableSeats;
  const activeHoldsSeats = availability?.activeHoldsSeats ?? event.activeHoldsSeats;
  const confirmedSeats = availability?.confirmedBookingsSeats ?? event.confirmedBookingsSeats;
  const totalCap = availability?.totalCapacity ?? event.totalCapacity;
  const maxSelectable = Math.min(20, Math.max(availSeats, 1));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Explore Events
        </Link>
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700"
        >
          <Share2 className="h-4 w-4 text-indigo-600" />
          Share Event
        </button>
      </div>

      {/* Event Banner */}
      <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden bg-slate-900 shadow-md">
        <img
          src={event.bannerUrl || DEFAULT_EVENT_IMAGE}
          alt={event.name}
          className="h-full w-full object-cover opacity-80"
          onError={(e) => {
            e.currentTarget.src = DEFAULT_EVENT_IMAGE;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 text-white">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-600 text-white">
              {formatCategoryLabel(event.category)}
            </span>
            <StatusBadge status={availability?.status || event.status} />
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold">{event.name}</h1>
          <p className="mt-1.5 text-sm text-slate-200 flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-indigo-300" />
            Organized by {event.organizerName}
          </p>
        </div>
      </div>

      {/* Active Hold Banner */}
      {activeHold && (
        <HoldCountdownBanner
          hold={activeHold}
          onConfirmed={(booking) => {
            navigate(`/booking-success/${booking.id}`, { state: { booking } });
          }}
          onReleased={() => {
            loadEventAndAvailability(true);
          }}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5">
            <h2 className="text-xl font-bold text-slate-900">About This Event</h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">Date & Time</p>
                  <p className="text-slate-600">
                    {formatDate(event.eventDate)} • {formatTime(event.eventTime)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">Venue & Location</p>
                  <p className="text-slate-600">
                    {event.venue}
                    {event.location ? ` (${event.location})` : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Info className="h-4 w-4 text-indigo-600" />
                Booking Window & Cancellation Policy
              </p>
              <p>
                Bookings open: {formatDateTime(event.bookingOpenAt)} • Close:{' '}
                {formatDateTime(event.bookingCloseAt)}
              </p>
              <p>{event.cancellationPolicy}</p>
            </div>
          </div>
        </div>

        {/* Right: Live Inventory & Hold Card */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5 sticky top-24">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Live Seat Inventory</h2>
              <button
                type="button"
                onClick={() => loadEventAndAvailability(true)}
                aria-label="Refresh availability"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-xs text-slate-500 font-medium">Total Capacity</p>
                <p className="text-xl font-extrabold text-slate-900">{totalCap}</p>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                <p className="text-xs text-emerald-700 font-medium">Available Now</p>
                <p className="text-xl font-extrabold text-emerald-700">{availSeats}</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                <p className="text-xs text-amber-700 font-medium">Active Holds</p>
                <p className="text-lg font-bold text-amber-800">{activeHoldsSeats}</p>
              </div>
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3">
                <p className="text-xs text-indigo-700 font-medium">Confirmed</p>
                <p className="text-lg font-bold text-indigo-800">{confirmedSeats}</p>
              </div>
            </div>

            <SeatAvailabilityBar
              totalCapacity={totalCap}
              availableSeats={availSeats}
              activeHoldsSeats={activeHoldsSeats}
              confirmedBookingsSeats={confirmedSeats}
            />

            <p className="text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3">
              {availability?.availabilityMessage}
            </p>

            {availability?.bookable && !isOrganizer && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label
                    htmlFor="seat-qty"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Select Seat Quantity (1 – {maxSelectable})
                  </label>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-indigo-600 shrink-0" />
                    <input
                      id="seat-qty"
                      type="number"
                      min={1}
                      max={maxSelectable}
                      value={seatsCount}
                      onChange={(e) => setSeatsCount(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={holding || availSeats < 1}
                  onClick={handleHoldSeats}
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-3 px-4 shadow-sm transition-colors disabled:opacity-50"
                >
                  {holding ? 'Locking Seats...' : 'Hold Seats (2 Minutes)'}
                </button>
              </div>
            )}

            {isOrganizer && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
                Signed in as Organizer. Switch to an attendee account to place test bookings.
              </p>
            )}

            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Server-verified availability. Zero overselling guaranteed.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
