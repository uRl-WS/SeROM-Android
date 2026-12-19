/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import { useId } from 'react';

interface SeromFlaskLoaderProps {
  /** Taille en pixels (largeur = hauteur) */
  size?: number;
  /** Masque la cartouche externe pour les très petits formats (< 32 px) */
  compact?: boolean;
  className?: string;
}

/**
 * Animation officielle du logo 6A SéROM (cartouche Labo 89 + fiole de sérum
 * turquoise-cyan → émeraude → lime qui ondule et pétille) pour tous les chargements.
 */
export function SeromFlaskLoader({
  size = 64,
  compact = false,
  className = '',
}: SeromFlaskLoaderProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `serom-loader-liq-${uid}`;
  const clipId = `serom-loader-clip-${uid}`;

  return (
    <span
      className={`serom-flask-loader ${compact ? 'is-compact' : ''} ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 128 128"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="64"
            y1="62"
            x2="64"
            y2="100"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#1fe6c8" />
            <stop offset="48%" stopColor="#3ded84" />
            <stop offset="100%" stopColor="#bff71e" />
          </linearGradient>
          <clipPath id={clipId}>
            <path d="M56.5 34h15v16l15.8 36.2c2.1 4.9-1.5 10.3-6.8 10.3H47.5c-5.3 0-8.9-5.4-6.8-10.3L56.5 50V34Z" />
          </clipPath>
        </defs>

        {!compact && (
          <>
            {/* Badge carré crème mat Labo 89 */}
            <rect width="128" height="128" rx="28" fill="#e9e5da" />

            {/* Corps de cartouche rétro Obsidienne avec encoche haut-droite */}
            <path
              d="M34 35h53a4 4 0 0 1 4 4v2h3a3.5 3.5 0 0 1 3.5 3.5v56a4.5 4.5 0 0 1-4.5 4.5H35a4.5 4.5 0 0 1-4.5-4.5v-61A4.5 4.5 0 0 1 34 35Z"
              fill="#171e29"
            />

            {/* Stries latérales */}
            <rect x="30.5" y="45" width="8.5" height="3.2" rx="1.6" fill="#e9e5da" />
            <rect x="30.5" y="51" width="8.5" height="3.2" rx="1.6" fill="#e9e5da" />
            <rect x="89" y="45" width="8.5" height="3.2" rx="1.6" fill="#e9e5da" />
            <rect x="89" y="51" width="8.5" height="3.2" rx="1.6" fill="#e9e5da" />
          </>
        )}

        {/* Contour de la fiole Erlenmeyer */}
        <path
          d="M54.5 33h19v17l16.3 37.4c2.8 6.5-2 13.6-9 13.6H47.2c-7 0-11.8-7.1-9-13.6L54.5 50V33Z"
          fill="#171e29"
          stroke="#e9e5da"
          strokeWidth={compact ? 6.5 : 5}
          strokeLinejoin="round"
        />

        {/* Goulot supérieur */}
        <rect x="51.5" y="27.5" width="25" height="6.2" rx="3.1" fill="#171e29" />
        <rect x="56.5" y="33" width="15" height="4.5" fill="#171e29" />

        {/* Intérieur animé de la fiole : vague du sérum + bulles qui montent */}
        <g clipPath={`url(#${clipId})`}>
          {/* Bulles bordeaux 1989 & cyan qui remontent dans le col */}
          <circle
            className="serom-loader-bubble b1"
            cx="61"
            cy="68"
            r="3.2"
            fill="#b81d52"
          />
          <circle
            className="serom-loader-bubble b2"
            cx="70"
            cy="72"
            r="4.2"
            fill="#b81d52"
          />
          <circle
            className="serom-loader-bubble b3"
            cx="65"
            cy="74"
            r="2.4"
            fill="#5ef7dc"
          />

          {/* Liquide dégradé animé en vague continue */}
          <g className="serom-loader-wave">
            <path
              d="M0 68 Q16 62 32 68 T64 68 T96 68 T128 68 T160 68 T192 68 V104 H0 Z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M0 68 Q16 62 32 68 T64 68 T96 68 T128 68 T160 68 T192 68"
              stroke="#86fae3"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.72"
            />
          </g>
        </g>

        {/* Croix directionnelle (D-Pad) au cœur du sérum */}
        <path
          d="M61 75.5h6a1.2 1.2 0 0 1 1.2 1.2v4.3h4.3a1.2 1.2 0 0 1 1.2 1.2v6a1.2 1.2 0 0 1-1.2 1.2h-4.3v4.3a1.2 1.2 0 0 1-1.2 1.2h-6a1.2 1.2 0 0 1-1.2-1.2v-4.3h-4.3a1.2 1.2 0 0 1-1.2-1.2v-6a1.2 1.2 0 0 1 1.2-1.2h4.3v-4.3a1.2 1.2 0 0 1 1.2-1.2Z"
          fill="#171e29"
        />
      </svg>
    </span>
  );
}
