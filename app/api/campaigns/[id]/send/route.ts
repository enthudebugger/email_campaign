import { getDb } from '@/lib/db'
import { sendEmail } from '@/lib/email'
import { NextResponse } from 'next/server'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const sql = getDb()

    // Get campaign
    const [campaign] = await sql`
      SELECT * FROM campaigns WHERE id = ${id}
    `

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    // Get template
    const [template] = campaign.template_id
      ? await sql`SELECT * FROM templates WHERE id = ${campaign.template_id}`
      : [null]

    if (!template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 400 })
    }

    // Get contacts for this campaign (only active contacts)
    const campaignContacts = await sql`
      SELECT c.* FROM contacts c
      INNER JOIN campaign_contacts cc ON c.id = cc.contact_id
      WHERE cc.campaign_id = ${id} AND c.status = 'active'
    `

    if (campaignContacts.length === 0) {
      return NextResponse.json({ error: 'No contacts found for this campaign' }, { status: 400 })
    }

    // Update campaign status to sending
    await sql`
      UPDATE campaigns
      SET status = 'sending', sent_at = NOW()
      WHERE id = ${id}
    `

    // Create email tracking records
    const trackingData = []
    for (const contact of campaignContacts) {
      const [record] = await sql`
        INSERT INTO email_tracking (campaign_id, contact_id, email, subject, status)
        VALUES (${id}, ${contact.id}, ${contact.email}, ${template.subject}, 'pending')
        RETURNING *
      `
      trackingData.push(record)
    }

    // Send emails
    const results = []
    for (const contact of campaignContacts) {
      // Personalize email body
      let personalizedBody = template.body
      personalizedBody = personalizedBody.replace(/\{\{first_name\}\}/g, contact.first_name || '')
      personalizedBody = personalizedBody.replace(/\{\{last_name\}\}/g, contact.last_name || '')
      personalizedBody = personalizedBody.replace(/\{\{email\}\}/g, contact.email)

      const result = await sendEmail({
        to: contact.email,
        subject: template.subject,
        html: personalizedBody,
        contactId: contact.id,
      })

      // Update tracking record
      const trackingRecord = trackingData?.find((t: any) => t.contact_id === contact.id)
      if (trackingRecord) {
        await sql`
          UPDATE email_tracking
          SET status = ${result.success ? 'sent' : 'failed'},
              sent_at = ${result.success ? new Date().toISOString() : null},
              error_message = ${result.error || null}
          WHERE id = ${trackingRecord.id}
        `
      }

      results.push({
        contact_id: contact.id,
        email: contact.email,
        ...result,
      })
    }

    // Update campaign status: failed if all failed, otherwise completed (sent)
    const sentCount = results.filter(r => r.success).length
    const failedCount = results.filter(r => !r.success).length
    const campaignStatus = failedCount > 0 && sentCount === 0 ? 'failed' : 'completed'

    await sql`
      UPDATE campaigns
      SET status = ${campaignStatus}
      WHERE id = ${id}
    `

    return NextResponse.json({
      success: true,
      sent: sentCount,
      failed: failedCount,
      results,
    })
  } catch (error: any) {
    // Mark campaign as failed on send error
    try {
      const { id } = await params
      const sql = getDb()
      await sql`UPDATE campaigns SET status = 'failed' WHERE id = ${id}`
    } catch (_) {}
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

