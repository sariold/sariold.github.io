import { useCallback, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { FiVolume2, FiVolumeX } from "react-icons/fi";
import theme from "./assets/audio/04-Crossing-the-River.mp3";
import railSound from "./assets/audio/rail-hum.wav";
import chimeSound from "./assets/audio/door-chime.wav";
import doorSound from "./assets/audio/sliding-door.wav";

// With these recordings, rail sits about 5 LU below the theme and cues 1–3 LU below.
const levels = { music: .038, rail: .05, chime: .04, door: .055 };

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
  const mixer = useRef<{ context: AudioContext; rail: GainNode } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const action = !playing ? "Play audio" : muted ? "Unmute audio" : "Mute audio";

  useLayoutEffect(() => {
    const player = audio.current!;
    player.volume = levels.music;
    rail.current!.volume = 0;
    chime.current!.volume = levels.chime;
    door.current!.volume = levels.door;
    // Some mobile browsers leave media volume at 1. Wait for a tap before
    // connecting those elements to Web Audio, avoiding a full-volume start.
    if (player.volume === 1) {
      player.autoplay = false;
      player.pause();
    }
    return () => {
      void mixer.current?.context.close();
      mixer.current = null;
    };
  }, []);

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
      const level = levels.rail * railLevel;
      if (mixer.current) mixer.current.rail.gain.value = level;
      else rolling.volume = level;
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
        void effect.play().catch(() => {});
      }
    },
    silenceEffects,
  }));

  function toggle() {
    const player = audio.current!;
    silenceEffects();
    if (player.volume === 1 && !mixer.current) {
      const context = new AudioContext();
      function channel(element: HTMLAudioElement, level: number) {
        const gain = context.createGain();
        gain.gain.value = level;
        context.createMediaElementSource(element).connect(gain).connect(context.destination);
        return gain;
      }
      channel(player, levels.music);
      channel(chime.current!, levels.chime);
      channel(door.current!, levels.door);
      mixer.current = { context, rail: channel(rail.current!, 0) };
    }
    void mixer.current?.context.resume();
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
