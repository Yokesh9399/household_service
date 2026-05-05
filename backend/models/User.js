const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');

const pickFields = (obj, fields) => {
  if (!fields || fields.length === 0) return obj;
  const out = {};
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(obj, field)) {
      out[field] = obj[field];
    }
  }
  if (fields.includes('_id')) out._id = obj._id;
  return out;
};

const parseSelectString = (selectString) => {
  if (!selectString) return null;
  const tokens = selectString.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;
  const include = [];
  const exclude = [];

  for (const token of tokens) {
    if (token.startsWith('-')) exclude.push(token.slice(1));
    else include.push(token);
  }

  return { include, exclude };
};

class Query {
  constructor(executor) {
    this.executor = executor;
    this.options = {
      select: null,
      sort: null,
      limit: null,
      skip: null,
      populate: []
    };
  }

  select(selectString) {
    this.options.select = parseSelectString(selectString);
    return this;
  }

  sort(sortObj) {
    this.options.sort = sortObj;
    return this;
  }

  limit(limit) {
    this.options.limit = Number(limit);
    return this;
  }

  skip(skip) {
    this.options.skip = Number(skip);
    return this;
  }

  populate(path, fields) {
    this.options.populate.push({ path, fields });
    return this;
  }

  async exec() {
    return this.executor(this.options);
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }
}

class UserModel {
  constructor(data = {}, isExisting = false) {
    Object.assign(this, data);
    this._id = data._id || data.id || null;
    this.id = data.id || this._id;
    this._isExisting = isExisting;
    this._originalPassword = data.password;
  }

  static fromDb(user, options = {}) {
    if (!user) return null;
    const mapped = {
      ...user,
      _id: user.id,
      currentJob: user.currentJob || user.currentJobId || null
    };

    let result = mapped;
    if (options.select) {
      const { include, exclude } = options.select;
      if (include.length > 0) {
        result = pickFields(result, include.map((f) => (f === 'id' ? '_id' : f)));
      }
      if (exclude.length > 0) {
        result = { ...result };
        for (const field of exclude) {
          delete result[field];
        }
      }
      if (result.id && !result._id) result._id = result.id;
    }

    return new UserModel(result, true);
  }

  static toPrismaWhere(query = {}) {
    const where = {};

    for (const [key, value] of Object.entries(query)) {
      if (key === '_id' || key === 'id') {
        where.id = value;
      } else if (key === 'currentJob') {
        if (value && typeof value === 'object' && '$exists' in value) {
          where.currentJobId = value.$exists ? { not: null } : null;
        } else {
          where.currentJobId = value;
        }
      } else if (key === 'skills' && typeof value === 'string') {
        where.skills = { has: value };
      } else {
        where[key] = value;
      }
    }

    return where;
  }

  static toPrismaOrderBy(sort = {}) {
    if (!sort) return undefined;
    return Object.entries(sort).map(([field, direction]) => ({
      [field === '_id' ? 'id' : field]: direction === -1 ? 'desc' : 'asc'
    }));
  }

  static find(query = {}) {
    return new Query(async (options) => {
      const users = await prisma.user.findMany({
        where: UserModel.toPrismaWhere(query),
        orderBy: UserModel.toPrismaOrderBy(options.sort),
        skip: options.skip ?? undefined,
        take: options.limit ?? undefined,
        include: {
          kycDocuments: true,
          ...(options.populate.some((p) => p.path === 'currentJob') ? { currentJob: true } : {})
        }
      });

      return users.map((user) => UserModel.fromDb(user, options));
    });
  }

  static findOne(query = {}) {
    return new Query(async (options) => {
      const user = await prisma.user.findFirst({
        where: UserModel.toPrismaWhere(query),
        orderBy: UserModel.toPrismaOrderBy(options.sort),
        include: {
          kycDocuments: true,
          ...(options.populate.some((p) => p.path === 'currentJob') ? { currentJob: true } : {})
        }
      });
      return UserModel.fromDb(user, options);
    });
  }

