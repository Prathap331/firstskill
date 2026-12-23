import { useEffect, useRef, useState } from 'react';

const stopAll = (stream) => stream?.getTracks().forEach((t) => t.stop());

// This person's camera and microphone.
export function useMedia(onError) {
  const [stream, setStream] = useState(null);
  const [mic, setMic] = useState(true);
  const [cam, setCamOn] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const live = useRef(null); // the stream in use now
  const wanted = useRef(true); // whether the camera should be on, while the browser is still starting it
  const dead = useRef(false);
  const show = (s) => { live.current = s; setStream(s); };

  useEffect(() => {
    let gone = false;
    dead.current = false;
    if (!navigator.mediaDevices?.getUserMedia) { setBlocked(true); return undefined; }
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((s) => { if (gone) stopAll(s); else show(s); })
      .catch(() => { if (!gone) setBlocked(true); });
    return () => { gone = true; dead.current = true; stopAll(live.current); };
  }, []);
  useEffect(() => { stream?.getAudioTracks().forEach((t) => { t.enabled = mic; }); }, [stream, mic]);

  // Off stops the camera itself, so its light goes out. On starts it again.
  const setCam = async (on) => {
    wanted.current = on;
    setCamOn(on);
    if (!on) {
      live.current.getVideoTracks().forEach((t) => t.stop());
      show(new MediaStream(live.current.getAudioTracks()));
      return;
    }
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: true });
      if (dead.current || !wanted.current || live.current.getVideoTracks().length) stopAll(got);
      else show(new MediaStream([...live.current.getAudioTracks(), ...got.getVideoTracks()]));
    } catch {
      if (dead.current) return;
      wanted.current = false;
      setCamOn(false);
      onError("Your camera couldn’t be started. Check that no other app is using it.");
    }
  };
  const stop = () => { wanted.current = false; stopAll(live.current); };

  return { stream, mic, cam, blocked, setMic, setCam, stop };
}
