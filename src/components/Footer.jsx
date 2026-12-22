import { Link } from 'react-router-dom';
import { site } from '../config/site.js';
import { Logo } from './Header.jsx';

/** Opens in a new tab unless told otherwise, so a half-filled form isn't lost. */
export function PolicyLink({ policy, newTab = true }) {
  const { label, href } = site.policies[policy];
  return newTab ? <a href={href} target="_blank" rel="noreferrer">{label}</a> : <Link to={href}>{label}</Link>;
}

const telLink = `tel:${site.phone.replace(/[^\d+]/g, '')}`;

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="auto-grid" style={{ '--min': '200px', '--gap': '32px' }}>
          <div className="footer__col">
            <Logo />
            <p style={{ lineHeight: 1.6 }}>Psychological care for children, teenagers and young adults aged 10–25 — with parents as partners at every step.</p>
          </div>
          <div className="footer__col">
            <p className="footer__heading">Explore</p>
            <Link to="/programs">Programs &amp; packages</Link>
            <Link to="/psychologists">Our psychologists</Link>
          </div>
          <div className="footer__col">
            <p className="footer__heading">Policies</p>
            <PolicyLink policy="terms" newTab={false} />
            <PolicyLink policy="refunds" newTab={false} />
            <PolicyLink policy="privacy" newTab={false} />
          </div>
          <div className="footer__col">
            <p className="footer__heading">Get in touch</p>
            <address className="footer__address">{site.address.map((line) => <span key={line}>{line}</span>)}</address>
            <a href={telLink}>{site.phone}</a>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </div>
        </div>
        <div className="footer__legal">
          <span>© {new Date().getFullYear()} Morpho Technologies PVT LTD · All rights reserved</span>
        </div>
      </div>
    </footer>
  );
}
