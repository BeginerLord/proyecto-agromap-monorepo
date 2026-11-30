import { districtsApi } from '@/api'
import type { District } from '@/models'

/** Misma clave que el backend: sin tildes, minúsculas y un solo espacio ("MARTINEZ " = "Martínez"). */
export const districtKey = (value: string) =>
  value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()

const LOWER_WORDS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e'])

/** Igual que el backend: "mateo gómez" → "Mateo Gómez". */
export const titleName = (value: string) =>
  value
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('es')
    .split(' ')
    .map((w, i) => (i > 0 && LOWER_WORDS.has(w) ? w : w.charAt(0).toLocaleUpperCase('es') + w.slice(1)))
    .join(' ')

export const districtService = {
  async list(): Promise<District[]> {
    return (await districtsApi.list()).data
  },
  create: (name: string) => districtsApi.create(name),
  /** Corregimiento existente que coincide con lo escrito (aunque cambien mayúsculas o tildes). */
  match: (districts: District[], value: string) => districts.find((d) => districtKey(d.name) === districtKey(value)),
}
