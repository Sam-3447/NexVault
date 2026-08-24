const mongoose = require('mongoose');

const slotUnitSchema = new mongoose.Schema(
  {
    ref: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item'
    },
    dimensions: {
      l: { type: Number, default: 0 },
      w: { type: Number, default: 0 },
      h: { type: Number, default: 0 }
    },
    volume: {
      type: Number,
      required: true,
      min: 0,
      description: 'Volume of individual unit in litres'
    },
    weight: {
      type: Number,
      required: true,
      min: 0,
      description: 'Weight of individual unit in kg'
    },
    velocity: {
      type: String,
      enum: ['fast', 'medium', 'slow'],
      default: 'medium'
    },
    fragile: {
      type: Boolean,
      default: false
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

