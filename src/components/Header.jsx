import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import logo from '../assets/logo.png';
import { useAuth } from '../auth/AuthContext.jsx';
import { site } from '../config/site.js';
import Icon from './Icon.jsx';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="first skill — home"><img src={logo} alt="first skill" width="225" height="104" style={{ aspectRatio: 'auto' }} /></Link>
  );
}

export function PromoBar() {
  return (
    <Link to="/book" className="promo">
      New to first skill? Your child’s first session is just <strong>₹{site.firstSessionPrice}</strong> — <span>book now</span>
    </Link>
  );
}

export default function Header() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  useEffect(() => setOpen(false), [pathname, hash]);

  return (
    <div className="site-header">
      <header className="container header">
        <Logo />
        <button className="icon-btn header__toggle" aria-expanded={open} aria-controls="site-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} width={2} />
        </button>
        <div className="header__menu" id="site-menu" data-open={open}>
          <nav className="header__nav" aria-label="Main">
            <NavLink to="/programs">Programs &amp; packages</NavLink>
            <NavLink to="/psychologists">Our psychologists</NavLink>
            {user ? <NavLink to="/account">My account</NavLink> : <Link to="/login?mode=login">Parent login</Link>}
          </nav>
          <Link to="/book" className="btn btn--navy">Book first session · ₹{site.firstSessionPrice}</Link>
        </div>
      </header>
    </div>
  );
}
