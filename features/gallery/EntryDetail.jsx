import React, { useEffect, useRef } from 'react';
import SpecimenPreview from './SpecimenPreview.jsx';

export default function EntryDetail({ entry, onClose, onSelectTag, onSurprise, onOpenInStudio }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  const isOpen = Boolean(entry);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousFocus = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]),a[href], [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0]; const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previousFocus?.focus?.(); };
  }, [isOpen, onClose]);

  if (!entry) return null;
  const stop = (event) => event.stopPropagation();
  return (
    <div className="entry-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }} style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'grid', placeItems: 'center', padding: '16px', background: 'rgba(25,26,24,.72)', overflowY: 'auto' }}>
      <section ref={dialogRef} className="entry-detail" role="dialog" aria-modal="true" aria-labelledby="entry-detail-title" onMouseDown={stop} style={{ width: 'min(760px, 100%)', maxHeight: 'min(92vh, 960px)', overflowY: 'auto', background: 'var(--paper, #f8f5ed)', color: 'var(--ink, #20211f)', padding: 'clamp(20px,4vw,36px)', borderRadius: 5, boxShadow: '0 20px 70px #0006' }}>
        <header className="entry-detail-header" style={{ display: 'flex', alignItems: 'start', justifyContent: 'space-between', gap: 20 }}>
          <div><p className="kicker">{entry.sourceName} · {entry.category}</p><h2 id="entry-detail-title" style={{ margin: '4px 0 16px' }}>{entry.title}</h2>{entry.arabicTitle && <p lang="ar" dir="rtl" style={{ margin: '0 0 16px', fontSize: '1.2em' }}>{entry.arabicTitle}</p>}</div>
          <button ref={closeRef} type="button" className="entry-detail-close" aria-label="Close entry details" onClick={onClose}>×</button>
        </header>
        <SpecimenPreview entry={entry} size="detail" />
        <div className="entry-detail-copy">
          <h3>Why it works</h3><p>{entry.why}</p>
          <div className="entry-detail-tags" aria-label="Entry tags" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[entry.category, entry.direction, entry.script === 'ar' ? 'Arabic' : 'English', entry.level, ...entry.tags].map((tag, index) => <button type="button" key={`${tag}-${index}`} className="tag-chip" onClick={() => onSelectTag?.(tag, entry)}>{tag}</button>)}
          </div>
          <p className="entry-detail-credit"><strong>Credit:</strong> {entry.creditName} · {entry.sourceName}{entry.year ? ` · ${entry.year}` : ''}</p>
          <a href={entry.sourceUrl} target="_blank" rel="noreferrer noopener">View source at {entry.domain} <span aria-hidden="true">↗</span></a>
        </div>
        <footer className="entry-detail-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 24 }}>
          <button type="button" className="btn" onClick={() => onOpenInStudio?.(entry)}>Open in Studio <span aria-hidden="true">↗</span></button>
          <button type="button" className="btn" onClick={() => onSurprise?.()}>Surprise me <span aria-hidden="true">✳</span></button>
        </footer>
      </section>
    </div>
  );
}
