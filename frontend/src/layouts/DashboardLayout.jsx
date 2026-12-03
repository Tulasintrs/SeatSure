import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  Compass,
  User,
  PlusCircle,
  LogOut,
  Menu,
  X,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout() {
  const { user, isOrganizer, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const links = isOrganizer
    ? [
        { to: '/organizer/dashboard', label: 'Organizer Overview', icon: LayoutDashboard },
        { to: '/organizer/events/new', label: 'Create Event', icon: PlusCircle },
        { to: '/events', label: 'Browse All Events', icon: Compass },
        { to: '/profile', label: 'Profile & Settings', icon: User },
      ]
    : [
        { to: '/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
        { to: '/my-bookings', label: 'My Bookings & Holds', icon: CalendarCheck },
        { to: '/events', label: 'Explore Events', icon: Compass },
        { to: '/profile', label: 'Profile & Settings', icon: User },
      ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between no-print">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle dashboard sidebar"
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-700 to-blue-600 text-white">
              <Ticket className="h-4 w-4" />
            </div>
            <span className="text-lg font-extrabold text-slate-900">
              Seat<span className="text-indigo-600">Sure</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            {user?.role}
          </span>
          <span className="text-sm font-semibold text-slate-700 truncate max-w-[140px]">
            {user?.fullName}
          </span>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 pt-20 lg:pt-6 pb-6 px-4 flex flex-col justify-between transition-transform duration-200 ease-in-out no-print ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <nav className="space-y-1.5">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={linkClass}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            <Link
              to="/"
              onClick={() => setSidebarOpen(false)}
              className="block px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              ← Back to Home
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
