export const runs = [5, 7, 6, 7];
export const leafCount = runs.reduce((a, b) => a + b, 0);
const interval = 8,
  half = runs.length * interval;
export function progress(seconds, index) {
  const reverse = seconds % (2 * half) >= half;
  let n = reverse ? leafCount - 1 - index : index,
    group = 0;
  while (group < runs.length - 1 && n >= runs[group]) n -= runs[group++];
  const f = Math.min(
    1,
    Math.max(0, ((seconds % half) - interval * group - n * 0.32) / 1.48),
  );
  const turn = f * f * (3 - 2 * f);
  return reverse ? 1 - turn : turn;
}
