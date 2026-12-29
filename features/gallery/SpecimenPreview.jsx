import React from 'react';
import { useFontFamily } from '../../shared/useFontFamily.js';

const surfaces = {
  paper: { background: '#f5f0e5', color: '#20211f', accent: '#a44a2b' },
  ink: { background: '#242522', color: '#faf4e9', accent: '#d8a34d' },
  ochre: { background: '#d8ad58', color: '#282419', accent: '#713d2c' },
  accent: { background: '#d9e3d8', color: '#24352c', accent: '#a44a2b' },
};

function engineStyle(direction, palette, script) {
  const base = { display: 'inline-block', maxWidth: '100%', transformOrigin: 'center', transition: 'transform 180ms ease' };
  switch (direction) {
    case 'angled': return { ...base, transform: 'rotate(-7deg) skewX(-4deg)' };
    case 'radial': return { ...base, ...(script === 'ar' ? {} : { letterSpacing: '.08em' }), textShadow: '0 0 1px currentColor' };
    case 'vertical': return { ...base, writingMode: 'vertical-rl', textOrientation: 'mixed', maxHeight: '80%' };
    case 'mirrored': return { ...base, transform: 'scaleX(-1)' };
    case 'cut-up': return { ...base, transform: 'skewY(-5deg)', textShadow: '2px 3px 0 rgba(164,74,43,.34)' };
    case 'negative': return { ...base, color: 'transparent', background: `linear-gradient(135deg,${palette.accent} 0 46%,transparent 46% 54%,${palette.accent} 54%)`, backgroundClip: 'text', WebkitBackgroundClip: 'text' };
    default: return base;
  }
}

export default function SpecimenPreview({ entry, size = 'card' }) {
  const family = useFontFamily(entry.fontId, entry.weight);
  const palette = surfaces[entry.surface] || surfaces.paper;
  const isDetail = size === 'detail';
  const text = entry.sampleText;
  return (
    <figure className={`specimen-preview specimen-preview-${size} specimen-surface-${entry.surface}`} style={{ background: palette.background, color: palette.color, position: 'relative', overflow: 'hidden', display: 'grid', placeItems: 'center', minHeight: isDetail ? 260 : 160, margin: 0, padding: isDetail ? '3rem 2rem' : '2rem 1.25rem', borderRadius: 4 }}>
      <span className="specimen-preview-badge" style={{ position: 'absolute', top: 12, left: 12, zIndex: 2, padding: '5px 8px', border: '1px solid currentColor', borderRadius: 2, font: '600 10px/1.2 system-ui,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', background: palette.background }}>Specimen preview</span>
      <span aria-hidden="true" style={{ position: 'absolute', inset: '18% 8%', borderTop: `1px solid ${palette.accent}55`, borderBottom: `1px solid ${palette.accent}55`, transform: entry.direction === 'angled' ? 'rotate(-7deg)' : 'none' }} />
      <span dir={entry.script === 'ar' ? 'rtl' : 'ltr'} lang={entry.script === 'ar' ? 'ar' : 'en'} style={{ ...engineStyle(entry.direction, palette, entry.script), position: 'relative', zIndex: 1, fontFamily: family ? `"${family}", sans-serif` : 'sans-serif', fontSize: `clamp(${isDetail ? 30 : 21}px, ${isDetail ? 6 : 4.1}vw, ${isDetail ? 68 : 40}px)`, fontWeight: entry.weight, lineHeight: 1.25, textAlign: 'center', unicodeBidi: 'plaintext', direction: entry.script === 'ar' ? 'rtl' : 'ltr', overflowWrap: 'anywhere' }}>
        {text}
      </span>
      <figcaption className="sr-only">Generated specimen preview for {entry.title}, set in {entry.fontId} using the {entry.direction} direction engine.</figcaption>
    </figure>
  );
}
