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
  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject,
    text,
  });
  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) console.log("Email preview (Ethereal):", preview);
};