import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './supabase.js';

// Parent and counsellor chat. The same file is in the counsellor and FirstSkill projects, so change both together.
// The table and its access rules are in the counsellor project's supabase/chat.sql.

export const MAX_MESSAGE = 4000;
const PAGE = 50;
const REFRESH_EVERY = 60_000; // in case live updates are cut off
const NOT_SET_UP = ['42P01', '42883', 'PGRST202', 'PGRST205'];

const time = (m) => (m.status === 'sent' ? Date.parse(m.at) : Infinity); // unsent ones stay at the bottom
const inOrder = (a, b) => (time(a) === time(b) ? 0 : time(a) - time(b));
function merge(old, fresh) {
  const byId = new Map(old.map((m) => [m.id, m]));
  fresh.forEach((m) => byId.set(m.id, m));
  return [...byId.values()].sort(inOrder);
}

/**
 * chats     newest first: { key, counsellorId, clientId, parentId, counsellorName, clientName, parentName, open, last, unread }
 * threads   by chat key: { messages, more, error }, once load(chat) was called
 * Each message is { id, body, at, readAt, mine, status: 'sent' | 'sending' | 'failed' }.
 */
export function useChats(me, isCounsellor) {
  const [chats, setChats] = useState([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [threads, setThreads] = useState({});
  const opened = useRef(new Map()); // chats whose messages are kept up to date
  const loading = useRef(new Set());
  const alive = useRef(false);
  const soon = useRef(0);

  const toMessage = useCallback((r) => ({ id: r.id, body: r.body, at: r.created_at, readAt: r.read_at, mine: r.from_counsellor === isCounsellor, status: 'sent' }), [isCounsellor]);
  const edit = useCallback((key, change) => setThreads((all) => (all[key] ? { ...all, [key]: { ...all[key], ...change(all[key]) } } : all)), []);

  const reload = useCallback(async () => {
    const { data, error: problem } = await supabase.rpc('my_chats', { as_counsellor: isCounsellor });
    if (!alive.current) return;
    if (problem) {
      console.error('Could not read the chats:', problem);
      setError(NOT_SET_UP.includes(problem.code) ? 'Messages aren’t set up yet.' : 'We couldn’t load your messages. Check your connection.');
      return;
    }
    setError('');
    setReady(true);
    setChats(data.map((c) => ({
      key: `${c.counsellor_id}:${c.client_id}`, counsellorId: c.counsellor_id, clientId: c.client_id, parentId: c.parent_id,
      counsellorName: c.counsellor_name || 'Your psychologist', clientName: c.client_name || '', parentName: c.parent_name || 'Parent',
      open: c.is_open, unread: c.unread, last: c.last_at && { body: c.last_body, at: c.last_at, mine: c.last_from_counsellor === isCounsellor },
    })));
  }, [isCounsellor]);

  /** Reads the newest messages, or with `before` (the oldest one shown) the ones before it. */
  const load = useCallback(async (chat, before) => {
    const { key } = chat;
    const job = `${key}${before ? ':older' : ''}`;
    opened.current.set(key, chat);
    if (loading.current.has(job)) return;
    loading.current.add(job);
    let query = supabase.from('chat_messages').select('*').eq('counsellor_id', chat.counsellorId).eq('client_id', chat.clientId)
      .order('created_at', { ascending: false }).limit(PAGE);
    if (before) query = query.lte('created_at', before.at);
    const { data, error: problem } = await query;
    loading.current.delete(job);
    if (!alive.current) return;
    if (problem) console.error('Could not read messages:', problem);
    setThreads((all) => {
      const had = all[key] ?? { messages: [], more: false };
      if (problem) return { ...all, [key]: { ...had, error: 'We couldn’t load these messages.' } };
      const sent = had.messages.filter((m) => m.status === 'sent');
      // After a long time offline there can be a gap between the old messages and the new page, so start again from the page.
      const joins = Boolean(before) || data.some((r) => sent.some((m) => m.id === r.id));
      const keep = joins ? had.messages : had.messages.filter((m) => m.status !== 'sent');
      return { ...all, [key]: { messages: merge(keep, data.map(toMessage)), more: before || !joins ? data.length === PAGE : had.more, error: '' } };
    });
  }, [toMessage]);

  const refresh = useCallback(() => {
    reload();
    opened.current.forEach((chat) => load(chat));
  }, [reload, load]);

  useEffect(() => {
    alive.current = true;
    reload();
    const later = () => {
      clearTimeout(soon.current);
      soon.current = setTimeout(reload, 250);
    };
    const channel = supabase.channel(`chat:${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages', filter: `${isCounsellor ? 'counsellor_id' : 'parent_id'}=eq.${me}` }, ({ eventType, new: row }) => {
        if (!row?.id) return;
        // An update is a read mark. For a message not shown yet it is left out, or the ones around it would be missed later.
        edit(`${row.counsellor_id}:${row.client_id}`, (t) => (eventType === 'INSERT' || t.messages.some((m) => m.id === row.id) ? { messages: merge(t.messages, [toMessage(row)]) } : {}));
        later();
      })
      .subscribe((state) => { if (state === 'SUBSCRIBED' && alive.current) refresh(); }); // also after a lost connection
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    const timer = setInterval(onVisible, REFRESH_EVERY);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive.current = false;
      clearTimeout(soon.current);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      supabase.removeChannel(channel);
    };
  }, [me, isCounsellor, reload, refresh, edit, toMessage]);

  const post = useCallback(async (chat, { id, body }) => {
    const { data, error: problem } = await supabase.from('chat_messages')
      .insert({ id, counsellor_id: chat.counsellorId, client_id: chat.clientId, parent_id: chat.parentId, from_counsellor: isCounsellor, body })
      .select();
    if (!alive.current) return;
    if (!problem) edit(chat.key, (t) => ({ messages: merge(t.messages, data.map(toMessage)) }));
    else if (problem.code === '23505') load(chat); // an earlier try got through
    else {
      console.error('Could not send the message:', problem);
      edit(chat.key, (t) => ({ messages: t.messages.map((m) => (m.id === id && m.status !== 'sent' ? { ...m, status: 'failed' } : m)) }));
    }
    reload();
  }, [isCounsellor, edit, load, reload, toMessage]);

  const send = useCallback((chat, text) => {
    const message = { id: crypto.randomUUID(), body: text.trim(), at: new Date().toISOString(), readAt: null, mine: true, status: 'sending' };
    edit(chat.key, (t) => ({ messages: [...t.messages, message] }));
    return post(chat, message);
  }, [edit, post]);

  const retry = useCallback((chat, message) => {
    edit(chat.key, (t) => ({ messages: t.messages.map((m) => (m.id === message.id ? { ...m, status: 'sending' } : m)) }));
    return post(chat, message);
  }, [edit, post]);

  const markRead = useCallback(async (chat) => {
    setChats((all) => all.map((c) => (c.key === chat.key ? { ...c, unread: 0 } : c)));
    const { error: problem } = await supabase.rpc('read_chat', { counsellor: chat.counsellorId, client: chat.clientId, as_counsellor: isCounsellor });
    if (problem) console.error('Could not mark the chat as read:', problem);
  }, [isCounsellor]);

  return useMemo(() => ({
    chats, ready, error, threads, unread: chats.reduce((n, c) => n + c.unread, 0), refresh, load, send, retry, markRead,
  }), [chats, ready, error, threads, refresh, load, send, retry, markRead]);
}

/**
 * Opens one chat on screen: loads it, marks it read while the page is visible, and looks after scrolling.
 * Give the returned `box` and `onScroll` to the scrolling element.
 */
export function useOpenChat(chat, { threads, load, markRead }) {
  const thread = chat && threads[chat.key];
  const messages = thread?.messages;
  const box = useRef(null);
  const was = useRef({ near: true });
  const older = () => { if (thread?.more) load(chat, messages[0]); };

  useEffect(() => { if (chat) load(chat); }, [chat?.key, load]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (chat?.unread && thread && document.visibilityState === 'visible') markRead(chat);
  }, [chat, thread, markRead]);

  // Follow new messages, unless the reader has scrolled up. Older ones are added above without moving the page.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !messages) return;
    const w = was.current;
    const [first, last] = [messages[0]?.id, messages.at(-1)];
    if (w.key !== chat.key || (last?.id !== w.last && (w.near || (last?.mine && last.status === 'sending')))) el.scrollTop = el.scrollHeight;
    else if (first !== w.first) el.scrollTop = w.top + el.scrollHeight - w.height;
    was.current = { key: chat.key, first, last: last?.id, top: el.scrollTop, height: el.scrollHeight, near: el.scrollHeight - el.scrollTop - el.clientHeight < 80 };
  }, [chat?.key, messages]); // eslint-disable-line react-hooks/exhaustive-deps

  const onScroll = () => {
    const el = box.current;
    Object.assign(was.current, { top: el.scrollTop, height: el.scrollHeight, near: el.scrollHeight - el.scrollTop - el.clientHeight < 80 });
    if (el.scrollTop < 40) older();
  };
  return { thread, box, onScroll, older };
}
