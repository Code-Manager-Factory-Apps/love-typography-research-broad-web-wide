import { isArabicText, type DirectionId } from '../../shared/directions';
import { fonts, loadFont } from '../../shared/fonts';
import type { Design } from '../../shared/storage';

const SHEET_WIDTH = 800;
const SHEET_HEIGHT = 500;
const INSET = 40;
const CONTENT_WIDTH = SHEET_WIDTH - INSET * 2;
const CONTENT_HEIGHT = SHEET_HEIGHT - INSET * 2;

const PAPER = '#f6f5ef';
const INK = '#151513';
const ACCENT = '#ff5325';
const RULE = '#c9c8c0';

type MeasuredLine = {
  text: string;
  width: number;
  x: number;
  y: number;
};

type SheetLayout = {
  lines: MeasuredLine[];
  ascent: number;
  descent: number;
  xHeight: number;
  overflow: boolean;
};

const paintTokens = new WeakMap<HTMLCanvasElement, number>();

function resolveDirection(d: Design): DirectionId {
  return d.direction ?? 'horizontal';
}

function isRtlDesign(d: Design): boolean {
  if (d.script === 'ar') return true;
  if (isArabicText(d.text)) return true;
  const entry = fonts.find((f) => f.id === d.font);
  return entry?.script === 'ar';
}

function validateDesignBounds(d: Design): void {
  if (typeof d.text !== 'string' || d.text.length > 10_000) {
    throw new RangeError('Design text must be 10,000 characters or fewer.');
  }
  if (!Number.isFinite(d.size) || d.size < 12 || d.size > 180) {
    throw new RangeError('Type size must be between 12 and 180 px.');
  }
  if (!Number.isFinite(d.tracking) || d.tracking < -4 || d.tracking > 24) {
    throw new RangeError('Tracking must be between -4 and 24 px.');
  }
  if (!Number.isFinite(d.leading) || d.leading < 0.8 || d.leading > 2) {
    throw new RangeError('Leading must be between 0.8 and 2.');
  }
  if (!Number.isFinite(d.weight) || d.weight < 100 || d.weight > 900) {
    throw new RangeError('Font weight must be between 100 and 900.');
  }
}

function getResolvedWeight(fontId: string, requestedWeight: number): number {
  const entry = fonts.find((f) => f.id === fontId);
  if (!entry || entry.weights.length === 0) return requestedWeight;
  if (entry.weights.includes(requestedWeight)) return requestedWeight;
  let best = entry.weights[0];
  let bestDiff = Math.abs(best - requestedWeight);
  for (const w of entry.weights) {
    const diff = Math.abs(w - requestedWeight);
    if (diff < bestDiff) {
      best = w;
      bestDiff = diff;
    }
  }
  return best;
}

function applyCasing(text: string, casing: Design['casing'], rtl: boolean): string {
  if (rtl) return text;
  if (casing === 'uppercase') return text.toUpperCase();
  if (casing === 'lowercase') return text.toLowerCase();
  return text;
}

function measureTrackedWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  tracking: number,
  rtl: boolean,
): number {
  if (!text) return 0;
  if (rtl || tracking === 0) {
    return ctx.measureText(text).width;
  }
  const chars = Array.from(text);
  return ctx.measureText(text).width + Math.max(0, chars.length - 1) * tracking;
}

function breakLongWord(
  ctx: CanvasRenderingContext2D,
  word: string,
  tracking: number,
  maxWidth: number,
  rtl: boolean,
): string[] {
  if (rtl) {
    // Never split Arabic words per-character as that breaks contextual shaping.
    return [word];
  }
  const chars = Array.from(word);
  const parts: string[] = [];
  let current = '';

  for (const ch of chars) {
    const candidate = current + ch;
    if (current.length > 0 && measureTrackedWidth(ctx, candidate, tracking, false) > maxWidth) {
      parts.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }

  if (current) {
    parts.push(current);
  }
  return parts;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  tracking: number,
  maxWidth: number,
  rtl: boolean,
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }

    const words = para.split(' ');
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureTrackedWidth(ctx, candidate, tracking, rtl) <= maxWidth) {
        current = candidate;
        continue;
      }

      if (current) {
        lines.push(current);
        current = '';
      }

      if (measureTrackedWidth(ctx, word, tracking, rtl) <= maxWidth) {
        current = word;
      } else {
        const broken = breakLongWord(ctx, word, tracking, maxWidth, rtl);
        for (let i = 0; i < broken.length - 1; i += 1) {
          lines.push(broken[i]);
        }
        current = broken[broken.length - 1] ?? '';
      }
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines;
}

