"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { usePlayer } from "@/components/PlayerProvider";
import {
  HeadphonesIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  VolumeControl,
  VolumeIcon,
} from "@/components/PlayerIcons";

const iconBtn =
  "h-9 w-9 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors";

/** Compact player controls for the navbar. `variant="mobile"` shows the volume slider inline. */
export default function NavPlayerControls({
  variant = "desktop",
  onNavigate,
}: {
  variant?: "desktop" | "mobile";
  /** Called after "go to player" is pressed (e.g. to close the mobile menu). */
  onNavigate?: () => void;
}) {
  const { playing, togglePlay, next, prev, muted, volume, toggleMute, track } = usePlayer();
  const router = useRouter();
  const [volOpen, setVolOpen] = useState(false);
  const level = muted ? 0 : volume;

  const goToPlayer = () => {
    onNavigate?.();
    const section = document.getElementById("player");
    if (section) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", "#player");
    } else {
      // player lives on the home page
      router.push("/#player");
    }
  };

  const transport = (
    <>
      <motion.button
        whileTap={{ scale: 0.85 }}
        type="button"
        onClick={goToPlayer}
        aria-label="Go to player"
        title="Go to player"
        className={iconBtn}
      >
        <HeadphonesIcon size={18} />
      </motion.button>
      <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={prev} aria-label="Previous" title="Previous" className={iconBtn}>
        <PrevIcon size={18} />
      </motion.button>
      <motion.button
        whileTap={{ scale: 0.85 }}
        type="button"
        onClick={togglePlay}
        aria-label={playing ? "Pause" : "Play"}
        title={`${playing ? "Pause" : "Play"} — ${track.title}`}
        className="h-9 w-9 rounded-full flex items-center justify-center bg-white text-black hover:scale-105 transition-transform"
      >
        {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} style={{ marginLeft: 2 }} />}
      </motion.button>
      <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={next} aria-label="Next" title="Next" className={iconBtn}>
        <NextIcon size={18} />
      </motion.button>
    </>
  );

  if (variant === "mobile") {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-xs font-bold tracking-[0.2em] uppercase text-white/40">{track.title}</p>
        <div className="flex items-center gap-3">{transport}</div>
        <VolumeControl sliderClassName="w-36" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0.5">
      {transport}
      <div
        className="relative"
        onMouseEnter={() => setVolOpen(true)}
        onMouseLeave={() => setVolOpen(false)}
        onFocus={() => setVolOpen(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setVolOpen(false);
        }}
      >
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Unmute" : "Mute"}
          title={muted ? "Unmute" : "Mute"}
          className={iconBtn}
        >
          <VolumeIcon size={18} level={level} />
        </button>
        <AnimatePresence>
          {volOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="absolute left-1/2 top-full -translate-x-1/2 pt-3"
            >
              <div className="rounded-full border border-white/15 bg-black/85 backdrop-blur-xl px-4 py-3 shadow-[0_12px_34px_rgba(0,0,0,0.45)]">
                <VolumeControl sliderClassName="w-28" showIcon={false} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
