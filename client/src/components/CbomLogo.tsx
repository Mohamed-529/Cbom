export function CbomLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="cbom-logo-svg"
    >
      <rect x="2" y="2" width="32" height="32" rx="8" fill="#18191b" />
      <path
        d="M18 7L27.5 12.5V23.5L18 29L8.5 23.5V12.5L18 7Z"
        stroke="#eff0f1"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M18 11.5L23.6 14.75V21.25L18 24.5L12.4 21.25V14.75L18 11.5Z"
        stroke="#ff4a1f"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="18" r="2.75" fill="#ff4a1f" />
    </svg>
  );
}
