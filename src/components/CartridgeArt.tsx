import type { CSSProperties } from 'react';
import { CONSOLES } from '../data/shells';
import type { ConsoleId } from '../types/serom';

interface CartridgeArtProps {
  title: string;
  consoleId: ConsoleId;
  accentHue: number;
}

/**
 * Visuel de repli sobre à l'effigie de SéROM lorsqu'une ROM
 * n'a pas encore de jaquette personnalisée : logo officiel format 75 %
 * + pastille console (N64, GBA, DS, etc.) par-dessus.
 */
export function CartridgeArt({ consoleId }: CartridgeArtProps) {
  const spec = CONSOLES[consoleId];

  return (
    <div
      className="cartridge-art"
      style={{ '--cart-accent': spec.accentColor } as CSSProperties}
      aria-hidden="true"
    >
      <div className="cartridge-logo-wrap">
        <img
          src="/icons/serom-icon-512.png"
          alt=""
          className="cartridge-logo-mark"
          decoding="async"
        />
      </div>
      <span className="cartridge-console-badge">
        <span
          className="cartridge-console-dot"
          style={{ background: spec.accentColor }}
        />
        <span>{spec.shortName}</span>
      </span>
    </div>
  );
}
