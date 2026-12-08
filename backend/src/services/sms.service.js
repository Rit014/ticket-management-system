export const sendSms = async ({ to, text }) => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("An SMS provider is required in production");
  }
  
  console.log(`[DEV SMS] to ${to}: ${text}`);
};