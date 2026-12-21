/** Shows the photo, or a labelled placeholder until one is supplied. */
export default function PhotoSlot({ src, label, className = '' }) {
  return <div className={`photo ${className}`}>{src ? <img src={src} alt={label} loading="lazy" /> : label}</div>;
}
