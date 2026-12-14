/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the menu favourites for the utils.
 */
export const FAV_KEY = 'chitsolution-menu-favourites';
export const FAV_EVENT = 'chitsolution-favourites-changed';

/*
 * This function is used to define the readFavouritePaths type.
*/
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

/*
 * This function is used to define the writeFavouritePaths type.
*/
export const writeFavouritePaths = (paths: string[]) => {
  localStorage.setItem(FAV_KEY, JSON.stringify(paths));
  window.dispatchEvent(new CustomEvent<string[]>(FAV_EVENT, { detail: paths }));
};

/*
 * This function is used to define the toggleFavouritePath type.
*/
export const toggleFavouritePath = (path: string): string[] => {
  const current = readFavouritePaths();
  const next = current.includes(path)
    ? current.filter((item) => item !== path)
    : [...current, path];
  writeFavouritePaths(next);
  return next;
};
