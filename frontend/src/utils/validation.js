import { MAX_DAYS_AHEAD, MAX_GUESTS, MAX_SEATS } from './constants';
import { dayString } from './dates';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EGYPT_MOBILE = /^01[0125][0-9]{8}$/;

export function hasErrors(errors) {
  return Object.values(errors).some(Boolean);
}

function checkEmail(email) {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL.test(email.trim())) return 'Email is not valid';
  return '';
}

export function passwordChecks(password) {
  return {
    length: password.length >= 8,
    letter: /[A-Za-z]/.test(password),
    number: /[0-9]/.test(password),
  };
}

function isWholeNumber(value, min, max) {
  const number = Number(value);
  return value !== '' && Number.isInteger(number) && number >= min && number <= max;
}

export function validateLogin({ email, password }) {
  const errors = {};
  const emailError = checkEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister({ name, email, phone, password, confirm }) {
  const errors = {};

  const cleanName = name.trim();
  if (cleanName.length < 2) errors.name = 'Name must be at least 2 characters';
  else if (cleanName.length > 50) errors.name = 'Name must be at most 50 characters';

  const emailError = checkEmail(email);
  if (emailError) errors.email = emailError;

  if (phone.trim() && !EGYPT_MOBILE.test(phone.trim())) {
    errors.phone = 'Use an Egyptian mobile number, like 01012345678';
  }

  const checks = passwordChecks(password);
  if (!checks.length) errors.password = 'Password must be at least 8 characters';
  else if (!checks.letter || !checks.number) errors.password = 'Password needs at least one letter and one number';

  if (confirm !== password) errors.confirm = 'The two passwords are not the same';

  return errors;
}

export function validateBooking({ date, guests }) {
  const errors = {};

  if (!date) errors.date = 'Pick a date';
  else if (date < dayString(0)) errors.date = 'This date has already passed';
  else if (date > dayString(MAX_DAYS_AHEAD)) errors.date = `You can book up to ${MAX_DAYS_AHEAD} days ahead`;

  if (!isWholeNumber(guests, 1, MAX_GUESTS)) errors.guests = `Guests must be a whole number from 1 to ${MAX_GUESTS}`;

  return errors;
}

export function validateTable({ tableNumber, seats, section }) {
  const errors = {};
  if (!isWholeNumber(tableNumber, 1, Infinity)) errors.tableNumber = 'Table number must be a whole number, 1 or more';
  if (!isWholeNumber(seats, 1, MAX_SEATS)) errors.seats = `Seats must be a whole number from 1 to ${MAX_SEATS}`;
  if (!section) errors.section = 'Pick a section';
  return errors;
}