function measureMetrics(ctx: CanvasRenderingContext2D, size: number) {
  const sampleMetrics = ctx.measureText('Hg');
  const xMetrics = ctx.measureText('x');
  const ascent = sampleMetrics.actualBoundingBoxAscent > 0
    ? sampleMetrics.actualBoundingBoxAscent
    : size * 0.72;
  const descent = sampleMetrics.actualBoundingBoxDescent > 0
    ? sampleMetrics.actualBoundingBoxDescent
    : size * 0.22;
  const xHeight = xMetrics.actualBoundingBoxAscent > 0
    ? xMetrics.actualBoundingBoxAscent
    : size * 0.52;
  return { ascent, descent, xHeight };
}

function layoutSheet(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  rtl: boolean,
  maxWidth = CONTENT_WIDTH,
  maxHeight = CONTENT_HEIGHT,
  insetX = INSET,
  insetY = INSET,
): SheetLayout {
  ctx.font = `${resolvedWeight} ${d.size}px "${family}"`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.direction = rtl ? 'rtl' : 'ltr';

  const transformed = applyCasing(d.text, d.casing, rtl);
  const rawLines = wrapLines(ctx, transformed, d.tracking, maxWidth, rtl);
  const { ascent, descent, xHeight } = measureMetrics(ctx, d.size);

  const lineHeight = d.size * d.leading;
  const firstBaselineY = insetY + ascent;

  const lines: MeasuredLine[] = rawLines.map((lineText, index) => {
    const width = measureTrackedWidth(ctx, lineText, d.tracking, rtl);
    let x = insetX;
    if (d.align === 'center') {
      x = insetX + (maxWidth - width) / 2;
    } else if (d.align === 'right') {
      x = insetX + maxWidth - width;
    }
    const y = firstBaselineY + index * lineHeight;
    return { text: lineText, width, x, y };
  });

  const lastLine = lines[lines.length - 1];
  const verticalOverflow = Boolean(lastLine && lastLine.y + descent > insetY + maxHeight + 0.5);
  const horizontalOverflow = lines.some((line) => line.width > maxWidth + 0.5);

  return {
    lines,
    ascent,
    descent,
    xHeight,
    overflow: verticalOverflow || horizontalOverflow,
  };
}

function drawGuides(
  ctx: CanvasRenderingContext2D,
  d: Design,
  layout: SheetLayout,
): void {
  ctx.save();
  ctx.lineWidth = 1;

  ctx.strokeStyle = RULE;
  ctx.strokeRect?.(INSET + 0.5, INSET + 0.5, CONTENT_WIDTH - 1, CONTENT_HEIGHT - 1);

  const alignX = d.align === 'center'
    ? SHEET_WIDTH / 2
    : d.align === 'right'
      ? SHEET_WIDTH - INSET
      : INSET;
  ctx.strokeStyle = 'rgba(255, 83, 37, 0.35)';
  ctx.beginPath();
  ctx.moveTo?.(alignX + 0.5, INSET);
  ctx.lineTo?.(alignX + 0.5, SHEET_HEIGHT - INSET);
  ctx.stroke?.();

  const guideLines = layout.lines.length > 0
    ? layout.lines
    : [{ text: '', width: 0, x: alignX, y: INSET + layout.ascent }];

  for (const line of guideLines) {
    if (line.y - layout.ascent > SHEET_HEIGHT - INSET) break;

    ctx.strokeStyle = RULE;
    ctx.beginPath();
    ctx.moveTo?.(INSET, line.y - layout.ascent);
    ctx.lineTo?.(SHEET_WIDTH - INSET, line.y - layout.ascent);
    ctx.moveTo?.(INSET, line.y + layout.descent);
    ctx.lineTo?.(SHEET_WIDTH - INSET, line.y + layout.descent);
    ctx.stroke?.();

    ctx.save();
    ctx.setLineDash?.([4, 4]);
    ctx.strokeStyle = 'rgba(255, 83, 37, 0.55)';
    ctx.beginPath();
    ctx.moveTo?.(INSET, line.y - layout.xHeight);
    ctx.lineTo?.(SHEET_WIDTH - INSET, line.y - layout.xHeight);
    ctx.stroke?.();
    ctx.restore();

    ctx.strokeStyle = ACCENT;
    ctx.beginPath();
    ctx.moveTo?.(INSET, line.y);
    ctx.lineTo?.(SHEET_WIDTH - INSET, line.y);
    ctx.stroke?.();

    ctx.fillStyle = ACCENT;
    ctx.fillRect(line.x - 2, line.y - 2, 4, 4);
  }

  ctx.restore();
}

