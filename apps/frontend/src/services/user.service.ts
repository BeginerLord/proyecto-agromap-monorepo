import { usersApi } from '@/api'
import type { CreateUserPayload, UpdateUserPayload, UserQuery } from '@/models'

export const userService = {
  list: (query: UserQuery) => usersApi.list(query),
  create: (payload: CreateUserPayload) =>
    usersApi.create({ ...payload, name: payload.name.trim(), email: payload.email.trim().toLowerCase() }),
  update: (id: string, payload: UpdateUserPayload) => usersApi.update(id, payload),
  setPassword: (id: string, password: string) => usersApi.setPassword(id, password),
  remove: (id: string) => usersApi.remove(id),

  /** Contraseña aleatoria legible (sin caracteres que se confunden: 0/O, 1/l/I). */
  generatePassword(length = 12): string {
    const letters = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
    const digits = '23456789'
    const all = letters + digits + '*#-_'
    const pick = (set: string) => set[crypto.getRandomValues(new Uint32Array(1))[0]! % set.length]!
    const chars = [pick(letters), pick(digits), ...Array.from({ length: length - 2 }, () => pick(all))]
    return chars.sort(() => crypto.getRandomValues(new Uint32Array(1))[0]! - 2 ** 31).join('')
  },
}
