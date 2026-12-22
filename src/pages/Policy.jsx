import { policyPages } from '../content/policies.js';

const CONTACT = /([\w.+-]+@[\w-]+\.[\w.]+|\+91 ?\d{10})/;
const LABEL = /^([A-Z0-9][^.:]{0,48}):\s/;

/** Email addresses and phone numbers become links. */
function linked(text) {
  return text.split(CONTACT).map((part, i) => {
    if (i % 2 === 0) return part;
    const href = part.includes('@') ? `mailto:${part.toLowerCase()}` : `tel:${part.replace(/\s/g, '')}`;
    return <a key={i} href={href}>{part}</a>;
  });
}

/** A short "Label:" at the start is shown in bold. */
function Line({ text }) {
  const label = text.match(LABEL);
  if (!label) return linked(text);
  return <><strong>{label[1]}:</strong> {linked(text.slice(label[0].length))}</>;
}

/** Headings, list items and paragraphs, in the format described in content/policies.js. */
function blocks(text) {
  const out = [];
  for (const line of text.trim().split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (line.startsWith('- ')) {
      const last = out.at(-1);
      if (last?.type === 'list') last.items.push(line.slice(2));
      else out.push({ type: 'list', items: [line.slice(2)] });
    } else if (line.startsWith('### ')) out.push({ type: 'h3', text: line.slice(4) });
    else if (line.startsWith('## ')) out.push({ type: 'h2', text: line.slice(3) });
    else out.push({ type: 'p', text: line });
  }
  return out;
}

export default function Policy({ policy }) {
  const { title, text } = policyPages[policy];
  return (
    <div className="container container--narrow flow">
      <title>{`${title} — first skill`}</title>
      <article className="legal">
        <h1 className="page-title">{title}</h1>
        {blocks(text).map((b, i) => {
          if (b.type === 'h2') return <h2 key={i}>{b.text}</h2>;
          if (b.type === 'h3') return <h3 key={i}>{b.text}</h3>;
          if (b.type === 'list') return <ul key={i}>{b.items.map((item) => <li key={item}><Line text={item} /></li>)}</ul>;
          return <p key={i}><Line text={b.text} /></p>;
        })}
      </article>
    </div>
  );
}
