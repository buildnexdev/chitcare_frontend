const NAME_PREFIX_RE = /^\s*(?:(?:Mr|Mrs|Ms|Dr)\.?\s+)+/i;
const RELATION_PREFIX_RE = /^\s*(?:[SDW]\/o\.?\s+)+/i;

export const stripNamePrefix = (name: string) => name.replace(NAME_PREFIX_RE, '').trim();
export const stripRelationPrefix = (name: string) => name.replace(RELATION_PREFIX_RE, '').trim();

/** Stored address line is "door, street, address"; peel the door/street prefix back off. */
export const restoreAddressLine = (stored: string, doorNo?: string, streetName?: string) => {
  const parts = [doorNo, streetName].filter((part): part is string => Boolean(part?.trim()));
  if (parts.length === 0) return stored;
  const prefix = `${parts.join(', ')}, `;
  let line = stored;
  while (line.startsWith(prefix)) line = line.slice(prefix.length);
  return line === parts.join(', ') ? '' : line;
};

export const joinAddressLine = (doorNo: string, streetName: string, address: string) =>
  [doorNo, streetName, address].map((part) => part.trim()).filter(Boolean).join(', ');
