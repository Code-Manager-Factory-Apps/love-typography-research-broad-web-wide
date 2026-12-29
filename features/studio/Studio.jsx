import { useFontFamily } from '../../shared/useFontFamily.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  consumeStudioPreset,
  DIRECTIONS,
  isArabicText,
} from '../../shared/directions.ts';
import { checkEntitlement, requestUpgrade } from '../../shared/entitlements.ts';
import { fonts, uploadFont } from '../../shared/fonts.ts';
import { subscribeScriptSelect, useScriptMode } from '../../shared/scriptMode.ts';
import { saveBoard, useProgress } from '../../shared/storage.ts';
import { download, paint } from './render.ts';
import { glyphs, glyphName } from './glyphs.ts';
import './studio.css';

const DEFAULT_EN_TEXT = 'Typography is the craft\nof giving language a body.';
const DEFAULT_AR_TEXT = 'الخط العربي هندسة روحانية\nظهرت بآلة جسمانية';

function makeInitialDesign(script = 'en') {
  if (script === 'ar') {
    return {
      text: DEFAULT_AR_TEXT,
      font: 'Amiri',
      weight: 700,
      size: 72,
      tracking: 0,
      leading: 1.3,
      align: 'right',
      casing: 'none',
      guides: false,
      direction: 'horizontal',
      script: 'ar',
    };
  }
  return {
    text: DEFAULT_EN_TEXT,
    font: 'Inter',
    weight: 700,
    size: 80,
    tracking: 0,
    leading: 1.15,
    align: 'left',
    casing: 'none',
    guides: false,
    direction: 'horizontal',
    script: 'en',
  };
}

function designFromPreset(preset) {
  return {
    text: preset.text,
    font: preset.font,
    weight: preset.weight,
    size: preset.size ?? (preset.script === 'ar' ? 72 : 80),
    tracking: preset.tracking ?? 0,
    leading: preset.leading ?? (preset.script === 'ar' ? 1.3 : 1.15),
    align: preset.align ?? (preset.script === 'ar' ? 'right' : 'left'),
    casing: preset.casing ?? 'none',
    guides: false,
    direction: preset.direction,
    script: preset.script,
  };
}

