/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import { useEffect, useId, useState } from 'react';

interface SplashIntroOverlayProps {
  /** Devient true dès que la ludothèque locale est chargée en arrière-plan */
  ready: boolean;
  onFinished: () => void;
}

/**
 * Écran d'ouverture animé 100 % vectoriel SVG (zéro bitmap flou) :
 * - Apparition élastique du badge SéROM (format 75 % ultra net)
 * - Montée + ondulation du sérum cyan/lime et bulles pétillantes dans la fiole
 * - Anneau d'énergie discret + révélation du mot-symbole SéROM
 * - Fondu fluide dès que l'animation (~950 ms) ET la collection locale sont prêtes
 */
export function SplashIntroOverlay({
  ready,
  onFinished,
}: SplashIntroOverlayProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `splash-liq-${uid}`;
  const clipId = `splash-clip-${uid}`;
  const [minElapsed, setMinElapsed] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const minDuration = prefersReduced ? 120 : 960;
    const timer = window.setTimeout(() => setMinElapsed(true), minDuration);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready || !minElapsed || exiting) return;
    setExiting(true);
    const doneTimer = window.setTimeout(() => onFinished(), 260);
    return () => window.clearTimeout(doneTimer);
  }, [ready, minElapsed, exiting, onFinished]);

  return (
    <div
      className={`serom-splash-intro ${exiting ? 'is-exiting' : ''}`}
      role="presentation"
      onClick={() => {
        if (ready && !exiting) {
          setExiting(true);
          window.setTimeout(() => onFinished(), 180);
        }
      }}
    >
      <div className="serom-splash-glow" aria-hidden="true" />

      <div className="serom-splash-stage">
        <div className="serom-splash-emblem-wrap">
          <span className="serom-splash-ring" aria-hidden="true" />
          <div className="serom-splash-badge">
            {/* viewBox resserré sur la cartouche/fiole pour un remplissage net à 75 % */}
            <svg
              viewBox="12 14 104 104"
              width={116}
              height={116}
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id={gradId}
                  x1="64"
                  y1="60"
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

              {/* Fond crème Labo 89 */}
              <rect x="12" y="14" width="104" height="104" fill="#e9e5da" />

              {/* Corps de cartouche Obsidienne */}
              <path
                d="M34 35h53a4 4 0 0 1 4 4v2h3a3.5 3.5 0 0 1 3.5 3.5v56a4.5 4.5 0 0 1-4.5 4.5H35a4.5 4.5 0 0 1-4.5-4.5v-61A4.5 4.5 0 0 1 34 35Z"
                fill="#171e29"
              />

              {/* Stries latérales */}
              <rect
                x="30.5"
                y="45"
                width="8.5"
                height="3.2"
                rx="1.6"
                fill="#e9e5da"
              />
              <rect
                x="30.5"
                y="51"
                width="8.5"
                height="3.2"
                rx="1.6"
                fill="#e9e5da"
              />
              <rect
                x="89"
                y="45"
                width="8.5"
                height="3.2"
                rx="1.6"
                fill="#e9e5da"
              />
              <rect
                x="89"
                y="51"
                width="8.5"
                height="3.2"
                rx="1.6"
                fill="#e9e5da"
              />

              {/* Fiole Erlenmeyer */}
              <path
                d="M54.5 33h19v17l16.3 37.4c2.8 6.5-2 13.6-9 13.6H47.2c-7 0-11.8-7.1-9-13.6L54.5 50V33Z"
                fill="#171e29"
                stroke="#e9e5da"
                strokeWidth="5"
                strokeLinejoin="round"
              />

              {/* Goulot supérieur */}
              <rect
                x="51.5"
                y="27.5"
                width="25"
                height="6.2"
                rx="3.1"
                fill="#171e29"
              />
              <rect x="56.5" y="33" width="15" height="4.5" fill="#171e29" />

              {/* Intérieur animé : montée du sérum + vague fluide + bulles */}
              <g clipPath={`url(#${clipId})`}>
                <circle
                  className="serom-splash-bubble b1"
                  cx="61"
                  cy="68"
                  r="3.2"
                  fill="#b81d52"
                />
                <circle
                  className="serom-splash-bubble b2"
                  cx="70"
                  cy="71"
                  r="4.2"
                  fill="#b81d52"
                />
                <circle
                  className="serom-splash-bubble b3"
                  cx="65"
                  cy="74"
                  r="2.4"
                  fill="#5ef7dc"
                />

                <g className="serom-splash-liquid-rise">
                  <g className="serom-loader-wave">
                    <path
                      d="M0 67 Q16 61 32 67 T64 67 T96 67 T128 67 T160 67 T192 67 V104 H0 Z"
                      fill={`url(#${gradId})`}
                    />
                    <path
                      d="M0 67 Q16 61 32 67 T64 67 T96 67 T128 67 T160 67 T192 67"
                      stroke="#86fae3"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      opacity="0.78"
                    />
                  </g>
                </g>
              </g>

              {/* Croix directionnelle (D-Pad) */}
              <path
                d="M61 75.5h6a1.2 1.2 0 0 1 1.2 1.2v4.3h4.3a1.2 1.2 0 0 1 1.2 1.2v6a1.2 1.2 0 0 1-1.2 1.2h-4.3v4.3a1.2 1.2 0 0 1-1.2 1.2h-6a1.2 1.2 0 0 1-1.2-1.2v-4.3h-4.3a1.2 1.2 0 0 1-1.2-1.2v-6a1.2 1.2 0 0 1 1.2-1.2h4.3v-4.3a1.2 1.2 0 0 1 1.2-1.2Z"
                fill="#171e29"
              />
            </svg>
          </div>
        </div>

        <div className="serom-splash-wordmark" aria-label="SéROM">
          <span className="serom-splash-word-se">Sé</span>
          <span className="serom-splash-word-rom">ROM</span>
        </div>
      </div>
    </div>
  );
}
