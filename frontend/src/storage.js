// Saved drops live in the browser only (no accounts, no server state).
const KEY = "devdrop.saved";
const MAX = 12;

export function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

export function saveDrop(drop) {
  const entry = { ...drop, id: drop.id ?? String(Date.now()), savedAt: new Date().toISOString() };
  const rest = loadSaved().filter((d) => d.id !== entry.id);
  localStorage.setItem(KEY, JSON.stringify([entry, ...rest].slice(0, MAX)));
  return entry;
}

export function deleteSaved(id) {
  localStorage.setItem(KEY, JSON.stringify(loadSaved().filter((d) => d.id !== id)));
}

// Repos you've used before, shown as one-click chips on the Create screen.
const RECENT_KEY = "devdrop.recentRepos";

export function loadRecentRepos() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) ?? [];
  } catch {
    return [];
  }
}

export function rememberRepo(name) {
  const rest = loadRecentRepos().filter((r) => r !== name);
  localStorage.setItem(RECENT_KEY, JSON.stringify([name, ...rest].slice(0, 4)));
}