  static findById(id) {
    return new Query(async (options) => {
      const user = await prisma.user.findUnique({
        where: { id },
        include: {
          kycDocuments: true,
          ...(options.populate.some((p) => p.path === 'currentJob') ? { currentJob: true } : {})
        }
      });
      return UserModel.fromDb(user, options);
    });
  }

  static findByIdAndUpdate(id, update = {}, options = {}) {
    return new Query(async (queryOptions) => {
      const data = { ...update };
      delete data._id;
      delete data.id;

      if (Object.prototype.hasOwnProperty.call(data, 'currentJob')) {
        data.currentJobId = data.currentJob || null;
        delete data.currentJob;
      }

      const user = await prisma.user.update({
        where: { id },
        data,
        include: { kycDocuments: true }
      });

      if (options.new === false) return null;
      return UserModel.fromDb(user, queryOptions);
    });
  }

  static async countDocuments(query = {}) {
    return prisma.user.count({ where: UserModel.toPrismaWhere(query) });
  }

  static async aggregate(pipeline = []) {
    const matchStage = pipeline.find((stage) => stage.$match)?.$match || {};
    const groupStage = pipeline.find((stage) => stage.$group)?.$group;
    if (!groupStage) return [];

    const users = await prisma.user.findMany({
      where: UserModel.toPrismaWhere(matchStage),
      select: { providerStatus: true }
    });

    const groups = new Map();
    for (const user of users) {
      const key = groupStage._id === '$providerStatus' ? user.providerStatus : 'all';
      groups.set(key, (groups.get(key) || 0) + 1);
    }

    return [...groups.entries()].map(([key, count]) => ({ _id: key, count }));
  }

  static async create(data) {
    const model = new UserModel(data, false);
    return model.save();
  }

  async comparePassword(password) {
    return bcrypt.compare(password, this.password);
  }

  toObject() {
    return {
      ...this,
      _id: this._id || this.id
    };
  }

  async save() {
    const data = { ...this };
    delete data._id;
    delete data.id;
    delete data._isExisting;
    delete data._originalPassword;

    if (Object.prototype.hasOwnProperty.call(data, 'currentJob')) {
      data.currentJobId = data.currentJob && typeof data.currentJob === 'object'
        ? data.currentJob.id || data.currentJob._id || null
        : data.currentJob || null;
      delete data.currentJob;
    }

    // Cast string dates to Date objects for Prisma
    ['otpExpiry', 'lastEmergencyReset'].forEach((field) => {
      if (data[field] && typeof data[field] === 'string') {
        data[field] = new Date(data[field]);
      }
    });

    // Hash on create and on password changes.
    if (data.password && (!this._isExisting || data.password !== this._originalPassword)) {
      data.password = await bcrypt.hash(data.password, 12);
    }

    const kycDocuments = Array.isArray(data.kycDocuments) ? data.kycDocuments : null;
    delete data.kycDocuments;

    let saved;
    if (this._isExisting && (this._id || this.id)) {
      saved = await prisma.user.update({
        where: { id: this._id || this.id },
        data,
        include: { kycDocuments: true }
      });

      if (kycDocuments) {
        await prisma.kycDocument.deleteMany({ where: { userId: saved.id } });
        if (kycDocuments.length > 0) {
          await prisma.kycDocument.createMany({
            data: kycDocuments.map((doc) => ({
              userId: saved.id,
              type: doc.type || null,
              url: doc.url || null,
              status: doc.status || 'pending'
            }))
          });
        }
        saved = await prisma.user.findUnique({ where: { id: saved.id }, include: { kycDocuments: true } });
      }
    } else {
      saved = await prisma.user.create({
        data,
        include: { kycDocuments: true }
      });

      if (kycDocuments && kycDocuments.length > 0) {
        await prisma.kycDocument.createMany({
          data: kycDocuments.map((doc) => ({
            userId: saved.id,
            type: doc.type || null,
            url: doc.url || null,
            status: doc.status || 'pending'
          }))
        });
        saved = await prisma.user.findUnique({ where: { id: saved.id }, include: { kycDocuments: true } });
      }
    }

    const mapped = UserModel.fromDb(saved);
    Object.assign(this, mapped);
    this._isExisting = true;
    this._originalPassword = this.password;
    return this;
  }
}

module.exports = UserModel;
