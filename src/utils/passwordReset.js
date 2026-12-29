import crypto from "node:crypto";
import { getClientUrl } from "../config/client.js";
import { sendEmail } from "./email.js";

export const RESET_MINUTES = 30;
/** One email a minute per account, so nobody can flood someone's inbox. */
export const RESET_COOLDOWN_MS = 60 * 1000;

/** Only the hash is stored, so a copy of the database can't be used to reset passwords. */
export const hashResetToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const createResetToken = () => {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashResetToken(token) };
};

export const sendResetEmail = (email, token) => {
  // After the #, the token stays in the browser: it isn't sent to the web host
  // or passed on in a Referer header.
  const link = `${getClientUrl()}/reset-password#token=${token}`;
  return sendEmail({
    to: email,
    subject: "Reset your ResumeSummit password",
    text: [
      "Someone asked to reset the password for your ResumeSummit account.",
      `Choose a new password here:\n${link}`,
      `The link works once, for ${RESET_MINUTES} minutes.`,
      "If this wasn't you, ignore this email. Your password stays the same.",
    ].join("\n\n"),
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#10302a;max-width:480px">
<p>Someone asked to reset the password for your ResumeSummit account.</p>
<p><a href="${link}" style="display:inline-block;background:#00573f;color:#ffffff;padding:12px 20px;border-radius:5px;text-decoration:none;font-weight:bold">Choose a new password</a></p>
<p>The link works once, for ${RESET_MINUTES} minutes.</p>
<p>If this wasn’t you, ignore this email. Your password stays the same.</p>
<p style="font-size:13px;color:#48625d">Button not working? Copy this address into your browser:<br>${link}</p>
</div>`,
  });
};
