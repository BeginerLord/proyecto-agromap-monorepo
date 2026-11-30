/** Palabras que van en minúscula dentro de un nombre propio (salvo al inicio). */
const LOWER_WORDS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e'])

/**
 * Clave de comparación de nombres: sin tildes, en minúscula y con un solo espacio.
 * "  MATEO   gomez" y "Mateo Gómez" → "mateo gomez" (se consideran el mismo).
 */
export function nameKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Nombre propio con mayúscula inicial en cada palabra: "mateo gómez" → "Mateo Gómez". */
export function toTitleName(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('es')
    .split(' ')
    .map((word, i) => (i > 0 && LOWER_WORDS.has(word) ? word : word.charAt(0).toLocaleUpperCase('es') + word.slice(1)))
    .join(' ')
}
