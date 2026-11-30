import type {
  CreateCropDto,
  CreateDeviceDto,
  CreateDistributionDto,
  CreateFieldLogDto,
  CreateHarvestDto,
  CreatePlotDto,
  CropQueryDto,
  DashboardSummaryDto,
  DistributionQueryDto,
  FieldLogQueryDto,
  HarvestQueryDto,
  IngestResultDto,
  LoginDto,
  PlotQueryDto,
  ReadingQueryDto,
  RegisterDto,
  UpdateCropDto,
  UpdateDeviceDto,
  UpdateDistributionDto,
  UpdateHarvestDto,
  UpdateFieldLogDto,
  UpdatePlotDto,
  UpdateUserDto,
  ChangeOwnPasswordDto,
  CreateUserDto,
  SetPasswordDto,
  UserQueryDto,
  PaginationQueryDto,
  CommentQueryDto,
  CreatePublicCommentDto,
  MediaQueryDto,
  ModerateCommentDto,
  PublicCommentQueryDto,
  PublicGalleryQueryDto,
  PublicDistributionDto,
  PublicMediaDto,
  PublicOverviewDto,
  PublicPlotDetailDto,
  PublicPlotDto,
  UpdateMediaDto,
  UploadMediaFields,
} from '../../dtos/index.js'
import type { AuthTokens, AuthUser } from '../common/auth.interface.js'
import type { PaginatedResult } from '../common/pagination.interface.js'
import type {
  Comment,
  Crop,
  Device,
  District,
  Distribution,
  FieldLog,
  Harvest,
  Media,
  Plot,
  SensorReading,
  User,
} from '../entities/index.js'

export * from './security.interface.js'

export interface AuthSession {
  user: User
  tokens: AuthTokens
}

export interface IAuthService {
  register(dto: RegisterDto): Promise<AuthSession>
  login(dto: LoginDto): Promise<AuthSession>
  refresh(refreshToken: string | undefined): Promise<AuthSession>
  logout(userId: string): Promise<void>
  me(userId: string): Promise<User>
  /** Cambia la contraseña propia (exige la actual), cierra las demás sesiones y emite una nueva. */
  changePassword(userId: string, dto: ChangeOwnPasswordDto): Promise<AuthSession>
}

export interface IUserService {
  list(query: UserQueryDto): Promise<PaginatedResult<User>>
  getById(id: string): Promise<User>
  create(dto: CreateUserDto, actor: AuthUser): Promise<User>
  update(id: string, dto: UpdateUserDto, actor: AuthUser): Promise<User>
  setPassword(id: string, dto: SetPasswordDto, actor: AuthUser): Promise<void>
  remove(id: string, actor: AuthUser): Promise<void>
}

export interface IPlotService {
  list(query: PlotQueryDto): Promise<PaginatedResult<Plot>>
  getById(id: string): Promise<Plot>
  create(dto: CreatePlotDto, actor: AuthUser): Promise<Plot>
  update(id: string, dto: UpdatePlotDto): Promise<Plot>
  remove(id: string): Promise<void>
}

export interface ICropService {
  list(query: CropQueryDto): Promise<PaginatedResult<Crop>>
  getById(id: string): Promise<Crop>
  create(dto: CreateCropDto, actor: AuthUser): Promise<Crop>
  update(id: string, dto: UpdateCropDto): Promise<Crop>
  remove(id: string): Promise<void>
}

export interface IFieldLogService {
  list(query: FieldLogQueryDto): Promise<PaginatedResult<FieldLog>>
  getById(id: string): Promise<FieldLog>
  create(dto: CreateFieldLogDto, actor: AuthUser): Promise<FieldLog>
  update(id: string, dto: UpdateFieldLogDto, actor: AuthUser): Promise<FieldLog>
  remove(id: string, actor: AuthUser): Promise<void>
}