function drawTextLines(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  lines: MeasuredLine[],
  rtl: boolean,
  color = INK,
  clipToSheet = true,
): void {
  ctx.save();
  if (clipToSheet) {
    ctx.beginPath();
    ctx.rect(INSET, INSET, CONTENT_WIDTH, CONTENT_HEIGHT);
    ctx.clip();
  }

  ctx.font = `${resolvedWeight} ${d.size}px "${family}"`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.fillStyle = color;

  for (const line of lines) {
    if (!line.text) continue;
    if (rtl || d.tracking === 0) {
      ctx.fillText(line.text, line.x, line.y);
    } else {
      let cx = line.x;
      for (const ch of Array.from(line.text)) {
        ctx.fillText(ch, cx, line.y);
        cx += ctx.measureText(ch).width + d.tracking;
      }
    }
  }

  ctx.restore();
}

function renderHorizontal(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  rtl: boolean,
  includeGuides: boolean,
  textColor = INK,
): SheetLayout {
  const layout = layoutSheet(ctx, d, family, resolvedWeight, rtl);
  if (includeGuides) {
    drawGuides(ctx, d, layout);
  }
  drawTextLines(ctx, d, family, resolvedWeight, layout.lines, rtl, textColor, true);
  return layout;
}

function renderAngled(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  rtl: boolean,
  includeGuides: boolean,
): SheetLayout {
  const layout = layoutSheet(ctx, d, family, resolvedWeight, rtl, CONTENT_WIDTH * 0.9, CONTENT_HEIGHT * 0.9);
  const blockHeight = layout.lines.length > 0
    ? (layout.lines[layout.lines.length - 1].y - layout.lines[0].y) + layout.ascent + layout.descent
    : layout.ascent;
  const offsetY = (SHEET_HEIGHT - blockHeight) / 2 - INSET;

  ctx.save();
  ctx.beginPath();
  ctx.rect(INSET, INSET, CONTENT_WIDTH, CONTENT_HEIGHT);
  ctx.clip();

  ctx.translate?.(SHEET_WIDTH / 2, SHEET_HEIGHT / 2);
  ctx.rotate?.((-14 * Math.PI) / 180);
  ctx.translate?.(-SHEET_WIDTH / 2, -SHEET_HEIGHT / 2 + offsetY);

  if (includeGuides) {
    ctx.strokeStyle = 'rgba(255, 83, 37, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo?.(0, INSET + layout.ascent);
    ctx.lineTo?.(SHEET_WIDTH, INSET + layout.ascent);
    ctx.stroke?.();
  }

  drawTextLines(ctx, d, family, resolvedWeight, layout.lines, rtl, INK, false);
  ctx.restore();
  return { ...layout, overflow: false };
}

