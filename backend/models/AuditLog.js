const prisma = require('../lib/prisma');

class Query {
  constructor(executor) {
    this.executor = executor;
    this.options = { populate: [], sort: null, limit: null, skip: null };
  }

  populate(path) {
    this.options.populate.push(path);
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

class AuditLogModel {
  static toWhere(query = {}) {
    const where = {};
    for (const [key, value] of Object.entries(query)) {
      if (key === '_id') where.id = value;
      else where[key] = value;
    }
    return where;
  }

  static toOrderBy(sort = {}) {
    if (!sort) return undefined;
    return Object.entries(sort).map(([field, direction]) => ({
      [field]: direction === -1 ? 'desc' : 'asc'
    }));
  }

  static mapLog(log) {
    if (!log) return null;
    return {
      ...log,
      _id: log.id
    };
  }

  static find(query = {}) {
    return new Query(async (options) => {
      const includeUser = options.populate.includes('userId');
      const logs = await prisma.auditLog.findMany({
        where: AuditLogModel.toWhere(query),
        orderBy: AuditLogModel.toOrderBy(options.sort),
        skip: options.skip ?? undefined,
        take: options.limit ?? undefined,
        include: includeUser
          ? { user: { select: { id: true, name: true, email: true, role: true } } }
          : undefined
      });

      return logs.map((log) => {
        const mapped = AuditLogModel.mapLog(log);
        if (includeUser) {
          mapped.userId = log.user;
          if (mapped.userId) mapped.userId._id = mapped.userId.id;
          delete mapped.user;
        }
        return mapped;
      });
    });
  }

  static async countDocuments(query = {}) {
    return prisma.auditLog.count({ where: AuditLogModel.toWhere(query) });
  }

  static async create(data = {}) {
    const created = await prisma.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        resource: data.resource,
        resourceId: data.resourceId || null,
        details: data.details || null,
        ipAddress: data.ipAddress || null,
        userAgent: data.userAgent || null,
        timestamp: data.timestamp || new Date()
      }
    });
    return AuditLogModel.mapLog(created);
  }
}

module.exports = AuditLogModel;
