// Stands in for the parts of the backend that don't exist yet: see DUMMY_PAYMENT in config/testing.js.
// Bookings are not here. They go to the real backend.
export const dummyApi = {
  createPaymentOrder: async (rupees) => ({ id: `order_test_${crypto.randomUUID().slice(0, 8)}`, amount: rupees * 100 }),
  childProgress: async () => ({ goals: [], notes: [] }),
  childPayments: async () => ({ package: null, payments: [] }),
  referral: async () => ({ code: 'TEST', url: `${window.location.origin}/r/TEST` }),
};
