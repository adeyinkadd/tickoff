import "server-only";

/** Sends the password reset email through Resend. Returns false when sending failed. */
export async function sendResetEmail(to: string, link: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== "production") console.info(`Password reset link for ${to}: ${link}`);
    else console.error("Reset email not sent: RESEND_API_KEY is not set on this deployment");
    return false;
  }
  const from = process.env.MAIL_FROM || "Tickoff <onboarding@resend.dev>";
  const text = [
    "Someone asked to reset the password for your Tickoff account.",
    "",
    `Reset it here within 30 minutes: ${link}`,
    "",
    "If this wasn't you, you can ignore this email. Your password stays the same.",
  ].join("\n");
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: "Reset your Tickoff password", text }),
    });
    if (!response.ok) console.error("Resend refused the reset email", response.status, await response.text());
    else console.info("Reset email handed to Resend");
    return response.ok;
  } catch (err) {
    console.error("Could not reach Resend", err);
    return false;
  }
}
