interface LogoMarkProps {
  size?: number;
  className?: string;
}

// THANGKA ART のロゴマーク。
// オリジナルの幾何学的な八弁の蓮華モチーフ（特定の実在するタンカ図像や
// 曼荼羅を模したものではなく、装飾的なシンボルとして新規に作成したもの）。
export function LogoMark({ size = 32, className }: LogoMarkProps) {
  const petalAngles = Array.from({ length: 8 }, (_, i) => i * 45);

  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="THANGKA ART ロゴマーク"
    >
      <circle cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.35" />
      <g stroke="currentColor" strokeWidth="1" fill="none" opacity="0.9">
        {petalAngles.map((angle) => (
          <path
            key={angle}
            d="M24 24 C 21.5 16, 21.5 9, 24 6 C 26.5 9, 26.5 16, 24 24 Z"
            transform={`rotate(${angle} 24 24)`}
          />
        ))}
      </g>
      <circle cx="24" cy="24" r="3.2" fill="currentColor" />
      <circle cx="24" cy="24" r="6" fill="none" stroke="currentColor" strokeWidth="0.75" opacity="0.6" />
    </svg>
  );
}
