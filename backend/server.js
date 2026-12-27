const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

async function start() {
  try {
    await connectDB(env.MONGO_URI);
    app.listen(env.PORT, '0.0.0.0', () => {
      console.log(`ReserveIt API running on port ${env.PORT}`);
    });
  } catch (err) {
    console.error('Could not connect to MongoDB. Is mongod running?');
    console.error(err.message);
    process.exit(1);
  }
}

start();
