const express = require('express');
const {
  createReservation,
  getMyReservations,
  getAllReservations,
  getReservation,
  updateReservation,
  cancelReservation,
  updateStatus,
  deleteReservation,
} = require('../controllers/reservationController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', createReservation);
router.get('/my', getMyReservations);
router.put('/:id', updateReservation);
router.patch('/:id', updateReservation);
router.patch('/:id/cancel', cancelReservation);

router.get('/', adminOnly, getAllReservations);
router.patch('/:id/status', adminOnly, updateStatus);
router.delete('/:id', adminOnly, deleteReservation);

router.get('/:id', getReservation);

module.exports = router;
