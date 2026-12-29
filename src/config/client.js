/**
 * The website's address, without a trailing slash: browsers send Origin without
 * one, and cors needs an exact match. Links in emails start with it too.
 */
export const getClientUrl = () =>
  (process.env.CLIENT_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