export default function Studio({ boardId }) {
  const scriptMode = useScriptMode();
  const progress = useProgress();
  const isPresetRoute = typeof boardId === 'string' && boardId.startsWith('preset:');
  const savedBoard = boardId && !isPresetRoute
    ? progress.boards.find((board) => board.id === boardId)
    : null;

  const initialPresetRef = useRef(null);
  if (initialPresetRef.current === null) {
    initialPresetRef.current = !savedBoard ? consumeStudioPreset() : undefined;
  }

  const [design, setDesign] = useState(() => {
    if (savedBoard) {
      return { direction: 'horizontal', ...savedBoard.design };
    }
    if (initialPresetRef.current) {
      return designFromPreset(initialPresetRef.current);
    }
    return makeInitialDesign(scriptMode);
  });
  const [tab, setTab] = useState('type');
  const [notice, setNotice] = useState(() => (
    initialPresetRef.current ? `Loaded preset: ${initialPresetRef.current.title}` : ''
  ));
  const [busy, setBusy] = useState('');
  const [overflow, setOverflow] = useState(false);
  const [activeGlyph, setActiveGlyph] = useState('A');
  const canvasRef = useRef(null);
  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const rangeRef = useRef({ start: design.text.length, end: design.text.length });

  const font = useMemo(() => fonts.find((entry) => entry.id === design.font), [design.font]);
  const latinFonts = useMemo(
    () => fonts.filter((entry) => entry.script !== 'ar' && !entry.id.startsWith('local-')),
    [],
  );
  const arabicFonts = useMemo(
    () => fonts.filter((entry) => entry.script === 'ar'),
    [],
  );
  const localFonts = useMemo(
    () => fonts.filter((entry) => entry.id.startsWith('local-')),
    [design.font],
  );
  const family = useFontFamily(design.font, design.weight);
  const weights = font?.weights ?? [400];
  const missingLocal = design.font.startsWith('local-') && !font;
  const activeDirection = useMemo(
    () => DIRECTIONS.find((entry) => entry.id === (design.direction ?? 'horizontal')) ?? DIRECTIONS[0],
    [design.direction],
  );
  const isRtl = isArabicText(design.text) || design.script === 'ar' || font?.script === 'ar';

  useEffect(() => {
    if (savedBoard) {
      const next = { direction: 'horizontal', ...savedBoard.design };
      setDesign(next);
      rangeRef.current = { start: next.text.length, end: next.text.length };
      setNotice(missingLocal ? 'This board used a local font. Reselect that font to continue.' : 'Board reopened.');
      return;
    }
    if (isPresetRoute) {
      const preset = consumeStudioPreset();
      if (preset) {
        const next = designFromPreset(preset);
        setDesign(next);
        rangeRef.current = { start: next.text.length, end: next.text.length };
        setNotice(`Loaded preset: ${preset.title}`);
      }
    }
  }, [boardId]);

  useEffect(() => {
    return subscribeScriptSelect((nextScript) => {
      setDesign((previous) => {
        const currentFont = fonts.find((entry) => entry.id === previous.font);
        if (nextScript === 'ar') {
          const nextFont = currentFont?.script === 'ar' ? previous.font : 'Amiri';
          const nextWeight = currentFont?.script === 'ar' ? previous.weight : 700;
          const nextText = previous.text === DEFAULT_EN_TEXT ? DEFAULT_AR_TEXT : previous.text;
          return {
            ...previous,
            text: nextText,
            font: nextFont,
            weight: nextWeight,
            align: 'right',
            leading: previous.text === DEFAULT_EN_TEXT ? 1.3 : previous.leading,
            script: 'ar',
          };
        }
        const nextFont = currentFont?.script === 'ar' ? 'Inter' : previous.font;
        const nextWeight = currentFont?.script === 'ar' ? 700 : previous.weight;
        const nextText = previous.text === DEFAULT_AR_TEXT ? DEFAULT_EN_TEXT : previous.text;
        return {
          ...previous,
          text: nextText,
          font: nextFont,
          weight: nextWeight,
          align: 'left',
          leading: previous.text === DEFAULT_AR_TEXT ? 1.15 : previous.leading,
          script: 'en',
        };
      });
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || missingLocal) return;
    let live = true;
    paint(canvas, design).then(() => { if (live) setOverflow(false); }).catch((error) => {
      if (!live) return;
      setOverflow(error instanceof RangeError);
      if (!(error instanceof RangeError)) setNotice(error?.message || 'Could not render this font.');
    });
    return () => { live = false; };
  }, [design, missingLocal]);

  const update = useCallback((key, value) => setDesign((previous) => ({ ...previous, [key]: value })), []);
  const rememberSelection = () => {
    const input = textareaRef.current;
    if (input) {
      rangeRef.current = { start: input.selectionStart, end: input.selectionEnd };
      const selected = design.text.slice(input.selectionStart, input.selectionEnd);
      if (Array.from(selected).length === 1) setActiveGlyph(selected);
    }
  };
  const insertGlyph = (glyph) => {
    const input = textareaRef.current;
    const start = Math.min(rangeRef.current.start, design.text.length);
    const end = Math.min(rangeRef.current.end, design.text.length);
    const nextText = design.text.slice(0, start) + glyph + design.text.slice(end);
    if (nextText.length > 10000) {
      setNotice('Select text to replace or delete characters before inserting more. The limit is 10,000.');
      return;
    }
    const caret = start + glyph.length;
    update('text', nextText);
    rangeRef.current = { start: caret, end: caret };
    setActiveGlyph(glyph);
    requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(caret, caret); });
  };
  const gated = (key, action) => {
    if (!checkEntitlement(key)) { requestUpgrade(); return; }
    action();
  };
  const exportAs = (format) => gated('studio.export', async () => {
    setBusy(`Preparing ${format.toUpperCase()}…`); setNotice('');
    try { await download(design, format); setNotice(`${format.toUpperCase()} downloaded.`); }
    catch (error) { setNotice(error?.message || 'Export failed.'); }
    finally { setBusy(''); }
  });
  const chooseFont = async (file) => {
    if (!file) return;
    gated('studio.uploadFont', async () => {
      setBusy('Loading local font…'); setNotice('');
      try {
        const id = await uploadFont(file);
        setDesign((previous) => ({ ...previous, font: id, weight: 400 }));
        setNotice(`${file.name} loaded on this device.`);
      } catch (error) { setNotice(error?.message || 'Font could not be loaded.'); }
      finally { setBusy(''); if (fileRef.current) fileRef.current.value = ''; }
    });
  };
  const save = () => {
    try { saveBoard(design); setNotice('Saved to your board.'); }
    catch (error) { setNotice(error?.message || 'Could not save this board.'); }
  };

  return (
    <section id="studio" aria-labelledby="studio-title">
      <header className="studio-heading">
        <div><p className="kicker">Practice / 01</p><h1 id="studio-title">The type studio<span>.</span></h1></div>
        <button type="button" className="btn studio-save" onClick={save}>Save to my board <span aria-hidden="true">↗</span></button>
      </header>
      <div className="studio-layout">
        <div className="studio-workspace">
          <div className="studio-sheet-wrap">
            <div className="studio-sheet" aria-label="Live typography sheet">
              <canvas ref={canvasRef} className="studio-canvas" aria-label="Rendered typography specimen" />
              {missingLocal && <div className="studio-missing-font"><b>Local font unavailable</b><span>Reselect the font file to restore this board’s appearance.</span><button type="button" onClick={() => fileRef.current?.click()}>Reselect font</button></div>}
              {overflow && <span className="studio-clipped">Clipped to sheet · reduce size or text</span>}
            </div>
            <div className="studio-sheet-caption"><span>SPECIMEN / 800 × 500 · {activeDirection.label}</span><span>{design.font} · {design.weight}{family === 'Arial' && !missingLocal && ' · Fallback preview'}</span></div>
          </div>
          <div className="studio-mobile-tabs" role="tablist" aria-label="Studio controls">
            <button type="button" role="tab" aria-selected={tab === 'type'} onClick={() => setTab('type')}>Type settings</button>
            <button type="button" role="tab" aria-selected={tab === 'glyphs'} onClick={() => setTab('glyphs')}>Glyph drawer</button>
          </div>
          <div className="studio-editor">
            <label htmlFor="studio-text" className="studio-label"><span>Your text</span><span>{design.text.length.toLocaleString()} / 10,000</span></label>
            <textarea
              id="studio-text"
              ref={textareaRef}
              dir={isRtl ? 'rtl' : 'ltr'}
              style={isRtl ? { fontFamily: family } : undefined}
              value={design.text}
              maxLength={10000}
              onChange={(event) => { update('text', event.target.value); rangeRef.current = { start: event.target.selectionStart, end: event.target.selectionEnd }; }}
              onSelect={rememberSelection}
              onKeyUp={rememberSelection}
              onMouseUp={rememberSelection}
              spellCheck="false"
            />
            <div className="studio-control-tabs" role="tablist" aria-label="Edit specimen">
              <button type="button" role="tab" aria-selected={tab === 'type'} onClick={() => setTab('type')}>Settings</button>
              <button type="button" role="tab" aria-selected={tab === 'glyphs'} onClick={() => setTab('glyphs')}>Glyphs</button>
            </div>
            <div hidden={tab !== 'type'} className="studio-settings" role="tabpanel">
              <div className="studio-direction-group">
                <div className="studio-direction-header">
                  <span>Direction engine</span>
                  <small>{activeDirection.description}</small>
                </div>
                <div className="studio-direction-pills" role="group" aria-label="Direction engine">
                  {DIRECTIONS.map((dir) => (
                    <button
                      key={dir.id}
                      type="button"
                      aria-pressed={(design.direction ?? 'horizontal') === dir.id}
                      onClick={() => update('direction', dir.id)}
                    >
                      {dir.shortLabel}
                    </button>
                  ))}
                </div>
              </div>
              <label className="studio-field studio-family">
                <span>Family</span>
                <select
                  value={font ? design.font : ''}
                  onChange={(event) => {
                    const selected = fonts.find((entry) => entry.id === event.target.value);
                    if (selected) {
                      setDesign((previous) => ({
                        ...previous,
                        font: selected.id,
                        weight: selected.weights.includes(previous.weight) ? previous.weight : selected.weights[0],
                        script: selected.script === 'ar' ? 'ar' : previous.script,
                      }));
                    }
                  }}
                >
                  <option value="" disabled>Choose a font</option>
                  <optgroup label="Latin">
                    {latinFonts.map((entry) => (
                      <option key={entry.id} value={entry.id}>{entry.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Arabic">
                    {arabicFonts.map((entry) => (
                      <option key={entry.id} value={entry.id}>{entry.name}</option>
                    ))}
                  </optgroup>
                  {localFonts.length > 0 && (
                    <optgroup label="Local">
                      {localFonts.map((entry) => (
                        <option key={entry.id} value={entry.id}>{entry.name} · local</option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </label>
              <label className="studio-field"><span>Weight</span><select value={weights.includes(design.weight) ? design.weight : weights[0]} onChange={(event) => update('weight', Number(event.target.value))}>{weights.map((weight) => <option key={weight} value={weight}>{weight}</option>)}</select></label>
              <label className="studio-field"><span>Size <b>{design.size}px</b></span><input type="range" min="12" max="180" step="1" value={design.size} onChange={(event) => update('size', Number(event.target.value))} /></label>
              <label className="studio-field"><span>Tracking <b>{design.tracking}px</b></span><input type="range" min="-4" max="24" step="0.5" value={design.tracking} onChange={(event) => update('tracking', Number(event.target.value))} /></label>
              <label className="studio-field"><span>Leading <b>{design.leading.toFixed(2)}</b></span><input type="range" min="0.8" max="2" step="0.05" value={design.leading} onChange={(event) => update('leading', Number(event.target.value))} /></label>
              <label className="studio-field"><span>Alignment</span><select value={design.align} onChange={(event) => update('align', event.target.value)}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
              <label className="studio-field"><span>Case</span><select value={design.casing} onChange={(event) => update('casing', event.target.value)}><option value="none">As typed</option><option value="uppercase">Uppercase</option><option value="lowercase">Lowercase</option></select></label>
              <label className="studio-toggle"><input type="checkbox" checked={design.guides} onChange={(event) => update('guides', event.target.checked)} /><span>Show baseline & x-height guides</span></label>
              <div className="studio-upload"><div><b>Use a local font</b><small>TTF, OTF, or WOFF2 · stays on this device</small></div><button type="button" className="studio-quiet-button" onClick={() => gated('studio.uploadFont', () => fileRef.current?.click())}>Choose file</button><input ref={fileRef} type="file" accept=".ttf,.otf,.woff2,font/ttf,font/otf,font/woff2" hidden onChange={(event) => chooseFont(event.target.files?.[0])} /></div>
            </div>
            {tab === 'glyphs' && <div className="studio-glyph-panel"  role="tabpanel"><div className="studio-glyph-heading"><div><p className="kicker">Character / Unicode</p><h2>{glyphName(activeGlyph)}</h2></div><code>U+{activeGlyph.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}</code></div><div className="studio-glyph-grid" style={{ fontFamily: family, fontWeight: design.weight }}>{glyphs.map((glyph) => <button type="button" key={glyph} aria-label={`Insert ${glyphName(glyph)}, U+${glyph.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`} onMouseEnter={() => setActiveGlyph(glyph)} onFocus={() => setActiveGlyph(glyph)} onClick={() => insertGlyph(glyph)}>{glyph === ' ' ? '␠' : glyph}</button>)}</div><p className="studio-glyph-hint">Select text in the editor, then choose a character to replace it.</p></div>}
            <div className="studio-export"><span className="studio-export-label">Export sheet / 2×</span><button type="button" onClick={() => exportAs('svg')}>SVG <span aria-hidden="true">↗</span></button><button type="button" onClick={() => exportAs('png')}>PNG <span aria-hidden="true">↗</span></button></div>
            <div className="studio-feedback" aria-live="polite">{busy || notice || (overflow ? 'Preview clipped at the sheet edge. Exports need to fit.' : '')}</div>
          </div>
        </div>
        <aside className="studio-side-note"><p className="kicker">Make a small change</p><p>Adjust one variable at a time. Compare the rhythm before and after.</p><div className="studio-side-mark" aria-hidden="true">Aa<span>↗</span></div><p className="studio-font-credit">Open fonts from Google Fonts; font licenses linked in the app credits.</p></aside>
      </div>
    </section>
  );
}
