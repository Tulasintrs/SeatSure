import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  Edit3,
  Trash2,
  Lock,
  Ban,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { dashboardService } from '../../services/dashboardService';
import { eventService } from '../../services/eventService';
import { analyticsService } from '../../services/analyticsService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatDateTime } from '../../utils/formatters';

const PIE_COLORS = ['#4f46e5', '#f59e0b', '#10b981'];

export default function OrganizerDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionDialog, setActionDialog] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [dash, prodAnalytics] = await Promise.all([
        dashboardService.getOrganizerDashboard(),
        analyticsService.getSummary().catch(() => null),
      ]);
      setData(dash);
      setAnalytics(prodAnalytics);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load organizer dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const executeEventAction = async () => {
    if (!actionDialog) return;
    setActionLoading(true);
    try {
      const { type, event } = actionDialog;
      if (type === 'close') {
        await eventService.closeEvent(event.id);
        toast.success(`Closed bookings for "${event.name}".`);
      } else if (type === 'cancel') {
        await eventService.cancelEvent(event.id);
        toast.warning(`Cancelled "${event.name}".`);
      } else if (type === 'delete') {
        await eventService.deleteEvent(event.id);
        toast.success(`Deleted "${event.name}".`);
      }
      setActionDialog(null);
      await loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Action could not be completed.'));
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  const statCards = [
    { label: 'Total Events', value: data?.totalEvents ?? 0, icon: Calendar, tone: 'bg-indigo-50 text-indigo-600' },
    { label: 'Total Capacity', value: data?.totalCapacity ?? 0, icon: Users, tone: 'bg-blue-50 text-blue-600' },
    { label: 'Available Seats', value: data?.availableSeats ?? 0, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Active Holds', value: data?.activeHoldsSeats ?? 0, icon: Clock, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Confirmed Seats', value: data?.confirmedBookingsSeats ?? 0, icon: CheckCircle2, tone: 'bg-indigo-50 text-indigo-700' },
    { label: 'Cancelled Seats', value: data?.cancelledBookingsSeats ?? 0, icon: XCircle, tone: 'bg-rose-50 text-rose-600' },
  ];

  const pieData = [
    { name: 'Confirmed', value: data?.confirmedBookingsSeats ?? 0 },
    { name: 'Active Holds', value: data?.activeHoldsSeats ?? 0 },
    { name: 'Available', value: data?.availableSeats ?? 0 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Organizer Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Overall occupancy: <strong>{data?.occupancyPercentage ?? 0}%</strong> across your events.
          </p>
        </div>
        <Link
          to="/organizer/events/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
        >
          <PlusCircle className="h-4 w-4" />
          Create Event
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
              <div className={`h-9 w-9 rounded-xl flex items-center justify-center mb-2 ${c.tone}`}>
                <Icon className="h-4 w-4" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{c.value}</p>
              <p className="text-xs font-medium text-slate-500 mt-0.5">{c.label}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Event Performance & Inventory Breakdown
          </h2>
          {data?.eventPerformance?.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.eventPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="eventName"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => (v.length > 14 ? `${v.slice(0, 14)}…` : v)}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="confirmedBookingsSeats" stackId="a" name="Confirmed" fill="#4f46e5" />
                  <Bar dataKey="activeHoldsSeats" stackId="a" name="Held" fill="#f59e0b" />
                  <Bar dataKey="availableSeats" stackId="a" name="Available" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-16 text-center">
              Create your first event to view seat performance charts.
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4">Seat Allocation</h2>
          {data?.totalCapacity > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-16 text-center">No capacity data yet.</p>
          )}
        </div>
      </div>

      {/* Event Management Table (Desktop) & Cards (Mobile) */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Your Events</h2>
          <span className="text-xs text-slate-500">{data?.events?.length || 0} total</span>
        </div>

        {!data?.events?.length ? (
          <div className="p-6">
            <EmptyState
              icon={Calendar}
              title="No events created yet"
              description="Launch your first capacity-managed event to start accepting holds and bookings."
              action={
                <Link
                  to="/organizer/events/new"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
                >
                  Create Event
                </Link>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Event</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Inventory</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{ev.name}</p>
                        <p className="text-xs text-slate-500">{ev.venue}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {formatDate(ev.eventDate)}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-700">
                        <span className="font-semibold text-emerald-700">{ev.availableSeats}</span> avail /{' '}
                        <span className="font-semibold text-amber-700">{ev.activeHoldsSeats}</span> held /{' '}
                        <span className="font-semibold text-indigo-700">{ev.confirmedBookingsSeats}</span> booked{' '}
                        <span className="text-slate-400">(cap {ev.totalCapacity})</span>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={ev.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/events/${ev.id}`}
                            title="View event"
                            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/organizer/events/${ev.id}/edit`}
                            title="Edit event"
                            className="p-2 rounded-lg text-indigo-600 hover:bg-indigo-50"
                          >
                            <Edit3 className="h-4 w-4" />
                          </Link>
                          {ev.status !== 'CLOSED' && ev.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              title="Close bookings"
                              onClick={() => setActionDialog({ type: 'close', event: ev })}
                              className="p-2 rounded-lg text-amber-600 hover:bg-amber-50"
                            >
                              <Lock className="h-4 w-4" />
                            </button>
                          )}
                          {ev.status !== 'CANCELLED' && ev.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              title="Cancel event"
                              onClick={() => setActionDialog({ type: 'cancel', event: ev })}
                              className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                            >
                              <Ban className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Delete event"
                            onClick={() => setActionDialog({ type: 'delete', event: ev })}
                            className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {data.events.map((ev) => (
                <div key={ev.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900">{ev.name}</h3>
                      <p className="text-xs text-slate-500">{ev.venue} • {formatDate(ev.eventDate)}</p>
                    </div>
                    <StatusBadge status={ev.status} />
                  </div>
                  <p className="text-xs text-slate-700">
                    Available: <strong>{ev.availableSeats}</strong> | Held:{' '}
                    <strong>{ev.activeHoldsSeats}</strong> | Booked:{' '}
                    <strong>{ev.confirmedBookingsSeats}</strong> / {ev.totalCapacity}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/events/${ev.id}`} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold">
                      View
                    </Link>
                    <Link to={`/organizer/events/${ev.id}/edit`} className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActionDialog({ type: 'close', event: ev })}
                      className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionDialog({ type: 'delete', event: ev })}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Recent Bookings + Product Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4">Recent Event Bookings</h2>
          {data?.recentBookings?.length > 0 ? (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {data.recentBookings.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{b.eventName}</p>
                    <p className="text-slate-600 mt-0.5">
                      {b.userFullName} • {b.seatsCount} seat(s) • {b.bookingReference}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <StatusBadge status={b.status} />
                    <p className="text-slate-400 mt-1">{formatDateTime(b.bookedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">No bookings recorded yet.</p>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-600" />
            Product Analytics (Auth, Profiles & Bookings)
          </h2>
          {analytics?.eventCounts ? (
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(analytics.eventCounts).map(([key, val]) => (
                <div key={key} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
                    {key.replace(/_/g, ' ')}
                  </p>
                  <p className="text-xl font-extrabold text-indigo-700 mt-0.5">{val}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">No analytics events tracked yet.</p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(actionDialog)}
        title={
          actionDialog?.type === 'delete'
            ? 'Delete Event?'
            : actionDialog?.type === 'cancel'
            ? 'Cancel Event?'
            : 'Close Event Bookings?'
        }
        message={
          actionDialog?.type === 'delete'
            ? `Delete "${actionDialog?.event?.name}"? Deletion is only permitted when there are zero active holds and zero confirmed bookings.`
            : actionDialog?.type === 'cancel'
            ? `Cancel "${actionDialog?.event?.name}"? New bookings will be blocked.`
            : `Close bookings for "${actionDialog?.event?.name}"?`
        }
        confirmLabel="Confirm"
        variant={actionDialog?.type === 'close' ? 'primary' : 'danger'}
        loading={actionLoading}
        onConfirm={executeEventAction}
        onCancel={() => setActionDialog(null)}
      />
    </div>
  );
}
