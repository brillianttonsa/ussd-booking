/**
 * Round numbers for a chart axis, from 0 to at least `max`:
 * ticks(130) -> [0, 50, 100, 150]. Steps are 1, 2 or 5 times a power of ten.
 */
export function ticks(max: number, target = 4): number[] {
  const rough = Math.max(max, 1) / target
  const power = 10 ** Math.floor(Math.log10(rough))
  const factor = [1, 2, 5, 10].find((n) => n * power >= rough) ?? 10
  const step = Math.max(1, factor * power) // orders are whole numbers
  const count = Math.max(1, Math.ceil(max / step))
  return Array.from({ length: count + 1 }, (_, index) => index * step)
}
