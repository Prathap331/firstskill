// Every call the site makes for its content. docs/API.md describes the backend endpoints.
import { DUMMY_PAYMENT } from '../config/testing.js';
import { programs } from '../content/programs.js';
import { accountApi } from './account.js';
import { ApiError, request } from './client.js';
import { bookingBody, saveBookingChild } from './bookings.js';
import { dummyApi } from './dummy.js';
import { loadPackages } from './packages.js';
import { isSlotList, loadCounsellors, openSlots, slotAt, sessionQuote, toPsychologists } from './psychologists.js';

const get = (path, query) => request('GET', path, { query });
const post = (path, body) => request('POST', path, { body });
const patch = (path, body) => request('PATCH', path, { body });

// Packages and psychologists change rarely, so each is fetched once per visit.
function once(load) {
  let promise;
  return () => {
    promise ??= load().catch((e) => {
      promise = undefined;
      throw e;
    });
    return promise;
  };
}

// From Supabase. A package shows only once its counsellor's profile can be read, since it needs their name.
const catalogue = once(async () => {
  const [allPackages, rows] = await Promise.all([loadPackages(), loadCounsellors()]);
  const people = toPsychologists(rows, allPackages);
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const orphans = allPackages.filter((p) => !nameOf.has(p.counsellorId));
  if (orphans.length) console.warn('These packages are hidden: counseller_id is empty, or that counsellor has no readable profile with a name.', orphans);
  const packages = allPackages.filter((p) => nameOf.has(p.counsellorId)).map((p) => ({ ...p, doctorName: nameOf.get(p.counsellorId) }));
  return { packages, psychologists: people };
});
const packages = async () => (await catalogue()).packages;
const psychologists = async () => (await catalogue()).psychologists;
async function psychologist(id) {
  const found = (await psychologists()).find((p) => p.id === String(id));
  if (!found) throw new ApiError(404, 'NOT_FOUND', 'We couldn’t find that psychologist. Please choose another.');
  return found;
}

/** A counsellor's slots without the booked ones, asked for each time as they fill up. Only the backend knows which are booked. */
async function freeSlots({ id, availability }) {
  if (!isSlotList(availability)) return availability;
  try {
    const free = await get('/conselor/get-conselor', { conselor_id: id });
    if (Array.isArray(free)) return free;
    console.warn('The backend gave no free slots, so booked times may be shown.', free);
  } catch (e) {
    console.warn('The backend couldn’t be asked for free slots, so booked times may be shown.', e);
  }
  return availability;
}

const liveApi = {
  // Catalogue
  programs: async () => programs, // part of the site
  packages,
  psychologists,
  availability: async (psychologistId, from, to) => ({ slots: openSlots(await freeSlots(await psychologist(psychologistId)), from, to) }),

  // Parent. Login and profile details go straight to Supabase: see auth/authService.js.
  referral: () => get('/me/referral'),

  // Children and their sessions, from Supabase
  ...accountApi(psychologists),
  updateChild: (id, body) => patch(`/children/${id}`, body),
  childPayments: (id) => get(`/children/${id}/payments`),

  // Sessions
  rescheduleSession: (id, startsAt) => post(`/sessions/${id}/reschedule`, { startsAt }),
  scheduleWeekly: (packageId, firstSessionAt) => post(`/packages/${packageId}/weekly-slot`, { firstSessionAt }),

  // Checkout
  recommendation: (id) => get(`/recommendations/${id}`),
  quote: async (body) => (body.type === 'session' ? sessionQuote(await psychologist(body.psychologistId), body.childId) : post('/orders/quote', body)),
  createPaymentOrder: (amount, userId) => post('/payments/create-order', { amount, userId }), // whole rupees
  createBooking: async (booking) => {
    const body = bookingBody({ ...booking, slot: slotAt(booking.psychologist.availability, booking.draft.startsAt) });
    const result = await post('/bookings/create_booking', body);
    await saveBookingChild(body);
    return result;
  },
  createOrder: (body) => post('/orders', body), // packages
  order: (id) => get(`/orders/${id}`),
  receipt: (orderId) => request('GET', `/orders/${orderId}/receipt`, { blob: true }),
};

export const api = DUMMY_PAYMENT ? { ...liveApi, ...dummyApi } : liveApi;
