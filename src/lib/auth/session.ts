/**
 * Where to send someone whose session the server no longer accepts (for example it was ended
 * elsewhere, or expired). The route clears the stale cookies and shows the sign-in page, instead
 * of leaving them on a confusing "page not found".
 */
export const SESSION_ENDED = "/auth/reset-session";
