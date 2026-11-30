/**
 * Composition root: aquí se instancian y conectan repositorios → servicios → controladores.
 * Es el único lugar que conoce las implementaciones concretas (inyección de dependencias manual).
 */
import { createDefaultRegistry } from './adapters/sensors/index.js'
import { MapboxStaticMapAdapter } from './adapters/maps/index.js'
import { createFileStorage } from './adapters/storage/index.js'
import { env } from './config/env.js'
import {
  AuthController,
  CommentController,
  CropController,
  DashboardController,
  DistributionController,
  FieldLogController,
  HarvestController,
  MediaController,
  PlotController,
  DistrictController,
  PublicController,
  ReportController,
  SensorController,
  UserController,
} from './controllers/index.js'
import {
  CommentRepository,
  CropRepository,
  DeviceRepository,
  DistributionRepository,
  FieldLogRepository,
  HarvestRepository,
  MediaRepository,
  PlotRepository,
  DistrictRepository,
  ReportRepository,
  SensorReadingRepository,
  UserRepository,
} from './repositories/index.js'
import {
  AuthService,
  CommentService,
  CropService,
  DashboardService,
  DistributionService,
  FieldLogService,
  HarvestService,
  MapSnapshotService,
  MediaService,
  PlotService,
  DistrictService,
  PublicService,
  ReportService,
  SensorAlertService,
  SensorService,
  UserService,
} from './services/index.js'
import { BcryptPasswordHasher, tokenService } from './utils/index.js'

// Adapters
export const sensorRegistry = createDefaultRegistry()
/** Backblaze B2 (S3) o disco local según STORAGE_DRIVER; se usa también para servir /uploads. */
export const fileStorage = createFileStorage()

// Repositorios
const repositories = {
  users: new UserRepository(),
  plots: new PlotRepository(),
  districts: new DistrictRepository(),
  crops: new CropRepository(),
  fieldLogs: new FieldLogRepository(),
  harvests: new HarvestRepository(),
  distributions: new DistributionRepository(),
  devices: new DeviceRepository(),
  readings: new SensorReadingRepository(),
  media: new MediaRepository(),
  comments: new CommentRepository(),
  reports: new ReportRepository(),
}

// Servicios
const districtService = new DistrictService(repositories.districts)

const services = {
  districts: districtService,
  auth: new AuthService(repositories.users, new BcryptPasswordHasher(), tokenService),
  users: new UserService(repositories.users, new BcryptPasswordHasher()),
  plots: new PlotService(
    repositories.plots,
    repositories.crops,
    new MapSnapshotService(
      new MapboxStaticMapAdapter({ accessToken: env.mapbox.accessToken, style: env.mapbox.style }),
      fileStorage,
      repositories.plots,
    ),
    districtService,
  ),
  crops: new CropService(repositories.crops, repositories.plots, repositories.harvests),
  fieldLogs: new FieldLogService(repositories.fieldLogs, repositories.crops, repositories.harvests),
  harvests: new HarvestService(repositories.harvests, repositories.crops, repositories.distributions),
  distributions: new DistributionService(
    repositories.distributions,
    repositories.harvests,
    repositories.media,
    repositories.comments,
  ),
  dashboard: new DashboardService(
    repositories.plots,
    repositories.crops,
    repositories.harvests,
    repositories.distributions,
    repositories.fieldLogs,
  ),
  sensors: new SensorService(
    sensorRegistry,
    repositories.devices,
    repositories.readings,
    repositories.plots,
    repositories.crops,
    new SensorAlertService(repositories.fieldLogs, repositories.crops),
  ),
  media: new MediaService(
    repositories.media,
    fileStorage,
    repositories.plots,
    repositories.crops,
    repositories.distributions,
  ),
  reports: new ReportService(repositories.reports),
  comments: new CommentService(repositories.comments, repositories.plots, repositories.distributions),
  public: new PublicService(
    repositories.plots,
    repositories.crops,
    repositories.harvests,
    repositories.distributions,
    repositories.media,
    repositories.comments,
  ),
}

// Controladores
export const controllers = {
  auth: new AuthController(services.auth),
  users: new UserController(services.users),
  plots: new PlotController(services.plots),
  districts: new DistrictController(services.districts),
  crops: new CropController(services.crops),
  fieldLogs: new FieldLogController(services.fieldLogs),
  harvests: new HarvestController(services.harvests),
  distributions: new DistributionController(services.distributions),
  dashboard: new DashboardController(services.dashboard),
  sensors: new SensorController(services.sensors),
  media: new MediaController(services.media),
  comments: new CommentController(services.comments),
  public: new PublicController(services.public, services.comments),
  reports: new ReportController(services.reports),
}

export type Controllers = typeof controllers
