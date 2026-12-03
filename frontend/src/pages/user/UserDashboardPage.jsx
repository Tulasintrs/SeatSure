import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Ticket,
  Clock,
  CalendarCheck,
  XCircle,
  Compass,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { dashboardService } from '../../services/dashboardService';
import { extractErrorMessage } from '../../services/api';
import HoldCountdownBanner from '../../components/booking/HoldCountdownBanner';
import EventCard from '../../components/events/EventCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatDateTime } from '../../utils/formatters';

export default function UserDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const res = await dashboardService.getUserDashboard();
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-sm text-rose-800">
        {error}
      </div>
    );
  }

  const summaryCards = [
    { label: 'Total Bookings', value: data?.totalBookings ?? 0, icon: Ticket, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Active Holds', value: data?.activeHolds ?? 0, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'Upcoming Events', value: data?.upcomingEventsCount ?? 0, icon: CalendarCheck, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Cancelled Bookings', value: data?.cancelledBookings ?? 0, icon: XCircle, color: 'text-rose-600 bg-rose-50' },
  ];

  const chartData = [
    { name: 'Upcoming', count: data?.upcomingEventsCount ?? 0 },
    { name: 'Active Holds', count: data?.activeHolds ?? 0 },
    { name: 'Total Bookings', count: data?.totalBookings ?? 0 },
    { name: 'Cancelled', count: data?.cancelledBookings ?? 0 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Your Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track active seat holds, upcoming events, and booking activity.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
        >
          <Compass className="h-4 w-4" />
          Explore Events
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </p>
                <p className="mt-1.5 text-3xl font-extrabold text-slate-900">{card.value}</p>
              </div>
              <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${card.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Holds */}
      {data?.activeHoldList?.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Active Seat Holds</h2>
          <div className="space-y-3">
            {data.activeHoldList.map((hold) => (
              <HoldCountdownBanner
                key={hold.id}
                hold={hold}
                onConfirmed={(booking) =>
                  navigate(`/booking-success/${booking.id}`, { state: { booking } })
                }
                onReleased={loadDashboard}
              />
            ))}
          </div>
        </section>
      )}

      {/* Charts + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Booking Status Overview
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600" />
              Recent Booking Activity
            </h2>
            <Link to="/my-bookings" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              View All →
            </Link>
          </div>

          {data?.recentActivity?.length > 0 ? (
            <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {data.recentActivity.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{item.eventName}</p>
                    <p className="text-slate-600 mt-0.5">{item.details}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-semibold text-[10px]">
                      {item.action}
                    </span>
                    <p className="text-slate-400 mt-1">{formatDateTime(item.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">
              No booking activity yet. Hold seats on an event to get started.
            </p>
          )}
        </div>
      </div>

      {/* Upcoming Bookings */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Upcoming Confirmed Bookings</h2>
          <Link to="/my-bookings" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
            Manage Bookings →
          </Link>
        </div>

        {data?.upcomingBookings?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.upcomingBookings.slice(0, 4).map((b) => (
              <div key={b.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-indigo-700">
                      {b.bookingReference}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <h3 className="font-bold text-slate-900 truncate">{b.eventName}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDate(b.eventDate)} • {b.seatsCount} seat(s) • {b.eventVenue}
                  </p>
                </div>
                <Link
                  to={`/events/${b.eventId}`}
                  className="shrink-0 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Event
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarCheck}
            title="No upcoming bookings"
            description="Browse live events and reserve your seats in seconds."
            action={
              <Link to="/events" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
                Browse Events
              </Link>
            }
          />
        )}
      </section>

      {/* Recommended Events */}
      {data?.recommendedEvents?.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Recommended Events</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {data.recommendedEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
