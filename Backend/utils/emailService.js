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
