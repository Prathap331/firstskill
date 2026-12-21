export const MODES = { in_person: 'In person', online: 'Online' };

export const RELATIONSHIPS = ['Mother', 'Father', 'Legal guardian'];
export const SELF = 'Self';

export const SELF_HARM_SIGN = 'Talks about hurting themselves';
export const SIGNS = [
  'Mood swings or sadness', 'Worry or fear', 'Anger or outbursts', 'Trouble focusing', 'Falling grades', 'Sleep problems',
  'Withdrawn from family or friends', 'Too much screen time', 'Changes in eating', SELF_HARM_SIGN,
];
export const DURATIONS = ['Less than a month', '1–6 months', '6–12 months', 'Over a year'];
export const AGES = Array.from({ length: 16 }, (_, i) => i + 10);
