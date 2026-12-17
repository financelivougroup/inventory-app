/** Opsi filter dari nilai yang benar-benar ada di baris database. */
export function opsiDariBaris<T extends object>(
  rows: T[],
  get: (row: T) => string,
): string[] {
  return [...new Set(rows.map(get).map((nilai) => nilai.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'id'),
  );
}
