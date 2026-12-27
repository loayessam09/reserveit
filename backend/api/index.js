const mongoose = require('mongoose');
const env = require('../config/env');
const connectDB = require('../config/db');
const app = require('../app');

let connecting = null;

async function handler(req, res) {
  if (mongoose.connection.readyState !== 1) {
    if (!connecting) {
      connecting = connectDB(env.MONGO_URI).finally(() => {
        connecting = null;
      });
    }
    try {
      await connecting;
    } catch (err) {
      console.error('Could not connect to MongoDB:', err.message);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ message: 'Could not connect to the database' }));
    }
  }
  return app(req, res);
}

module.exports = handler;