export interface IHarvestService {
  list(query: HarvestQueryDto): Promise<PaginatedResult<Harvest>>
  getById(id: string): Promise<Harvest>
  create(dto: CreateHarvestDto, actor: AuthUser): Promise<Harvest>
  update(id: string, dto: UpdateHarvestDto): Promise<Harvest>
  remove(id: string): Promise<void>
}

export interface IDistributionService {
  list(query: DistributionQueryDto): Promise<PaginatedResult<Distribution>>
  getById(id: string): Promise<Distribution>
  create(dto: CreateDistributionDto, actor: AuthUser): Promise<Distribution>
  update(id: string, dto: UpdateDistributionDto): Promise<Distribution>
  remove(id: string): Promise<void>
}

export interface IDashboardService {
  summary(horizonDays: number): Promise<DashboardSummaryDto>
}

export interface ProviderInfo {
  key: string
  displayName: string
  configured: boolean
  isDefault: boolean
}

export interface ISensorService {
  providers(): {
    enabled: boolean
    alertsEnabled: boolean
    defaultThresholds: Record<string, import('../../constants/domain.js').MetricThreshold>
    providers: ProviderInfo[]
  }
  listDevices(query: PaginationQueryDto): Promise<PaginatedResult<Device>>
  getDevice(id: string): Promise<Device>
  createDevice(dto: CreateDeviceDto): Promise<Device>
  updateDevice(id: string, dto: UpdateDeviceDto): Promise<Device>
  removeDevice(id: string): Promise<void>
  listReadings(deviceId: string, query: ReadingQueryDto): Promise<PaginatedResult<SensorReading>>
  syncDevice(deviceId: string): Promise<IngestResultDto>
  ingest(provider: string, payload: unknown): Promise<IngestResultDto>
}

export interface UploadedFile {
  buffer: Buffer
  originalName: string
}

export interface IMediaService {
  list(query: MediaQueryDto): Promise<PaginatedResult<Media>>
  upload(file: UploadedFile, fields: UploadMediaFields, actor: AuthUser): Promise<Media>
  update(id: string, dto: UpdateMediaDto, actor: AuthUser): Promise<Media>
  remove(id: string, actor: AuthUser): Promise<void>
}

export interface ICommentService {
  list(query: CommentQueryDto): Promise<PaginatedResult<Comment>>
  stats(): Promise<Record<string, number>>
  submit(dto: CreatePublicCommentDto, ip: string): Promise<{ message: string; status: Comment['status'] }>
  moderate(id: string, dto: ModerateCommentDto, actor: AuthUser): Promise<Comment>
  remove(id: string): Promise<void>
}

/** Lectura pública (sin autenticación) con datos depurados. */
export interface IPublicService {
  overview(): Promise<PublicOverviewDto>
  plots(): Promise<{ data: PublicPlotDto[] }>
  plot(id: string): Promise<PublicPlotDetailDto>
  distributions(query: PaginationQueryDto): Promise<PaginatedResult<PublicDistributionDto>>
  gallery(query: PublicGalleryQueryDto): Promise<PublicMediaDto[]>
  comments(query: PublicCommentQueryDto): Promise<PaginatedResult<Comment>>
}

export interface IReportService {
  summary(query: import('../../dtos/index.js').ReportQueryDto): Promise<import('../../dtos/index.js').ReportSummaryDto>
}

/** Retroalimentación sensores → bitácora (alertas por lecturas fuera de rango). */
export interface ISensorAlertService {
  thresholdsFor(device: Pick<Device, 'thresholds'>): Record<string, import('../../constants/domain.js').MetricThreshold>
  evaluate(device: Device, readings: import('../repositories/index.js').CreateSensorReadingData[]): Promise<number>
}

/** Imagen estática del predio (una petición a Mapbox por ubicación). */
export interface IMapSnapshotService {
  isEnabled(): boolean
  ensure(plot: Plot): Promise<Plot>
  remove(plot: Plot): Promise<void>
}

export interface IDistrictService {
  list(): Promise<District[]>
  ensure(name: string, actor?: AuthUser): Promise<District>
}
