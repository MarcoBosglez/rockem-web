// Stand-in for the engine's RNG::range.

/** Random float in [min, max). */
export function range(min, max) {
  return min + Math.random() * (max - min);
}

/** Random integer in [min, max], inclusive like RNG::range for integers. */
export function rangeInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}
