import { site } from '../config/site.js';
import { addMinutes } from '../lib/dates.js';
import { supabase } from '../lib/supabase.js';

/**
 * Adds the booked child to the "children" table, as the backend doesn't save the booking's "about".
 * Call it once the backend has saved the booking. It never throws: the booking is already made.
 * supabase/migrations/20261224000000_save_booking_child.sql
 */
export async function saveBookingChild(body) {
  if (!supabase) return;
  const { data, error } = await supabase.rpc('save_booking_child', { starts_at: body.time.from_time, counsellor_id: body.psychologist_id, child: body.about });
  if (error) console.error('The booking is saved, but its child couldn’t be added to the children table:', error);
  else if (!data) console.warn('The booking is saved, but no matching booking was found to add its child from.', body);
}

/** The body of POST /bookings/create_booking, with the backend's own key names. */
export function bookingBody({ draft, program, psychologist, userId, slot }) {
  return {
    HelpWith: program.name,
    // Saved by the backend in bookings.about. The database then adds the child to "children".
    about: {
      name: draft.child.firstName.trim(),
      age: draft.child.age,
      symptoms: draft.signs,
      duration: draft.duration,
      concern_note: draft.description.trim(),
      seenBefore: draft.seenBefore,
    },
    psychologist: { name: psychologist.name, psychologistId: psychologist.id }, // counseller_profiles.user_id
    // The slot's id is how the backend knows it is taken. Times in the older format have none.
    time: { ...(slot && { id: slot.id, day: slot.day }), from_time: draft.startsAt, to_time: addMinutes(draft.startsAt, site.sessionMinutes) },
    psychologist_id: psychologist.id,
    user_id: userId, // the backend's name for it now
    userId, // the name it used before, in case an older backend is running

  };
}
