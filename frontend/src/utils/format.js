export function label(word) {
  if (!word) return '';
  return word.length <= 3 ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1);
}

export function tableCode(tableNumber) {
  return `T${String(tableNumber).padStart(2, '0')}`;
}

export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}
