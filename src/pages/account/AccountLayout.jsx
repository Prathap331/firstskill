import { useState } from 'react';
import { Link, NavLink, Outlet, useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../../api/index.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Async from '../../components/Async.jsx';
import Icon, { IconTile } from '../../components/Icon.jsx';
import { site } from '../../config/site.js';
import { kidTint } from '../../content/visuals.js';
import { useChats } from '../../lib/chat.js';
import { useAsync } from '../../lib/useAsync.js';

const TABS = [
  ['', 'Home', 'home'],
  ['sessions', 'Sessions', 'calendar'],
  ['progress', 'Progress & notes', 'note'],
  ['messages', 'Messages', 'chat'],
  ['payments', 'Payments', 'card'],
  ['profile', 'Profile', 'person'],
];

/** The child whose account tab is open, and the parent's messages: { child, childrenState, reloadChildren, chat }. */
export const useAccount = () => useOutletContext();

function Share() {
  const state = useAsync(api.referral);
  const [copied, setCopied] = useState(false);
  const url = state.data?.url;
  const text = `first skill offers psychological care for ages 10–25. New families get their first session for ₹${site.firstSessionPrice}: ${url}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt('Copy this link', url);
    }
  };
  return (
    <section className="container container--narrow" aria-label="Share first skill">
      <div className="share">
        <IconTile name="gift" tint="#EB4D22" size={56} iconSize={28} radius={16} />
        <div className="share__copy stack" style={{ gap: 6 }}>
          <h2>Know a family who could use support?</h2>
          <p className="text">Share first skill. New families get their first session for ₹{site.firstSessionPrice}.</p>
        </div>
        <div className="share__actions">
          {url && (
            <>
              <button className="btn btn--navy" onClick={copy}><Icon name="copy" size={18} width={2} />{copied ? 'Copied' : 'Copy link'}</button>
              <a className="btn btn--line" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><Icon name="chat" size={18} color="#106830" />WhatsApp</a>
              <a className="btn btn--line" href={`mailto:?subject=${encodeURIComponent('first skill')}&body=${encodeURIComponent(text)}`}><Icon name="mail" size={18} color="#083858" />Email</a>
            </>
          )}
          <Link to="/programs" className="accent-link">Explore all programs →</Link>
        </div>
      </div>
    </section>
  );
}

function NoChildren() {
  return (
    <section className="card">
      <h2 className="card-title">Let’s get started</h2>
      <p className="text muted">Your child will appear here once you’ve booked their first session.</p>
      <Link to="/book" className="btn btn--navy" style={{ alignSelf: 'flex-start' }}>Book first session · ₹{site.firstSessionPrice}</Link>
    </section>
  );
}

export default function AccountLayout() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const state = useAsync(api.children);
  const chat = useChats(user.id, false);
  const children = state.data ?? [];
  const child = children.find((c) => c.id === params.get('child')) ?? children[0];
  const search = child ? `?child=${child.id}` : '';
  return (
    <>
      <title>My account — first skill</title>
      <div className="account-head">
        <div className="container container--narrow account-head__inner">
          <div className="row row--between" style={{ gap: 18 }}>
            <div className="stack stack--xs">
              <h1>Welcome back, {user.fullName.split(' ')[0]}</h1>
              {children.length > 0 && <p className="text muted">Choose a child to see their sessions and progress.</p>}
            </div>
            <div className="row" style={{ gap: 10 }} role="group" aria-label="Choose child">
              {children.map((c, i) => (
                <button key={c.id} className="kid" aria-pressed={c.id === child.id} onClick={() => setParams({ child: c.id }, { replace: true })}>
                  <span className="avatar" style={{ '--size': '34px', '--tint': kidTint(i) }} aria-hidden="true">{c.firstName[0]}</span>
                  {[c.firstName, c.age].filter(Boolean).join(', ')}
                </button>
              ))}
              <Link to="/book" className="kid kid--add">+ Add child</Link>
            </div>
          </div>
          <nav className="account-tabs" aria-label="Account sections">
            {TABS.map(([path, label, icon]) => (
              <NavLink key={label} to={{ pathname: `/account${path && `/${path}`}`, search }} end><Icon name={icon} size={18} />{label}{path === 'messages' && chat.unread > 0 && <span className="account-tabs__count" aria-label={`${chat.unread} unread`}>{chat.unread}</span>}</NavLink>
            ))}
          </nav>
        </div>
      </div>
      <div className="container container--narrow account-body">
        <Outlet context={{ child, childrenState: state, reloadChildren: state.reload, chat }} />
      </div>
      <Share />
    </>
  );
}

/** Tabs that only make sense once there is a child. */
export function NeedsChild() {
  const context = useAccount();
  const { child, childrenState } = context;
  // Keyed by child so one child's details never flash under another's name.
  return <Async state={childrenState}>{() => (child ? <Outlet key={child.id} context={context} /> : <NoChildren />)}</Async>;
}
