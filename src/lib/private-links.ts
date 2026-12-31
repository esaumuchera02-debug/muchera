// Signed storage links keep working after access is revoked, so keep them short-lived.
export const PRIVATE_LINK_TTL_SECONDS = 600;
// Open previews are re-signed before their link expires.
export const PRIVATE_LINK_REFRESH_MS = (PRIVATE_LINK_TTL_SECONDS - 90) * 1000;
