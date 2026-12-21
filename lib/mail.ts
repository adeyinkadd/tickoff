import "server-only";
import nodemailer from "nodemailer";

const SUBJECT = "Reset your Tickoff password";

function body(link: string): string {
  return [
    "Someone asked to reset the password for your Tickoff account.",
    "",
    `Reset it here within 30 minutes: ${link}`,
    "",
    "If this wasn't you, you can ignore this email. Your password stays the same.",
  ].join("\n");
}

/** Gmail, with an app password: delivers to any address, shown as "Tickoff". */
async function viaGmail(user: string, pass: string, to: string, link: string): Promise<boolean> {
  try {
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass: pass.replace(/\s+/g, "") },
    });
    await transport.sendMail({ from: { name: "Tickoff", address: user }, to, subject: SUBJECT, text: body(link) });
    return true;
  } catch (err) {
    console.error("Gmail refused the reset email", (err as Error).message);
    return false;
  }
}

/** Resend's test address: only delivers to the inbox of the Resend account owner. */
async function viaResend(key: string, to: string, link: string): Promise<boolean> {
  const from = process.env.MAIL_FROM || "Tickoff <onboarding@resend.dev>";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: SUBJECT, text: body(link) }),
    });
    if (!response.ok) console.error("Resend refused the reset email", response.status, await response.text());
    return response.ok;
  } catch (err) {
    console.error("Could not reach Resend", err);
    return false;
  }
}

/** Sends the password reset email: through Gmail when it is set up, else Resend. Returns false when sending failed. */
export async function sendResetEmail(to: string, link: string): Promise<boolean> {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;
  if (gmailUser && gmailPass) return viaGmail(gmailUser, gmailPass, to, link);

  const key = process.env.RESEND_API_KEY;
  if (key) return viaResend(key, to, link);

  if (process.env.NODE_ENV !== "production") console.info(`Password reset link for ${to}: ${link}`);
  return false;
}
