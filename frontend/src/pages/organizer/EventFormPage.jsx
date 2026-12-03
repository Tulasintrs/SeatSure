import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { eventService } from '../../services/eventService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { EVENT_CATEGORIES } from '../../utils/constants';
import { toLocalDatetimeInputValue } from '../../utils/formatters';

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const defaultOpen = toLocalDatetimeInputValue(new Date().toISOString());
  const defaultClose = toLocalDatetimeInputValue(
    new Date(Date.now() + 7 * 86400000).toISOString()
  );

  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'TECHNOLOGY',
    venue: '',
    location: '',
    eventDate: '',
    eventTime: '18:00',
    totalCapacity: 50,
    bannerUrl: '',
    bookingOpenAt: defaultOpen,
    bookingCloseAt: defaultClose,
    cancellationPolicy: 'Free cancellation up to 24 hours before event start.',
    cancellationAllowed: true,
    cancellationCutoffHours: 24,
  });

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    eventService
      .getEvent(id)
      .then((ev) => {
        setForm({
          name: ev.name || '',
          description: ev.description || '',
          category: ev.category || 'TECHNOLOGY',
          venue: ev.venue || '',
          location: ev.location || '',
          eventDate: ev.eventDate || '',
          eventTime: (ev.eventTime || '18:00').slice(0, 5),
          totalCapacity: ev.totalCapacity || 50,
          bannerUrl: ev.bannerUrl || '',
          bookingOpenAt: toLocalDatetimeInputValue(ev.bookingOpenAt),
          bookingCloseAt: toLocalDatetimeInputValue(ev.bookingCloseAt),
          cancellationPolicy: ev.cancellationPolicy || '',
          cancellationAllowed: ev.cancellationAllowed ?? true,
          cancellationCutoffHours: ev.cancellationCutoffHours ?? 24,
        });
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load event.')))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        ...form,
        totalCapacity: Number(form.totalCapacity),
        cancellationCutoffHours: Number(form.cancellationCutoffHours),
        eventTime: form.eventTime.length === 5 ? `${form.eventTime}:00` : form.eventTime,
        bookingOpenAt: new Date(form.bookingOpenAt).toISOString(),
        bookingCloseAt: new Date(form.bookingCloseAt).toISOString(),
        bannerUrl: form.bannerUrl.trim() || null,
      };

      if (isEdit) {
        await eventService.updateEvent(id, payload);
        toast.success('Event updated successfully!');
      } else {
        await eventService.createEvent(payload);
        toast.success('Event created and published!');
      }
      navigate('/organizer/dashboard');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not save event.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="h-96 rounded-2xl bg-slate-200 animate-pulse" />;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/organizer/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700 mb-2"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {isEdit ? 'Edit Event' : 'Create New Event'}
          </h1>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5"
      >
        <div>
          <label htmlFor="ev-name" className="block text-sm font-medium text-slate-700 mb-1">
            Event Name
          </label>
          <input
            id="ev-name"
            required
            type="text"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="e.g., Spring Boot Concurrency Workshop"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ev-desc" className="block text-sm font-medium text-slate-700 mb-1">
            Description
          </label>
          <textarea
            id="ev-desc"
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Describe speakers, agenda, and what attendees should expect..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ev-cat" className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              id="ev-cat"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-indigo-600 focus:outline-none"
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ev-cap" className="block text-sm font-medium text-slate-700 mb-1">
              Total Seat Capacity
            </label>
            <input
              id="ev-cap"
              required
              type="number"
              min={1}
              max={100000}
              value={form.totalCapacity}
              onChange={(e) => setForm((f) => ({ ...f, totalCapacity: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
            {isEdit && (
              <p className="mt-1 text-xs text-slate-500">
                Cannot be reduced below currently held + booked seats.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ev-venue" className="block text-sm font-medium text-slate-700 mb-1">
              Venue
            </label>
            <input
              id="ev-venue"
              required
              type="text"
              value={form.venue}
              onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
              placeholder="Convention Center Hall A"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ev-loc" className="block text-sm font-medium text-slate-700 mb-1">
              City / Location
            </label>
            <input
              id="ev-loc"
              type="text"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="San Francisco, CA"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ev-date" className="block text-sm font-medium text-slate-700 mb-1">
              Event Date
            </label>
            <input
              id="ev-date"
              required
              type="date"
              value={form.eventDate}
              onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ev-time" className="block text-sm font-medium text-slate-700 mb-1">
              Event Time
            </label>
            <input
              id="ev-time"
              required
              type="time"
              value={form.eventTime}
              onChange={(e) => setForm((f) => ({ ...f, eventTime: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ev-open" className="block text-sm font-medium text-slate-700 mb-1">
              Booking Opening Date & Time
            </label>
            <input
              id="ev-open"
              required
              type="datetime-local"
              value={form.bookingOpenAt}
              onChange={(e) => setForm((f) => ({ ...f, bookingOpenAt: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ev-close" className="block text-sm font-medium text-slate-700 mb-1">
              Booking Closing Date & Time
            </label>
            <input
              id="ev-close"
              required
              type="datetime-local"
              value={form.bookingCloseAt}
              onChange={(e) => setForm((f) => ({ ...f, bookingCloseAt: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ev-banner" className="block text-sm font-medium text-slate-700 mb-1">
            Banner Image URL <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <input
            id="ev-banner"
            type="url"
            value={form.bannerUrl}
            onChange={(e) => setForm((f) => ({ ...f, bannerUrl: e.target.value }))}
            placeholder="https://images.unsplash.com/..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ev-policy" className="block text-sm font-medium text-slate-700 mb-1">
            Cancellation Policy
          </label>
          <textarea
            id="ev-policy"
            required
            rows={2}
            value={form.cancellationPolicy}
            onChange={(e) => setForm((f) => ({ ...f, cancellationPolicy: e.target.value }))}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={form.cancellationAllowed}
              onChange={(e) => setForm((f) => ({ ...f, cancellationAllowed: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span className="text-sm text-slate-700 font-medium">
              Allow attendee cancellations
            </span>
          </label>

          <div>
            <label htmlFor="ev-cutoff" className="block text-xs font-medium text-slate-600 mb-1">
              Cancellation Cutoff (hours before event)
            </label>
            <input
              id="ev-cutoff"
              type="number"
              min={0}
              max={720}
              disabled={!form.cancellationAllowed}
              value={form.cancellationCutoffHours}
              onChange={(e) => setForm((f) => ({ ...f, cancellationCutoffHours: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row justify-end gap-3">
          <Link
            to="/organizer/dashboard"
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {submitting ? 'Saving...' : isEdit ? 'Save Event Changes' : 'Create Event'}
          </button>
        </div>
      </form>
    </div>
  );
}
