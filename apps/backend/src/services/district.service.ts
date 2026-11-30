import { BadRequestException } from '../exceptions/index.js'
import type { AuthUser } from '../interfaces/common/auth.interface.js'
import type { District } from '../interfaces/entities/index.js'
import type { IDistrictRepository } from '../interfaces/repositories/index.js'
import type { IDistrictService } from '../interfaces/services/index.js'
import { nameKey, toTitleName } from '../utils/index.js'

/** Corregimientos de toda la vida del proyecto; se usan como lista sugerida al registrar predios. */
const DEFAULT_DISTRICTS = ['Martínez', 'Mateo Gómez']

export class DistrictService implements IDistrictService {
  constructor(private readonly districts: IDistrictRepository) {}

  async list(): Promise<District[]> {
    if ((await this.districts.count()) === 0) {
      // Primera vez: se carga con los corregimientos que ya tienen los predios
      for (const name of [...DEFAULT_DISTRICTS, ...(await this.districts.plotDistricts())]) await this.ensure(name)
    }
    return this.districts.findAll()
  }

  /**
   * Devuelve el corregimiento existente si ya hay uno con el mismo nombre (sin importar mayúsculas,
   * tildes ni espacios) o lo crea con mayúscula inicial. Así "martinez" reutiliza "Martínez".
   */
  async ensure(name: string, actor?: AuthUser): Promise<District> {
    const key = nameKey(name)
    if (key.length < 2) throw new BadRequestException('El corregimiento debe tener al menos 2 letras')
    const existing = await this.districts.findByKey(key)
    if (existing) return existing
    try {
      return await this.districts.create({ name: toTitleName(name), key, createdBy: actor?.id })
    } catch (error) {
      // Otro usuario lo creó al mismo tiempo (índice único): se reutiliza
      const raced = await this.districts.findByKey(key)
      if (raced) return raced
      throw error
    }
  }
}