function renderRadial(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  rtl: boolean,
  includeGuides: boolean,
): SheetLayout {
  const cx = SHEET_WIDTH / 2;
  const cy = SHEET_HEIGHT / 2;
  const transformed = applyCasing(d.text, d.casing, rtl).replace(/\r?\n/g, ' ').trim();
  const radius = Math.min(165, Math.max(95, 190 - d.size * 0.45));
  const radialSize = Math.min(d.size, 56);

  ctx.save();
  ctx.font = `${resolvedWeight} ${radialSize}px "${family}"`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.direction = rtl ? 'rtl' : 'ltr';

  if (includeGuides) {
    ctx.strokeStyle = RULE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc?.(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke?.();
    ctx.strokeStyle = 'rgba(255, 83, 37, 0.45)';
    ctx.beginPath();
    ctx.moveTo?.(cx - 14, cy);
    ctx.lineTo?.(cx + 14, cy);
    ctx.moveTo?.(cx, cy - 14);
    ctx.lineTo?.(cx, cy + 14);
    ctx.stroke?.();
  }

  ctx.fillStyle = INK;
  if (!rtl) {
    const chars = Array.from(transformed);
    const total = Math.max(chars.length, 1);
    const arcSpan = Math.min(Math.PI * 1.75, Math.max(Math.PI * 0.65, total * 0.14));
    const startAngle = -Math.PI / 2 - arcSpan / 2;
    const step = total > 1 ? arcSpan / (total - 1) : 0;

    for (let i = 0; i < chars.length; i += 1) {
      const angle = startAngle + i * step;
      ctx.save();
      ctx.translate?.(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.rotate?.(angle + Math.PI / 2);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }
  } else {
    // Keep Arabic words unbroken so contextual shaping and ligatures stay intact.
    const words = transformed.split(/\s+/).filter(Boolean);
    const total = Math.max(words.length, 1);
    const step = (Math.PI * 2) / total;
    for (let i = 0; i < words.length; i += 1) {
      const angle = -Math.PI / 2 - i * step;
      ctx.save();
      ctx.translate?.(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.rotate?.(angle + Math.PI / 2);
      ctx.fillText(words[i], 0, 0);
      ctx.restore();
    }
  }

  ctx.restore();
  const metrics = measureMetrics(ctx, radialSize);
  return { lines: [], ...metrics, overflow: false };
}

function renderVertical(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  rtl: boolean,
  includeGuides: boolean,
): SheetLayout {
  const layout = layoutSheet(ctx, d, family, resolvedWeight, rtl, CONTENT_HEIGHT, CONTENT_WIDTH, INSET, INSET);
  ctx.save();
  ctx.beginPath();
  ctx.rect(INSET, INSET, CONTENT_WIDTH, CONTENT_HEIGHT);
  ctx.clip();

  ctx.translate?.(SHEET_WIDTH / 2, SHEET_HEIGHT / 2);
  ctx.rotate?.(-Math.PI / 2);
  ctx.translate?.(-SHEET_HEIGHT / 2, -SHEET_WIDTH / 2);

  if (includeGuides) {
    ctx.strokeStyle = 'rgba(255, 83, 37, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo?.(INSET, INSET + layout.ascent);
    ctx.lineTo?.(SHEET_HEIGHT - INSET, INSET + layout.ascent);
    ctx.stroke?.();
  }

  drawTextLines(ctx, d, family, resolvedWeight, layout.lines, rtl, INK, false);
  ctx.restore();
  return { ...layout, overflow: false };
}

function renderMirrored(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  rtl: boolean,
  includeGuides: boolean,
): SheetLayout {
  const halfHeight = CONTENT_HEIGHT / 2 - 12;
  const layout = layoutSheet(ctx, d, family, resolvedWeight, rtl, CONTENT_WIDTH, halfHeight);
  const axisY = SHEET_HEIGHT / 2;

  // Position primary lines right above the center mirror axis
  const lastY = layout.lines[layout.lines.length - 1]?.y ?? (INSET + layout.ascent);
  const shiftY = axisY - 12 - lastY;
  const shiftedLines = layout.lines.map((line) => ({ ...line, y: line.y + shiftY }));

  drawTextLines(ctx, d, family, resolvedWeight, shiftedLines, rtl, INK, true);

  // Mirror axis rule
  ctx.save();
  ctx.strokeStyle = includeGuides ? ACCENT : RULE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo?.(INSET, axisY);
  ctx.lineTo?.(SHEET_WIDTH - INSET, axisY);
  ctx.stroke?.();

  // Reflected lower half
  ctx.globalAlpha = 0.28;
  ctx.translate?.(0, SHEET_HEIGHT);
  ctx.scale?.(1, -1);
  drawTextLines(ctx, d, family, resolvedWeight, shiftedLines, rtl, INK, true);
  ctx.restore();

  return { ...layout, lines: shiftedLines, overflow: false };
}

type CutUpPiece = {
  text: string;
  x: number;
  y: number;
  width: number;
  angle: number;
  inverted: boolean;
};

function layoutCutUp(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  rtl: boolean,
): { pieces: CutUpPiece[]; size: number } {
  const cutSize = Math.min(d.size, 64);
  ctx.font = `${resolvedWeight} ${cutSize}px "${family}"`;
  ctx.direction = rtl ? 'rtl' : 'ltr';

  const transformed = applyCasing(d.text, d.casing, rtl);
  const words = transformed.split(/\s+/).filter(Boolean);
  const angles = [-3.2, 2.4, -1.8, 3.0, -2.2, 1.5];
  const yOffsets = [-8, 10, -4, 8, -10, 5];

  const pieces: CutUpPiece[] = [];
  const rowHeight = cutSize * Math.max(d.leading, 1.25);
  let cursorX = rtl ? SHEET_WIDTH - INSET : INSET;
  let cursorY = INSET + cutSize;
  const gap = Math.max(18, cutSize * 0.35);

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const width = measureTrackedWidth(ctx, word, d.tracking, rtl);

    if (!rtl && cursorX + width > SHEET_WIDTH - INSET && cursorX > INSET) {
      cursorX = INSET;
      cursorY += rowHeight;
    } else if (rtl && cursorX - width < INSET && cursorX < SHEET_WIDTH - INSET) {
      cursorX = SHEET_WIDTH - INSET;
      cursorY += rowHeight;
    }

    if (cursorY > SHEET_HEIGHT - INSET) break;

    const x = rtl ? cursorX - width : cursorX;
    pieces.push({
      text: word,
      x,
      y: cursorY + yOffsets[i % yOffsets.length],
      width,
      angle: angles[i % angles.length],
      inverted: i % 3 === 1,
    });

    cursorX = rtl ? x - gap : x + width + gap;
  }

  return { pieces, size: cutSize };
}

function renderCutUp(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  rtl: boolean,
  includeGuides: boolean,
): SheetLayout {
  const { pieces, size } = layoutCutUp(ctx, d, family, resolvedWeight, rtl);

  ctx.save();
  ctx.beginPath();
  ctx.rect(INSET, INSET, CONTENT_WIDTH, CONTENT_HEIGHT);
  ctx.clip();

  ctx.font = `${resolvedWeight} ${size}px "${family}"`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.direction = rtl ? 'rtl' : 'ltr';

  for (const piece of pieces) {
    const cx = piece.x + piece.width / 2;
    const cy = piece.y - size * 0.35;
    ctx.save();
    ctx.translate?.(cx, cy);
    ctx.rotate?.((piece.angle * Math.PI) / 180);
    ctx.translate?.(-cx, -cy);

    if (piece.inverted) {
      ctx.fillStyle = INK;
      ctx.fillRect(piece.x - 8, piece.y - size * 0.85, piece.width + 16, size * 1.12);
      ctx.fillStyle = PAPER;
    } else {
      if (includeGuides) {
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 1;
        ctx.strokeRect?.(piece.x - 4, piece.y - size * 0.82, piece.width + 8, size * 1.05);
      }
      ctx.fillStyle = INK;
    }
    ctx.fillText(piece.text, piece.x, piece.y);
    ctx.restore();
  }

  ctx.restore();
  const metrics = measureMetrics(ctx, size);
  return { lines: [], ...metrics, overflow: false };
}

function renderNegative(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  rtl: boolean,
  includeGuides: boolean,
): SheetLayout {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, SHEET_WIDTH, SHEET_HEIGHT);

  const layout = layoutSheet(ctx, d, family, resolvedWeight, rtl);
  if (includeGuides) {
    drawGuides(ctx, d, layout);
  }
  drawTextLines(ctx, d, family, resolvedWeight, layout.lines, rtl, PAPER, true);
  return layout;
}

function renderToCanvas(
  canvas: HTMLCanvasElement,
  d: Design,
  family: string,
  resolvedWeight: number,
  scale: number,
  includeGuides: boolean,
): SheetLayout {
  const targetWidth = Math.round(SHEET_WIDTH * scale);
  const targetHeight = Math.round(SHEET_HEIGHT * scale);
  if (canvas.width !== targetWidth) canvas.width = targetWidth;
  if (canvas.height !== targetHeight) canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context.');
  }

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, SHEET_WIDTH, SHEET_HEIGHT);

  const direction = resolveDirection(d);
  const rtl = isRtlDesign(d);

  switch (direction) {
    case 'angled':
      return renderAngled(ctx, d, family, resolvedWeight, rtl, includeGuides);
    case 'radial':
      return renderRadial(ctx, d, family, resolvedWeight, rtl, includeGuides);
    case 'vertical':
      return renderVertical(ctx, d, family, resolvedWeight, rtl, includeGuides);
    case 'mirrored':
      return renderMirrored(ctx, d, family, resolvedWeight, rtl, includeGuides);
    case 'cut-up':
      return renderCutUp(ctx, d, family, resolvedWeight, rtl, includeGuides);
    case 'negative':
      return renderNegative(ctx, d, family, resolvedWeight, rtl, includeGuides);
    case 'horizontal':
    default:
      return renderHorizontal(ctx, d, family, resolvedWeight, rtl, includeGuides);
  }
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getFontFormat(dataUrl: string): 'woff2' | 'opentype' | 'truetype' {
  if (dataUrl.startsWith('data:font/otf')) return 'opentype';
  if (dataUrl.startsWith('data:font/ttf')) return 'truetype';
  return 'woff2';
}

