import { useSyncExternalStore } from 'react';
import type { ScriptSide } from './directions';

const SCRIPT_STORAGE_KEY = 'typolab.script';

function browserLocalStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function normalizeScript(value: unknown): ScriptSide {
  return value === 'ar' ? 'ar' : 'en';
}

function readStoredScript(): ScriptSide | null {
  const store = browserLocalStorage();
  if (!store) return null;
  try {
    const raw = store.getItem(SCRIPT_STORAGE_KEY);
    if (raw === 'en' || raw === 'ar') return raw;
    return null;
  } catch {
    return null;
  }
}

let currentScript: ScriptSide = readStoredScript() ?? 'en';
const storeListeners = new Set<() => void>();
const selectListeners = new Set<(s: ScriptSide) => void>();

function subscribeStore(listener: () => void): () => void {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
}

function notifyStore(): void {
  for (const listener of storeListeners) {
    listener();
  }
}

export function getScriptMode(): ScriptSide {
  const stored = readStoredScript();
  if (stored !== null) {
    currentScript = stored;
    return stored;
  }
  return currentScript;
}

export function setScriptMode(s: ScriptSide): void {
  const next = normalizeScript(s);
  const changed = currentScript !== next;
  currentScript = next;
  const store = browserLocalStorage();
  if (store) {
    try {
      store.setItem(SCRIPT_STORAGE_KEY, next);
    } catch {
      // Ignore storage write failures; in-memory state still updates.
    }
  }
  if (changed) {
    notifyStore();
  }
}

export function selectScriptMode(s: ScriptSide): void {
  const next = normalizeScript(s);
  setScriptMode(next);
  for (const listener of selectListeners) {
    listener(next);
  }
}

export function useScriptMode(): ScriptSide {
  return useSyncExternalStore(subscribeStore, getScriptMode, getScriptMode);
}

export function subscribeScriptSelect(fn: (s: ScriptSide) => void): () => void {
  selectListeners.add(fn);
  return () => {
    selectListeners.delete(fn);
  };
}
