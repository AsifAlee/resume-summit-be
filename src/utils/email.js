/**
 * Email goes through Resend's HTTPS API (https://resend.com). Don't swap it for
 * SMTP without checking the host: Render's free plan blocks the SMTP ports.
 */
const RESEND_URL = "https://api.resend.com/emails";
/** Resend's own inbox for tests. Emails to it count towards the sending quota. */
const TEST_INBOX = "delivered@resend.dev";
const RECHECK_MS = 60 * 1000;

const isConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

// Without email settings, development prints messages in the terminal instead.
const printsInstead = () => !isConfigured() && process.env.NODE_ENV === "development";

// Resend's shared sender only reaches the owner of the Resend account, so a
// test email from it says nothing about whether other emails arrive.
const isSharedSender = () => /@resend\.dev>?\s*$/i.test(process.env.EMAIL_FROM);

const post = async ({ to, subject, text, html }) => {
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

/** The latest test of the settings: `works` is a promise of true or false. */
let check = null;

const testSettings = () => {
  const latest = { expires: Infinity };
  latest.works = post({
    to: TEST_INBOX,
    subject: "ResumeSummit email check",
    text: "Checks that the server can send emails.",
  }).then(
    () => true,
    (err) => {
      console.error("Emails can't be sent. Check EMAIL_FROM and RESEND_API_KEY:", err.message);
      latest.expires = Date.now() + RECHECK_MS;
      return false;
    }
  );
  return latest;
};

/**
 * Whether Resend accepts our key and sender. It sends one test email the first
 * time, and again only after a failure. The answer doesn't depend on who the
 * next email is for, so it's safe to show to a visitor.
 */
export const canSendEmail = async () => {
  if (printsInstead()) return true;
  if (!isConfigured()) {
    console.error("Emails can't be sent: RESEND_API_KEY and EMAIL_FROM must both be set");
    return false;
  }
  if (isSharedSender()) return true;
  if (!check || Date.now() > check.expires) check = testSettings();
  return check.works;
};

export const sendEmail = async (email) => {
  if (printsInstead()) {
    console.log(`\n--- Email to ${email.to} (not sent: RESEND_API_KEY and EMAIL_FROM must both be set) ---\n${email.subject}\n\n${email.text}\n---\n`);
    return;
  }

  try {
    await post(email);
  } catch (err) {
    // The settings may have stopped working, so test them again next time.
    check = null;
    throw err;
  }
};
