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

const slotSchema = new mongoose.Schema(
  {
    slotId: {
      type: String,
      required: [true, 'Slot identifier code is required (e.g., A-01-1)'],
      trim: true,
      uppercase: true
    },
    warehouseId: {
      type: String,
      required: [true, 'Warehouse identifier is required (e.g., WH-MOH)'],
      trim: true,
      uppercase: true,
      index: true
    },
    rackId: {
      type: String,
      required: [true, 'Rack ID letter is required (e.g., A)'],
      uppercase: true,
      trim: true
    },
    rackName: {
      type: String,
      trim: true,
      default: ''
    },
    zone: {
      type: String,
      trim: true,
      default: 'General store',
      index: true
    },
    bay: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
      default: 1
    },
    level: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
      default: 1
    },
    distanceFromDock: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
      description: 'Travel distance from dock doors: 1 = closest (fast-pick), 5 = deepest (reserve)'
    },
    maxVolume: {
      type: Number,
      required: [true, 'Slot maximum volume capacity in litres is required'],
      min: [1, 'Maximum volume must be greater than 0'],
      default: 900
    },
    maxWeight: {
      type: Number,
      required: [true, 'Slot maximum weight capacity in kilograms is required'],
      min: [1, 'Maximum weight must be greater than 0'],
      default: 450
    },
    currentVolume: {
      type: Number,
      default: 0,
      min: 0,
      description: 'Current aggregate volume of stored units in litres'
    },
    currentWeight: {
      type: Number,
      default: 0,
      min: 0,
      description: 'Current aggregate weight load in kg'
    },
    status: {
      type: String,
      enum: ['vacant', 'occupied', 'congested'],
      default: 'vacant',
      index: true
    },
    units: [slotUnitSchema]
  },
  {
    timestamps: true
  }
);

// Compound index to guarantee uniqueness of slot per warehouse
slotSchema.index({ warehouseId: 1, slotId: 1 }, { unique: true });

