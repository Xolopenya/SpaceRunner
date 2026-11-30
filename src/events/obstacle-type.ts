export const OBSTACLE_TYPES = ['asteroid', 'metal_debris', 'mine', 'station', 'unknown'] as const;
export type ObstacleType = typeof OBSTACLE_TYPES[number];

export function obstacleType(kind: number): ObstacleType {
  if (kind === 0 || kind === 1) return 'asteroid';
  if (kind === 2) return 'metal_debris';
  if (kind === 9) return 'mine';
  if (kind === 4 || kind === 5 || kind === 6 || kind === 7 || kind === 8) return 'station';
  return 'unknown';
}
