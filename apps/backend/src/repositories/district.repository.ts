import type { District } from '../interfaces/entities/index.js'
import type { CreateDistrictData, IDistrictRepository } from '../interfaces/repositories/index.js'
import { DistrictModel, PlotModel } from '../models/index.js'
import { MongooseRepository } from './base.repository.js'

export class DistrictRepository extends MongooseRepository<District, CreateDistrictData> implements IDistrictRepository {
  constructor() {
    super(DistrictModel, [], { name: 1 })
  }

  async findAll(): Promise<District[]> {
    return this.toEntities(await DistrictModel.find().sort({ name: 1 }).collation({ locale: 'es' }))
  }

  async findByKey(key: string): Promise<District | null> {
    const doc = await DistrictModel.findOne({ key })
    return doc ? this.toEntity(doc) : null
  }

  async plotDistricts(): Promise<string[]> {
    return PlotModel.distinct('location.district')
  }
}