function appendSvgTextLine(
  doc: Document,
  svgNs: string,
  parent: Element,
  line: MeasuredLine,
  rtl: boolean,
): void {
  if (!line.text) return;
  const textEl = doc.createElementNS(svgNs, 'text');
  if (rtl) {
    textEl.setAttribute('direction', 'rtl');
    textEl.setAttribute('unicode-bidi', 'plaintext');
    textEl.setAttribute('text-anchor', 'start');
    textEl.setAttribute('x', (line.x + line.width).toFixed(2));
  } else {
    textEl.setAttribute('x', line.x.toFixed(2));
  }
  textEl.setAttribute('y', line.y.toFixed(2));
  textEl.setAttribute('xml:space', 'preserve');
  textEl.textContent = line.text;
  parent.appendChild(textEl);
}

function buildSvgDocument(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  dataUrl: string,
  resolvedWeight: number,
  layout: SheetLayout,
): string {
  const svgNs = 'http://www.w3.org/2000/svg';
  const doc = document.implementation.createDocument(svgNs, 'svg', null);
  const svg = doc.documentElement;
  const direction = resolveDirection(d);
  const rtl = isRtlDesign(d);

  svg.setAttribute('xmlns', svgNs);
  svg.setAttribute('viewBox', `0 0 ${SHEET_WIDTH} ${SHEET_HEIGHT}`);
  svg.setAttribute('width', String(SHEET_WIDTH));
  svg.setAttribute('height', String(SHEET_HEIGHT));

  const defs = doc.createElementNS(svgNs, 'defs');
  const style = doc.createElementNS(svgNs, 'style');
  style.setAttribute('type', 'text/css');
  const format = getFontFormat(dataUrl);
  style.textContent = `@font-face { font-family: '${family}'; src: url('${dataUrl}') format('${format}'); font-weight: ${resolvedWeight}; font-style: normal; }`;
  defs.appendChild(style);
  svg.appendChild(defs);

  const bg = doc.createElementNS(svgNs, 'rect');
  bg.setAttribute('width', String(SHEET_WIDTH));
  bg.setAttribute('height', String(SHEET_HEIGHT));
  bg.setAttribute('fill', direction === 'negative' ? INK : PAPER);
  svg.appendChild(bg);

  const group = doc.createElementNS(svgNs, 'g');
  group.setAttribute('fill', direction === 'negative' ? PAPER : INK);
  group.setAttribute('font-family', `'${family}'`);
  group.setAttribute('font-size', String(d.size));
  group.setAttribute('font-weight', String(resolvedWeight));
  if (!rtl && d.tracking !== 0) {
    group.setAttribute('letter-spacing', `${d.tracking}px`);
  }

  if (direction === 'angled') {
    const blockHeight = layout.lines.length > 0
      ? (layout.lines[layout.lines.length - 1].y - layout.lines[0].y) + layout.ascent + layout.descent
      : layout.ascent;
    const offsetY = (SHEET_HEIGHT - blockHeight) / 2 - INSET;
    group.setAttribute(
      'transform',
      `translate(${SHEET_WIDTH / 2} ${SHEET_HEIGHT / 2}) rotate(-14) translate(${-SHEET_WIDTH / 2} ${-SHEET_HEIGHT / 2 + offsetY})`,
    );
    for (const line of layout.lines) {
      appendSvgTextLine(doc, svgNs, group, line, rtl);
    }
  } else if (direction === 'vertical') {
    group.setAttribute(
      'transform',
      `translate(${SHEET_WIDTH / 2} ${SHEET_HEIGHT / 2}) rotate(-90) translate(${-SHEET_HEIGHT / 2} ${-SHEET_WIDTH / 2})`,
    );
    for (const line of layout.lines) {
      appendSvgTextLine(doc, svgNs, group, line, rtl);
    }
  } else if (direction === 'mirrored') {
    for (const line of layout.lines) {
      appendSvgTextLine(doc, svgNs, group, line, rtl);
    }
    const axis = doc.createElementNS(svgNs, 'line');
    axis.setAttribute('x1', String(INSET));
    axis.setAttribute('y1', String(SHEET_HEIGHT / 2));
    axis.setAttribute('x2', String(SHEET_WIDTH - INSET));
    axis.setAttribute('y2', String(SHEET_HEIGHT / 2));
    axis.setAttribute('stroke', RULE);
    axis.setAttribute('stroke-width', '1');
    svg.appendChild(axis);

    const reflected = doc.createElementNS(svgNs, 'g');
    reflected.setAttribute('opacity', '0.28');
    reflected.setAttribute('transform', `translate(0 ${SHEET_HEIGHT}) scale(1 -1)`);
    for (const line of layout.lines) {
      appendSvgTextLine(doc, svgNs, reflected, line, rtl);
    }
    group.appendChild(reflected);
  } else if (direction === 'radial') {
    const cx = SHEET_WIDTH / 2;
    const cy = SHEET_HEIGHT / 2;
    const transformed = applyCasing(d.text, d.casing, rtl).replace(/\r?\n/g, ' ').trim();
    const radius = Math.min(165, Math.max(95, 190 - d.size * 0.45));
    const radialSize = Math.min(d.size, 56);
    group.setAttribute('font-size', String(radialSize));
    group.setAttribute('text-anchor', 'middle');
    group.setAttribute('dominant-baseline', 'central');

    if (!rtl) {
      const chars = Array.from(transformed);
      const total = Math.max(chars.length, 1);
      const arcSpan = Math.min(Math.PI * 1.75, Math.max(Math.PI * 0.65, total * 0.14));
      const startAngle = -Math.PI / 2 - arcSpan / 2;
      const step = total > 1 ? arcSpan / (total - 1) : 0;
      for (let i = 0; i < chars.length; i += 1) {
        const angle = startAngle + i * step;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        const deg = ((angle + Math.PI / 2) * 180) / Math.PI;
        const textEl = doc.createElementNS(svgNs, 'text');
        textEl.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${deg.toFixed(2)})`);
        textEl.textContent = chars[i];
        group.appendChild(textEl);
      }
    } else {
      const words = transformed.split(/\s+/).filter(Boolean);
      const total = Math.max(words.length, 1);
      const step = (Math.PI * 2) / total;
      for (let i = 0; i < words.length; i += 1) {
        const angle = -Math.PI / 2 - i * step;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        const deg = ((angle + Math.PI / 2) * 180) / Math.PI;
        const textEl = doc.createElementNS(svgNs, 'text');
        textEl.setAttribute('direction', 'rtl');
        textEl.setAttribute('unicode-bidi', 'plaintext');
        textEl.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${deg.toFixed(2)})`);
        textEl.textContent = words[i];
        group.appendChild(textEl);
      }
    }
  } else if (direction === 'cut-up') {
    const { pieces, size } = layoutCutUp(ctx, d, family, resolvedWeight, rtl);
    group.setAttribute('font-size', String(size));
    for (const piece of pieces) {
      const cx = piece.x + piece.width / 2;
      const cy = piece.y - size * 0.35;
      const pieceGroup = doc.createElementNS(svgNs, 'g');
      pieceGroup.setAttribute(
        'transform',
        `translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${piece.angle.toFixed(2)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`,
      );
      if (piece.inverted) {
        const strip = doc.createElementNS(svgNs, 'rect');
        strip.setAttribute('x', (piece.x - 8).toFixed(2));
        strip.setAttribute('y', (piece.y - size * 0.85).toFixed(2));
        strip.setAttribute('width', (piece.width + 16).toFixed(2));
        strip.setAttribute('height', (size * 1.12).toFixed(2));
        strip.setAttribute('fill', INK);
        pieceGroup.appendChild(strip);
      }
      const textEl = doc.createElementNS(svgNs, 'text');
      if (piece.inverted) {
        textEl.setAttribute('fill', PAPER);
      }
      if (rtl) {
        textEl.setAttribute('direction', 'rtl');
        textEl.setAttribute('unicode-bidi', 'plaintext');
        textEl.setAttribute('text-anchor', 'start');
        textEl.setAttribute('x', (piece.x + piece.width).toFixed(2));
      } else {
        textEl.setAttribute('x', piece.x.toFixed(2));
      }
      textEl.setAttribute('y', piece.y.toFixed(2));
      textEl.textContent = piece.text;
      pieceGroup.appendChild(textEl);
      group.appendChild(pieceGroup);
    }
  } else {
    for (const line of layout.lines) {
      appendSvgTextLine(doc, svgNs, group, line, rtl);
    }
  }

  svg.appendChild(group);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(svg)}`;
}

export async function paint(canvas: HTMLCanvasElement, d: Design): Promise<void> {
  validateDesignBounds(d);
  const token = (paintTokens.get(canvas) ?? 0) + 1;
  paintTokens.set(canvas, token);

  const loaded = await loadFont(d.font, d.weight).catch(() => ({ family: 'Arial' }));
  if (paintTokens.get(canvas) !== token) {
    return;
  }

  const resolvedWeight = getResolvedWeight(d.font, d.weight);
  const dpr = typeof window !== 'undefined'
    ? Math.max(1, Math.min(window.devicePixelRatio || 1, 2))
    : 1;

  const layout = renderToCanvas(canvas, d, loaded.family, resolvedWeight, dpr, d.guides);
  if (layout.overflow) {
    throw new RangeError('Text overflows the 800x500 sheet.');
  }
}

export async function download(d: Design, format: 'svg' | 'png'): Promise<void> {
  validateDesignBounds(d);
  const loaded = await loadFont(d.font, d.weight);
  const resolvedWeight = getResolvedWeight(d.font, d.weight);

  const offscreen = document.createElement('canvas');
  const layout = renderToCanvas(offscreen, d, loaded.family, resolvedWeight, 2, false);
  if (layout.overflow) {
    throw new RangeError('Text overflows the 800x500 sheet and cannot be exported.');
  }

  if (format === 'png') {
    const blob = await new Promise<Blob>((resolve, reject) => {
      offscreen.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to encode PNG export.'));
      }, 'image/png');
    });
    triggerBlobDownload(blob, 'typolab-sheet.png');
    return;
  }

  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context.');
  }
  const svgText = buildSvgDocument(ctx, d, loaded.family, loaded.dataUrl, resolvedWeight, layout);
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  triggerBlobDownload(blob, 'typolab-sheet.svg');
}
