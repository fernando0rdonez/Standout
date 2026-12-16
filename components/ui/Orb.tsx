export function Orb({ size, breathe = false }: { size: number; breathe?: boolean }) {
  // Small orbs take a fainter highlight, so that the colors still read.
  const [alpha, stop] = size < 36 ? [0.45, "42%"] : [0.95, "55%"];

  return (
    <span
      aria-hidden="true"
      className={`relative isolate inline-block flex-none overflow-hidden rounded-full ${breathe ? "animate-breathe" : ""}`}
      style={{
        width: size,
        height: size,
        boxShadow: `0 ${size / 12}px ${size / 4}px ${-size / 10}px rgba(0,0,0,.18)`,
      }}
    >
      <span
        className="absolute -inset-1/4 animate-orb"
        style={{
          backgroundImage: "conic-gradient(#A5B4FC,#F9A8D4,#FCD34D,#86EFAC,#7DD3FC,#A5B4FC)",
          filter: `blur(${size / 10}px)`,
        }}
      />
      <span
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,${alpha}), rgba(255,255,255,0) ${stop})`,
        }}
      />
    </span>
  );
}
