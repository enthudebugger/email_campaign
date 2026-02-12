import sgMail from '@sendgrid/mail'

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY)
}

export interface EmailData {
  to: string
  subject: string
  html: string
  text?: string // Plain text version
  from?: string
  fromName?: string
  replyTo?: string
  unsubscribeUrl?: string
  contactId?: string
}

// Convert HTML to plain text (basic implementation)
function htmlToText(html: string): string {
  return html
    .replace(/<style[^>]*>.*?<\/style>/gi, '')
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n\s*\n/g, '\n\n')
    .trim()
}

// Wrap HTML content in proper email structure
function wrapHtmlContent(html: string, unsubscribeUrl?: string): string {
  const unsubscribeSection = unsubscribeUrl
    ? `<div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; font-size: 12px; color: #666;">
        <p>If you no longer wish to receive these emails, you can <a href="${unsubscribeUrl}" style="color: #0066cc;">unsubscribe here</a>.</p>
       </div>`
    : ''

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-size: 16px; line-height: 1.6; color: #333333; background-color: #f4f4f4;">
  <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f4f4f4; padding: 20px 0;">
    <tr>
      <td align="center">
        <table role="presentation" style="width: 100%; max-width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <tr>
            <td style="padding: 40px 30px;">
              ${html}
              ${unsubscribeSection}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export async function sendEmail(data: EmailData) {
  try {
    const fromEmail = data.from || process.env.SENDGRID_FROM_EMAIL!
    const fromName = data.fromName || process.env.SENDGRID_FROM_NAME || 'Email Campaign'
    const replyTo = data.replyTo || fromEmail

    // Validate that we're not using a free email domain
    const freeEmailDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com', 'icloud.com']
    const emailDomain = fromEmail.split('@')[1]?.toLowerCase()
    if (emailDomain && freeEmailDomains.includes(emailDomain)) {
      console.warn(`⚠️  WARNING: Using free email domain (${emailDomain}). This will hurt deliverability. Use a custom domain email instead.`)
    }

    // Generate unsubscribe URL if contactId is provided
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
    const unsubscribeUrl = data.unsubscribeUrl || 
      (data.contactId ? `${baseUrl}/api/contacts/unsubscribe?contact_id=${data.contactId}` : undefined)

    // Wrap HTML in proper email structure
    const wrappedHtml = wrapHtmlContent(data.html, unsubscribeUrl)
    
    // Generate plain text version
    const text = data.text || htmlToText(data.html)

    const msg: any = {
      to: data.to,
      from: {
        email: fromEmail,
        name: fromName,
      },
      replyTo: {
        email: replyTo,
        name: fromName,
      },
      subject: data.subject,
      html: wrappedHtml,
      text: text,
      // Add headers for better deliverability
      headers: {
        'X-Entity-Ref-ID': data.contactId || 'unknown',
        'List-Unsubscribe': unsubscribeUrl ? `<${unsubscribeUrl}>` : undefined,
        'List-Unsubscribe-Post': unsubscribeUrl ? 'List-Unsubscribe=One-Click' : undefined,
      },
      // Add categories for tracking
      categories: ['campaign'],
      // Mail settings for better deliverability
      mailSettings: {
        clickTracking: {
          enable: true,
        },
        openTracking: {
          enable: true,
        },
      },
    }

    // Remove undefined headers
    if (!msg.headers['List-Unsubscribe']) {
      delete msg.headers['List-Unsubscribe']
      delete msg.headers['List-Unsubscribe-Post']
    }

    await sgMail.send(msg)
    return { success: true }
  } catch (error: any) {
    console.error('SendGrid error:', error)
    return {
      success: false,
      error: error.message || 'Failed to send email',
    }
  }
}

export async function sendBulkEmails(emails: EmailData[]) {
  const results = []
  
  for (const email of emails) {
    const result = await sendEmail(email)
    results.push({
      email: email.to,
      ...result,
    })
    // Add a small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  
  return results
}

