import "dotenv/config";
import { sendEmail } from "../src/services/email.service.js";

const to = process.argv[2];
if (!to) {
  console.log("Usage: node scripts/testEmail.js you@example.com");
  process.exit(1);
}
console.log("SMTP host:", process.env.SMTP_HOST || "(none, so Ethereal)");
try {
  await sendEmail({ to, subject: "Smart Tickets test", text: "If you can read this, email works." });
  console.log("Done");
} catch (err) {
  console.error("FAILED:", err.message);
}
process.exit(0);
