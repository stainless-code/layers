/**
 * Which chapter is in the middle of its place, and how far it is to the next one: 1.5 is
 * half way from the second to the third. `distances` are those of each text from its place.
 */
export const positionOf = (distances: readonly number[]): number => {
  const next = distances.findIndex((distance) => distance > 0);
  if (next === 0) return 0;
  if (next === -1) return distances.length - 1;
  const before = distances[next - 1]!;
  return next - 1 - before / (distances[next]! - before);
};
