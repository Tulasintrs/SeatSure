import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Filter, CalendarX2, RotateCcw } from 'lucide-react';
import EventCard from '../../components/events/EventCard';
import AiRecommendationsPanel from '../../components/events/AiRecommendationsPanel';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import { eventService } from '../../services/eventService';
import { extractErrorMessage } from '../../services/api';
import { EVENT_CATEGORIES } from '../../utils/constants';

export default function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('query') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [venue, setVenue] = useState(searchParams.get('venue') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(0);

  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, size: 9, sort };
      if (query.trim()) params.query = query.trim();
      if (category) params.category = category;
      if (date) params.date = date;
      if (venue.trim()) params.venue = venue.trim();

      const res = await eventService.searchEvents(params);
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load events.'));
    } finally {
      setLoading(false);
    }
  }, [page, sort, query, category, date, venue]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleReset = () => {
    setQuery('');
    setCategory('');
    setDate('');
    setVenue('');
    setSort('newest');
    setPage(0);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Explore Events
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Real-time seat availability synced directly from our MySQL backend.
        </p>
      </div>

      {/* AI Gateway Recommendations Panel */}
      <AiRecommendationsPanel />

      {/* Search & Filter Bar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Filter className="h-4 w-4 text-indigo-600" />
          <span>Search & Filter Events</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search by event name or keyword..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(0);
            }}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:border-indigo-600 focus:outline-none"
          >
            <option value="">All Categories</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Filter by date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setPage(0);
            }}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
          />

          <input
            type="text"
            aria-label="Filter by venue"
            value={venue}
            onChange={(e) => {
              setVenue(e.target.value);
              setPage(0);
            }}
            placeholder="Filter by venue..."
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs sm:text-sm text-slate-500">
            Showing <strong>{data.content?.length || 0}</strong> of{' '}
            <strong>{data.totalElements || 0}</strong> events
          </p>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Sort events"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white focus:border-indigo-600 focus:outline-none"
            >
              <option value="newest">Sort: Newest</option>
              <option value="availability">Sort: Most Available Seats</option>
              <option value="date">Sort: Upcoming Date</option>
            </select>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-96 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : data.content?.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.content.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onPageChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          icon={CalendarX2}
          title="No matching events found"
          description="Try clearing your search filters or checking another category."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Clear Filters
            </button>
          }
        />
      )}
    </div>
  );
}
