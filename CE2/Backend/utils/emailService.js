const sendMail = async ({ to, subject, html, text }) => {
  const relayUrl = process.env.EMAIL_RELAY_URL;
  const token = process.env.EMAIL_RELAY_SECRET;

  try {
    if (!relayUrl || !token) {
      throw new Error('Email relay environment variables are missing');
    }

    const recipients = Array.isArray(to)
      ? to.map((item) =>
          typeof item === 'string' ? item : item.email
        ).filter(Boolean)
      : [String(to || '').trim()];

    if (!recipients.length || !subject || (!html && !text)) {
      throw new Error('Recipient, subject, and message are required');
    }

    for (const recipient of recipients) {
      const response = await fetch(relayUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token,
          to: recipient,
          subject,
          html: html || '',
          text: text || String(html || '').replace(/<[^>]*>/g, ' ')
        })
      });

      const responseText = await response.text();
      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error('Email relay returned an invalid response');
      }

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.error || `Email relay failed with HTTP ${response.status}`
        );
      }
    }

    console.log(
      `[Email Accepted] Google Apps Script relay accepted email to ${recipients.join(', ')}`
    );

    return { success: true };
  } catch (error) {
    console.error(`[Email Error] Failed to send email: ${error.message}`);

    return {
      success: false,
      error: error.message
    };
  }
};
/**
 * 1. Send Registration Received Confirmation (called in authController.js)
 */
const sendRegistrationReceivedEmail = async ({ to, companyName, contactName, reference }) => {
  const siteUrl = process.env.FRONTEND_URL || 'https://nexvault-warehouse.vercel.app';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; padding: 30px; color: #f8fafc;">
      <div style="max-width: 540px; margin: 0 auto; background: #1e293b; border-radius: 8px; padding: 30px; border: 1px solid #334155;">
        <h2 style="color: #38bdf8; margin-top: 0;">NEXVAULT Application Received</h2>
        <p>Hello <strong>${contactName || 'Team'}</strong>,</p>
        <p>We received your registration request for <strong>${companyName}</strong>.</p>
        <div style="background: #0f172a; border-left: 4px solid #38bdf8; padding: 12px 16px; margin: 20px 0;">
          <p style="margin: 0; font-size: 13px; color: #94a3b8;">Tracking Reference ID:</p>
          <p style="margin: 5px 0 0; font-family: monospace; font-size: 16px; font-weight: bold; color: #38bdf8;">${reference}</p>
        </div>
        <p style="font-size: 14px; color: #94a3b8;">Our Platform Administration team will review your warehouse profile. You will receive an email as soon as your account is approved.</p>
        <div style="margin-top: 25px; padding-top: 15px; border-top: 1px solid #334155; font-size: 12px; color: #64748b;">
          NEXVAULT B2B Automated Notification
        </div>
      </div>
    </div>
  `;

  return sendMail({
    to,
    subject: `[NEXVAULT] Registration Received — ${reference}`,
    html
  });
};

/**
 * 2. Send Approval Email (called in adminController.js)
 */
const sendApprovalEmail = async ({ to, companyName, contactName, appUrl }) => {
  const base = process.env.FRONTEND_URL || appUrl || 'https://nexvault-warehouse.vercel.app';
  const loginUrl = `${base.replace(/\/$/, '')}/signin.html?role=company-admin`;


module.exports = {};
