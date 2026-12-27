const jwt = require('jsonwebtoken');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const env = require('../config/env');

function getToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

async function protect(req, res, next) {
  const token = getToken(req);
  if (!token) {
    throw new HttpError(401, 'You need to log in first');
  }

  const payload = jwt.verify(token, env.JWT_SECRET);

  const user = await User.findById(payload.id);
  if (!user) {
    throw new HttpError(401, 'This account no longer exists');
  }

  req.user = user;
  next();
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    throw new HttpError(403, 'Only the restaurant admin can do this');
  }
  next();
}

async function optionalAuth(req, res, next) {
  const token = getToken(req);
  if (token) {
    try {
      const payload = jwt.verify(token, env.JWT_SECRET);
      req.user = await User.findById(payload.id);
    } catch (err) {
    }
  }
  next();
}

module.exports = { protect, adminOnly, optionalAuth };
