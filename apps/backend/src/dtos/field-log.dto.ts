import Type, { type Static } from 'typebox'
import { FIELD_LOG_SOURCES, FIELD_LOG_TYPES } from '../constants/domain.js'
import {
  CropRefDto,
  DateTime,
  DateTimeInput,
  HarvestRefDto,
  ObjectId,
  Paginated,
  PaginationQueryDto,
  PlotRefDto,
  StringEnum,
  TimestampsDto,
  UserRefDto,
} from './common.dto.js'
import { RecordTraceabilityDto } from './traceability.dto.js'

export const FieldLogTypeDto = StringEnum(FIELD_LOG_TYPES)

export const CreateFieldLogDto = Type.Object(
  {
    cropId: ObjectId,
    /** Cosecha relacionada (opcional). Debe pertenecer al cultivo del registro. */
    harvestId: Type.Optional(Type.Union([ObjectId, Type.Null()])),
    date: Type.Optional(DateTimeInput),
    type: FieldLogTypeDto,
    description: Type.String({ minLength: 3, maxLength: 2000 }),
    photos: Type.Optional(Type.Array(Type.String({ format: 'uri' }), { maxItems: 10 })),
  },
  { additionalProperties: false },
)
export type CreateFieldLogDto = Static<typeof CreateFieldLogDto>

export const UpdateFieldLogDto = Type.Partial(CreateFieldLogDto, {
  additionalProperties: false,
  minProperties: 1,
})
export type UpdateFieldLogDto = Static<typeof UpdateFieldLogDto>

export const FieldLogQueryDto = Type.Object({
  ...PaginationQueryDto.properties,
  cropId: Type.Optional(ObjectId),
  plotId: Type.Optional(ObjectId),
  harvestId: Type.Optional(ObjectId),
  type: Type.Optional(FieldLogTypeDto),
  source: Type.Optional(StringEnum(FIELD_LOG_SOURCES)),
})
export type FieldLogQueryDto = Static<typeof FieldLogQueryDto>

export const FieldLogResponseDto = Type.Object({
  id: Type.String(),
  crop: CropRefDto,
  plot: PlotRefDto,
  harvest: Type.Optional(Type.Union([HarvestRefDto, Type.Null()])),
  date: DateTime,
  type: FieldLogTypeDto,
  description: Type.String(),
  photos: Type.Array(Type.String()),
  author: Type.Optional(UserRefDto),
  source: StringEnum(FIELD_LOG_SOURCES),
  sensor: Type.Optional(
    Type.Object({
      device: Type.String(),
      deviceName: Type.String(),
      metric: Type.String(),
      value: Type.Number(),
      unit: Type.Optional(Type.String()),
      condition: StringEnum(['low', 'high'] as const),
      threshold: Type.Number(),
      recordedAt: DateTime,
    }),
  ),
  traceability: Type.Optional(RecordTraceabilityDto),
  ...TimestampsDto,
})

export const FieldLogListResponseDto = Paginated(FieldLogResponseDto)
