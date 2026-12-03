import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, ArrowRight } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import SeatAvailabilityBar from './SeatAvailabilityBar';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { formatCategoryLabel, formatDate, formatTime } from '../../utils/formatters';

export default function EventCard({ event }) {
  return (
    <article className="group flex flex-col rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden">
      <div className="relative h-44 w-full overflow-hidden bg-slate-200">
        <img
          src={event.bannerUrl || DEFAULT_EVENT_IMAGE}
          alt={event.name}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            e.currentTarget.src = DEFAULT_EVENT_IMAGE;
          }}
        />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-indigo-700 shadow-sm">
            {formatCategoryLabel(event.category)}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <StatusBadge status={event.status} />
        </div>
      </div>

      <div className="flex flex-col flex-1 p-5">
        <h3 className="text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-700 transition-colors">
          {event.name}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 flex-1">
          {event.description}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-indigo-500 shrink-0" />
            <span className="truncate">{event.venue}{event.location ? `, ${event.location}` : ''}</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-indigo-500 shrink-0" />
              {formatDate(event.eventDate)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-indigo-500 shrink-0" />
              {formatTime(event.eventTime)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="h-4 w-4 text-indigo-500 shrink-0" />
            <span>
              <strong>{event.availableSeats}</strong> / {event.totalCapacity} seats available
            </span>
          </div>
        </div>

        <div className="mt-4">
          <SeatAvailabilityBar
            totalCapacity={event.totalCapacity}
            availableSeats={event.availableSeats}
            activeHoldsSeats={event.activeHoldsSeats}
            confirmedBookingsSeats={event.confirmedBookingsSeats}
            compact
          />
        </div>

        <Link
          to={`/events/${event.id}`}
          className="mt-4 inline-flex items-center justify-center gap-2 w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2.5 px-4 transition-colors"
        >
          View Details
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
