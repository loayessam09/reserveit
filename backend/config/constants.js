const TIME_SLOTS = ['13:00', '15:00', '17:00', '19:00', '21:00'];

const ACTIVE_STATUSES = ['pending', 'confirmed'];

const RESERVATION_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled'];

const SECTIONS = ['indoor', 'outdoor', 'vip'];

const MAX_DAYS_AHEAD = 60;

module.exports = { TIME_SLOTS, ACTIVE_STATUSES, RESERVATION_STATUSES, SECTIONS, MAX_DAYS_AHEAD };
