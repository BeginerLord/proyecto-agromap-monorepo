import { harvestsApi } from '@/api'
import type { Harvest, HarvestPayload, HarvestQuery, UpdateHarvestPayload } from '@/models'

export const harvestService = {
  list: (query: HarvestQuery) => harvestsApi.list(query),
  get: (id: string) => harvestsApi.get(id),
  create: (payload: HarvestPayload) => harvestsApi.create(payload),
  update: (id: string, payload: UpdateHarvestPayload) => harvestsApi.update(id, payload),
  remove: (id: string) => harvestsApi.remove(id),

  /** Cosechas de un cultivo (para ligar registros de bitácora). */
  async byCrop(cropId: string): Promise<Harvest[]> {
    return (await harvestsApi.list({ cropId, limit: 100 })).data
  },

  /** Etiqueta corta: código COS (si existe) o especie + fecha. */
  label: (harvest: { harvestedAt: string; quantityKg: number; traceability?: { code?: string } }) =>
    `${harvest.traceability?.code ? `${harvest.traceability.code} · ` : ''}${new Date(harvest.harvestedAt).toLocaleDateString('es-CO')} · ${harvest.quantityKg} kg`,

  /** Cosechas con kilos disponibles para la próxima jornada. */
  async available(): Promise<Harvest[]> {
    return (await harvestsApi.list({ onlyAvailable: true, limit: 100 })).data
  },

  availableRatio: (harvest: Harvest) =>
    harvest.quantityKg > 0 ? Math.round((harvest.availableKg / harvest.quantityKg) * 100) : 0,
}
