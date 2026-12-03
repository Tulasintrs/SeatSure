import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Zap,
  Lock,
  RefreshCw,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import EventCard from '../../components/events/EventCard';
import { eventService } from '../../services/eventService';
import { EVENT_CATEGORIES } from '../../utils/constants';

const FAQS = [
  {
    q: 'How does SeatSure guarantee seats are never oversold?',
    a: 'SeatSure uses atomic conditional updates directly in MySQL inside database transactions. Even when hundreds of users click Hold Seats simultaneously, only the exact remaining seat count can succeed.',
  },
  {
    q: 'How long do temporary seat holds last?',
    a: 'Each hold lasts 2 minutes (120 seconds) based on server time. If you do not confirm before the timer hits 00:00, the seats are automatically released back to inventory.',
  },
  {
    q: 'What happens if I accidentally click Confirm Booking twice?',
    a: 'SeatSure sends a unique Idempotency-Key with every confirmation. Duplicate clicks or network retries return your existing booking without creating double bookings.',
  },
  {
    q: 'Can I cancel a confirmed booking?',
    a: 'Yes, if the event allows cancellations and the request is made before the organizer’s cancellation cutoff window. Cancelled seats are immediately returned to inventory.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalEvents: 0, totalCapacity: 0, availableSeats: 0 });

  useEffect(() => {
    eventService
      .searchEvents({ page: 0, size: 6, sort: 'date' })
      .then((res) => {
        const list = res.content || [];
        setFeatured(list.slice(0, 3));
        const cap = list.reduce((sum, e) => sum + (e.totalCapacity || 0), 0);
        const avail = list.reduce((sum, e) => sum + (e.availableSeats || 0), 0);
        setStats({
          totalEvents: res.totalElements || list.length,
          totalCapacity: cap,
          availableSeats: avail,
        });
      })
      .catch(() => {
        setFeatured([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/events${searchTerm.trim() ? `?query=${encodeURIComponent(searchTerm.trim())}` : ''}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <img
          src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1800&q=80"
          alt="Live conference and event audience"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/90 via-indigo-900/80 to-blue-900/80" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-indigo-100 border border-white/20 mb-5">
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              Concurrency-Safe Smart Event Reservation
            </span>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Your Next Experience Starts Here.
            </h1>
            <p className="mt-4 text-base sm:text-xl text-indigo-100 leading-relaxed">
              Discover amazing events, reserve your seats, and enjoy hassle-free booking with SeatSure.
            </p>

            {/* Search Events Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col sm:flex-row gap-2.5 bg-white p-2 rounded-2xl shadow-xl max-w-2xl"
            >
              <div className="relative flex-1">
                <Search className="h-5 w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search concerts, tech summits, workshops, venues..."
                  className="w-full pl-11 pr-3 py-3 text-sm text-slate-900 placeholder-slate-400 rounded-xl focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors shrink-0"
              >
                Search Events
              </button>
            </form>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-semibold text-sm shadow-sm transition-colors"
              >
                Explore Events
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm transition-colors"
              >
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Booking Stats Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="text-2xl sm:text-3xl font-extrabold text-indigo-700">
                {stats.totalEvents}
              </p>
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1">
                Active Listed Events
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="text-2xl sm:text-3xl font-extrabold text-indigo-700">
                {stats.availableSeats}
              </p>
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1">
                Live Available Seats
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="text-2xl sm:text-3xl font-extrabold text-indigo-700">120s</p>
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1">
                Protected Hold Window
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">0%</p>
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1">
                Oversell Tolerance
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Featured Events
            </h2>
            <p className="mt-1 text-sm sm:text-base text-slate-600">
              Live seat counts pulled directly from our MySQL inventory ledger.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all events <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
            No events are currently available, or the backend API is offline. Start the Spring Boot server to load live events.
          </div>
        )}
      </section>

      {/* Popular Categories */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 text-center">
            Popular Categories
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 text-center max-w-xl mx-auto">
            Browse upcoming experiences across music, tech, hands-on workshops, sports, and culture.
          </p>
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            {EVENT_CATEGORIES.map((cat) => (
              <Link
                key={cat.value}
                to={`/events?category=${cat.value}`}
                className="flex flex-col items-center justify-center text-center p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 transition-all"
              >
                <span className="text-sm font-bold">{cat.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How SeatSure Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 text-center">
          How SeatSure Works
        </h2>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              icon: Search,
              title: 'Discover & Check Live Seats',
              desc: 'Browse events with real-time seat inventory verified directly from MySQL—never cached estimates.',
            },
            {
              step: '02',
              icon: Clock,
              title: 'Hold Seats for 2 Minutes',
              desc: 'Click Hold Seats to lock your quantity atomically. A live 02:00 timer protects your seats while you review.',
            },
            {
              step: '03',
              icon: CheckCircle2,
              title: 'Confirm Idempotently',
              desc: 'Confirm with a unique Idempotency-Key to receive your booking reference and printable ticket receipt.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="text-xs font-extrabold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why Choose SeatSure */}
      <section className="bg-indigo-950 text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center">
            Why Choose SeatSure?
          </h2>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Lock,
                title: 'Atomic Concurrency',
                desc: 'Database-level conditional updates prevent overselling even under simultaneous spikes.',
              },
              {
                icon: RefreshCw,
                title: 'Auto Seat Recovery',
                desc: 'Scheduled and lazy hold expiration releases abandoned holds back to fans.',
              },
              {
                icon: Zap,
                title: 'Idempotent Retries',
                desc: 'Network hiccups or double-clicks never charge or book twice.',
              },
              {
                icon: ShieldCheck,
                title: 'Strict Role Security',
                desc: 'JWT + BCrypt protection ensures users only manage their own holds and bookings.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl bg-white/10 border border-white/15 p-6">
                  <Icon className="h-6 w-6 text-blue-300 mb-3" />
                  <h3 className="font-bold text-lg">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-indigo-100/80 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((item) => (
            <div key={item.q} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <h3 className="flex items-start gap-2.5 text-base font-bold text-slate-900">
                <HelpCircle className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <span>{item.q}</span>
              </h3>
              <p className="mt-2 pl-7 text-sm text-slate-600 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
