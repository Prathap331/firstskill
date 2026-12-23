const PATHS = {
  focus: 'M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 1 1 0 8a4 4 0 0 1 0-8',
  shieldCheck: 'M12 3l8 3v6c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V6zM9 12l2 2l4-4',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V6z',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  waves: 'M3 9c2-3 4-3 6 0s4 3 6 0s4-3 6 0M3 15c2-3 4-3 6 0s4 3 6 0s4-3 6 0',
  rain: 'M7 14a4 4 0 1 1 1-7.9A5 5 0 0 1 18 8a3 3 0 0 1 0 6zM9 18l-1 3M13 18l-1 3M17 18l-1 3',
  flame: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6c2 1 3 3 3 3c0-3 0-5 0-7',
  phone: 'M8 3h8v18H8zM11 18h2',
  star: 'M12 3l2.6 5.6l6.1.7l-4.5 4.1l1.2 6l-5.4-3l-5.4 3l1.2-6L3.3 9.3l6.1-.7z',
  lock: 'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5z',
  family: 'M7 8a3 3 0 1 1 0 .1M17 8a3 3 0 1 1 0 .1M2 20c0-3 2.5-5 5-5s5 2 5 5M12 20c0-3 2.5-5 5-5s5 2 5 5',
  screen: 'M3 5h18v12H3zM8 21h8M12 17v4',
  person: 'M12 3a4 4 0 1 1 0 8a4 4 0 0 1 0-8M4 21c0-4 4-7 8-7s8 3 8 7',
  chart: 'M4 19V5M4 19h16M8 15l4-4l3 3l5-6',
  money: 'M3 7h18v10H3zM12 10a2 2 0 1 1 0 4a2 2 0 0 1 0-4',
  eye: 'M2 12s4-7 10-7s10 7 10 7s-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6a3 3 0 0 1 0-6',
  clock: 'M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18M12 7v5l3 2',
  folder: 'M3 7h6l2 2h10v11H3zM3 7V5h6',
  calendar: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
  note: 'M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h6',
  card: 'M2 6h20v12H2zM2 10h20M6 15h4',
  home: 'M3 11l9-7l9 7v9H3zM9 20v-6h6v6',
  package: 'M3 7l9-4l9 4v10l-9 4l-9-4zM3 7l9 4l9-4M12 11v10',
  check: 'M5 12l5 5l9-10',
  chat: 'M4 20l1.5-4A8 8 0 1 1 9 19z',
  mail: 'M3 5h18v14H3zM3 6l9 7l9-7',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  download: 'M12 4v12M7 11l5 5l5-5M5 20h14',
  gift: 'M3 9h18v4H3zM5 13h14v8H5zM12 9v12M12 9c-2-4-6-4-6-1s6 1 6 1c2-4 6-4 6-1s-6 1-6 1',
  left: 'M15 18l-6-6l6-6',
  right: 'M9 18l6-6l-6-6',
  play: 'M8 5v14l11-7z',
  pause: 'M8 5v14M16 5v14',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M6 11a6 6 0 0 0 12 0M12 17v4',
  micOff: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M6 11a6 6 0 0 0 12 0M12 17v4M4 4l16 16',
  video: 'M3 7h12v10H3zM15 11l6-3v8l-6-3',
  videoOff: 'M3 7h12v10H3zM15 11l6-3v8l-6-3M4 4l16 16',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
};

export default function Icon({ name, size = 20, color = 'currentColor', width = 1.8 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      <path d={PATHS[name]} />
    </svg>
  );
}

export function IconTile({ name, tint, size = 44, iconSize = 22, radius = 14, color = '#0B2233' }) {
  return (
    <span className="tile" style={{ '--size': `${size}px`, '--radius': `${radius}px`, '--tint': tint }}>
      <Icon name={name} size={iconSize} color={color} />
    </span>
  );
}
