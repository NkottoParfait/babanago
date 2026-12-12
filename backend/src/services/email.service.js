import nodemailer from 'nodemailer';

const createTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return null;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false') === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

export const sendVerificationCode = async ({ email, fullName, code, expiresMinutes = 10 }) => {
  const transporter = createTransporter();

  if (!transporter) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[OTP DEV] SMTP non configuré : aucun e-mail réel n’est envoyé.');
      console.log(`[OTP DEV] Code pour ${email}: ${code} (expire dans ${expiresMinutes} min)`);
      return;
    }
    throw new Error('La configuration SMTP n’est pas disponible.');
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `Babana Go <${process.env.SMTP_USER}>`,
    to: email,
    subject: 'Votre code de vérification Babana Go',
    html: `
      <div style="margin:0;background:#f7f5ee;padding:32px 12px;font-family:Arial,sans-serif;color:#10231a">
        <div style="max-width:560px;margin:auto;background:#ffffff;border:1px solid #e4e0d2;border-radius:24px;overflow:hidden">
          <div style="background:#064e3b;padding:24px;text-align:center">
            <h1 style="margin:0;color:#ffffff;font-size:24px">Babana Go</h1>
            <p style="margin:8px 0 0;color:#9ff4cc;font-size:14px">Vérification de votre adresse e-mail</p>
          </div>
          <div style="padding:32px;text-align:center">
            <p style="margin-top:0;font-size:16px">Bonjour <strong>${fullName}</strong>,</p>
            <p style="color:#46554c;line-height:24px">Saisissez ce code pour confirmer votre adresse e-mail et activer votre compte.</p>
            <div style="margin:24px auto;padding:18px 12px;border-radius:16px;background:#eef2ed;letter-spacing:12px;font-size:34px;font-weight:700;color:#064e3b">${code}</div>
            <p style="margin:0;color:#738078;font-size:13px">Ce code expire dans ${expiresMinutes} minutes.</p>
          </div>
        </div>
      </div>`,
  });
};
