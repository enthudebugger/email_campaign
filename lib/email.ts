import nodemailer from 'nodemailer'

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

// Convert plain text with \n to HTML with proper line breaks
function textToHtml(text: string): string {
  // Escape HTML special characters first
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
  
  // Split by double newlines to create paragraphs
  const paragraphs = html.split(/\n\n+/)
  
  // Convert each paragraph, preserving single line breaks within paragraphs
  const htmlParagraphs = paragraphs.map(para => {
    if (!para.trim()) return ''
    // Convert single \n to <br> within paragraphs
    const withBreaks = para.replace(/\n/g, '<br>')
    return `<p style="margin: 0 0 1em 0;">${withBreaks}</p>`
  }).filter(p => p !== '')
  
  return htmlParagraphs.join('')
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

// Wrap content in proper email structure - designed to look like personal email, not marketing
function wrapHtmlContent(content: string, unsubscribeUrl?: string): string {
  // Check if content is already HTML (contains HTML tags) or plain text
  const isHtml = /<[a-z][\s\S]*>/i.test(content)
  
  // Convert plain text to HTML if needed
  const htmlContent = isHtml ? content : textToHtml(content)
  
  // Better unsubscribe section with "Not interested" and "Report as spam" options
  const unsubscribeSection = unsubscribeUrl
    ? `<div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 12px; color: #999; text-align: center;">
        <p style="margin: 0 0 8px 0; color: #999;">Not interested in these emails?</p>
        <p style="margin: 0;">
          <a href="${unsubscribeUrl}" style="color: #999; text-decoration: underline; margin: 0 8px;">Not interested</a>
          <span style="color: #ccc;">|</span>
          <a href="${unsubscribeUrl}" style="color: #999; text-decoration: underline; margin: 0 8px;">Report as spam</a>
        </p>
       </div>`
    : ''

  // Simple, personal email structure - no fancy boxes, shadows, or marketing elements
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-size: 16px; line-height: 1.6; color: #333333; background-color: #ffffff;">
  <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #ffffff;">
    <tr>
      <td style="padding: 20px;">
        <table role="presentation" style="width: 100%; max-width: 600px; margin: 0 auto; border-collapse: collapse;">
          <tr>
            <td style="padding: 0;">
              ${htmlContent}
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

// Create reusable transporter
let transporter: nodemailer.Transporter | null = null

function getTransporter() {
  if (transporter) {
    return transporter
  }

  const smtpHost = process.env.SMTP_HOST || 'smtp-mail.outlook.com'
  const smtpPort = parseInt(process.env.SMTP_PORT || '587')
  const smtpUser = process.env.SMTP_USER || process.env.SMTP_EMAIL
  const smtpPassword = process.env.SMTP_PASSWORD || process.env.SMTP_APP_PASSWORD
  const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465

  // Better error message with debugging info
  if (!smtpUser || !smtpPassword) {
    const missing = []
    if (!smtpUser) missing.push('SMTP_USER or SMTP_EMAIL')
    if (!smtpPassword) missing.push('SMTP_PASSWORD or SMTP_APP_PASSWORD')
    
    const debugInfo = {
      SMTP_USER: process.env.SMTP_USER ? '✓ Set' : '✗ Not set',
      SMTP_EMAIL: process.env.SMTP_EMAIL ? '✓ Set' : '✗ Not set',
      SMTP_PASSWORD: process.env.SMTP_PASSWORD ? '✓ Set (hidden)' : '✗ Not set',
      SMTP_APP_PASSWORD: process.env.SMTP_APP_PASSWORD ? '✓ Set (hidden)' : '✗ Not set',
    }
    
    throw new Error(
      `SMTP credentials not configured. Missing: ${missing.join(', ')}\n` +
      `Debug info: ${JSON.stringify(debugInfo, null, 2)}\n` +
      `Please check your .env.local file and restart the server.`
    )
  }

  transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure, // true for 465, false for other ports
    auth: {
      user: smtpUser,
      pass: smtpPassword,
    },
    // SMTP TLS settings
    tls: {
      rejectUnauthorized: true, // For development, set to true in production
    },
  })

  return transporter
}

export async function sendEmail(data: EmailData) {
  try {
    const fromEmail = data.from || process.env.SMTP_EMAIL || process.env.SMTP_USER!
    const fromName = data.fromName || process.env.SMTP_FROM_NAME || 'Email Campaign'
    const replyTo = data.replyTo || fromEmail

    // Validate that we're not using a free email domain (warning only)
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

    // Convert content to plain text only - no HTML
    // If content has HTML tags, strip them; otherwise use as-is
    const isHtml = /<[a-z][\s\S]*>/i.test(data.html)
    let plainTextContent = data.text || (isHtml ? htmlToText(data.html) : data.html)
    
    // Preserve line breaks in plain text
    // Ensure \n characters are preserved (they will be rendered by email clients)
    plainTextContent = plainTextContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    
    // No unsubscribe section in email body - makes it look more personal
    // Unsubscribe headers are still included for compliance, but not visible to user

    // Prepare email headers - optimized to avoid Promotions tab
    const headers: Record<string, string> = {
      'X-Entity-Ref-ID': data.contactId || 'unknown',
      // Mark as personal/transactional, not promotional
      'X-Priority': '1', // High priority
      'Importance': 'high',
      'X-Mailer': 'Personal Email', // Not a marketing tool
      // Don't set Precedence: bulk - that's for marketing emails
    }

    if (unsubscribeUrl) {
      headers['List-Unsubscribe'] = `<${unsubscribeUrl}>`
      headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click'
      // Mark as transactional with unsubscribe option
      headers['X-Auto-Response-Suppress'] = 'All'
    }

    // Send as plain text only - no HTML
    const mailOptions = {
      from: `${fromName} <${fromEmail}>`,
      to: data.to,
      replyTo: replyTo,
      subject: data.subject,
      // Send only plain text - looks like natural personal email
      text: plainTextContent,
      // No HTML - this makes it look like a personal email, not a campaign
      headers: headers,
      // Mark as personal email
      priority: 'high' as const,
      date: new Date(),
    }

    const transporter = getTransporter()
    const info = await transporter.sendMail(mailOptions)

    return { 
      success: true,
      messageId: info?.messageId || 'unknown',
    }
  } catch (error: any) {
    console.error('SMTP error:', error)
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
    // Add a delay to avoid rate limiting (Outlook: 300 emails per day for free accounts)
    await new Promise(resolve => setTimeout(resolve, 200))
  }
  
  return results
}

// Verify SMTP connection
export async function verifySMTPConnection() {
  try {
    const transporter = getTransporter()
    await transporter.verify()
    return { success: true, message: 'SMTP connection verified' }
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'SMTP connection failed',
    }
  }
}

