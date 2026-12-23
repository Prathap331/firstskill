import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/index.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Async from '../components/Async.jsx';
import Icon from '../components/Icon.jsx';
import { guestCall } from '../lib/call.js';
import { formatDay, formatTime } from '../lib/dates.js';
import { useAsync } from '../lib/useAsync.js';
import { useMedia } from '../lib/useMedia.js';

/** Your own video is muted so you don't hear yourself. `off` hides the picture but keeps the sound. */
function Video({ stream, label, own = false, off = false }) {
  const ref = useCallback((el) => { if (el) el.srcObject = stream; }, [stream]);
  return <video ref={ref} className={own ? 'meet__own' : undefined} autoPlay playsInline muted={own} aria-label={label} style={off ? { opacity: 0 } : undefined} />;
}

function Over({ children }) {
  return (
    <div className="meet meet--over">
      <p role="status">{children}</p>
      <Link to="/account" className="btn btn--orange btn--lg">Back to my account</Link>
    </div>
  );
}

/** Asks to join as soon as it opens. The counsellor accepts on their own website. */
function Call({ session: s, name }) {
  const [state, setState] = useState('waiting');
  const [remote, setRemote] = useState(null);
  const [picture, setPicture] = useState(true);
  const [problem, setProblem] = useState('');
  const media = useMedia(setProblem);
  const call = useRef(null);
  const them = s.psychologist.name;
  const [audio, video] = [media.stream?.getAudioTracks()[0], media.stream?.getVideoTracks()[0]];

  useEffect(() => {
    call.current = guestCall(s.room, name.slice(0, 60), { audio: null, video: null }, setRemote, setState, setPicture);
    return () => call.current.close();
  }, [s.room, name]);
  useEffect(() => { call.current.setTrack('audio', audio); }, [audio]);
  useEffect(() => { call.current.setTrack('video', video); }, [video]);
  const { stop } = media;
  useEffect(() => { if (state === 'ended') stop(); }, [state]);

  if (state === 'ended') return <Over>The session has ended.</Over>;
  const connected = state === 'connected';
  return (
    <div className="meet">
      <header className="meet__head">
        <h1>Session with {them}</h1>
        <p>{formatDay(s.startsAt)}, {formatTime(s.startsAt)}</p>
      </header>
      <div className="meet__stage">
        {connected ? (
          <>
            {(!remote || !picture) && <p>{them}’s camera is off</p>}
            {remote && <Video stream={remote} label={them} off={!picture} />}
            <span className="meet__name">{them}</span>
          </>
        ) : (
          <p role="status"><strong>Waiting for {them} to let you in</strong>You’ll join as soon as they accept. Please keep this page open.</p>
        )}
        <div className="meet__self">
          {video ? <Video own stream={media.stream} label="Your camera" /> : <p>{media.blocked ? 'No camera' : 'Camera off'}</p>}
          <span className="meet__name">{media.mic ? 'You' : 'You · muted'}</span>
        </div>
      </div>
      {(media.blocked || problem) && <p className="meet__problem" role="alert">{media.blocked ? 'Your camera and microphone are blocked or not connected. Allow them in your browser, then reload this page.' : problem}</p>}
      <footer className="meet__controls">
        <button className="meet__button" aria-pressed={!media.mic} aria-label={media.mic ? 'Mute microphone' : 'Unmute microphone'} disabled={!media.stream} onClick={() => media.setMic(!media.mic)}><Icon name={media.mic ? 'mic' : 'micOff'} size={22} /></button>
        <button className="meet__button" aria-pressed={!media.cam} aria-label={media.cam ? 'Turn camera off' : 'Turn camera on'} disabled={!media.stream} onClick={() => { setProblem(''); media.setCam(!media.cam); }}><Icon name={media.cam ? 'video' : 'videoOff'} size={22} /></button>
        <Link to="/account" className="meet__leave">Leave</Link>
      </footer>
    </div>
  );
}

export default function Meeting() {
  const { room } = useParams();
  const { user } = useAuth();
  const state = useAsync(() => api.meeting(room), [room]);
  return (
    <>
      <title>Your session — first skill</title>
      {state.data ? (
        state.data.closed ? <Over>This session has already ended.</Over> : <Call session={state.data} name={user.fullName || user.email || 'Parent'} />
      ) : <div className="container flow"><Async state={state} /></div>}
    </>
  );
}
