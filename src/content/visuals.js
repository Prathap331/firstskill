// Icon and colours for each program, keyed by the program id the backend returns.
const PROGRAMS = {
  'adhd-attention': { icon: 'focus', tint: '#FFE3D6', accent: '#EB4D22' },
  'abuse-trauma': { icon: 'shieldCheck', tint: '#E6DDF0', accent: '#A880B8' },
  'emotional-neglect': { icon: 'heart', tint: '#D9EEF6', accent: '#60B8D8' },
  'anxiety-exam-stress': { icon: 'waves', tint: '#FFF1CC', accent: '#F8B810' },
  'depression-low-mood': { icon: 'rain', tint: '#E8F3D9', accent: '#A0C860' },
  'anger-behaviour': { icon: 'flame', tint: '#FCE1E8', accent: '#E8A8B8' },
  'screen-gaming': { icon: 'phone', tint: '#DCE6EE', accent: '#083858' },
  'self-esteem-identity': { icon: 'star', tint: '#DDEFE3', accent: '#106830' },
};
export const programVisual = (id) => PROGRAMS[id] ?? { icon: 'heart', tint: '#FFF1EA', accent: '#EB4D22' };

const PERSON_TINTS = ['#FFE3D6', '#E6DDF0', '#D9EEF6', '#E8F3D9', '#FFF1CC'];
export const personTint = (index) => PERSON_TINTS[Math.max(index, 0) % PERSON_TINTS.length];

const KID_TINTS = ['#D9EEF6', '#FCE1E8', '#FFF1CC', '#E8F3D9'];
export const kidTint = (index) => KID_TINTS[index % KID_TINTS.length];
