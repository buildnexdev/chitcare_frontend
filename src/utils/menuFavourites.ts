export const FAV_KEY = 'chitsolution-menu-favourites';
export const FAV_EVENT = 'chitsolution-favourites-changed';

export const readFavouritePaths = (): string[] => {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

export const writeFavouritePaths = (paths: string[]) => {
  localStorage.setItem(FAV_KEY, JSON.stringify(paths));
  window.dispatchEvent(new CustomEvent<string[]>(FAV_EVENT, { detail: paths }));
};

export const toggleFavouritePath = (path: string): string[] => {
  const current = readFavouritePaths();
  const next = current.includes(path)
    ? current.filter((item) => item !== path)
    : [...current, path];
  writeFavouritePaths(next);
  return next;
};
