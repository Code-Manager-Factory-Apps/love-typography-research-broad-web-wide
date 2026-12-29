import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Gallery from './Gallery.jsx';
import { CATEGORIES, GALLERY_ENTRIES, VERIFIED_RECORDS, filterEntries } from './data.ts';
import { consumeStudioPreset } from '../../shared/directions.ts';
import { setScriptMode } from '../../shared/scriptMode.ts';
import * as FontModule from '../../shared/fonts.ts';

vi.mock('../../shared/useFontFamily.js', () => ({ useFontFamily: () => 'typolab-gallery-test' }));

let root;
const find = (selector) => document.querySelector(selector);
const render = (view) => act(async () => { root.render(view); });
const click = (element) => act(() => element.click());

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const makeStorage = () => {
    const data = new Map();
    return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: (key) => data.delete(key), clear: () => data.clear() };
  };
  vi.stubGlobal('localStorage', makeStorage());
  vi.stubGlobal('sessionStorage', makeStorage());
  setScriptMode('en');
  vi.spyOn(FontModule, 'loadFont').mockResolvedValue({ family: 'typolab-gallery-test', dataUrl: '' });
  consumeStudioPreset();
  window.history.replaceState({}, '', '/');
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(find('#root'));
});

afterEach(() => {
  if (root) act(() => root.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('web-wide research gallery', () => {
  it('has a broad, verified catalog with distinct entries and sources', () => {
    expect(GALLERY_ENTRIES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(GALLERY_ENTRIES.map((entry) => entry.category)).size).toBeGreaterThanOrEqual(8);
    expect(new Set(GALLERY_ENTRIES.map((entry) => entry.domain)).size).toBeGreaterThanOrEqual(15);
    expect(new Set(GALLERY_ENTRIES.map((entry) => entry.id)).size).toBe(GALLERY_ENTRIES.length);
    expect(new Set(VERIFIED_RECORDS.map((record) => record.id)).size).toBe(VERIFIED_RECORDS.length);
    expect(VERIFIED_RECORDS.length).toBeGreaterThanOrEqual(GALLERY_ENTRIES.length);
    const verifiedUrls = new Set(VERIFIED_RECORDS.map((record) => record.sourceUrl));
    expect(GALLERY_ENTRIES.every((entry) => verifiedUrls.has(entry.sourceUrl))).toBe(true);
    expect(GALLERY_ENTRIES.every((entry) => /^https:\/\//.test(entry.sourceUrl))).toBe(true);
    expect(GALLERY_ENTRIES.every((entry) => !/(^|\/)(search|search\.php|results?)(\/|$)/i.test(new URL(entry.sourceUrl).pathname))).toBe(true);
    const report = readFileSync('features/gallery/VERIFIED_URLS.md', 'utf8');
    const listedUrls = [...report.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map((match) => match[1]);
    expect(listedUrls.length).toBe(new Set(listedUrls).size);
    expect(listedUrls.length).toBe(verifiedUrls.size);
  });

  it('filters category, direction, level, script, and free text', () => {
    const sample = GALLERY_ENTRIES[0];
    const exact = filterEntries(GALLERY_ENTRIES, {
      category: sample.category, direction: sample.direction, level: sample.level,
      script: sample.script, query: sample.creditName,
    });
    expect(exact.some((entry) => entry.id === sample.id)).toBe(true);
    expect(filterEntries(GALLERY_ENTRIES, { query: 'definitely-no-gallery-entry-123' })).toEqual([]);
    expect(CATEGORIES.length).toBeGreaterThanOrEqual(8);
  });

  it('renders Arabic samples with Arabic language and RTL direction', async () => {
    await render(<Gallery />);
    click([...document.querySelectorAll('.gallery-chips button')].find((button) => button.textContent === 'Arabic'));
    const sample = find('.gallery-card .specimen-preview [lang="ar"]');
    expect(sample).toBeTruthy();
    expect(sample.getAttribute('dir')).toBe('rtl');
    expect(sample.textContent).toMatch(/[\u0600-\u06ff]/);
  });

  it('supports search, clearable empty state, and pagination', async () => {
    await render(<Gallery />);
    expect(document.querySelectorAll('.gallery-card')).toHaveLength(12);
    expect(find('.gallery-load-more')).toBeTruthy();
    click(find('.gallery-load-more'));
    expect(document.querySelectorAll('.gallery-card').length).toBeGreaterThan(12);
    const search = find('#gallery-search-input');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(search, 'no-such-specimen-xyz');
      search.dispatchEvent(new Event('input', { bubbles: true }));
      search.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(find('.gallery-empty')).toBeTruthy();
    expect(find('.gallery-empty').textContent).toContain('Clear filters');
    click(find('.gallery-empty .btn'));
    expect(find('.gallery-empty')).toBeNull();
  });

  it('opens detail, labels the generated preview, surprises, and hands off to Studio', async () => {
    await render(<Gallery />);
    const firstTitle = find('.gallery-card-title button').textContent;
    click(find('.gallery-card-title button'));
    expect(find('[role="dialog"]')).toBeTruthy();
    expect(find('[role="dialog"] .specimen-preview-badge').textContent).toBe('Specimen preview');
    expect(find('[role="dialog"] a[href^="https://"]')).toBeTruthy();
    const priorRandom = Math.random;
    Math.random = () => 0.99;
    click([...document.querySelectorAll('.entry-detail-actions button')].find((button) => button.textContent.includes('Surprise me')));
    Math.random = priorRandom;
    expect(find('[role="dialog"] h2').textContent).not.toBe(firstTitle);
    const open = [...document.querySelectorAll('.entry-detail-actions button')].find((button) => button.textContent.includes('Open in Studio'));
    const title = find('[role="dialog"] h2').textContent;
    click(open);
    expect(window.location.hash).toContain('#studio/preset:');
    expect(JSON.parse(sessionStorage.getItem('typolab.studioPreset')).title).toBe(title);
  });

  it('preserves filters across detail open/close and applies clicked tags while mounted', async () => {
    await render(<Gallery entryId={null} />);
    const angledChip = [...document.querySelectorAll('.gallery-chips button')].find((button) => button.textContent === 'Angled');
    click(angledChip);
    expect(angledChip.getAttribute('aria-pressed')).toBe('true');
    const firstBtn = find('.gallery-card-title button');
    click(firstBtn);
    const openedHash = window.location.hash.replace(/^#(?:research|gallery)\//, '');
    await render(<Gallery entryId={decodeURIComponent(openedHash)} />);
    expect(find('[role="dialog"]')).toBeTruthy();
    const tagBtn = find('[role="dialog"] .tag-chip');
    click(tagBtn);
    await render(<Gallery entryId={null} />);
    expect(find('[role="dialog"]')).toBeNull();
    expect(angledChip.getAttribute('aria-pressed')).toBe('true');
  });

  it('falls back to the gallery list on malformed percent-encoded hashes', async () => {
    window.history.replaceState({}, '', '/#research/%E0%A4%A');
    await render(<Gallery />);
    expect(find('[role="dialog"]')).toBeNull();
    expect(document.querySelectorAll('.gallery-card')).toHaveLength(12);
  });
});
