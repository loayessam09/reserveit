const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: Number,
      required: [true, 'Table number is required'],
      unique: true,
      min: [1, 'Table number must be 1 or more'],
      validate: {
        validator: Number.isInteger,
        message: 'Table number must be a whole number',
      },
    },
    seats: {
      type: Number,
      required: [true, 'Number of seats is required'],
      min: [1, 'A table needs at least 1 seat'],
      max: [12, 'A table can have at most 12 seats'],
      validate: {
        validator: Number.isInteger,
        message: 'Seats must be a whole number',
      },
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
      lowercase: true,
      enum: { values: ['indoor', 'outdoor', 'vip'], message: 'Section must be indoor, outdoor or vip' },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Table', tableSchema);
