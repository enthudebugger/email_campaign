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

  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com'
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
    // SMTP TLS settings - Gmail compatible
    tls: {
      rejectUnauthorized: true, // Gmail uses valid certificates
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

    // Headers that improve deliverability and avoid spam filters
    const headers: Record<string, string> = {
      'X-Entity-Ref-ID': data.contactId || 'unknown',
      // Normal priority – avoid "high" on every email (spam filters penalize overuse)
      'X-Priority': '3',
      'Importance': 'normal',
      // Neutral mailer; avoid claiming "personal" when sending in bulk
      'X-Mailer': 'Node',
      // Do NOT set Precedence: bulk/junk/auto – that routes to spam/promotions
    }

    if (unsubscribeUrl) {
      // Required by Gmail for bulk senders; helps avoid spam folder
      headers['List-Unsubscribe'] = `<${unsubscribeUrl}>`
      headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click'
      headers['X-Auto-Response-Suppress'] = 'All'
    }

    const mailOptions = {
      from: `${fromName} <${fromEmail}>`,
      to: data.to,
      replyTo: replyTo,
      subject: data.subject,
      text: plainTextContent,
      headers: headers,
      priority: 'normal' as const,
      date: new Date(),
    }

    const transporter = getTransporter()
    const info = await transporter.sendMail(mailOptions)

    return { 
      success: true,
      messageId: info?.messageId || 'unknown',
    }
  } catch (error: any) {
    // Enhanced error logging for debugging
    console.error('SMTP error details:', {
      message: error.message,
      code: error.code,
      command: error.command,
      response: error.response,
      responseCode: error.responseCode,
      stack: error.stack,
    })
    
    // Provide more helpful error messages
    let errorMessage = error.message || 'Failed to send email'
    
    // Check for SMTP AUTH disabled error (most common Outlook issue in 2025)
    if (error.responseCode === 535 && (
      error.message?.includes('5.7.139') || 
      error.message?.includes('SmtpClientAuthentication is disabled') ||
      error.message?.includes('smtp_auth_disabled')
    )) {
      errorMessage = '❌ SMTP Authentication is Disabled for Your Outlook Account\n\n' +
        'Microsoft has disabled SMTP AUTH (Basic Authentication) for security reasons.\n\n' +
        'SOLUTIONS:\n\n' +
        'Option 1: Enable SMTP AUTH (if you have admin access)\n' +
        '• For Office 365/Work accounts: Contact your IT admin to enable SMTP AUTH\n' +
        '• Admin can enable via PowerShell: Set-CASMailbox -Identity your-email@domain.com -SmtpClientAuthenticationDisabled $false\n' +
        '• Or via Exchange Admin Center → Mailboxes → Your Mailbox → Mail Flow Settings\n\n' +
        'Option 2: Use OAuth 2.0 (Recommended for personal accounts)\n' +
        '• Outlook.com personal accounts now require OAuth 2.0\n' +
        '• This requires Azure AD app registration (complex setup)\n\n' +
        'Option 3: Use an Alternative Email Service (Easiest)\n' +
        '• Use Gmail with App Password (still supports SMTP)\n' +
        '• Use SendGrid, Mailgun, or AWS SES (professional services)\n' +
        '• These services are designed for programmatic email sending\n\n' +
        `Original error: ${error.message}\n` +
        `More info: https://aka.ms/smtp_auth_disabled`
    }
    // Check for other Outlook authentication errors
    else if (error.responseCode === 535 || error.message?.includes('535')) {
      errorMessage = 'Authentication failed. Common causes:\n' +
        '1. SMTP authentication may be disabled for your account\n' +
        '2. Make sure you\'re using an App Password (not your regular password)\n' +
        '3. Two-factor authentication must be enabled\n' +
        '4. For Office 365 accounts, SMTP authentication may need to be enabled by admin\n' +
        `Original error: ${error.message}`
    } else if (error.code === 'EAUTH') {
      errorMessage = 'Authentication failed. Please verify:\n' +
        '1. Your email address and App Password are correct\n' +
        '2. Two-factor authentication is enabled\n' +
        '3. You\'re using the correct SMTP host (smtp.gmail.com for Gmail)\n' +
        `Original error: ${error.message}`
    } else if (error.code === 'ETIMEDOUT' || error.code === 'ECONNECTION') {
      errorMessage = 'Connection timeout. Please check:\n' +
        '1. Your internet connection\n' +
        '2. Firewall/antivirus isn\'t blocking SMTP connections\n' +
        '3. SMTP_HOST and SMTP_PORT are correct\n' +
        `Original error: ${error.message}`
    }
    
    return {
      success: false,
      error: errorMessage,
      errorCode: error.code,
      responseCode: error.responseCode,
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
    // Add a delay to avoid rate limiting (Gmail: 500 emails/day free, 2000/day Workspace)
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

