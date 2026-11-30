import { ROLES } from '../constants/roles.js'
import type { CreateFieldLogDto, FieldLogQueryDto, UpdateFieldLogDto } from '../dtos/index.js'
import { BadRequestException, ForbiddenException, NotFoundException } from '../exceptions/index.js'
import type { AuthUser } from '../interfaces/common/auth.interface.js'
import type { PaginatedResult } from '../interfaces/common/pagination.interface.js'
import type { FieldLog } from '../interfaces/entities/index.js'
import type {
  CreateFieldLogData,
  ICropRepository,
  IFieldLogRepository,
  IHarvestRepository,
} from '../interfaces/repositories/index.js'
import type { IFieldLogService } from '../interfaces/services/index.js'
import { compact, resolvePagination, searchFilter, toDate, toPaginated } from '../utils/index.js'

export class FieldLogService implements IFieldLogService {
  constructor(
    private readonly logs: IFieldLogRepository,
    private readonly crops: ICropRepository,
    private readonly harvests: IHarvestRepository,
  ) {}

  async list(query: FieldLogQueryDto): Promise<PaginatedResult<FieldLog>> {
    const pagination = resolvePagination(query)
    const filter = {
      ...searchFilter(query.search, ['description']),
      ...(query.cropId && { crop: query.cropId }),
      ...(query.plotId && { plot: query.plotId }),
      ...(query.harvestId && { harvest: query.harvestId }),
      ...(query.type && { type: query.type }),
      ...(query.source && { source: query.source }),
    }
    return toPaginated(await this.logs.findMany({ ...pagination, filter }), pagination)
  }

  async getById(id: string): Promise<FieldLog> {
    const log = await this.logs.findById(id)
    if (!log) throw new NotFoundException('Registro de bitácora', id)
    return log
  }

  async create(dto: CreateFieldLogDto, actor: AuthUser): Promise<FieldLog> {
    if (dto.type === 'sensor_alert') {
      throw new BadRequestException('Las alertas de sensor solo las registra el sistema')
    }
    const crop = await this.crops.findById(dto.cropId)
    if (!crop) throw new NotFoundException('Cultivo', dto.cropId)
    const harvest = dto.harvestId ? await this.resolveHarvest(dto.harvestId, crop.id) : null
    return this.logs.create({
      crop: crop.id,
      plot: crop.plot.id,
      harvest,
      date: toDate(dto.date) ?? new Date(),
      type: dto.type,
      description: dto.description,
      photos: dto.photos ?? [],
      author: actor.id,
    })
  }

  async update(id: string, dto: UpdateFieldLogDto, actor: AuthUser): Promise<FieldLog> {
    const current = await this.assertCanModify(id, actor)
    const { cropId, harvestId, ...rest } = dto

    // Cambio de cultivo: el predio se toma del nuevo cultivo
    let cropData: { crop: string; plot: string } | undefined
    if (cropId && cropId !== current.crop.id) {
      const crop = await this.crops.findById(cropId)
      if (!crop) throw new NotFoundException('Cultivo', cropId)
      cropData = { crop: crop.id, plot: crop.plot.id }
    }
    const targetCropId = cropData?.crop ?? current.crop.id

    // harvestId: undefined = no cambia · null = quitar la cosecha · id = asociar
    let harvest: string | null | undefined
    if (harvestId === null) harvest = null
    else if (harvestId) harvest = await this.resolveHarvest(harvestId, targetCropId)
    else if (cropData && current.harvest) harvest = null // la cosecha anterior era de otro cultivo

    const log = await this.logs.updateById(
      id,
      compact({ ...rest, ...cropData, harvest, date: toDate(dto.date) }) as Partial<CreateFieldLogData>,
    )
    if (!log) throw new NotFoundException('Registro de bitácora', id)
    return log
  }

  async remove(id: string, actor: AuthUser): Promise<void> {
    await this.assertCanModify(id, actor)
    await this.logs.deleteById(id)
  }

  /** Solo el autor o un administrador pueden modificar un registro. */
  private async assertCanModify(id: string, actor: AuthUser): Promise<FieldLog> {
    const log = await this.getById(id)
    if (log.author?.id !== actor.id && actor.role !== ROLES.ADMIN) {
      throw new ForbiddenException('Solo el autor puede modificar este registro')
    }
    return log
  }

  /** Valida que la cosecha exista y pertenezca al cultivo del registro. */
  private async resolveHarvest(harvestId: string, cropId: string): Promise<string> {
    const harvest = await this.harvests.findById(harvestId)
    if (!harvest) throw new NotFoundException('Cosecha', harvestId)
    if (harvest.crop.id !== cropId) {
      throw new BadRequestException('La cosecha seleccionada no pertenece al cultivo del registro')
    }
    return harvest.id
  }
}
