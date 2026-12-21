// Booking answers are sensitive, so they live in sessionStorage: gone when the tab closes.
function read(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked in private browsing.
  }
}

export const bookingDraft = {
  get: () => read('fs-booking'),
  set: (draft) => write('fs-booking', draft),
  clear: () => write('fs-booking', null),
};

/** A Razorpay payment whose booking hasn't been saved yet, so that trying again never charges twice. */
export const unbookedPayment = {
  get: () => read('fs-unbooked-payment'),
  set: (payment) => write('fs-unbooked-payment', payment),
  clear: () => write('fs-unbooked-payment', null),
};

export const referral = {
  get: () => read('fs-referral'),
  set: (code) => write('fs-referral', code),
};

/** Id of the account whose reset link was opened in this tab, so refreshing the page doesn't lose the form. */
export const recovery = {
  get: () => read('fs-recovery'),
  set: (userId) => write('fs-recovery', userId),
  clear: () => write('fs-recovery', null),
};
