import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Relay-Secret');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({ status: 'ok', service: 'Vishwakarma Email Relay' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const { to, subject, html, text, secret } = req.body || {};

    const expectedSecret = process.env.JWT_SECRET || 'hilhiourfhiguqwerfibvdfjvbh;ofuhvbdfiv';
    if (secret !== expectedSecret && req.headers['x-relay-secret'] !== expectedSecret) {
      return res.status(403).json({ message: 'Unauthorized relay access' });
    }

    if (!to || (!html && !text)) {
      return res.status(400).json({ message: 'Recipient and content are required' });
    }

    const cleanUser = (process.env.SMTP_USER || 'vishwkarmaneeraj63@gmail.com').trim().replace(/^['"]|['"]$/g, '');
    const cleanPass = (process.env.SMTP_PASSWORD || 'ooeozbcxpdtnixly').trim().replace(/^['"]|['"]$/g, '').replace(/\s+/g, '');

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: cleanUser,
        pass: cleanPass,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    const info = await transporter.sendMail({
      from: `"Vishwakarma Workshop" <${cleanUser}>`,
      to,
      subject,
      text: text || '',
      html: html || '',
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'high',
      },
    });

    return res.status(200).json({
      success: true,
      messageId: info.messageId,
      response: info.response,
    });
  } catch (error) {
    console.error('Email relay failed:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to send email via relay',
    });
  }
}
