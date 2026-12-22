import { site } from '../config/site.js';
import { addMinutes } from '../lib/dates.js';

/** The body of POST /bookings/create_booking, with the backend's own key names. */
export function bookingBody({ draft, program, psychologist, userId }) {
  return {
    HelpWith: program.name,
    about: {
      name: draft.child.firstName.trim(),
      symptoms: draft.signs,
      duration: draft.duration,
      concern_note: draft.description.trim(),
      seenBefore: draft.seenBefore,
    },
    psychologist: { name: psychologist.name, psychologistId: psychologist.id }, // counseller_profiles.user_id
    time: { from_time: draft.startsAt, to_time: addMinutes(draft.startsAt, site.sessionMinutes) },
    psychologist_id: psychologist.id,
    userId,
  };
}
