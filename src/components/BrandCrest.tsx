import { BRAND } from "@/config/norsConfig";

export default function BrandCrest({ size = 44 }: { size?: number }) {
  if (BRAND.LOGO_URL) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={BRAND.LOGO_URL} alt="NORS NRP crest" width={size} height={size} className="rounded-lg object-cover" />;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="NORS NRP railway crest">
      <defs>
        <linearGradient id="crestGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="14" fill="#0B1D3A" stroke="url(#crestGold)" strokeWidth="2" />
      <path d="M32 10c7 6 12 13 12 21 0 8-5 15-12 23-7-8-12-15-12-23 0-8 5-15 12-21Z" fill="none" stroke="url(#crestGold)" strokeWidth="1.6" opacity="0.85" />
      <circle cx="32" cy="31" r="9.5" fill="none" stroke="url(#crestGold)" strokeWidth="2" />
      <circle cx="32" cy="31" r="3.2" fill="url(#crestGold)" />
      {[0, 45, 90, 135].map((a) => (
        <line key={a} x1="32" y1="17.5" x2="32" y2="21.5" stroke="url(#crestGold)" strokeWidth="2" transform={`rotate(${a} 32 31)`} />
      ))}
      <path d="M22 46h20M24 49h16" stroke="url(#crestGold)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M18 54c4-3 8-3 14 0 6-3 10-3 14 0" stroke="#F59E0B" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}
