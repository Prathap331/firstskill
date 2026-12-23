import { site } from '../config/site.js';

const price = `₹${site.firstSessionPrice}`;

export const slides = [
  {
    label: 'Our approach', sub: 'Care for ages 10–25', eyebrow: 'Child & adolescent psychology · Ages 10–25',
    title: 'When your child is struggling, you don’t have to figure it out alone.',
    text: 'Expert psychologists for children, teenagers and young adults — with structured programs for every concern and counselling for parents built in.',
    primary: { label: `Book first session for ${price}`, to: '/book' }, secondary: { label: 'Explore programs', to: '/programs' },
    cards: [['RCI-registered', 'Licensed psychologists'], ['Parents included', 'Counselling in every plan'], ['100% online', 'After-school & weekend slots']],
  },
  {
    label: `${price} first session`, sub: 'For new families', eyebrow: 'First session offer', accent: true,
    title: `Your child’s first session for just ${price}.`,
    text: 'Meet a psychologist, share your concerns and leave with a recommended plan — with no commitment to a package.',
    primary: { label: `Book for ${price}`, to: '/book' }, secondary: { label: 'Meet the psychologists', to: '/psychologists' },
    cards: [[`${price} first session`, 'Any psychologist'], ['Usually ₹1,000–₹2,000', 'Per session'], ['No commitment', 'Decide on a package after']],
  },
  {
    label: '8 programs', sub: 'Packages for every concern', eyebrow: 'Programs & packages',
    title: 'A clear plan for ADHD, anxiety, trauma and more.',
    text: 'Eight structured programs, each with child and parent sessions and the full cost shown upfront: sessions × fee per session.',
    primary: { label: 'Explore programs', to: '/programs' }, secondary: { label: 'Book first session', to: '/book' },
    cards: [['ADHD & attention', '8–18 sessions'], ['Anxiety & exam stress', '6–15 sessions'], ['Emotional neglect', '10–24 sessions']],
  },
  {
    label: 'Expert team', sub: 'Detailed profiles', eyebrow: 'Our psychologists',
    title: 'Specialists who truly understand young people.',
    text: 'Read each psychologist’s experience, cases handled and approach, then book straight from their own calendar.',
    primary: { label: 'Meet the psychologists', to: '/psychologists' }, secondary: { label: 'Book first session', to: '/book' },
    cards: [['RCI-registered', 'Licensed psychologists'], ['Ages 10–25', 'Our only focus'], ['Own calendar & fee', 'For every psychologist']],
  },
];

export const trust = [
  { title: 'RCI-registered', sub: 'Licensed psychologists', tint: '#FFE3D6', icon: 'shield' },
  { title: '100% confidential', sub: 'Private, safe sessions', tint: '#E6DDF0', icon: 'lock' },
  { title: 'Parents involved', sub: 'Counselling in every plan', tint: '#D9EEF6', icon: 'family' },
  { title: '100% online', sub: 'After-school & weekends', tint: '#E8F3D9', icon: 'screen' },
];

export const promises = [
  { icon: 'person', title: 'Specialists in ages 10–25', text: 'Every psychologist on our team works with children, teenagers and young adults every day — this is all we do.' },
  { icon: 'shield', title: 'Licensed & child-safe', text: 'RCI-registered psychologists, background-verified and trained in child protection and safeguarding.' },
  { icon: 'family', title: 'Parents are part of the plan', text: 'Dedicated parent counselling sessions in every program, so you know how to support your child at home.' },
  { icon: 'chart', title: 'Regular progress updates', text: 'Clear check-ins on goals and progress, shared in an age-appropriate way that respects your child’s trust.' },
  { icon: 'lock', title: 'Confidential, always', text: 'Sessions stay private. We only share information when a child’s safety is at risk, and we explain this upfront.' },
  { icon: 'money', title: 'Transparent pricing', text: 'Every package shows sessions × fee. No hidden charges — you see the full cost before you book.' },
];

export const steps = [
  { title: 'Choose a concern', text: 'Pick the program closest to what your child is going through, or let us guide you.' },
  { title: 'Choose a psychologist', text: 'Compare experience, specialisms and fees, then pick a slot from their own calendar.' },
  { title: `First session for ${price}`, text: 'Your child meets the psychologist. You get initial insights and a recommended package.' },
  { title: 'Begin the program', text: 'Sessions for your child plus parent counselling, with regular progress check-ins.' },
];

export const comforts = [
  ['No pressure to talk', 'your child goes at their own pace.'],
  ['Parents welcome', 'you’re part of the first conversation.'],
  ['A clear plan', 'you leave knowing the next steps and costs.'],
];

export const faqs = [
  ['Will my child feel comfortable?', 'Sessions are designed for young people: a familiar place at home, a friendly psychologist and no pressure to talk before they are ready. Trust comes first.'],
  ['What happens in the first session?', `The psychologist meets you and your child, understands what’s been happening and shares a recommended plan and package. For new families it costs just ${price}.`],
  ['Will I know what my child talks about?', 'You’ll get regular progress updates and your own parent sessions. What your child shares stays private unless there is a safety concern — we explain this to both of you at the start.'],
  ['What if my child doesn’t want to join?', 'That’s very common. Mention it when you book, and the psychologist can suggest gentle ways to talk to your child about it.'],
  ['How do online sessions work?', 'Every session is a video call with your psychologist. Join from My account in your browser, using a phone, tablet or computer with a camera, from a quiet and private place.'],
  ['How do packages and payments work?', `Each package is the number of sessions × your chosen psychologist’s fee. Start with the ${price} first session, then choose a package only if it feels right.`],
];
