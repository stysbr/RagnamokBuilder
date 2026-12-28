export function RagnamoxLogo({ size = 22 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label="Ragnamox Builder"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#0A0C0E" stroke="#2B313C" strokeWidth="2.5" />
      <path
        d="M16 45V19h13.2c5.9 0 9.6 3.1 9.6 8.3 0 4.1-2.2 6.8-5.9 7.8L40 45h-6.8l-6.1-10.2h-4.7V45H16zm6.4-15.4h6.3c2.7 0 4.3-1.2 4.3-3.4 0-2.1-1.6-3.3-4.3-3.3h-6.3v6.7z"
        fill="#F4F4F5"
      />
      <rect x="41.5" y="39.2" width="9.5" height="5.8" rx="1.6" fill="#39FF66" />
    </svg>
  );
}
