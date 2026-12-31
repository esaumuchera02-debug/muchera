export type ProjectMessageOrderKey = { id: string; created_at: string };

/** Compare messages using the same created_at, then id ordering as the database queries. */
export function isProjectMessageNewer(candidate: ProjectMessageOrderKey, current: ProjectMessageOrderKey): boolean {
  const candidateTime = Date.parse(candidate.created_at);
  const currentTime = Date.parse(current.created_at);
  if (!Number.isFinite(candidateTime)) return false;
  if (!Number.isFinite(currentTime)) return true;
  if (candidateTime !== currentTime) return candidateTime > currentTime;
  return candidate.id > current.id;
}
