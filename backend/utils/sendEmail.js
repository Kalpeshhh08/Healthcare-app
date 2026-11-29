const nodemailer = require("nodemailer");

async function sendEmail(to, subject, html, text) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const sender = process.env.EMAIL_USER
    ? `"Healthcare App" <${process.env.EMAIL_USER}>`
    : undefined;

  const mailOptions = {
    from: sender,
    to,
    subject,
    html,
  };
  if (text) mailOptions.text = text;

  await transporter.sendMail(mailOptions);
}

module.exports = sendEmail;
