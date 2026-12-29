import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DIRECTIONS, setStudioPreset } from '../../shared/directions.ts';
import { loadFont } from '../../shared/fonts.ts';
import {
  getScriptMode,
  setScriptMode,
  subscribeScriptSelect,
} from '../../shared/scriptMode.ts';
import { LEVELS } from '../../shared/storage.ts';
import {
  CATEGORIES,
  DOMAIN_LIST,
  filterEntries,
  GALLERY_ENTRIES,
  getEntryById,
} from './data.ts';
import EntryDetail from './EntryDetail.jsx';
import SpecimenPreview from './SpecimenPreview.jsx';
import './gallery.css';

const PAGE_SIZE = 12;

const CATEGORY_LABELS = new Map(CATEGORIES.map((item) => [item.id, item.label]));
const DIRECTION_LABELS = new Map(DIRECTIONS.map((item) => [item.id, item.label]));
const CATEGORY_IDS = new Set(CATEGORIES.map((item) => item.id));
const DIRECTION_IDS = new Set(DIRECTIONS.map((item) => item.id));
const LEVEL_SET = new Set(LEVELS);

const SCRIPT_OPTIONS = [
  { id: '', label: 'All' },
  { id: 'en', label: 'English' },
  { id: 'ar', label: 'Arabic' },
];

