/**
 * Email goes through Resend's HTTPS API (https://resend.com). Don't swap it for
 * SMTP without checking the host: Render's free plan blocks the SMTP ports.
 */
const RESEND_URL = "https://api.resend.com/emails";

const isConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

// Without email settings, development prints messages in the terminal instead.
const printsInstead = () => !isConfigured() && process.env.NODE_ENV === "development";

export const canSendEmail = () => isConfigured() || printsInstead();

export const sendEmail = async ({ to, subject, text, html }) => {
  if (printsInstead()) {
    console.log(`\n--- Email to ${to} (not sent: RESEND_API_KEY isn't set) ---\n${subject}\n\n${text}\n---\n`);
    return;
  }

  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text, html }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    throw new Error(`Resend answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
};
