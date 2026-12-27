const mongoose = require('mongoose');
const { TIME_SLOTS, RESERVATION_STATUSES } = require('../config/constants');

const reservationSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Customer is required'],
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: [true, 'Table is required'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    time: {
      type: String,
      required: [true, 'Time is required'],
      enum: { values: TIME_SLOTS, message: `Time must be one of: ${TIME_SLOTS.join(', ')}` },
    },
    guests: {
      type: Number,
      required: [true, 'Number of guests is required'],
      min: [1, 'At least 1 guest'],
      max: [12, 'At most 12 guests'],
      validate: {
        validator: Number.isInteger,
        message: 'Guests must be a whole number',
      },
    },
    note: {
      type: String,
      trim: true,
      maxlength: [200, 'Note must be at most 200 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: { values: RESERVATION_STATUSES, message: 'Status is not valid' },
      default: 'pending',
    },
  },
  { timestamps: true }
);

reservationSchema.index({ table: 1, date: 1, time: 1 });
reservationSchema.index({ customer: 1, date: -1 });

module.exports = mongoose.model('Reservation', reservationSchema);
