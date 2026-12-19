export function BrandLogo() {
  return (
    <div className="brand-lockup" aria-label="SéROM">
      <div className="brand-mark">
        <img
          src="/icons/serom-icon-512.png"
          alt=""
          width={38}
          height={38}
          decoding="async"
        />
      </div>
      <span className="brand-wordmark">
        <span>Sé</span>
        <span className="brand-wordmark-rom">ROM</span>
      </span>
    </div>
  );
}
