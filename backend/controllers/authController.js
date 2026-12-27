const jwt = require('jsonwebtoken');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const env = require('../config/env');

function createToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function checkPasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 8) {
    throw new HttpError(400, 'Password must be at least 8 characters');
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new HttpError(400, 'Password must contain at least one letter and one number');
  }
}

async function register(req, res) {
  const { name, email, password, phone } = req.body;

  checkPasswordStrength(password);

  if (email && (await User.exists({ email: String(email).toLowerCase().trim() }))) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password, phone });

  res.status(201).json({ token: createToken(user), user });
}

async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new HttpError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

  if (!user || !(await user.checkPassword(password))) {
    throw new HttpError(401, 'Email or password is wrong');
  }

  res.json({ token: createToken(user), user });
}

async function getMe(req, res) {
  res.json({ user: req.user });
}

async function updateMe(req, res) {
  const { name, phone } = req.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();
  res.json({ user: req.user });
}

async function logout(req, res) {
  res.json({ message: 'Logged out' });
}

module.exports = { register, login, getMe, updateMe, logout };
