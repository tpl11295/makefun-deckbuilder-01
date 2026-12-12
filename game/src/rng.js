// Seeded RNG for The Drowned Lantern. Every run is driven by one mulberry32 stream so a
// seed always replays the same map, encounters, draws and rewards (screenshot scenes rely on it).

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, n). */
export function randInt(rng, n) {
  return Math.floor(rng() * n);
}

/** Fisher-Yates shuffle, in place, driven by the seeded rng. */
export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/** Pick one element of a non-empty array. */
export function pick(rng, arr) {
  return arr[randInt(rng, arr.length)];
}

/** Pick `count` distinct elements (or fewer if the array is short). */
export function pickDistinct(rng, arr, count) {
  const copy = arr.slice();
  shuffle(rng, copy);
  return copy.slice(0, Math.min(count, copy.length));
}
