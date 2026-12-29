/**
 * Crisp 3x5 Pixel Number Renderer (Phase 5 — inspired by pixel-agents pixelFont.ts)
 */
import React from 'react';

const GLYPHS: Record<string, string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '###', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '..#', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  ':': ['...', '.#.', '...', '.#.', '...'],
  '.': ['...', '...', '...', '...', '.#.'],
  ',': ['...', '...', '...', '.#.', '#..'],
  '%': ['#.#', '..#', '.#.', '#..', '#.#'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  '-': ['...', '...', '###', '...', '...'],
  '₺': ['.#.', '###', '.#.', '###', '.##'],
  '$': ['.#.', '###', '#..', '###', '.#.'],
  ' ': ['..', '..', '..', '..', '..'],
};

interface PixelTextProps {
  text: string;
  pixelSize?: number;
  color?: string;
  className?: string;
}

export const PixelText: React.FC<PixelTextProps> = ({
  text,
  pixelSize = 2,
  color = 'currentColor',
  className = '',
}) => {
  const chars = text.split('');
  const rects: Array<{ x: number; y: number }> = [];
  let cursorX = 0;

  for (const ch of chars) {
    const glyph = GLYPHS[ch];
    if (!glyph) {
      cursorX += 2;
      continue;
    }
    const width = glyph[0].length;
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < width; c++) {
        if (glyph[r][c] === '#') {
          rects.push({ x: cursorX + c, y: r });
        }
      }
    }
    cursorX += width + 1;
  }

  const totalW = Math.max(1, cursorX - 1) * pixelSize;
  const totalH = 5 * pixelSize;

  return (
    <svg
      width={totalW}
      height={totalH}
      viewBox={`0 0 ${totalW} ${totalH}`}
      className={`inline-block align-middle ${className}`}
      shapeRendering="crispEdges"
      aria-label={text}
    >
      {rects.map((pt, i) => (
        <rect
          key={i}
          x={pt.x * pixelSize}
          y={pt.y * pixelSize}
          width={pixelSize}
          height={pixelSize}
          fill={color}
        />
      ))}
    </svg>
  );
};
