// Ambient background: a light-blue aurora (three drifting glow fields plus a
// wide sweeping band) and glowing specks floating upward. Pure CSS transforms
// and opacity, fixed positions (SSR-safe), off the main thread, and disabled
// under prefers-reduced-motion.

const SPECKS: {
  left: number; // vw
  size: number; // px
  delay: number; // s
  duration: number; // s
  tint: string;
}[] = [
  { left: 4, size: 5, delay: 0, duration: 12, tint: "rgba(125, 184, 255, 0.4)" },
  { left: 11, size: 4, delay: 4, duration: 16, tint: "rgba(255, 255, 255, 0.3)" },
  { left: 19, size: 5, delay: 8, duration: 13, tint: "rgba(94, 162, 255, 0.38)" },
  { left: 27, size: 4, delay: 2, duration: 17, tint: "rgba(125, 184, 255, 0.33)" },
  { left: 36, size: 5, delay: 10, duration: 14, tint: "rgba(255, 255, 255, 0.27)" },
  { left: 44, size: 4, delay: 6, duration: 11, tint: "rgba(147, 197, 253, 0.38)" },
  { left: 52, size: 5, delay: 12, duration: 15, tint: "rgba(94, 162, 255, 0.36)" },
  { left: 60, size: 4, delay: 1, duration: 12, tint: "rgba(255, 255, 255, 0.3)" },
  { left: 68, size: 5, delay: 9, duration: 16, tint: "rgba(125, 184, 255, 0.38)" },
  { left: 76, size: 4, delay: 5, duration: 13, tint: "rgba(147, 197, 253, 0.33)" },
  { left: 84, size: 5, delay: 11, duration: 12, tint: "rgba(94, 162, 255, 0.38)" },
  { left: 90, size: 4, delay: 3, duration: 15, tint: "rgba(255, 255, 255, 0.27)" },
  { left: 95, size: 5, delay: 7, duration: 13, tint: "rgba(125, 184, 255, 0.36)" },
  { left: 31, size: 3.5, delay: 13, duration: 18, tint: "rgba(255, 255, 255, 0.25)" },
];

export default function Ambient() {
  return (
    <div aria-hidden className="ambient">
      <div className="aurora" />
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="orb orb-c" />
      {SPECKS.map((s, i) => (
        <span
          key={i}
          className="speck"
          style={{
            left: `${s.left}vw`,
            width: s.size,
            height: s.size,
            background: s.tint,
            boxShadow: `0 0 ${s.size * 2.5}px ${s.tint}`,
            animationDelay: `${s.delay * -1}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
