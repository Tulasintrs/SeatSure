import { Link } from 'react-router-dom';
import { ShieldCheck, Database, Clock, KeyRound } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center max-w-3xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 mb-3">
          About SeatSure
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
          Built to Solve High-Concurrency Seat Reservation
        </h1>
        <p className="mt-3 text-base text-slate-600 leading-relaxed">
          SeatSure combines a responsive React + Tailwind CSS experience with a Spring Boot 3 & MySQL transactional core designed around four strict guarantees.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            icon: Database,
            title: 'G1: No Overselling Under Concurrency',
            desc: 'Every seat hold executes an atomic conditional UPDATE in MySQL checking available_seats >= requestedSeats inside a database transaction.',
          },
          {
            icon: Clock,
            title: 'G2: Automatic Hold Expiration',
            desc: 'Temporary 2-minute holds are expired both by a Spring scheduled background task and lazily before inventory checks, releasing seats exactly once.',
          },
          {
            icon: KeyRound,
            title: 'G3: Idempotent Booking Confirmation',
            desc: 'Every confirmation carries a unique Idempotency-Key persisted with a UNIQUE constraint in MySQL so retries never double-book.',
          },
          {
            icon: ShieldCheck,
            title: 'G4: Strict Ownership & Role Security',
            desc: 'BCrypt password hashing, stateless JWT verification, and server-side ownership checks ensure users only control their own holds and bookings.',
          },
        ].map((g) => {
          const Icon = g.icon;
          return (
            <div key={g.title} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">{g.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{g.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl bg-indigo-600 text-white p-8 text-center">
        <h2 className="text-2xl font-bold">Ready to reserve your next seat?</h2>
        <p className="mt-2 text-sm text-indigo-100">
          Explore live events or create an organizer account to publish your own capacity-protected event.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/events" className="px-5 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-sm">
            Explore Events
          </Link>
          <Link to="/register" className="px-5 py-2.5 rounded-xl bg-indigo-800 text-white font-semibold text-sm">
            Get Started
          </Link>
        </div>
      </div>
    </div>
  );
}
