import { Fragment, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loading } from '../../components/Async.jsx';
import { MAX_MESSAGE, useOpenChat } from '../../lib/chat.js';
import { formatDay, formatTime, toDateKey, todayKey } from '../../lib/dates.js';
import { useAccount } from './AccountLayout.jsx';

const dayLabel = (at) => (toDateKey(at) === todayKey() ? 'Today' : formatDay(at));
const about = (c) => (c.clientId !== c.parentId && c.clientName ? `About ${c.clientName}` : 'Your psychologist');

function Conversation({ conv, chat, text, setText }) {
  const { thread, box, onScroll, older } = useOpenChat(conv, chat);
  const messages = thread?.messages ?? [];
  const lastMine = messages.findLast((m) => m.mine && m.status === 'sent');
  const send = (e) => {
    e?.preventDefault();
    if (!text.trim()) return;
    chat.send(conv, text);
    setText('');
  };
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  };
  return (
    <section className="chat__main" aria-label={`Conversation with ${conv.counsellorName}`}>
      <header className="chat__head"><h2 className="card-title">{conv.counsellorName}</h2><p className="small muted">{about(conv)}</p></header>
      <div className="chat__body" ref={box} onScroll={onScroll} role="log" tabIndex={0} aria-label="Messages">
        {thread?.more && <button className="link-button accent-link chat__more" onClick={older}>Show earlier messages</button>}
        {thread?.error && <p className="notice notice--error" role="alert">{thread.error} <button className="link-button accent-link" onClick={() => chat.load(conv)}>Try again</button></p>}
        {!thread && <Loading />}
        {thread && !thread.error && messages.length === 0 && <p className="text muted chat__empty">No messages yet. Write to {conv.counsellorName} about sessions, homework or anything they should know.</p>}
        {messages.map((m, i) => (
          <Fragment key={m.id}>
            {(i === 0 || toDateKey(messages[i - 1].at) !== toDateKey(m.at)) && <span className="chat__day">{dayLabel(m.at)}</span>}
            <div className={m.mine ? 'chat__bubble chat__bubble--mine' : 'chat__bubble'}>
              {m.body}
              <span className="chat__time">
                {m.status === 'sending' && 'Sending…'}
                {m.status === 'failed' && <span role="alert">Not sent. <button className="link-button" onClick={() => chat.retry(conv, m)}>Try again</button></span>}
                {m.status === 'sent' && `${formatTime(m.at)}${m === lastMine && m.readAt ? ' · Seen' : ''}`}
              </span>
            </div>
          </Fragment>
        ))}
      </div>
      {conv.open ? (
        <form className="chat__form" onSubmit={send}>
          <textarea className="input" rows={2} maxLength={MAX_MESSAGE} aria-label={`Message to ${conv.counsellorName}`} placeholder="Write a message…" value={text} disabled={!thread} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown} />
          <button className="btn btn--navy" disabled={!thread || !text.trim()}>Send</button>
        </form>
      ) : <p className="chat__closed small muted">This case is closed, so no new messages can be sent. You can still read the old ones.</p>}
    </section>
  );
}

export default function MessagesTab() {
  const { chat, child } = useAccount();
  const [params, setParams] = useSearchParams();
  const [drafts, setDrafts] = useState({});
  const { chats } = chat;
  // Opens on the chosen child's psychologist.
  const conv = chats.find((c) => c.key === params.get('chat')) ?? chats.find((c) => c.clientId === child?.id) ?? chats[0];
  const choose = (c) => {
    const next = new URLSearchParams(params);
    next.set('chat', c.key);
    setParams(next, { replace: true });
  };
  return (
    <div className="stack">
      <p className="notice notice--safety">Messages aren’t monitored all the time. In an emergency call <a href="tel:112"><strong>112</strong></a>, or Tele-MANAS on <a href="tel:14416"><strong>14416</strong></a> (24×7).</p>
      {chat.error && <div className="notice notice--error row row--between" role="alert"><span>{chat.error}</span><button className="btn btn--line" onClick={chat.refresh}>Try again</button></div>}
      {!conv && !chat.ready && !chat.error && <Loading />}
      {!conv && chat.ready && (
        <section className="card">
          <h2 className="card-title">No conversations yet</h2>
          <p className="text muted">You can message your psychologist here once you’ve booked a session with them.</p>
          <Link to="/book" className="btn btn--navy" style={{ alignSelf: 'flex-start' }}>Book a session</Link>
        </section>
      )}
      {conv && (
        <div className="chat">
          {chats.length > 1 && (
            <nav className="chat__list" aria-label="Conversations">
              {chats.map((c) => (
                <button key={c.key} aria-current={c === conv} onClick={() => choose(c)}>
                  <span className="chat__who"><strong>{c.counsellorName}</strong>{c.unread > 0 && <span className="account-tabs__count" aria-label={`${c.unread} unread`}>{c.unread}</span>}</span>
                  <span className="tiny muted">{about(c)}</span>
                  <span className="small chat__last">{c.last ? `${c.last.mine ? 'You: ' : ''}${c.last.body}` : 'No messages yet'}</span>
                </button>
              ))}
            </nav>
          )}
          <Conversation key={conv.key} conv={conv} chat={chat} text={drafts[conv.key] ?? ''} setText={(t) => setDrafts((d) => ({ ...d, [conv.key]: t }))} />
        </div>
      )}
    </div>
  );
}
