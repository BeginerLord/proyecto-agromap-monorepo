import type { ISODate, PaginationQuery, PlotRef, Timestamps, UserRef } from './common.model'
import type { CropTraceability } from './traceability.model'

export type CropStatus = 'planned' | 'planted' | 'growing' | 'harvesting' | 'finished' | 'lost'

export interface Crop extends Timestamps {
  id: string
  plot: PlotRef
  species: string
  variety?: string
  status: CropStatus
  plantedAt?: ISODate
  expectedHarvestAt?: ISODate
  cycleDays?: number
  areaM2?: number
  plantCount?: number
  /** Cantidad del cultivo en kilogramos. */
  quantityKg?: number
  notes?: string
  traceability?: CropTraceability
  createdBy?: UserRef
}

export interface CropPayload {
  plotId: string
  species: string
  variety?: string
  status?: CropStatus
  plantedAt?: ISODate
  expectedHarvestAt?: ISODate
  cycleDays?: number
  areaM2?: number
  plantCount?: number
  quantityKg?: number
  notes?: string
}

export type UpdateCropPayload = Partial<Omit<CropPayload, 'plotId'>>

export interface CropQuery extends PaginationQuery {
  plotId?: string
  status?: CropStatus
}
