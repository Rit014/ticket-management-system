import nodemailer from "nodemailer";

let transporterPromise;

const getTransporter = () => {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (process.env.SMTP_HOST) {
        return nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === "true",
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
        });
      }
      if (process.env.NODE_ENV === "production") {
        throw new Error("SMTP settings are required in production");
      }
      // Development: free fake inbox from Ethereal
      const account = await nodemailer.createTestAccount();
      return nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: { user: account.user, pass: account.pass },
      });
    })();
  }
  return transporterPromise;
};

export const sendEmail = async ({ to, subject, text }) => {
  // HTTPS email API (works on Render's free plan)
  if (process.env.BREVO_API_KEY) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: process.env.MAIL_SENDER_EMAIL, name: "Smart Tickets" },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
    });
    if (!res.ok) throw new Error(`Email API error ${res.status}: ${await res.text()}`);
    return;
  }

  // SMTP fallback (local development, or a paid host that allows SMTP)
  const transporter = await getTransporter();
  const info = await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, text });
  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) console.log("Email preview (Ethereal):", preview);
};