import type { CreateDistributionDto, DistributionQueryDto, UpdateDistributionDto } from '../dtos/index.js'
import { ConflictException, NotFoundException, UnprocessableException } from '../exceptions/index.js'
import type { AuthUser } from '../interfaces/common/auth.interface.js'
import type { PaginatedResult } from '../interfaces/common/pagination.interface.js'
import type { Distribution, DistributionItem } from '../interfaces/entities/index.js'
import type {
  ICommentRepository,
  IDistributionRepository,
  IHarvestRepository,
  IMediaRepository,
} from '../interfaces/repositories/index.js'
import type { IDistributionService } from '../interfaces/services/index.js'
import { compact, dateRangeFilter, resolvePagination, toPaginated } from '../utils/index.js'

type ItemInput = { harvestId: string; quantityKg: number }

/** Día calendario en Colombia (yyyy-mm-dd), para comparar fechas de cosecha y de jornada. */
const bogotaDay = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
const sumKg = (items: { quantityKg: number }[]) => Number(items.reduce((sum, i) => sum + i.quantityKg, 0).toFixed(2))

export class DistributionService implements IDistributionService {
  constructor(
    private readonly distributions: IDistributionRepository,
    private readonly harvests: IHarvestRepository,
    private readonly media: IMediaRepository,
    private readonly comments: ICommentRepository,
  ) {}

  async list(query: DistributionQueryDto): Promise<PaginatedResult<Distribution>> {
    const pagination = resolvePagination(query)
    const filter = {
      ...dateRangeFilter('date', query.from, query.to),
      ...(query.harvestId && { 'items.harvest': query.harvestId }),
    }
    return toPaginated(await this.distributions.findMany({ ...pagination, filter }), pagination)
  }

  async getById(id: string): Promise<Distribution> {
    const distribution = await this.distributions.findById(id)
    if (!distribution) throw new NotFoundException('Jornada', id)
    return distribution
  }

  /** Registra una jornada de entrega descontando los kilos de cada cosecha usada. */
  async create(dto: CreateDistributionDto, actor: AuthUser): Promise<Distribution> {
    const date = new Date(dto.date)
    const items = await this.reserveItems(dto.items, date)
    try {
      return await this.distributions.create({
        date,
        title: dto.title?.trim() || `Jornada de entrega ${date.toLocaleDateString('es-CO')}`,
        items,
        totalKg: sumKg(items),
        beneficiaries: dto.beneficiaries,
        notes: dto.notes,
        createdBy: actor.id,
      })
    } catch (error) {
      await this.releaseItems(items)
      throw error
    }
  }

  /**
   * Edita una jornada. Si cambian las cosechas usadas, devuelve los kilos anteriores
   * y descuenta los nuevos; si algo falla, restaura el estado previo.
   */
  async update(id: string, dto: UpdateDistributionDto): Promise<Distribution> {
    const current = await this.getById(id)
    const date = dto.date ? new Date(dto.date) : current.date

    let items: DistributionItem[] | undefined
    if (dto.items) {
      await this.releaseItems(current.items)
      try {
        items = await this.reserveItems(dto.items, date)
      } catch (error) {
        await this.restoreItems(current.items)
        throw error
      }
    } else if (dto.date) {
      await this.assertHarvestDates(current.items.map((i) => i.harvest), date)
    }

    try {
      const updated = await this.distributions.updateById(
        id,
        compact({
          date: dto.date ? date : undefined,
          title: dto.title?.trim() || undefined,
          beneficiaries: dto.beneficiaries,
          notes: dto.notes,
          items,
          totalKg: items ? sumKg(items) : undefined,
        }),
      )
      if (!updated) throw new NotFoundException('Jornada', id)
      return updated
    } catch (error) {
      if (items) {
        await this.releaseItems(items)
        await this.restoreItems(current.items)
      }
      throw error
    }
  }

  /** Elimina la jornada y devuelve a cada cosecha los kilos que se habían descontado. */
  async remove(id: string): Promise<void> {
    const current = await this.getById(id)
    const [hasPhotos, hasComments] = await Promise.all([
      this.media.exists({ distribution: id }),
      this.comments.exists({ distribution: id }),
    ])
    if (hasPhotos || hasComments) {
      throw new ConflictException('La jornada tiene fotos o experiencias asociadas; elimínalas antes de borrar la jornada')
    }
    if (!(await this.distributions.deleteById(id))) throw new NotFoundException('Jornada', id)
    await this.releaseItems(current.items)
  }

  /**
   * Valida y descuenta los kilos de cada cosecha. Una cosecha solo puede abastecer
   * jornadas del mismo día o posteriores. Si falla, revierte lo ya descontado
   * (compensación manual, válida sin replica set / transacciones).
   */
  private async reserveItems(input: ItemInput[], date: Date): Promise<DistributionItem[]> {
    const items: DistributionItem[] = []
    try {
      for (const item of input) {
        const harvest = await this.harvests.findById(item.harvestId)
        if (!harvest) throw new NotFoundException('Cosecha', item.harvestId)
        if (bogotaDay(harvest.harvestedAt) > bogotaDay(date)) {
          throw new UnprocessableException(
            `La cosecha de ${harvest.crop.species} es del ${bogotaDay(harvest.harvestedAt)}: no puede abastecer una jornada anterior (${bogotaDay(date)})`,
          )
        }
        if (!(await this.harvests.reserveKg(item.harvestId, item.quantityKg))) {
          throw new UnprocessableException(
            `Stock insuficiente de ${harvest.crop.species}: disponibles ${harvest.availableKg} kg`,
          )
        }
        items.push({ harvest: harvest.id, species: harvest.crop.species, quantityKg: item.quantityKg })
      }
      return items
    } catch (error) {
      await this.releaseItems(items)
      throw error
    }
  }

  private async assertHarvestDates(harvestIds: string[], date: Date): Promise<void> {
    for (const harvestId of harvestIds) {
      const harvest = await this.harvests.findById(harvestId)
      if (harvest && bogotaDay(harvest.harvestedAt) > bogotaDay(date)) {
        throw new UnprocessableException(
          `La jornada usa la cosecha de ${harvest.crop.species} del ${bogotaDay(harvest.harvestedAt)}; la fecha no puede ser anterior`,
        )
      }
    }
  }

  private async releaseItems(items: DistributionItem[]): Promise<void> {
    await Promise.all(items.map((i) => this.harvests.releaseKg(i.harvest, i.quantityKg)))
  }

  /** Vuelve a descontar kilos previamente liberados (deshacer un cambio fallido). */
  private async restoreItems(items: DistributionItem[]): Promise<void> {
    await Promise.all(items.map((i) => this.harvests.reserveKg(i.harvest, i.quantityKg)))
  }
}
