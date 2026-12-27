try {
  process.loadEnvFile();
} catch (err) {
}

const env = {
  PORT: process.env.PORT || 5000,
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/reserveit',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_only_secret_change_me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET is not set in .env, using the development secret.');
}

module.exports = env;
