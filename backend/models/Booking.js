const prisma = require('../lib/prisma');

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
    this.options = { populate: [], select: null, sort: null, limit: null, skip: null };
  }

  populate(path, fields) {
    this.options.populate.push({ path, fields });
    return this;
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

class BookingModel {
  constructor(data = {}, isExisting = false) {
    Object.assign(this, data);
    this._id = data._id || data.id || null;
    this.id = data.id || this._id;
    this._isExisting = isExisting;
  }

  static toPrismaWhere(query = {}) {
    const where = {};

    for (const [key, value] of Object.entries(query)) {
      if (key === '_id' || key === 'id') {
        where.id = value;
      } else if (key === 'customer') {
        where.customerId = value;
      } else if (key === 'provider') {
        if (value && typeof value === 'object' && '$exists' in value) {
          where.providerId = value.$exists ? { not: null } : null;
        } else {
          where.providerId = value;
        }
      } else if (key === 'completedAt' && value && typeof value === 'object') {
        where.completedAt = {};
        if (value.$gte) where.completedAt.gte = value.$gte;
        if (value.$lte) where.completedAt.lte = value.$lte;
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

  static selectFields(obj, select) {
    if (!select) return obj;
    let out = { ...obj };

    if (select.include.length > 0) {
      out = {};
      for (const field of select.include) {
        if (field === '_id') out._id = obj._id;
        else if (Object.prototype.hasOwnProperty.call(obj, field)) out[field] = obj[field];
      }
      if (!out._id && obj._id) out._id = obj._id;
    }

    for (const field of select.exclude) {
      delete out[field];
    }

    return out;
  }

  static fromDb(booking, options = {}) {
    if (!booking) return null;

    const mapped = {
      ...booking,
      _id: booking.id,
      customer: booking.customer || booking.customerId,
      provider: booking.provider || booking.providerId
    };

    const selected = BookingModel.selectFields(mapped, options.select);
    return new BookingModel(selected, true);
  }

  static buildInclude(options) {
    const include = {};
    for (const pop of options.populate) {
      if (pop.path === 'customer') {
        include.customer = {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true,
            averageRating: true
          }
        };
      }
      if (pop.path === 'provider') {
        include.provider = {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true,
            averageRating: true
          }
        };
      }
    }

    return Object.keys(include).length > 0 ? include : undefined;
  }

  static find(query = {}) {
    return new Query(async (options) => {
      const bookings = await prisma.booking.findMany({
        where: BookingModel.toPrismaWhere(query),
        orderBy: BookingModel.toPrismaOrderBy(options.sort),
        skip: options.skip ?? undefined,
        take: options.limit ?? undefined,
        include: BookingModel.buildInclude(options)
      });
      return bookings.map((b) => BookingModel.fromDb(b, options));
    });
  }

  static findOne(query = {}) {
    return new Query(async (options) => {
      const booking = await prisma.booking.findFirst({
        where: BookingModel.toPrismaWhere(query),
        orderBy: BookingModel.toPrismaOrderBy(options.sort),
        include: BookingModel.buildInclude(options)
      });
      return BookingModel.fromDb(booking, options);
    });
  }

  static findById(id) {
    return new Query(async (options) => {
      const booking = await prisma.booking.findUnique({
        where: { id },
        include: BookingModel.buildInclude(options)
      });
      return BookingModel.fromDb(booking, options);
    });
  }

  static async countDocuments(query = {}) {
    return prisma.booking.count({ where: BookingModel.toPrismaWhere(query) });
  }

  static async aggregate(pipeline = []) {
    const match = pipeline.find((stage) => stage.$match)?.$match || {};
    const group = pipeline.find((stage) => stage.$group)?.$group;
    const sort = pipeline.find((stage) => stage.$sort)?.$sort;
    const postMatch = pipeline.filter((stage) => stage.$match).at(-1)?.$match;

    const records = await prisma.booking.findMany({
      where: BookingModel.toPrismaWhere(match),
      select: {
        customerId: true,
        totalPrice: true,
        emergencyFee: true,
        isEmergency: true,
        completedAt: true,
        createdAt: true
      }
    });

    if (!group) return [];

    // Aggregate: total sum only
    if (group._id === null && group.total?.$sum === '$totalPrice') {
      const total = records.reduce((sum, rec) => sum + (rec.totalPrice || 0), 0);
      return [{ _id: null, total }];
    }

    // Aggregate by month/year for earnings
    if (group._id?.month?.$month === '$completedAt' && group._id?.year?.$year === '$completedAt') {
      const grouped = new Map();
      for (const rec of records) {
        if (!rec.completedAt) continue;
        const month = rec.completedAt.getMonth() + 1;
        const year = rec.completedAt.getFullYear();
        const key = `${year}-${month}`;
        if (!grouped.has(key)) {
          grouped.set(key, {
            _id: { month, year },
            totalEarnings: 0,
            jobCount: 0,
            emergencyJobs: 0
          });
        }
        const bucket = grouped.get(key);
        bucket.totalEarnings += rec.totalPrice || 0;
        bucket.jobCount += 1;
        bucket.emergencyJobs += rec.isEmergency ? 1 : 0;
      }

      let out = [...grouped.values()];
      if (sort && sort['_id.year']) {
        out = out.sort((a, b) => {
          if (a._id.year !== b._id.year) return b._id.year - a._id.year;
          return b._id.month - a._id.month;
        });
      }
      return out;
    }

    // Emergency monitoring grouped by customer/month/year
    if (group._id?.customer === '$customer' || group._id?.customer === '$customerId') {
      const grouped = new Map();
      for (const rec of records) {
        const created = rec.createdAt;
        const month = created.getMonth() + 1;
        const year = created.getFullYear();
        const key = `${rec.customerId}-${year}-${month}`;
        if (!grouped.has(key)) {
          grouped.set(key, {
            _id: { customer: rec.customerId, month, year },
            count: 0,
            totalFees: 0
          });
        }
        const bucket = grouped.get(key);
        bucket.count += 1;
        bucket.totalFees += rec.emergencyFee || 0;
      }

      let out = [...grouped.values()];
      if (postMatch?.count?.$gte) {
        out = out.filter((row) => row.count >= postMatch.count.$gte);
      }
      if (sort?.count) {
        out = out.sort((a, b) => b.count - a.count);
      }
      return out;
    }

    return [];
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

    if (Object.prototype.hasOwnProperty.call(data, 'customer')) {
      data.customerId = data.customer && typeof data.customer === 'object'
        ? data.customer.id || data.customer._id
        : data.customer;
      delete data.customer;
    }

    if (Object.prototype.hasOwnProperty.call(data, 'provider')) {
      data.providerId = data.provider && typeof data.provider === 'object'
        ? data.provider.id || data.provider._id
        : data.provider;
      delete data.provider;
    }

    // Cast string dates to Date objects for Prisma
    ['scheduledDate', 'assignedAt', 'startedAt', 'completedAt', 'paidAt'].forEach((field) => {
      if (data[field] && typeof data[field] === 'string') {
        data[field] = new Date(data[field]);
      }
    });

    let saved;
    if (this._isExisting && (this._id || this.id)) {
      saved = await prisma.booking.update({
        where: { id: this._id || this.id },
        data
      });
    } else {
      saved = await prisma.booking.create({ data });
    }

    const mapped = BookingModel.fromDb(saved);
    Object.assign(this, mapped);
    this._isExisting = true;
    return this;
  }
}

module.exports = BookingModel;
