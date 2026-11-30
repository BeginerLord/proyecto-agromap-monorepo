import type { CropRef, HarvestRef, ISODate, PaginationQuery, PlotRef, Timestamps, UserRef } from './common.model'
import type { RecordTraceability } from './traceability.model'

export type FieldLogType =
  | 'sowing'
  | 'irrigation'
  | 'fertilization'
  | 'pest_control'
  | 'weeding'
  | 'observation'
  | 'harvest'
  | 'sensor_alert'
  | 'other'

export type FieldLogSource = 'manual' | 'sensor'

export interface SensorAlertInfo {
  device: string
  deviceName: string
  metric: string
  value: number
  unit?: string
  condition: 'low' | 'high'
  threshold: number
  recordedAt: ISODate
}

export interface FieldLog extends Timestamps {
  id: string
  crop: CropRef
  plot: PlotRef
  /** Cosecha relacionada (opcional). */
  harvest?: HarvestRef | null
  date: ISODate
  type: FieldLogType
  description: string
  photos: string[]
  /** Ausente en las alertas generadas por sensores. */
  author?: UserRef
  source: FieldLogSource
  sensor?: SensorAlertInfo
  traceability?: RecordTraceability
}

export interface FieldLogPayload {
  cropId: string
  /** null = quitar la cosecha relacionada al editar. */
  harvestId?: string | null
  date?: ISODate
  type: FieldLogType
  description: string
  photos?: string[]
}

export interface FieldLogQuery extends PaginationQuery {
  cropId?: string
  plotId?: string
  harvestId?: string
  type?: FieldLogType
  source?: FieldLogSource
}
