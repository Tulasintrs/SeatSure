import { useRef, useState } from 'react';
import { Clock, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { useCountdown } from '../../hooks/useCountdown';
import { formatCountdown } from '../../utils/formatters';
import { holdService } from '../../services/holdService';
import { bookingService } from '../../services/bookingService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function HoldCountdownBanner({
  hold,
  onConfirmed,
  onReleased,
}) {
  const toast = useToast();
  const [currentHold, setCurrentHold] = useState(hold);
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Stable idempotency key per hold instance so retries are safely deduplicated
  const idempotencyKeyRef = useRef(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const handleTimerExpire = async () => {
    try {
      const refreshed = await holdService.getHold(currentHold.id);
      setCurrentHold(refreshed);
      if (refreshed.status === 'EXPIRED') {
        toast.warning('Your hold has expired and your seats have been released.');
      }
      if (onReleased) onReleased(refreshed);
    } catch {
      setCurrentHold((prev) => ({ ...prev, status: 'EXPIRED' }));
      if (onReleased) onReleased();
    }
  };

  const secondsLeft = useCountdown(
    currentHold.status === 'ACTIVE' ? currentHold.expiresAt : null,
    currentHold.serverTime,
    handleTimerExpire
  );

  const isExpired = currentHold.status === 'EXPIRED' || (currentHold.status === 'ACTIVE' && secondsLeft <= 0);

  const handleConfirm = async () => {
    setConfirming(true);
    try {
      const booking = await bookingService.confirmHold(
        currentHold.id,
        idempotencyKeyRef.current
      );
      toast.success(`Booking confirmed! Reference: ${booking.bookingReference}`);
      if (onConfirmed) onConfirmed(booking);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not confirm booking.');
      toast.error(msg);
      if (err?.response?.data?.code === 'HOLD_EXPIRED') {
        handleTimerExpire();
      }
    } finally {
      setConfirming(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const cancelled = await holdService.cancelHold(currentHold.id);
      setCurrentHold(cancelled);
      toast.info('Hold cancelled and seats released.');
      if (onReleased) onReleased(cancelled);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not cancel hold.'));
    } finally {
      setCancelling(false);
    }
  };

  if (isExpired) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-bold text-amber-900">
              Your hold has expired.
            </h3>
            <p className="mt-1 text-sm text-amber-800">
              Hold <strong>{currentHold.holdReference}</strong> timed out after 2 minutes and the {currentHold.seatsCount} seat(s) were automatically returned to inventory.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border-2 border-indigo-500 bg-indigo-50/90 p-5 shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-indigo-800 font-bold text-base">
            <Clock className="h-5 w-5 text-indigo-600" />
            <span>Your seats are temporarily reserved.</span>
          </div>
          <p className="text-sm text-slate-700">
            <strong>{currentHold.eventName}</strong> •{' '}
            <strong>{currentHold.seatsCount}</strong> seat(s) • Hold ID:{' '}
            <code className="px-1.5 py-0.5 rounded bg-white border border-indigo-200 text-xs font-mono">
              {currentHold.holdReference}
            </code>
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          <div className="px-4 py-2 rounded-xl bg-white border border-indigo-200 text-center shadow-sm">
            <span className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500">
              Expires In
            </span>
            <span
              className={`text-2xl font-extrabold font-mono tabular-nums ${
                secondsLeft <= 30 ? 'text-rose-600' : 'text-indigo-700'
              }`}
            >
              {formatCountdown(secondsLeft)}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          disabled={confirming || cancelling}
          onClick={handleConfirm}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2.5 px-5 shadow-sm transition-colors disabled:opacity-60"
        >
          <CheckCircle2 className="h-4 w-4" />
          {confirming ? 'Confirming...' : 'Confirm Booking'}
        </button>

        <button
          type="button"
          disabled={confirming || cancelling}
          onClick={handleCancel}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm py-2.5 px-4 transition-colors disabled:opacity-60"
        >
          <XCircle className="h-4 w-4 text-rose-500" />
          {cancelling ? 'Releasing...' : 'Cancel Hold'}
        </button>
      </div>
    </div>
  );
}
