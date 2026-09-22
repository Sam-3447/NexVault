const express = require('express');
const router = express.Router();
const {
  allocateStock,
  getWarehouseSlots,
  getWarehouseAllocations,
  getWarehouseFull,
  removeStock,
  transferStock,
  resetWarehouse,
  syncWarehouseState,
  renameWarehouse,
  getCompanyWarehouses
} = require('../controllers/warehouseController');

// CE2 Core Allocation Endpoint: POST /api/warehouse/allocate
router.post('/allocate', allocateStock);

// Stock transfer between slots
router.post('/transfer', transferStock);

// Rename warehouse in MongoDB
router.post('/rename', renameWarehouse);

