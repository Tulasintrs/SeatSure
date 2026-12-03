import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Save, LogOut, Calendar, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { userService } from '../../services/userService';
import { bookingService } from '../../services/bookingService';
import { extractErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { STRONG_PASSWORD_REGEX } from '../../utils/validators';

export default function ProfilePage() {
  const { user, updateUser, logout, isOrganizer } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    userService
      .getProfile()
      .then((profile) => {
        updateUser(profile);
        setFullName(profile.fullName || '');
        setPhone(profile.phone || '');
      })
      .catch(() => null);

    if (!isOrganizer) {
      bookingService
        .getMyBookings()
        .then(setBookings)
        .catch(() => setBookings([]));
    }
  }, [isOrganizer, updateUser]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 2) {
      toast.error('Full name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await userService.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
      });
      updateUser(updated);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!STRONG_PASSWORD_REGEX.test(pwForm.newPassword)) {
      toast.error('New password must be 8+ chars with uppercase, lowercase, number, and symbol.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await userService.changePassword(pwForm);
      toast.success('Password changed successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not change password.'));
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Profile & Account Settings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your SeatSure account details, password, and booking history.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>

      {/* Account Overview Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl font-extrabold">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{user?.fullName}</h2>
            <p className="text-sm text-slate-600">{user?.email}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-700">
                <Shield className="h-3.5 w-3.5" /> {user?.role}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Member since {formatDateTime(user?.createdAt)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Edit Personal Details */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <User className="h-5 w-5 text-indigo-600" />
            Personal Information
          </h3>

          <div>
            <label htmlFor="p-email" className="block text-sm font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="p-email"
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>

          <div>
            <label htmlFor="p-name" className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="p-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="p-phone" className="block text-sm font-medium text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="p-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 0100"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Lock className="h-5 w-5 text-indigo-600" />
            Change Password
          </h3>

          <div>
            <label htmlFor="cp-curr" className="block text-sm font-medium text-slate-700 mb-1">
              Current Password
            </label>
            <input
              id="cp-curr"
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cp-new" className="block text-sm font-medium text-slate-700 mb-1">
              New Password
            </label>
            <input
              id="cp-new"
              type="password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cp-conf" className="block text-sm font-medium text-slate-700 mb-1">
              Confirm New Password
            </label>
            <input
              id="cp-conf"
              type="password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, confirmPassword: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingPw}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Booking History (Attendees) */}
      {!isOrganizer && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Booking History</h3>
          {bookings.length > 0 ? (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-100 p-3.5 text-sm"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-indigo-700 mr-2">
                      {b.bookingReference}
                    </span>
                    <span className="font-semibold text-slate-900">{b.eventName}</span>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {b.seatsCount} seat(s) • Event on {formatDate(b.eventDate)} • Booked{' '}
                      {formatDateTime(b.bookedAt)}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">You have not made any bookings yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
