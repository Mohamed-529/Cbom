export function CbomLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="cbom-logo-svg"
    >
      {/* Outer precision split-C blade */}
      <path
        d="M31.8 11.4A15.5 15.5 0 1 0 31.8 28.6"
        stroke="#18191b"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      {/* Inner counter-arc */}
      <path
        d="M27.2 14.8A9.4 9.4 0 1 0 27.2 25.2"
        stroke="#ff4a1f"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Signal core + directional beam */}
      <circle cx="20.5" cy="20" r="3.2" fill="#18191b" />
      <circle cx="32.5" cy="20" r="2.6" fill="#ff4a1f" />
    </svg>
  );
}
