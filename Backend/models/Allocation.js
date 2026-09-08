const mongoose = require('mongoose');

const placedUnitSchema = new mongoose.Schema(
  {
    unitRef: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    sku: {
      type: String,
      required: true,
      trim: true
    },
    name: {
      type: String,
      default: ''
    },
    slotId: {
      type: String,
      required: true,
      trim: true
    },
    rackId: {
      type: String,
      default: ''
    },
    rackName: {
      type: String,
      default: ''
    },
    zone: {
      type: String,
      default: ''
    },
    distanceFromDock: {
      type: Number,
      default: 1
    },
    volume: {
      type: Number,
      required: true
    },
    weight: {
      type: Number,
      required: true
    },
    ruleApplied: {
      type: String,
      enum: ['Velocity', 'Tightest fit', 'Fallback', 'Manual Transfer'],
      default: 'Tightest fit'
    },
    explanation: {
      type: String,
      default: ''
    },
    queuePosition: {
      type: Number,
      default: 1
    },
    placedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

