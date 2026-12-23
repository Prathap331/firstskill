import { supabase } from './supabase.js';

// A video call, browser to browser (WebRTC). Supabase Realtime only passes the setup messages; video never goes through it.
// This is the parent's side. The counsellor website's src/lib/call.js holds the same code plus the counsellor's side,
// and the two must agree, so change both together. The counsellor lets each parent in. Some office and mobile networks block direct calls and need a TURN server.
const env = import.meta.env;
const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  ...(env.VITE_TURN_URL ? [{ urls: env.VITE_TURN_URL.split(',').map((u) => u.trim()), username: env.VITE_TURN_USERNAME, credential: env.VITE_TURN_CREDENTIAL }] : [])
];

// Supabase gives one shared channel per name, so a new call waits until the last one has closed. This also covers
// development, where React mounts every page twice.
let closing = Promise.resolve();

function open(sessionId, me, onMessage, onReady) {
  let channel;
  let ready = false;
  let closed = false;
  closing.then(() => {
    if (closed) return;
    channel = supabase.channel(`session:${sessionId}`, { config: { broadcast: { self: false } } });
    channel.on('broadcast', { event: 'msg' }, ({ payload }) => { if (!payload.to || payload.to === me) onMessage(payload); })
      .subscribe((s) => { ready = s === 'SUBSCRIBED'; if (ready) onReady?.(); });
  });
  return {
    send: (type, extra) => { if (ready) channel.send({ type: 'broadcast', event: 'msg', payload: { type, from: me, ...extra } }); },
    close: () => {
      closed = true;
      // The short wait lets the last message out.
      if (channel) closing = new Promise((done) => { setTimeout(done, 300); }).then(() => supabase.removeChannel(channel)).catch(console.error);
    }
  };
}

// onPicture(false) means the other side turned their camera off. Without it their last frame would stay on screen.
function peer(send, tracks, onStream, onState, onPicture) {
  const pc = new RTCPeerConnection({ iceServers });
  const stream = new MediaStream();
  const early = [];
  pc.ontrack = ({ track }) => { stream.addTrack(track); onStream(stream); };
  pc.onicecandidate = ({ candidate }) => { if (candidate) send('ice', { candidate: candidate.toJSON() }); };
  pc.onconnectionstatechange = () => onState(pc.connectionState);
  const senders = {};
  const info = pc.createDataChannel('info', { negotiated: true, id: 0 });
  const tellPicture = () => { if (info.readyState === 'open') info.send(JSON.stringify({ picture: Boolean(tracks.video) })); };
  info.onopen = tellPicture;
  info.onmessage = ({ data }) => { try { onPicture(JSON.parse(data).picture !== false); } catch { /* not ours */ } };
  const put = (kind, track) => { senders[kind]?.replaceTrack(track || null).catch(() => {}); if (kind === 'video') tellPicture(); };
  return {
    pc,
    put,
    async describe(sdp) {
      await pc.setRemoteDescription(sdp);
      for (const c of early.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      pc.getTransceivers().forEach((t) => { t.direction = 'sendrecv'; const { kind } = t.receiver.track; senders[kind] = t.sender; put(kind, tracks[kind]); });
      await pc.setLocalDescription();
      send('answer', { sdp: pc.localDescription.toJSON() });
    },
    ice(c) { if (pc.remoteDescription) pc.addIceCandidate(c).catch(() => {}); else early.push(c); }
  };
}

// Kept for the tab, so someone who reloads goes back to their own place in the call instead of appearing twice.
function tabId(sessionId) {
  const key = `call:${sessionId}`;
  try {
    const id = sessionStorage.getItem(key) || crypto.randomUUID();
    sessionStorage.setItem(key, id);
    return id;
  } catch { return crypto.randomUUID(); }
}

// onState: 'waiting' | 'connected' | 'ended'
// `tracks` is { audio, video }.
export function guestCall(sessionId, name, tracks, onStream, onState, onPicture) {
  const me = tabId(sessionId);
  let link = null;
  let state = 'waiting';
  const set = (s) => { if (state !== s && state !== 'ended') { state = s; onState(s); } };
  const reset = () => { link?.pc.close(); link = null; onStream(null); onPicture(true); set('waiting'); };
  const line = open(sessionId, me, (m) => {
    if (m.type === 'offer') {
      link?.pc.close();
      const mine = peer((type, extra) => line.send(type, { to: m.from, ...extra }), tracks, onStream, (s) => {
        if (link !== mine) return;
        if (s === 'connected') set('connected');
        if (s === 'failed') reset();
      }, (on) => { if (link === mine) onPicture(on); });
      link = mine;
      mine.describe(m.sdp).catch(console.error);
    } else if (m.type === 'ice') link?.ice(m.candidate);
    else if (m.type === 'host-left' || (m.type === 'host-new' && link)) reset();
    else if (m.type === 'end') { set('ended'); link?.pc.close(); }
  }, () => ask());
  const ask = () => { if (state === 'waiting' && link?.pc.connectionState !== 'connecting') line.send('hello', { name }); };
  const knock = setInterval(ask, 2500);
  return {
    setTrack: (kind, track) => { tracks[kind] = track || null; link?.put(kind, track); },
    close: () => { clearInterval(knock); line.send('bye'); link?.pc.close(); line.close(); }
  };
}
