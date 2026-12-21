// Business details shown across the site. Empty contact details are left out of the footer.
// The policy labels in [brackets] still need real pages before launch.
export const site = {
  name: 'first skill',
  address: '',
  phone: '',
  whatsapp: '',
  email: '',
  hours: '',
  // Used by the "Get directions" button.
  mapsQuery: 'first skill psychology centre',
  firstSessionPrice: 99,
  sessionMinutes: 50,
  rescheduleNoticeHours: 24,
  // Set `href` once each policy page exists; until then the label shows as plain text.
  policies: {
    privacy: { label: '[Privacy policy]', href: null },
    terms: { label: '[Terms]', href: null },
    refunds: { label: '[Refund & cancellation policy]', href: null },
    confidentiality: { label: '[confidentiality policy]', href: null },
  },
};
