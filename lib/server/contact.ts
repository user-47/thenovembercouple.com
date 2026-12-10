import "server-only";

/**
 * Contact address for server code (inquiry notifications, test sends). Read from INQUIRY_TO_EMAIL
 * so the address isn't written into the repo. The public site shows it via <ProtectedEmail>.
 */
export const contactEmail = process.env.INQUIRY_TO_EMAIL ?? "";
