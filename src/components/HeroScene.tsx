import { BRAND } from "@/config/norsConfig";

export default function HeroScene() {
  if (BRAND.HERO_BANNER_URL) {
    return (
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${BRAND.HERO_BANNER_URL})` }}
        aria-hidden
      >
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/85 to-navy-900/30" />
      </div>
    );
  }
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-[linear-gradient(115deg,#060d1f_0%,#0b1d3a_46%,#12305c_100%)]" />
      <div className="absolute -right-24 top-[-14rem] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.30),rgba(245,158,11,0.10)_45%,transparent_72%)]" />
      <div className="absolute right-24 top-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.72),rgba(251,191,36,0.18)_48%,transparent_72%)]" />
      <div className="absolute right-[13rem] top-24 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(253,230,176,0.85),transparent_70%)]" />

      <svg className="absolute inset-x-0 bottom-0 h-[62%] w-full" viewBox="0 0 1440 420" preserveAspectRatio="none">
        <defs>
          <linearGradient id="wheatFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a5a12" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#3c2a0a" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="wheatNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d97706" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#5b3a07" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="railGlow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0" />
            <stop offset="50%" stopColor="#FBBF24" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 300 C 160 250 280 320 430 280 C 600 235 700 300 860 275 C 1030 248 1150 310 1290 280 C 1360 265 1400 280 1440 272 L1440 420 L0 420 Z" fill="url(#wheatFar)" />
        {Array.from({ length: 46 }).map((_, i) => {
          const x = i * 32 + 8;
          const h = 70 + ((i * 37) % 60);
          return (
            <g key={i} stroke="#FBBF24" strokeWidth="1.4" opacity={0.28 + ((i * 13) % 30) / 100}>
              <path d={`M${x} 330 q 3 -${h} 0 -${h - 6}`} fill="none" />
              <path d={`M${x - 5} ${330 - h + 16} q 5 -8 10 0`} fill="none" />
              <path d={`M${x - 4} ${330 - h + 30} q 4 -7 8 0`} fill="none" />
            </g>
          );
        })}
        <path d="M0 372 C 200 344 340 392 520 366 C 700 340 820 388 1010 362 C 1180 340 1320 386 1440 358 L1440 420 L0 420 Z" fill="url(#wheatNear)" />
        <path d="M0 404 H1440" stroke="#1f2937" strokeWidth="10" />
        <path d="M0 396 H1440" stroke="url(#railGlow)" strokeWidth="2.5" />
        <path d="M0 412 H1440" stroke="url(#railGlow)" strokeWidth="2.5" />
        {[120, 300, 480, 660, 840, 1020, 1200, 1380].map((x) => (
          <g key={x} stroke="#FBBF24" strokeWidth="2" opacity="0.5">
            <path d={`M${x} 236 v 160`} />
            <path d={`M${x - 40} 236 h 80`} />
            <path d={`M${x - 24} 252 l 24 24 l 24 -24`} fill="none" />
          </g>
        ))}
        <g className="animate-rail-slide">
          <rect x="950" y="330" width="190" height="52" rx="10" fill="#0f172a" stroke="#FBBF24" strokeWidth="1.4" />
          <rect x="962" y="340" width="26" height="18" rx="3" fill="#FDE68A" opacity="0.9" />
          <rect x="996" y="340" width="26" height="18" rx="3" fill="#FDE68A" opacity="0.75" />
          <rect x="1030" y="340" width="26" height="18" rx="3" fill="#FDE68A" opacity="0.6" />
          <rect x="1064" y="340" width="26" height="18" rx="3" fill="#FDE68A" opacity="0.5" />
          <circle cx="982" cy="386" r="7" fill="#0b1d3a" stroke="#FBBF24" strokeWidth="2" />
          <circle cx="1042" cy="386" r="7" fill="#0b1d3a" stroke="#FBBF24" strokeWidth="2" />
          <circle cx="1102" cy="386" r="7" fill="#0b1d3a" stroke="#FBBF24" strokeWidth="2" />
          <path d="M1140 330 l 30 -18 h 40 l -10 18 Z" fill="#0b1d3a" stroke="#FBBF24" strokeWidth="1.2" />
        </g>
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(6,13,31,0.55)_100%)]" />
    </div>
  );
}
