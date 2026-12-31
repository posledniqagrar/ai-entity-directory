const nodemailer = require('nodemailer');
const { escapeHtml } = require('./slugify');

let cachedSmtpKey = null;
let cachedTransporter = null;

function getBaseUrl() {
  return (process.env.FRONTEND_URL || 'https://www.aientity.co.uk').replace(/\/+$/, '');
}

function getFromAddress() {
  if (process.env.EMAIL_FROM && process.env.EMAIL_FROM.trim()) {
    return process.env.EMAIL_FROM.trim();
  }
  if (process.env.SMTP_USER && process.env.SMTP_USER.includes('@')) {
    return `AI Entity <${process.env.SMTP_USER.trim()}>`;
  }
  return 'AI Entity <hello@aientity.co.uk>';
}

function getReplyToAddress() {
  const configured = (process.env.EMAIL_REPLY_TO || '').trim();
  return configured || undefined;
}

function getEmailProvider() {
  if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim()) {
    return 'resend';
  }
  if ((process.env.SMTP_URL && process.env.SMTP_URL.trim()) || (process.env.SMTP_HOST && process.env.SMTP_HOST.trim())) {
    return 'smtp';
  }
  return null;
}

function getSmtpTransporter() {
  const smtpUrl = (process.env.SMTP_URL || '').trim();
  const host = (process.env.SMTP_HOST || '').trim();
  const port = parseInt(process.env.SMTP_PORT || '587', 10) || 587;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = (process.env.SMTP_USER || '').trim();
  const pass = process.env.SMTP_PASS || '';

  const configKey = JSON.stringify({ smtpUrl, host, port, secure, user, hasPass: Boolean(pass) });
  if (cachedTransporter && cachedSmtpKey === configKey) {
    return cachedTransporter;
  }

  if (smtpUrl) {
    cachedTransporter = nodemailer.createTransport(smtpUrl);
  } else {
    const transportConfig = {
      host,
      port,
      secure,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    };
    if (user || pass) {
      transportConfig.auth = { user, pass };
    }
    cachedTransporter = nodemailer.createTransport(transportConfig);
  }

  cachedSmtpKey = configKey;
  return cachedTransporter;
}

function buildWelcomeEmail(recipientEmail) {
  const baseUrl = getBaseUrl();
  const rawName = String(recipientEmail || '').split('@')[0] || 'there';
  const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  const safeName = escapeHtml(displayName);
  const safeEmail = escapeHtml(recipientEmail);

  const subject = 'Welcome to AI Entity Directory!';

  const text = [
    `Hi ${displayName},`,
    '',
    'Welcome to AI Entity Directory! Your free account is now active.',
    '',
    'Here is what you can do with your account:',
    `- Explore & compare curated AI tools: ${baseUrl}/`,
    `- Bookmark your favorite AI tools: ${baseUrl}/profile`,
    `- Discover AI software deals & promo codes: ${baseUrl}/deals`,
    `- Submit an AI service and track its status: ${baseUrl}/submit`,
    '',
    `Registered email: ${recipientEmail}`,
    '',
    'If you did not create this account, you can safely ignore this email.',
    '',
    'Best regards,',
    'The AI Entity Team',
    baseUrl
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0f1026;font-family:'Segoe UI',Inter,Arial,sans-serif;color:#f3f4f6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0f1026;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#181a36;border:1px solid #2e3263;border-radius:14px;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#6d28d9 0%,#2563eb 100%);padding:28px 32px;text-align:center;">
              <h1 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:0.3px;">Welcome to AI Entity</h1>
              <p style="margin:6px 0 0;font-size:13px;color:#e0e7ff;">Your curated AI Services &amp; Tools Directory</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#ffffff;">Hi <strong>${safeName}</strong>,</p>
              <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#d1d5db;">
                Thanks for creating an account on <strong>AI Entity Directory</strong>! Your account (<code>${safeEmail}</code>) is ready to use.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#11132b;border:1px solid #2a2d5a;border-radius:10px;margin:0 0 22px;">
                <tr>
                  <td style="padding:16px 20px;font-size:13px;line-height:1.7;color:#e5e7eb;">
                    <div style="font-weight:700;color:#c4b5fd;margin-bottom:6px;">What you can do right away:</div>
                    <div>&#9733; Bookmark your favorite AI tools to your <a href="${baseUrl}/profile" style="color:#93c5fd;text-decoration:none;">Favorites Folder</a></div>
                    <div>&#127873; Browse verified discounts in the <a href="${baseUrl}/deals" style="color:#6ee7b7;text-decoration:none;">AI Deals Folder</a></div>
                    <div>&#128221; Submit your own AI tool and track approval in <a href="${baseUrl}/submit" style="color:#c4b5fd;text-decoration:none;">My Submissions</a></div>
                  </td>
                </tr>
              </table>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 20px;">
                <tr>
                  <td align="center" style="border-radius:8px;background-color:#7c3aed;">
                    <a href="${baseUrl}/" style="display:inline-block;padding:12px 26px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">
                      Explore AI Directory &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#9ca3af;">
                If you didn't sign up for AI Entity, you can safely ignore this message.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background-color:#121329;border-top:1px solid #252852;text-align:center;font-size:11px;color:#9ca3af;">
              &copy; ${new Date().getFullYear()} AI Entity Directory &middot; <a href="${baseUrl}/" style="color:#a78bfa;text-decoration:none;">${escapeHtml(baseUrl.replace(/^https?:\/\//, ''))}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

async function sendViaResend({ to, from, replyTo, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY.trim();
  const payload = { from, to: [to], subject, text, html };
  if (replyTo) payload.reply_to = replyTo;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || data.error || `Resend HTTP ${response.status}`);
    }
    return { sent: true, provider: 'resend', messageId: data.id || null };
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaSmtp({ to, from, replyTo, subject, text, html }) {
  const transporter = getSmtpTransporter();
  const info = await transporter.sendMail({
    from,
    to,
    replyTo,
    subject,
    text,
    html
  });
  return { sent: true, provider: 'smtp', messageId: info.messageId || null };
}

async function sendEmail({ to, subject, text, html }) {
  const provider = getEmailProvider();
  if (!provider) {
    console.warn(`[Email] Skipped sending "${subject}" to ${to} — set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS to enable outgoing emails.`);
    return { sent: false, skipped: true, reason: 'not_configured' };
  }

  const from = getFromAddress();
  const replyTo = getReplyToAddress();

  if (provider === 'resend') {
    const res = await sendViaResend({ to, from, replyTo, subject, text, html });
    console.log(`[Email] Sent "${subject}" to ${to} via Resend (id=${res.messageId || 'n/a'})`);
    return res;
  }

  const res = await sendViaSmtp({ to, from, replyTo, subject, text, html });
  console.log(`[Email] Sent "${subject}" to ${to} via SMTP (id=${res.messageId || 'n/a'})`);
  return res;
}

async function sendWelcomeEmail(recipientEmail) {
  if (!recipientEmail) {
    return { sent: false, skipped: true, reason: 'missing_recipient' };
  }
  const { subject, text, html } = buildWelcomeEmail(recipientEmail);
  return sendEmail({ to: recipientEmail, subject, text, html });
}

module.exports = {
  buildWelcomeEmail,
  sendEmail,
  sendWelcomeEmail,
  getEmailProvider
};