function readEntryIdFromHash() {
  if (typeof window === 'undefined') return null;
  const cleaned = (window.location.hash || '').replace(/^#\/?/, '').trim();
  if (!cleaned) return null;
  const slashIndex = cleaned.indexOf('/');
  if (slashIndex === -1) return null;
  const route = cleaned.slice(0, slashIndex).toLowerCase();
  if (route !== 'gallery' && route !== 'research') return null;
  const rawId = cleaned.slice(slashIndex + 1);
  if (!rawId) return null;
  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
}

function activeGalleryPrefix() {
  if (typeof window === 'undefined') return '#research';
  const cleaned = (window.location.hash || '').replace(/^#\/?/, '').toLowerCase();
  return cleaned.startsWith('gallery') ? '#gallery' : '#research';
}

function writeHashForEntry(id) {
  if (typeof window === 'undefined') return;
  const prefix = activeGalleryPrefix();
  const target = id ? `${prefix}/${encodeURIComponent(id)}` : prefix;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export function Gallery({ entryId }) {
  const [query, setQuery] = useState('');
  const [scriptFilter, setScriptFilter] = useState(() => (getScriptMode() === 'ar' ? 'ar' : ''));
  const [categoryFilter, setCategoryFilter] = useState('');
  const [directionFilter, setDirectionFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [openId, setOpenId] = useState(() => entryId ?? readEntryIdFromHash());

  const requestedFontsRef = useRef(new Set());

  // Sync with header English | العربية switch when user selects a script mode globally.
  useEffect(() => {
    return subscribeScriptSelect((nextScript) => {
      setScriptFilter(nextScript);
      setVisibleCount(PAGE_SIZE);
    });
  }, []);

  // Sync deep-linked entryId prop from router.
  useEffect(() => {
    if (entryId !== undefined) {
      setOpenId(entryId || null);
    }
  }, [entryId]);

  // Fallback hashchange listener when mounted without explicit entryId updates.
  useEffect(() => {
    if (entryId !== undefined || typeof window === 'undefined') return undefined;
    const onHashChange = () => {
      setOpenId(readEntryIdFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [entryId]);

  const filteredEntries = useMemo(
    () =>
      filterEntries(GALLERY_ENTRIES, {
        query,
        script: scriptFilter,
        category: categoryFilter,
        direction: directionFilter,
        level: levelFilter,
      }),
    [query, scriptFilter, categoryFilter, directionFilter, levelFilter]
  );

  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, visibleCount),
    [filteredEntries, visibleCount]
  );

  const hasMore = visibleCount < filteredEntries.length;
  const remainingCount = Math.max(0, filteredEntries.length - visibleEntries.length);

  const hasActiveFilters = Boolean(
    query.trim() || scriptFilter || categoryFilter || directionFilter || levelFilter
  );

  // Per-page lazy font loading: only request fonts for currently visible cards.
  useEffect(() => {
    for (const entry of visibleEntries) {
      const key = `${entry.fontId}::${entry.weight}`;
      if (requestedFontsRef.current.has(key)) continue;
      requestedFontsRef.current.add(key);
      loadFont(entry.fontId, entry.weight).catch(() => {
        // Fallback stack handles failed loads gracefully.
      });
    }
  }, [visibleEntries]);

  const selectedEntry = useMemo(
    () => (openId ? getEntryById(openId) ?? null : null),
    [openId]
  );

  const openEntry = useCallback((entry) => {
    if (!entry) return;
    setOpenId(entry.id);
    writeHashForEntry(entry.id);
  }, []);

  const closeEntry = useCallback(() => {
    setOpenId(null);
    if (typeof window !== 'undefined') {
      const cleaned = (window.location.hash || '').replace(/^#\/?/, '').toLowerCase();
      if (cleaned.startsWith('gallery/') || cleaned.startsWith('research/')) {
        writeHashForEntry(null);
      }
    }
  }, []);

  const handleScriptSelect = useCallback((nextScript) => {
    setScriptFilter(nextScript);
    setVisibleCount(PAGE_SIZE);
    if (nextScript === 'en' || nextScript === 'ar') {
      setScriptMode(nextScript);
    }
  }, []);

  const handleCategorySelect = useCallback((nextCategory) => {
    setCategoryFilter((prev) => (prev === nextCategory ? '' : nextCategory));
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleDirectionSelect = useCallback((nextDirection) => {
    setDirectionFilter((prev) => (prev === nextDirection ? '' : nextDirection));
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleLevelSelect = useCallback((nextLevel) => {
    setLevelFilter((prev) => (prev === nextLevel ? '' : nextLevel));
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleQueryChange = useCallback((event) => {
    setQuery(event.target.value);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const clearAllFilters = useCallback(() => {
    setQuery('');
    setScriptFilter('');
    setCategoryFilter('');
    setDirectionFilter('');
    setLevelFilter('');
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleSurprise = useCallback(() => {
    const pool = filteredEntries.length > 0 ? filteredEntries : GALLERY_ENTRIES;
    if (pool.length === 0) return;
    const candidates =
      pool.length > 1 && openId ? pool.filter((item) => item.id !== openId) : pool;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (pick) {
      openEntry(pick);
    }
  }, [filteredEntries, openId, openEntry]);

  const handleSelectTag = useCallback(
    (tag) => {
      if (CATEGORY_IDS.has(tag)) {
        setCategoryFilter(tag);
      } else if (DIRECTION_IDS.has(tag)) {
        setDirectionFilter(tag);
      } else if (tag === 'Arabic') {
        setScriptFilter('ar');
        setScriptMode('ar');
      } else if (tag === 'English') {
        setScriptFilter('en');
        setScriptMode('en');
      } else if (LEVEL_SET.has(tag)) {
        setLevelFilter(tag);
      } else {
        setQuery(tag);
      }
      setVisibleCount(PAGE_SIZE);
      closeEntry();
    },
    [closeEntry]
  );

  const handleOpenInStudio = useCallback((entry) => {
    if (!entry) return;
    setStudioPreset({
      entryId: entry.id,
      title: entry.title,
      text: entry.sampleText,
      font: entry.fontId,
      weight: entry.weight,
      direction: entry.direction,
      script: entry.script,
      ...(entry.studioDefaults || {}),
    });
    if (typeof window !== 'undefined') {
      window.location.hash = `#studio/preset:${encodeURIComponent(entry.id)}`;
    }
  }, []);

  const handleLoadMore = useCallback(() => {
    setVisibleCount((count) => count + PAGE_SIZE);
  }, []);

  return (
    <section id="gallery" className="wrap" aria-labelledby="gallery-title">
      <header className="gallery-masthead">
        <p className="kicker">
          Research · {GALLERY_ENTRIES.length} entries · {DOMAIN_LIST.length} sources
        </p>
        <h1 id="gallery-title">Web-Wide Typography Research</h1>
        <p className="gallery-deck">
          A broad, credited archive of editorial, poster, signage, calligraphy, packaging,
          digital, and Arabic typographic traditions across {DOMAIN_LIST.length} real sources.
          Every card renders a self-made specimen preview alongside its original credit and link.
        </p>
      </header>

      <div className="gallery-controls" role="region" aria-label="Filter and search gallery">
        <div className="gallery-search-row">
          <div className="gallery-search-field">
            <label htmlFor="gallery-search-input" className="kicker">
              Search archive
            </label>
            <input
              id="gallery-search-input"
              type="search"
              className="gallery-search-input"
              value={query}
              onChange={handleQueryChange}
              placeholder="Search title, designer, note, or tags…"
              autoComplete="off"
            />
          </div>
          <button
            type="button"
            className="btn gallery-surprise-btn"
            onClick={handleSurprise}
          >
            Surprise me <span aria-hidden="true">✳</span>
          </button>
        </div>

        <div className="gallery-filter-grid">
          <div className="gallery-filter-group">
            <span className="kicker" id="filter-script-label">
              Script
            </span>
            <div className="gallery-chips" role="group" aria-labelledby="filter-script-label">
              {SCRIPT_OPTIONS.map((option) => (
                <button
                  key={option.id || 'all'}
                  type="button"
                  className="chip"
                  aria-pressed={scriptFilter === option.id}
                  onClick={() => handleScriptSelect(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="gallery-filter-group">
            <span className="kicker" id="filter-level-label">
              Level
            </span>
            <div className="gallery-chips" role="group" aria-labelledby="filter-level-label">
              <button
                type="button"
                className="chip"
                aria-pressed={levelFilter === ''}
                onClick={() => {
                  setLevelFilter('');
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                All
              </button>
              {LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  className="chip"
                  aria-pressed={levelFilter === level}
                  onClick={() => handleLevelSelect(level)}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="gallery-filter-group gallery-filter-group-wide">
            <span className="kicker" id="filter-category-label">
              Category
            </span>
            <div className="gallery-chips" role="group" aria-labelledby="filter-category-label">
              <button
                type="button"
                className="chip"
                aria-pressed={categoryFilter === ''}
                onClick={() => {
                  setCategoryFilter('');
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                All
              </button>
              {CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className="chip"
                  aria-pressed={categoryFilter === category.id}
                  onClick={() => handleCategorySelect(category.id)}
                >
                  {category.label}
                </button>
              ))}
            </div>
          </div>

          <div className="gallery-filter-group gallery-filter-group-wide">
            <span className="kicker" id="filter-direction-label">
              Direction
            </span>
            <div className="gallery-chips" role="group" aria-labelledby="filter-direction-label">
              <button
                type="button"
                className="chip"
                aria-pressed={directionFilter === ''}
                onClick={() => {
                  setDirectionFilter('');
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                All
              </button>
              {DIRECTIONS.map((direction) => (
                <button
                  key={direction.id}
                  type="button"
                  className="chip"
                  aria-pressed={directionFilter === direction.id}
                  onClick={() => handleDirectionSelect(direction.id)}
                >
                  {direction.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="gallery-status-bar">
          <p className="gallery-count" aria-live="polite">
            {filteredEntries.length === 0
              ? `0 of ${GALLERY_ENTRIES.length} entries`
              : `Showing ${visibleEntries.length} of ${filteredEntries.length} ${
                  filteredEntries.length === 1 ? 'entry' : 'entries'
                }${
                  filteredEntries.length !== GALLERY_ENTRIES.length
                    ? ` (filtered from ${GALLERY_ENTRIES.length})`
                    : ''
                }`}
          </p>

          <div className="gallery-status-actions">
            <button
              type="button"
              className="gallery-clear-btn"
              onClick={clearAllFilters}
              disabled={!hasActiveFilters}
            >
              Clear filters
            </button>
          </div>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="gallery-empty" role="status">
          <p className="kicker">No matching specimens</p>
          <h2>Nothing matches your current filters</h2>
          <p>
            Try broadening your search terms or clearing one of the active script, category,
            direction, or level filters.
          </p>
          <button type="button" className="btn" onClick={clearAllFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="gallery-wall" role="list">
            {visibleEntries.map((entry) => {
              const categoryLabel = CATEGORY_LABELS.get(entry.category) || entry.category;
              const directionLabel = DIRECTION_LABELS.get(entry.direction) || entry.direction;
              return (
                <article key={entry.id} className="gallery-card" role="listitem">
                  <button
                    type="button"
                    className="gallery-card-preview-btn"
                    onClick={() => openEntry(entry)}
                    aria-label={`Inspect ${entry.title}`}
                  >
                    <SpecimenPreview entry={entry} size="card" />
                  </button>

                  <div className="gallery-card-body">
                    <div className="gallery-card-meta">
                      <span className="kicker">
                        {categoryLabel} · {directionLabel}
                      </span>
                      <span className="gallery-card-badges">
                        {entry.script === 'ar' && (
                          <span className="gallery-badge gallery-badge-ar">العربية</span>
                        )}
                        <span className="gallery-badge">{entry.level}</span>
                      </span>
                    </div>

                    <h2 className="gallery-card-title">
                      <button
                        type="button"
                        className="gallery-card-trigger"
                        onClick={() => openEntry(entry)}
                      >
                        {entry.title}
                      </button>
                    </h2>

                    {entry.arabicTitle && (
                      <p className="gallery-card-ar-title" lang="ar" dir="rtl">
                        {entry.arabicTitle}
                      </p>
                    )}

                    <p className="gallery-card-why">{entry.why}</p>

                    <footer className="gallery-card-footer">
                      <span className="gallery-card-credit">
                        {entry.creditName} · {entry.sourceName}
                      </span>
                      <a
                        className="gallery-credit-link"
                        href={entry.sourceUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        {entry.domain} <span aria-hidden="true">↗</span>
                      </a>
                    </footer>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore && (
            <div className="gallery-pagination">
              <button
                type="button"
                className="btn gallery-load-more"
                onClick={handleLoadMore}
              >
                Load more ({remainingCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      <EntryDetail
        entry={selectedEntry}
        onClose={closeEntry}
        onSelectTag={handleSelectTag}
        onSurprise={handleSurprise}
        onOpenInStudio={handleOpenInStudio}
      />
    </section>
  );
}

export default Gallery;
