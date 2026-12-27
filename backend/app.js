const express = require('express');
const cors = require('./middleware/cors');
const logger = require('./middleware/logger');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const tableRoutes = require('./routes/tableRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const { TIME_SLOTS, SECTIONS } = require('./config/constants');

const app = express();

app.use(cors);
app.use(express.json());
if (process.env.NODE_ENV !== 'test') app.use(logger);

app.get('/', (req, res) => {
  res.json({ message: 'ReserveIt API is running. All routes start with /api' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/config', (req, res) => {
  res.json({ timeSlots: TIME_SLOTS, sections: SECTIONS });
});

app.use('/api/auth', authRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/reservations', reservationRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
