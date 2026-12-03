import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, Loader2, Info } from 'lucide-react';
import { EVENT_CATEGORIES } from '../../utils/constants';
import { recommendationService } from '../../services/recommendationService';
import { extractErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';

export default function AiRecommendationsPanel() {
  const [interests, setInterests] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [preferredLocation, setPreferredLocation] = useState('');
  const [partySize, setPartySize] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!interests.trim()) {
      setError('Tell us what kind of events you enjoy.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await recommendationService.getRecommendations({
        interests: interests.trim(),
        preferredCategories: selectedCategories,
        preferredLocation: preferredLocation.trim() || null,
        partySize: Number(partySize) || 1,
      });
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not generate recommendations right now.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-blue-800 text-white p-6 sm:p-8 shadow-lg">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-indigo-100 mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            AI Event Concierge
          </span>
          <h2 className="text-xl sm:text-2xl font-bold">
            Find Events Tailored to Your Interests
          </h2>
          <p className="text-sm text-indigo-100/90 mt-1">
            Describe what you’re looking for and SeatSure recommends live events with available seats via AI Gateway.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <label htmlFor="ai-interests" className="block text-xs font-medium text-indigo-100 mb-1">
              Your interests & vibe
            </label>
            <input
              id="ai-interests"
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="e.g., live orchestra music, hands-on Java coding workshops, design panels"
              className="w-full rounded-xl bg-white text-slate-900 placeholder-slate-400 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="ai-location" className="block text-xs font-medium text-indigo-100 mb-1">
              Preferred city / venue
            </label>
            <input
              id="ai-location"
              type="text"
              value={preferredLocation}
              onChange={(e) => setPreferredLocation(e.target.value)}
              placeholder="Any city (e.g., Austin)"
              className="w-full rounded-xl bg-white text-slate-900 placeholder-slate-400 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="ai-seats" className="block text-xs font-medium text-indigo-100 mb-1">
              Seats needed
            </label>
            <div className="flex gap-2">
              <input
                id="ai-seats"
                type="number"
                min={1}
                max={20}
                value={partySize}
                onChange={(e) => setPartySize(e.target.value)}
                className="w-20 rounded-xl bg-white text-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-semibold text-sm px-4 py-2.5 transition-colors disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Recommend
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-indigo-200 mr-1">Categories:</span>
          {EVENT_CATEGORIES.map((c) => {
            const active = selectedCategories.includes(c.value);
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => toggleCategory(c.value)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  active
                    ? 'bg-white text-indigo-800'
                    : 'bg-white/10 text-indigo-100 hover:bg-white/20'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </form>

      {error && (
        <div className="mt-4 rounded-xl bg-rose-500/20 border border-rose-300/40 px-4 py-2.5 text-sm text-rose-100">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-200 shrink-0" />
              <span>{result.summary}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20">
              {result.aiPowered ? `AI Gateway (${result.model})` : 'Live Catalog Matcher'}
            </span>
          </div>

          {result.recommendations?.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.recommendations.map(({ event, matchScore, reason }) => (
                <div
                  key={event.id}
                  className="rounded-xl bg-white text-slate-900 p-4 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                        {matchScore}% Match
                      </span>
                      <span className="text-xs text-slate-500">
                        {formatDate(event.eventDate)} • {event.availableSeats} left
                      </span>
                    </div>
                    <h4 className="mt-2 font-bold text-slate-900">{event.name}</h4>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{reason}</p>
                  </div>
                  <Link
                    to={`/events/${event.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    Reserve Seats <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
