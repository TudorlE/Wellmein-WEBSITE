"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
} from "framer-motion";
import Image from "next/image";
import { useLanguage } from "@/components/LanguageProvider";
import { CATEGORIES, usePlayer, type Track } from "@/components/PlayerProvider";
import { PauseIcon, PlayIcon, VolumeControl } from "@/components/PlayerIcons";

function fmt(s: number) {
  if (!s || isNaN(s)) return "0:00";
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

/** Reads each track's duration from its metadata (no full download). */
function useTrackDurations(tracks: Track[]) {
  const [durations, setDurations] = useState<Record<string, number>>({});
  useEffect(() => {
    const probes = tracks.map((tr) => {
      const a = new Audio();
      a.preload = "metadata";
      a.onloadedmetadata = () =>
        setDurations((d) => ({ ...d, [tr.src]: a.duration }));
      a.src = tr.src;
      return a;
    });
    return () => {
      probes.forEach((a) => {
        a.onloadedmetadata = null;
        a.removeAttribute("src");
        a.load();
      });
    };
  }, [tracks]);
  return durations;
}

function EqualizerBars() {
  return (
    <span className="flex items-end gap-[2px] h-3.5">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-white"
          animate={{ height: ["30%", "100%", "50%", "85%", "30%"] }}
          transition={{ duration: 1 + i * 0.2, repeat: Infinity, ease: "easeInOut", delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}

export default function MusicPlayer() {
  const { t } = useLanguage();
  const {
    audioRef,
    catIdx,
    trackIdx,
    track,
    direction,
    playing,
    progress,
    duration,
    togglePlay,
    next,
    prev,
    selectTrack,
    switchCategory,
    setProgress,
    draggingSeekRef,
    toggleMute,
  } = usePlayer();
  const [isDraggingSeek, setIsDraggingSeek] = useState(false);
  const [hoverPct, setHoverPct] = useState<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef(0);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useTransform(mouseY, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(mouseX, [-0.5, 0.5], [-7, 7]);

  const category = CATEGORIES[catIdx];
  const durations = useTrackDurations(category.tracks);
  const useTopOfCover = track.cover?.includes("Smokey.jpg");

  const seekToClientX = useCallback((clientX: number) => {
    const a = audioRef.current;
    const bar = progressBarRef.current;
    if (!a || !bar || !a.duration) return;
    const r = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    a.currentTime = pct * a.duration;
    setProgress(pct);
  }, [audioRef, setProgress]);

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    seekToClientX(e.clientX);
  };

  const startSeekDrag = (clientX: number) => {
    draggingSeekRef.current = true;
    setIsDraggingSeek(true);
    seekToClientX(clientX);
  };

  const stopSeekDrag = useCallback(() => {
    draggingSeekRef.current = false;
    setIsDraggingSeek(false);
  }, [draggingSeekRef]);

  useEffect(() => {
    if (!isDraggingSeek) return;

    const onMouseMove = (e: MouseEvent) => {
      seekToClientX(e.clientX);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!e.touches[0]) return;
      e.preventDefault();
      seekToClientX(e.touches[0].clientX);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", stopSeekDrag);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", stopSeekDrag);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", stopSeekDrag);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", stopSeekDrag);
    };
  }, [isDraggingSeek, seekToClientX, stopSeekDrag]);

  // Keyboard shortcuts, active while the player is on screen
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let inView = false;
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    }, { threshold: 0.3 });
    io.observe(section);

    const onKey = (e: KeyboardEvent) => {
      if (!inView || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      const a = audioRef.current;
      switch (e.key) {
        case " ":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowRight":
          e.preventDefault();
          if (e.shiftKey) next();
          else if (a && a.duration) a.currentTime = Math.min(a.duration, a.currentTime + 5);
          break;
        case "ArrowLeft":
          e.preventDefault();
          if (e.shiftKey) prev();
          else if (a) a.currentTime = Math.max(0, a.currentTime - 5);
          break;
        case "m":
        case "M":
          toggleMute();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      io.disconnect();
      window.removeEventListener("keydown", onKey);
    };
  }, [audioRef, togglePlay, next, prev, toggleMute]);

  const onBarHover = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHoverPct(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
  };

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  const onMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const d = touchStartX.current - e.changedTouches[0].clientX;
    if (d > 50) next();
    else if (d < -50) prev();
  };

  const coverVariants = {
    enter: (d: number) => ({
      x: d > 0 ? "65%" : "-65%",
      opacity: 0,
      scale: 0.72,
      filter: "blur(16px)",
    }),
    center: {
      x: "0%",
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
      transition: { duration: 0.55, ease: [0.32, 0.72, 0, 1] as [number,number,number,number] },
    },
    exit: (d: number) => ({
      x: d > 0 ? "-65%" : "65%",
      opacity: 0,
      scale: 0.85,
      filter: "blur(10px)",
      transition: { duration: 0.3, ease: [0.4, 0, 1, 1] as [number,number,number,number] },
    }),
  };

  const textVariants = {
    enter: (d: number) => ({ x: d > 0 ? 50 : -50, opacity: 0 }),
    center: {
      x: 0,
      opacity: 1,
      transition: { duration: 0.42, delay: 0.12, ease: [0.32, 0.72, 0, 1] as [number,number,number,number] },
    },
    exit: (d: number) => ({
      x: d > 0 ? -50 : 50,
      opacity: 0,
      transition: { duration: 0.22 },
    }),
  };

  return (
    <section ref={sectionRef} className="relative bg-black py-20 px-4 overflow-hidden scroll-mt-6" id="player">
      {/* Full-section blurred cover background */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`bg-${catIdx}-${trackIdx}`}
          className="absolute inset-0 z-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
        >
          {track.cover ? (
            <Image
              src={track.cover}
              alt=""
              fill
              className="object-cover"
              style={{ filter: "blur(18px)", transform: "scale(1.08)", opacity: 0.45 }}
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: track.gradient,
                filter: "blur(40px)",
                transform: "scale(1.2)",
                opacity: 0.25,
              }}
            />
          )}
          {/* Blend with black top and bottom */}
          <div className="absolute inset-0 bg-gradient-to-b from-black via-transparent to-black" />
        </motion.div>
      </AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="relative z-10 mx-auto max-w-2xl"
      >
        {/* Category switcher */}
        <div className="flex justify-center mb-10">
          <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-full p-1">
            {CATEGORIES.map((cat, i) => (
              <button
                key={cat.id}
                onClick={() => switchCategory(i)}
                className="relative px-6 py-2 rounded-full text-sm font-bold tracking-widest uppercase transition-colors duration-200"
              >
                {catIdx === i && (
                  <motion.span
                    layoutId="cat-pill"
                    className="absolute inset-0 rounded-full bg-white"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span
                  className={`relative z-10 transition-colors duration-200 ${
                    catIdx === i ? "text-black" : "text-white/50 hover:text-white"
                  }`}
                >
                    {t(cat.label)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Card */}
        <div className="relative">
          {/* Ambient glow */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`glow-${catIdx}-${trackIdx}`}
              className="absolute inset-0 rounded-[36px] blur-3xl -z-10"
              style={{ background: track.gradient, opacity: 0.35, transform: "scale(0.9)" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.35 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
            />
          </AnimatePresence>

          <div
            className="relative bg-[#0d0d0d] border border-white/[0.08] rounded-[36px] overflow-hidden"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            {/* Playlist */}
            <div className="border-b border-white/[0.08] px-4 sm:px-6 pt-5 pb-4">
              <div className="px-2 mb-2 flex items-center justify-between">
                <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-white/35">
                  {t("music.playlist")} · {t(category.label)}
                </p>
                <p className="text-[11px] font-semibold text-white/25 tabular-nums">
                  {trackIdx + 1} / {category.tracks.length}
                </p>
              </div>
              <motion.ul
                key={`list-${catIdx}`}
                className="flex flex-col gap-1"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
              >
                {category.tracks.map((tr, i) => {
                  const isCurrent = i === trackIdx;
                  return (
                    <motion.li
                      key={tr.src}
                      variants={{
                        hidden: { opacity: 0, y: 12 },
                        show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
                      }}
                    >
                      <motion.button
                        type="button"
                        onClick={() => selectTrack(i)}
                        whileHover={{ x: 4 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        className={`group relative w-full flex items-center gap-3 rounded-2xl px-2 py-2 text-left overflow-hidden transition-colors ${
                          isCurrent ? "bg-white/[0.08]" : "hover:bg-white/[0.05]"
                        }`}
                      >
                        <span className="w-5 flex justify-center text-xs font-semibold text-white/35 tabular-nums">
                          {isCurrent && playing ? (
                            <EqualizerBars />
                          ) : (
                            <>
                              <span className="group-hover:hidden">{i + 1}</span>
                              <PlayIcon size={14} className="hidden group-hover:block text-white" />
                            </>
                          )}
                        </span>
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                          {tr.cover ? (
                            <Image
                              src={tr.cover}
                              alt=""
                              fill
                              sizes="40px"
                              className="object-cover transition-transform duration-300 group-hover:scale-110"
                            />
                          ) : (
                            <span className="absolute inset-0" style={{ background: tr.gradient }} />
                          )}
                          {isCurrent && (
                            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white">
                              {playing ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block truncate text-sm font-bold ${
                              isCurrent ? "text-white" : "text-white/80"
                            }`}
                          >
                            {tr.title}
                          </span>
                          <span className="block truncate text-[11px] font-semibold tracking-[0.15em] uppercase text-white/35">
                            {tr.artist}
                          </span>
                        </span>
                        <span className="text-xs font-medium text-white/35 tabular-nums">
                          {isCurrent && progress > 0
                            ? `${fmt(progress * duration)} / ${fmt(durations[tr.src] ?? duration)}`
                            : fmt(durations[tr.src] ?? 0)}
                        </span>
                        {/* progress of the current track along the row */}
                        {isCurrent && (
                          <span
                            className="absolute left-0 bottom-0 h-[2px] bg-white/60"
                            style={{ width: `${progress * 100}%` }}
                          />
                        )}
                      </motion.button>
                    </motion.li>
                  );
                })}
              </motion.ul>
            </div>

            {/* Cover */}
            <div
              className="relative px-8 pt-7 pb-2 flex justify-center"
              style={{ perspective: "900px" }}
              onMouseMove={onMouseMove}
              onMouseLeave={onMouseLeave}
            >
              <motion.div
                style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
                className="group relative w-[62%] sm:w-[52%] rounded-2xl overflow-hidden shadow-2xl cursor-pointer"
                animate={playing ? { scale: [1, 1.025, 1] } : { scale: 1 }}
                transition={
                  playing
                    ? { duration: 2.4, repeat: Infinity, ease: "easeInOut" }
                    : { type: "spring", stiffness: 300, damping: 25 }
                }
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={togglePlay}
                role="button"
                aria-label={playing ? "Pause" : "Play"}
              >
                <div style={{ paddingBottom: "100%", position: "relative" }}>
                  {/* Ambient behind cover */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`ambient-${catIdx}-${trackIdx}`}
                      className="absolute inset-[-30%] rounded-full z-0"
                      style={{ background: track.gradient, filter: "blur(40px)", opacity: 0.55 }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.55 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.6 }}
                    />
                  </AnimatePresence>

                  <AnimatePresence initial={false} custom={direction} mode="popLayout">
                    <motion.div
                      key={`cover-${catIdx}-${trackIdx}`}
                      custom={direction}
                      variants={coverVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      className="absolute inset-0 z-10"
                    >
                      {track.cover ? (
                        <Image
                          src={track.cover}
                          alt={track.title}
                          fill
                          className={useTopOfCover ? "object-cover object-top" : "object-cover"}
                        />
                      ) : (
                        <div
                          className="w-full h-full"
                          style={{ background: track.gradient }}
                        />
                      )}
                      {/* Sheen */}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/20" />
                    </motion.div>
                  </AnimatePresence>

                  {/* Hover play/pause overlay */}
                  <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/30 group-hover:opacity-100">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-black shadow-2xl backdrop-blur">
                      {playing ? <PauseIcon size={26} /> : <PlayIcon size={26} style={{ marginLeft: 3 }} />}
                    </span>
                  </div>

                  {/* "Now playing" badge */}
                  <AnimatePresence>
                    {playing && (
                      <motion.span
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-[10px] font-bold tracking-[0.2em] uppercase text-white backdrop-blur"
                      >
                        <EqualizerBars />
                        {t("music.nowPlaying")}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>

            {/* Track info */}
            <div className="text-center px-8 py-4 overflow-hidden">
              <AnimatePresence initial={false} custom={direction} mode="popLayout">
                <motion.div
                  key={`info-${catIdx}-${trackIdx}`}
                  custom={direction}
                  variants={textVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                    {track.title}
                  </h2>
                  <p className="text-white/40 text-xs font-bold mt-1 tracking-[0.2em] uppercase">
                    {track.artist}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Progress */}
            <div className="px-8 pt-2 pb-1">
              <div
                ref={progressBarRef}
                className="relative w-full py-3 -my-3 cursor-pointer group mb-2"
                onClick={seek}
                onMouseMove={onBarHover}
                onMouseLeave={() => setHoverPct(null)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  startSeekDrag(e.clientX);
                }}
                onTouchStart={(e) => {
                  if (!e.touches[0]) return;
                  e.stopPropagation();
                  startSeekDrag(e.touches[0].clientX);
                }}
                onTouchEnd={(e) => e.stopPropagation()}
              >
                {/* Hover time tooltip */}
                {hoverPct !== null && duration > 0 && (
                  <span
                    className="pointer-events-none absolute -top-6 -translate-x-1/2 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-black tabular-nums shadow-lg"
                    style={{ left: `${hoverPct * 100}%` }}
                  >
                    {fmt(hoverPct * duration)}
                  </span>
                )}
                <div className="w-full h-[3px] group-hover:h-[5px] transition-[height] duration-200 bg-white/10 rounded-full relative">
                  {/* hover preview fill */}
                  {hoverPct !== null && (
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-white/20"
                      style={{ width: `${hoverPct * 100}%` }}
                    />
                  )}
                <div
                  className="h-full rounded-full relative"
                  style={{
                    width: `${progress * 100}%`,
                    background: "white",
                    transition: isDraggingSeek ? "none" : "width 0.1s linear",
                  }}
                >
                  <div
                    className={`absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full transition-transform shadow-lg ${
                      isDraggingSeek ? "scale-100" : "scale-0 group-hover:scale-100"
                    }`}
                  />
                </div>
                </div>
              </div>
              <div className="flex justify-between text-[11px] text-white/25 font-medium">
                <span>{fmt(progress * duration)}</span>
                <span>{fmt(duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between px-10 pt-4 pb-6">
              <motion.button
                whileTap={{ scale: 0.86 }}
                onClick={prev}
                className="w-14 h-14 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
                </svg>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.9 }}
                onClick={togglePlay}
                className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-black"
                style={{ boxShadow: "0 0 50px rgba(255,255,255,0.25)" }}
              >
                {playing ? (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                  </svg>
                ) : (
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    style={{ marginLeft: 3 }}
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                )}
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.86 }}
                onClick={next}
                className="w-14 h-14 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 18l8.5-6L6 6v12zm2.5-6 5.5 3.9V8.1L8.5 12zM16 6h2v12h-2z" />
                </svg>
              </motion.button>
            </div>

            {/* Volume */}
            <div className="flex justify-center px-10 pb-6">
              <VolumeControl sliderClassName="w-40" />
            </div>

          </div>
        </div>
      </motion.div>
    </section>
  );
}
