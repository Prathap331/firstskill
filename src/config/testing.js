// Stand-ins used while bookings are being tested. Delete this file before launch and fix what breaks.

/**
 * Every payment succeeds at once, without Razorpay. The booking is still sent to the backend.
 * Set VITE_USE_MOCK in .env.local. Only ever on in `npm run dev`: a real site must never book what nobody paid for.
 */
export const DUMMY_PAYMENT = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true';

/** Sent with every booking in place of the chosen psychologist's own id. */
export const TEST_PSYCHOLOGIST_ID = 'test-psychologist-1';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const EVERY_HOUR = Array.from({ length: 12 }, (_, i) => `${String(i + 9).padStart(2, '0')}:00`); // 9 am to 8 pm

/** Every slot open. Used for everyone with DUMMY_PAYMENT, otherwise only when "Availability" is empty. */
export const TEST_AVAILABILITY = Object.fromEntries(DAYS.map((day) => [day, EVERY_HOUR]));
