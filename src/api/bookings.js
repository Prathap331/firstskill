import { site } from '../config/site.js';
import { TEST_PSYCHOLOGIST_ID } from '../config/testing.js';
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
    psychologist: { name: psychologist.name, psychologistId: TEST_PSYCHOLOGIST_ID },
    time: { from_time: draft.startsAt, to_time: addMinutes(draft.startsAt, site.sessionMinutes) },
    psychologist_id: TEST_PSYCHOLOGIST_ID,
    userId,
  };
}
