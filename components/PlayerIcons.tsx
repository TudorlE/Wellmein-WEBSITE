"use client";

import { usePlayer } from "@/components/PlayerProvider";

type IconProps = { size?: number; className?: string; style?: React.CSSProperties };

export function PlayIcon({ size = 24, className, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} style={style}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

export function PauseIcon({ size = 24, className, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} style={style}>
      <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
    </svg>
  );
}

export function PrevIcon({ size = 24, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
    </svg>
  );
}

export function NextIcon({ size = 24, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M6 18l8.5-6L6 6v12zM16 6h2v12h-2z" />
    </svg>
  );
}

export function HeadphonesIcon({ size = 24, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      {/* headphones */}
      <path d="M12 3a9 9 0 0 0-9 9v7a2 2 0 0 0 2 2h3v-8H5v-1a7 7 0 0 1 14 0v1h-3v8h3a2 2 0 0 0 2-2v-7a9 9 0 0 0-9-9z" />
    </svg>
  );
}

export function VolumeIcon({
  size = 24,
  className,
  level,
}: IconProps & { level: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M3 9v6h4l5 5V4L7 9H3z" />
      {level === 0 ? (
        <path d="M16.5 8.5 15 10l2 2-2 2 1.5 1.5 2-2 2 2L22 14l-2-2 2-2-1.5-1.5-2 2-2-2z" />
      ) : (
        <>
          <path d="M16.5 12A4.5 4.5 0 0 0 14 7.97v8.05A4.47 4.47 0 0 0 16.5 12z" />
          {level > 0.5 && (
            <path d="M14 3.23v2.06A7 7 0 0 1 14 18.7v2.06A9 9 0 0 0 14 3.23z" />
          )}
        </>
      )}
    </svg>
  );
}

/** Mute button + range slider bound to the shared player volume. */
export function VolumeControl({
  className = "",
  sliderClassName = "w-28",
  iconSize = 20,
  showIcon = true,
}: {
  className?: string;
  sliderClassName?: string;
  iconSize?: number;
  showIcon?: boolean;
}) {
  const { volume, muted, setVolume, toggleMute } = usePlayer();
  const level = muted ? 0 : volume;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {showIcon && (
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? "Unmute" : "Mute"}
        title={muted ? "Unmute" : "Mute"}
        className="text-white/70 hover:text-white transition-colors"
      >
        <VolumeIcon size={iconSize} level={level} />
      </button>
      )}
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={level}
        onChange={(e) => setVolume(Number(e.target.value))}
        aria-label="Volume"
        className={`volume-slider ${sliderClassName}`}
        style={{ "--vol": `${level * 100}%` } as React.CSSProperties}
      />
    </div>
  );
}
