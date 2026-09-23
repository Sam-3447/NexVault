require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Slot, Item } = require('../models');

const RACK_PLANS = {
  'WH-MOH': [
    { id: 'A', name: 'Rack A', zone: 'Fast-pick', distanceFromDock: 1, maxVolume: 900, maxWeight: 450 },
    { id: 'F', name: 'Rack F', zone: 'Outbound stage', distanceFromDock: 1, maxVolume: 600, maxWeight: 300 },
    { id: 'C', name: 'Rack C', zone: 'Cold zone', distanceFromDock: 2, maxVolume: 800, maxWeight: 400 },
    { id: 'B', name: 'Rack B', zone: 'Bulk overrun', distanceFromDock: 3, maxVolume: 1400, maxWeight: 900 },
    { id: 'E', name: 'Rack E', zone: 'Returns staging', distanceFromDock: 4, maxVolume: 700, maxWeight: 350 },
    { id: 'D', name: 'Rack D', zone: 'Reserve cage', distanceFromDock: 5, maxVolume: 1200, maxWeight: 700 }
  ],
  'WH-CHD': [
    { id: 'A', name: 'Rack A', zone: 'Fast-pick', distanceFromDock: 1, maxVolume: 800, maxWeight: 400 },
    { id: 'B', name: 'Rack B', zone: 'Outbound stage', distanceFromDock: 2, maxVolume: 700, maxWeight: 350 },
    { id: 'C', name: 'Rack C', zone: 'General store', distanceFromDock: 3, maxVolume: 1100, maxWeight: 650 },
    { id: 'D', name: 'Rack D', zone: 'Reserve cage', distanceFromDock: 4, maxVolume: 1000, maxWeight: 600 },
    { id: 'E', name: 'Rack E', zone: 'Deep store', distanceFromDock: 5, maxVolume: 1300, maxWeight: 800 }
  ],
  'WH-PAT': [
    { id: 'A', name: 'Rack A', zone: 'Fast-pick', distanceFromDock: 1, maxVolume: 700, maxWeight: 350 },
    { id: 'B', name: 'Rack B', zone: 'Bulk overrun', distanceFromDock: 2, maxVolume: 1500, maxWeight: 950 },
    { id: 'C', name: 'Rack C', zone: 'Deep store', distanceFromDock: 4, maxVolume: 1400, maxWeight: 900 },
    { id: 'D', name: 'Rack D', zone: 'Reserve cage', distanceFromDock: 5, maxVolume: 1200, maxWeight: 700 }
  ]
};

const SEED_ITEMS = [
  { sku: 'SKU-88213', name: 'Pallet wrap', length: 100, width: 80, height: 70, weight: 22, velocity: 'fast', fragile: false },
  { sku: 'SKU-40410', name: 'Carton stock', length: 80, width: 60, height: 60, weight: 14, velocity: 'fast', fragile: false },
  { sku: 'SKU-21877', name: 'Label rolls', length: 40, width: 40, height: 30, weight: 4, velocity: 'fast', fragile: false },
  { sku: 'SKU-12190', name: 'Bin flats', length: 120, width: 80, height: 40, weight: 11, velocity: 'medium', fragile: false },
  { sku: 'SKU-63155', name: 'Cold packs', length: 90, width: 70, height: 50, weight: 16, velocity: 'medium', fragile: false },
  { sku: 'SKU-47720', name: 'Returns cartons', length: 70, width: 50, height: 50, weight: 8, velocity: 'medium', fragile: false },
  { sku: 'SKU-73004', name: 'Spare motors', length: 60, width: 60, height: 60, weight: 28, velocity: 'slow', fragile: false },
  { sku: 'SKU-55021', name: 'Glass panels', length: 100, width: 70, height: 40, weight: 20, velocity: 'slow', fragile: true },
  { sku: 'SKU-30112', name: 'Retail cartons', length: 80, width: 60, height: 50, weight: 12, velocity: 'fast', fragile: false },
  { sku: 'SKU-66840', name: 'Shelf brackets', length: 90, width: 50, height: 40, weight: 19, velocity: 'medium', fragile: false },
  { sku: 'SKU-90355', name: 'Bulk sacks', length: 110, width: 90, height: 60, weight: 34, velocity: 'slow', fragile: false }
];

async function seedWarehouseData() {
  try {
    await connectDB();
    console.log('[Seed] Connected to MongoDB');

