import { useCallback, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { FiVolume2, FiVolumeX } from "react-icons/fi";
import theme from "./assets/audio/04-Crossing-the-River.mp3";
import railSound from "./assets/audio/rail-hum.wav";
import chimeSound from "./assets/audio/door-chime.wav";
import doorSound from "./assets/audio/sliding-door.wav";

export type RideAudio = {
  frame: (railLevel: number, cue?: "chime" | "door", rate?: number) => void;
  silenceEffects: () => void;
};

export default function ThemeMusic({ active, ref }: { active: boolean; ref: Ref<RideAudio> }) {
  const audio = useRef<HTMLAudioElement>(null);
  const rail = useRef<HTMLAudioElement>(null);
  const chime = useRef<HTMLAudioElement>(null);
  const door = useRef<HTMLAudioElement>(null);
  const railRequested = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const action = !playing ? "Play audio" : muted ? "Unmute audio" : "Mute audio";

  const silenceEffects = useCallback(() => {
    railRequested.current = false;
    rail.current?.pause();
    chime.current?.pause();
    door.current?.pause();
  }, []);

  useLayoutEffect(() => {
    if (!active || !playing || muted) silenceEffects();
  }, [active, muted, playing, silenceEffects]);
  useLayoutEffect(() => silenceEffects, [silenceEffects]);

  useImperativeHandle(ref, () => ({
    frame(railLevel, cue, rate = 1) {
      if (!active || audio.current!.paused || audio.current!.muted) return;
      const rolling = rail.current!;
      rolling.volume = 0.18 * railLevel;
      if (railLevel === 0) {
        if (railRequested.current) rolling.pause();
        railRequested.current = false;
      } else if (!railRequested.current) {
        railRequested.current = true;
        void rolling.play().catch(() => {});
      }
      if (cue) {
        const effect = cue === "chime" ? chime.current! : door.current!;
        const other = cue === "chime" ? door.current! : chime.current!;
        other.pause();
        effect.currentTime = 0;
        effect.playbackRate = rate;
        effect.volume = cue === "chime" ? 0.12 : 0.29;
        void effect.play().catch(() => {});
      }
    },
    silenceEffects,
  }));

  function toggle() {
    const player = audio.current!;
    silenceEffects();
    if (player.paused) {
      player.muted = false;
      void player.play().catch(() => setPlaying(false));
    } else {
      player.muted = !player.muted;
    }
  }

  return (
    <>
      <audio ref={audio} src={theme} autoPlay loop
        onLoadedMetadata={event => { event.currentTarget.volume = 0.10; }}
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onVolumeChange={event => setMuted(event.currentTarget.muted)} />
      <audio ref={rail} src={railSound} preload="auto" loop />
      <audio ref={chime} src={chimeSound} preload="auto" />
      <audio ref={door} src={doorSound} preload="auto" />
      <button className="play" title={action} aria-label={action} onClick={toggle}>
        {playing && !muted ? <FiVolume2 /> : <FiVolumeX />}
        <span className="control-label" aria-hidden="true">Audio</span>
      </button>
    </>
  );
}
