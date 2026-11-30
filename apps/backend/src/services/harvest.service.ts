import type { CreateHarvestDto, HarvestQueryDto, UpdateHarvestDto } from '../dtos/index.js'
import { ConflictException, NotFoundException } from '../exceptions/index.js'
import type { AuthUser } from '../interfaces/common/auth.interface.js'
import type { PaginatedResult } from '../interfaces/common/pagination.interface.js'
import type { Harvest } from '../interfaces/entities/index.js'
import type { ICropRepository, IDistributionRepository, IHarvestRepository } from '../interfaces/repositories/index.js'
import type { IHarvestService } from '../interfaces/services/index.js'
import { compact, resolvePagination, toDate, toPaginated } from '../utils/index.js'

const bogotaDay = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })

export class HarvestService implements IHarvestService {
  constructor(
    private readonly harvests: IHarvestRepository,
    private readonly crops: ICropRepository,
    private readonly distributions: IDistributionRepository,
  ) {}

  async list(query: HarvestQueryDto): Promise<PaginatedResult<Harvest>> {
    const pagination = resolvePagination(query)
    const filter = {
      ...(query.cropId && { crop: query.cropId }),
      ...(query.plotId && { plot: query.plotId }),
      ...(query.onlyAvailable && { availableKg: { $gt: 0 } }),
    }
    return toPaginated(await this.harvests.findMany({ ...pagination, filter }), pagination)
  }

  async getById(id: string): Promise<Harvest> {
    const harvest = await this.harvests.findById(id)
    if (!harvest) throw new NotFoundException('Cosecha', id)
    return harvest
  }

  async create(dto: CreateHarvestDto, actor: AuthUser): Promise<Harvest> {
    const crop = await this.crops.findById(dto.cropId)
    if (!crop) throw new NotFoundException('Cultivo', dto.cropId)

    const harvest = await this.harvests.create({
      crop: crop.id,
      plot: crop.plot.id,
      harvestedAt: toDate(dto.harvestedAt) ?? new Date(),
      quantityKg: dto.quantityKg,
      availableKg: dto.quantityKg,
      quality: dto.quality ?? 'medium',
      notes: dto.notes,
      registeredBy: actor.id,
    })

    if (crop.status !== 'harvesting' && crop.status !== 'finished') {
      await this.crops.updateById(crop.id, { status: 'harvesting' })
    }
    return harvest
  }

  /**
   * Edita una cosecha manteniendo coherentes los kilos disponibles:
   * disponible = cosechado − lo ya usado en jornadas.
   */
  async update(id: string, dto: UpdateHarvestDto): Promise<Harvest> {
    const current = await this.getById(id)
    const usedKg = Number((current.quantityKg - current.availableKg).toFixed(2))

    let availableKg: number | undefined
    if (dto.quantityKg !== undefined) {
      if (dto.quantityKg < usedKg) {
        throw new ConflictException(`Ya se usaron ${usedKg} kg de esta cosecha en jornadas; la cantidad no puede ser menor`)
      }
      availableKg = Number((dto.quantityKg - usedKg).toFixed(2))
    }

    const harvestedAt = toDate(dto.harvestedAt)
    if (harvestedAt) {
      const { items } = await this.distributions.findMany({
        filter: { 'items.harvest': id },
        page: 1,
        limit: 1,
        sort: { date: 1 },
      })
      const first = items[0]
      if (first && bogotaDay(harvestedAt) > bogotaDay(first.date)) {
        throw new ConflictException(
          `La cosecha abasteció la jornada del ${bogotaDay(first.date)}; la fecha de cosecha no puede ser posterior`,
        )
      }
    }

    const harvest = await this.harvests.updateById(
      id,
      compact({ harvestedAt, quantityKg: dto.quantityKg, availableKg, quality: dto.quality, notes: dto.notes }),
    )
    if (!harvest) throw new NotFoundException('Cosecha', id)
    return harvest
  }

  async remove(id: string): Promise<void> {
    const harvest = await this.getById(id)
    if (harvest.availableKg < harvest.quantityKg) {
      throw new ConflictException('La cosecha ya fue distribuida parcialmente y no puede eliminarse')
    }
    await this.harvests.deleteById(id)
  }
}
