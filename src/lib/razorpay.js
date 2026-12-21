import { ApiError } from '../api/client.js';
import { site } from '../config/site.js';
import { DUMMY_PAYMENT } from '../config/testing.js';

const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';
// The key id is public. The key secret belongs on the backend only.
const KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID;

let loading;
function loadRazorpay() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.onload = () => resolve(window.Razorpay);
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new ApiError(0, 'PAYMENT_UNAVAILABLE', 'We couldn’t open the payment window. Check your connection, turn off any ad blocker for this site, and try again.'));
    };
    document.head.append(script);
  });
  return loading;
}

/** Call before creating an order, so nothing is created that can't be paid. */
export async function prepareRazorpay() {
  if (DUMMY_PAYMENT) return;
  if (!KEY_ID) {
    throw new ApiError(0, 'PAYMENT_UNAVAILABLE', import.meta.env.DEV ? 'Set VITE_RAZORPAY_KEY_ID in .env.local and restart the dev server.' : 'Online payment isn’t available right now. Please try again later.');
  }
  await loadRazorpay();
}

/** Finds the Razorpay order id in the answer from /payments/create-order. */
export function razorpayOrderId(response, rupees) {
  const order = response?.order ?? response?.data ?? response;
  const id = [order?.id, order?.order_id, order?.razorpay_order_id, order?.orderId].find((v) => String(v).startsWith('order_'));
  // Razorpay's own order object counts in paise. A mismatch means the parent would be charged the wrong amount.
  const wrongAmount = id && order.id === id && order.amount != null && order.amount !== rupees * 100;
  if (!id || wrongAmount) {
    console.error(id ? `Expected a Razorpay order for ${rupees * 100} paise, got ${order.amount}.` : 'No Razorpay order id (order_…) in the answer:', response);
    throw new ApiError(0, 'BAD_ORDER', 'We couldn’t start the payment. You haven’t been charged. Please try again in a moment.');
  }
  return id;
}

/** Opens the payment window. Resolves with { orderId, paymentId } once paid. */
export async function payWithRazorpay({ orderId, rupees, parent, method }) {
  if (DUMMY_PAYMENT) return { orderId, paymentId: orderId.replace('order', 'pay') };
  return new Promise((resolve, reject) => {
    new window.Razorpay({
      key: KEY_ID,
      order_id: orderId,
      amount: rupees * 100,
      currency: 'INR',
      name: site.name,
      description: 'Session booking', // Never the concern: this shows on payment records.
      prefill: { name: parent.fullName, email: parent.email, contact: `+91${parent.mobile.replace(/\D/g, '').slice(-10)}`, method },
      theme: { color: '#0B2233' },
      handler: (r) => resolve({ orderId, paymentId: r.razorpay_payment_id }),
      modal: {
        ondismiss: () => reject(new ApiError(0, 'PAYMENT_CANCELLED', 'The payment wasn’t completed, so nothing is booked yet. If money has left your account, please don’t pay again — contact us and we’ll sort it out.')),
      },
    }).open();
  });
}
