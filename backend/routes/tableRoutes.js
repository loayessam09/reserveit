const express = require('express');
const {
  getTables,
  getAvailableTables,
  getSlots,
  getTable,
  createTable,
  updateTable,
  deleteTable,
} = require('../controllers/tableController');
const { protect, adminOnly, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, getTables);
router.get('/available', getAvailableTables);
router.get('/slots', getSlots);
router.get('/:id', getTable);

router.post('/', protect, adminOnly, createTable);
router.put('/:id', protect, adminOnly, updateTable);
router.patch('/:id', protect, adminOnly, updateTable);
router.delete('/:id', protect, adminOnly, deleteTable);

module.exports = router;
