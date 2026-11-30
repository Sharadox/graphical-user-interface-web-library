/** How many decimals a number has, so ticks built from steps of 0.2 read 0.6, not 0.6000000000000001. */
const decimals = (number: number) => (String(number).split(".")[1] ?? "").length;

/**
 * Round ticks from below the lowest value to above the highest, about `count` steps apart: steps of 1, 2, 2.5 or 5
 * times a power of ten. A single value gets a step on either side; nothing at all, 0 to 1.
 *
 * @example
 * niceTicks(0, 87); // [0, 20, 40, 60, 80, 100]
 */
export function niceTicks(lowest: number, highest: number, count = 5): number[] {
  if (lowest === highest) [lowest, highest] = lowest === 0 ? [0, 1] : [lowest - 1, highest + 1];
  const rough = (highest - lowest) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= rough)!;
  const places = decimals(step);
  const first = Math.floor(lowest / step) * step;
  const last = Math.ceil(highest / step) * step;
  const ticks: number[] = [];
  for (let tick = first; tick < last + step / 2; tick += step) ticks.push(Number(tick.toFixed(places)));
  return ticks;
}

/**
 * A linear scale: a value of the domain to its place in the range (either way round). An empty domain maps to the
 * range's start.
 *
 * @example
 * scale([0, 100], [200, 0])(25); // 150
 */
export function scale(
  [domainStart, domainEnd]: readonly [number, number],
  [rangeStart, rangeEnd]: readonly [number, number],
): (value: number) => number {
  const span = domainEnd - domainStart;
  return (value) => (span === 0 ? rangeStart : rangeStart + ((value - domainStart) / span) * (rangeEnd - rangeStart));
}
