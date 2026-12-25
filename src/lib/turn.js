export const leafCount = 14;
export function progress(seconds, index) {
  const reverse = seconds % 20 >= 10;
  const order = reverse ? leafCount - 1 - index : index;
  const f = Math.min(1, Math.max(0, ((seconds % 10) - order * 0.2) / 1.4));
  const turn = f * f * (3 - 2 * f);
  return reverse ? 1 - turn : turn;
}
