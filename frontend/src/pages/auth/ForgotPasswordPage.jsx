import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import { authService } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';
import { EMAIL_REGEX } from '../../utils/validators';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!EMAIL_REGEX.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const data = await authService.forgotPassword(email.trim());
      setResponse(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to process request.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-10 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-lg p-6 sm:p-8">
        <div className="mb-6">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-3">
            <Mail className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Forgot your password?</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your account email to generate a password reset token.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {response && (
          <div className="mb-4 rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-3 text-sm text-indigo-900 space-y-2">
            <p>{response.message}</p>
            {!response.emailServiceConfigured && (
              <p className="text-xs text-indigo-700">
                Once you have your reset token, continue to{' '}
                <Link to="/reset-password" className="font-semibold underline">
                  Reset Password
                </Link>
                .
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-sm font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="fp-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-3 px-4 disabled:opacity-60"
          >
            {loading ? 'Submitting...' : 'Request Password Reset'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <Link to="/login" className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-indigo-600">
            <ArrowLeft className="h-4 w-4" /> Back to Login
          </Link>
          <Link to="/reset-password" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Have a token?
          </Link>
        </div>
      </div>
    </div>
  );
}
