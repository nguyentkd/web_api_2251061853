const jwt = require('jsonwebtoken');
const { ApiError } = require('../errors/handler');

const authenticate = (req, res, next) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return next(new ApiError(401, 'Unauthorized'));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = payload;
    next();
  } catch {
    next(new ApiError(401, 'Invalid token'));
  }
};

const requireAdmin = (req, res, next) => {
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (req.user && req.user.email && adminEmails.includes(req.user.email.toLowerCase())) return next();
  return next(new ApiError(403, 'Forbidden: Admin only'));
};

const allowSelfOrAdmin = (req, res, next) => {
  const targetId = parseInt(req.params.id, 10);
  const isSelf = req.user && req.user.id === targetId;
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const isAdmin = req.user && req.user.email && adminEmails.includes(req.user.email.toLowerCase());
  if (isSelf || isAdmin) return next();
  return next(new ApiError(403, 'Forbidden'));
};

module.exports = { authenticate, requireAdmin, allowSelfOrAdmin };
