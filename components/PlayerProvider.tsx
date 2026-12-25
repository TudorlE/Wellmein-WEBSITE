"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export interface Track {
  title: string;
  artist: string;
  src: string;
  cover?: string;
  gradient: string;
}

export const CATEGORIES: { id: string; label: string; tracks: Track[] }[] = [
  {
    id: "music",
    label: "music.categories.music",
    tracks: [
      {
        title: "Chișinău de Seară",
        artist: "Tudo Taru x Wellmein",
        src: "/Music/Chisinaul de seara master1.wav",
        cover: "/Music/Chisinau de seara Artwork.jpg",
        gradient: "linear-gradient(135deg,#0a0a1a 0%,#1a1a3e 50%,#f59e0b 100%)",
      },
      {
        title: "ALTFEL",
        artist: "TUDO TARU x LYNA",
        src: "/Music/TUDO TARU x LYNA - ALTFEL WAV.wav",
        cover: "/Music/altfel.jpg",
        gradient: "linear-gradient(135deg,#2f1700 0%,#7a2f00 45%,#d97706 100%)",
      },
      {
        title: "HMP",
        artist: "WELLMEIN x MAX CARA",
        src: "/Music/HMP Master Final MPEG 2.mp3",
        cover: "/Music/HMP.jpg",
        gradient: "linear-gradient(135deg,#0f172a 0%,#1e3a5f 50%,#0ea5e9 100%)",
      },
    ],
  },
  {
    id: "instrumentals",
    label: "music.categories.instrumentals",
    tracks: [
      {
        title: "SMOKEY",
        artist: "WELLMEIN",
        src: "/Music/SMOKEY TAG.mp3",
        cover: "/Music/Smokey.jpg",
        gradient: "linear-gradient(135deg,#1c1917 0%,#57534e 50%,#e7e5e4 100%)",
      },
      {
        title: "HELLIO",
        artist: "WELLMEIN",
        src: "/Music/HELLIO TAG.mp3",
        cover: "/Music/bfb2adba17077100c312afd80603bb6a.jpg",
        gradient: "linear-gradient(135deg,#1c0a00 0%,#7c2d12 50%,#f97316 100%)",
      },
      {
        title: "VIP",
        artist: "WELLMEIN",
        src: "/Music/VIP_Cardi_x_Minaj_Type_Beat_Freestyle_RapTrap_Instrumental_2023.mp3",
        cover: "/Music/a439e2649c62af844b1b3bb71982dea0.jpg",
        gradient: "linear-gradient(135deg,#1a0000 0%,#7f0000 50%,#e00000 100%)",
      },
    ],
  },
];

interface PlayerContextValue {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  catIdx: number;
  trackIdx: number;
  track: Track;
  direction: number;
  playing: boolean;
  volume: number;
  muted: boolean;
  progress: number;
  duration: number;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  selectTrack: (i: number) => void;
  switchCategory: (i: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  setProgress: (p: number) => void;
  draggingSeekRef: React.RefObject<boolean>;
}

const PlayerContext = createContext<PlayerContextValue | undefined>(undefined);

const VOLUME_KEY = "wellmein-volume";

export default function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const draggingSeekRef = useRef(false);
  const [catIdx, setCatIdx] = useState(0);
  const [trackIdx, setTrackIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const tracks = CATEGORIES[catIdx].tracks;
  const track = tracks[trackIdx];

  // restore saved volume
  useEffect(() => {
    const raw = window.localStorage.getItem(VOLUME_KEY);
    const stored = Number(raw);
    // localStorage is client-only, so it must be read after hydration (same as LanguageProvider)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (raw !== null && stored >= 0 && stored <= 1) setVolumeState(stored);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  // when track/category changes, reset and resume if playing
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.load();
    setProgress(0);
    setDuration(0);
    if (playing && track.src) {
      audio.play().catch(() => setPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackIdx, catIdx]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }, [playing]);

  const togglePlay = useCallback(() => setPlaying((p) => !p), []);

  const next = useCallback(() => {
    setDirection(1);
    setTrackIdx((i) => (i + 1) % tracks.length);
  }, [tracks.length]);

  const prev = useCallback(() => {
    setDirection(-1);
    setTrackIdx((i) => (i - 1 + tracks.length) % tracks.length);
  }, [tracks.length]);

  const selectTrack = useCallback(
    (i: number) => {
      if (i === trackIdx) {
        setPlaying((p) => !p);
        return;
      }
      setDirection(i > trackIdx ? 1 : -1);
      setTrackIdx(i);
      setPlaying(true);
    },
    [trackIdx]
  );

  const switchCategory = useCallback(
    (i: number) => {
      if (i === catIdx) return;
      setDirection(i > catIdx ? 1 : -1);
      setCatIdx(i);
      setTrackIdx(0);
      setPlaying(false);
      setProgress(0);
    },
    [catIdx]
  );

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    setMuted(clamped === 0);
    window.localStorage.setItem(VOLUME_KEY, String(clamped));
  }, []);

  const toggleMute = useCallback(() => {
    if (muted && volume === 0) setVolumeState(0.5);
    setMuted(!muted);
  }, [muted, volume]);

  const onTimeUpdate = () => {
    if (draggingSeekRef.current) return;
    const a = audioRef.current;
    if (!a || !a.duration) return;
    setProgress(a.currentTime / a.duration);
    setDuration(a.duration);
  };

  const value = useMemo<PlayerContextValue>(
    () => ({
      audioRef,
      catIdx,
      trackIdx,
      track,
      direction,
      playing,
      volume,
      muted,
      progress,
      duration,
      togglePlay,
      next,
      prev,
      selectTrack,
      switchCategory,
      setVolume,
      toggleMute,
      setProgress,
      draggingSeekRef,
    }),
    [
      catIdx,
      trackIdx,
      track,
      direction,
      playing,
      volume,
      muted,
      progress,
      duration,
      togglePlay,
      next,
      prev,
      selectTrack,
      switchCategory,
      setVolume,
      toggleMute,
    ]
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        src={track.src || undefined}
        preload="metadata"
        onTimeUpdate={onTimeUpdate}
        onEnded={next}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
      />
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}
