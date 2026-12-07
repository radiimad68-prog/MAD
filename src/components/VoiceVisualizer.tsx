import React from "react";
import type { VoiceSessionState } from "../hooks/useLiveVoice";

interface VoiceVisualizerProps {
  status: VoiceSessionState;
  inputLevel: number;
  outputLevel: number;
  isMuted: boolean;
}

export const VoiceVisualizer: React.FC<VoiceVisualizerProps> = ({
  status,
  inputLevel,
  outputLevel,
  isMuted,
}) => {
  const activeLevel =
    status === "speaking"
      ? Math.max(0.14, outputLevel)
      : status === "listening" && !isMuted
        ? Math.max(0.06, inputLevel)
        : 0;

  const primaryScale = 1 + activeLevel * 0.24;
  const secondaryScale = 1 + activeLevel * 0.42;
  const ringOpacity =
    status === "idle" || status === "error"
      ? 0.22
      : 0.35 + activeLevel * 0.55;

  return (
    <div className="relative flex h-44 w-44 items-center justify-center select-none">
      {/* Outer harmonic ring */}
      <div
        className="absolute inset-0 rounded-full border border-[#D8B467]/20 transition-transform duration-150 ease-out"
        style={{
          transform: `scale(${secondaryScale})`,
          opacity: status === "idle" ? 0.15 : ringOpacity * 0.65,
        }}
      />

      {/* Mid acoustic ring */}
      <div
        className="absolute inset-4 rounded-full border border-[#D8B467]/35 transition-transform duration-100 ease-out"
        style={{
          transform: `scale(${primaryScale})`,
          opacity: ringOpacity,
        }}
      />

      {/* Minimal SVG precision dial */}
      <svg
        viewBox="0 0 160 160"
        className="h-36 w-36"
        aria-hidden="true"
      >
        <circle
          cx="80"
          cy="80"
          r="66"
          fill="none"
          stroke="#1F1F23"
          strokeWidth="1"
        />
        <circle
          cx="80"
          cy="80"
          r="52"
          fill="none"
          stroke={
            status === "speaking" || status === "listening"
              ? "#D8B467"
              : "#2A2A30"
          }
          strokeWidth="1.25"
          strokeDasharray="3 5"
          className={
            status === "connecting"
              ? "origin-center animate-spin"
              : "transition-colors duration-200"
          }
          style={
            status === "connecting"
              ? { animationDuration: "6s" }
              : undefined
          }
        />

        {/* 12 subtle radial tick marks */}
        {Array.from({ length: 12 }).map((_, idx) => {
          const angle = (idx * 30 * Math.PI) / 180;
          const x1 = 80 + Math.cos(angle) * 58;
          const y1 = 80 + Math.sin(angle) * 58;
          const len = activeLevel > 0.08 ? 4 + activeLevel * 6 : 3;
          const x2 = 80 + Math.cos(angle) * (58 + len);
          const y2 = 80 + Math.sin(angle) * (58 + len);
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={
                status === "speaking"
                  ? "#D8B467"
                  : status === "listening"
                    ? "#A1A1AA"
                    : "#2E2E35"
              }
              strokeWidth="1"
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      {/* Center monogram */}
      <div className="absolute flex flex-col items-center justify-center text-center">
        <span
          className="text-2xl tracking-[0.18em] text-[#F4F4F5]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          MAD
        </span>
      </div>
    </div>
  );
};
