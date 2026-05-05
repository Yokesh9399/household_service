const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

const JWT_SECRET = process.env.JWT_SECRET || 'household_service_secret_key';

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId);
    
    if (!user || user.isBlocked) {
      return res.status(401).json({ message: 'Invalid token or user blocked.' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token.' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied. Insufficient permissions.' });
    }
    next();
  };
};

const auditLog = (action, resource) => {
  return async (req, res, next) => {
    try {
      if (req.user) {
        await AuditLog.create({
          userId: req.user._id,
          action,
          resource,
          resourceId: req.params.id || req.body._id,
          details: { body: req.body, params: req.params },
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });
      }
    } catch (error) {
      console.error('Audit log error:', error);
    }
    next();
  };
};

module.exports = { auth, authorize, auditLog, JWT_SECRET };