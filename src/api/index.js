// Every call the site makes for its content. docs/API.md describes the backend endpoints.
import { DUMMY_PAYMENT } from '../config/testing.js';
import { programs } from '../content/programs.js';
import { accountApi } from './account.js';
import { ApiError, request } from './client.js';
import { bookingBody } from './bookings.js';
import { dummyApi } from './dummy.js';
import { loadPackages } from './packages.js';
import { loadPsychologists, openSlots, sessionQuote } from './psychologists.js';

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

// From Supabase
const packages = once(loadPackages);
const psychologists = once(async () => loadPsychologists(await packages()));
async function psychologist(id) {
  const found = (await psychologists()).find((p) => p.id === String(id));
  if (!found) throw new ApiError(404, 'NOT_FOUND', 'We couldn’t find that psychologist. Please choose another.');
  return found;
}

const liveApi = {
  // Catalogue
  programs: async () => programs, // part of the site
  packages,
  psychologists,
  availability: async (psychologistId, from, to) => ({ slots: openSlots((await psychologist(psychologistId)).availability, from, to) }),

  // Parent. Login and profile details go straight to Supabase: see auth/authService.js.
  referral: () => get('/me/referral'),

  // Children and their sessions, from Supabase
  ...accountApi(psychologists),
  updateChild: (id, body) => patch(`/children/${id}`, body),
  childProgress: (id) => get(`/children/${id}/progress`),
  childPayments: (id) => get(`/children/${id}/payments`),

  // Sessions
  rescheduleSession: (id, startsAt) => post(`/sessions/${id}/reschedule`, { startsAt }),
  joinSession: (id) => get(`/sessions/${id}/join`),
  scheduleWeekly: (packageId, firstSessionAt) => post(`/packages/${packageId}/weekly-slot`, { firstSessionAt }),

  // Checkout
  recommendation: (id) => get(`/recommendations/${id}`),
  quote: async (body) => (body.type === 'session' ? sessionQuote(await psychologist(body.psychologistId), body.childId) : post('/orders/quote', body)),
  createPaymentOrder: (amount, userId) => post('/payments/create-order', { amount, userId }), // whole rupees
  createBooking: (booking) => post('/bookings/create_booking', bookingBody(booking)),
  createOrder: (body) => post('/orders', body), // packages
  order: (id) => get(`/orders/${id}`),
  receipt: (orderId) => request('GET', `/orders/${orderId}/receipt`, { blob: true }),
};

export const api = DUMMY_PAYMENT ? { ...liveApi, ...dummyApi } : liveApi;
