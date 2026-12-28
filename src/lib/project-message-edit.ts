/** The sender may edit a text message for strictly less than 13 minutes after sending. */
export const PROJECT_MESSAGE_EDIT_WINDOW_MS = 13 * 60 * 1000;

export function canEditProjectMessage(createdAt: string, now = Date.now()): boolean {
  const sentAt = Date.parse(createdAt);
  return Number.isFinite(sentAt) && now >= sentAt && now - sentAt < PROJECT_MESSAGE_EDIT_WINDOW_MS;
}
