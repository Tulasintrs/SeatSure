import { Link } from 'react-router-dom';
import { Ticket, Mail, MapPin, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Ticket className="h-5 w-5" />
              </div>
              <span className="text-xl font-extrabold text-white">SeatSure</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Smart event booking and seat management built with atomic MySQL concurrency guarantees—so seats are never oversold.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Platform
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/events" className="hover:text-white transition-colors">Explore Events</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">How SeatSure Works</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Create Account</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Sign In</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Guarantees
            </h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0" /> Zero-Oversell Atomic Locks</li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0" /> 2-Minute Timed Seat Holds</li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0" /> Idempotent Confirmations</li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Contact
            </h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-indigo-400 shrink-0" />
                support@seatsure.app
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-400 shrink-0" />
                San Francisco, CA
              </li>
              <li className="pt-1">
                <Link to="/contact" className="text-indigo-400 hover:text-indigo-300 font-medium">
                  Contact Support →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SeatSure. All rights reserved.</p>
          <p>Powered by React, Tailwind CSS, Spring Boot & MySQL</p>
        </div>
      </div>
    </footer>
  );
}
