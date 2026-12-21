/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

export function GooglePlayGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="landing-playstore-glyph"
    >
      <path
        d="M3.609 1.814L13.792 12 3.61 22.186a1.57 1.57 0 0 1-.61-1.244V3.058c0-.496.23-.94.609-1.244z"
        fill="#00D2FF"
      />
      <path
        d="M17.207 8.585L13.792 12l3.415 3.415 3.854-2.186c.752-.427.752-1.509 0-1.936l-3.854-2.708z"
        fill="#FFCE00"
      />
      <path
        d="M3.61 22.186L13.792 12l3.415 3.415-11.98 6.803a1.56 1.56 0 0 1-1.617-.032z"
        fill="#FF3A44"
      />
      <path
        d="M17.207 8.585L5.227 1.782a1.56 1.56 0 0 0-1.618.032L13.792 12l3.415-3.415z"
        fill="#00E676"
      />
    </svg>
  );
}
