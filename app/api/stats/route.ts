import { getDb } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const sql = getDb()

    // Get total contacts
    const contactsResult = await sql`
      SELECT COUNT(*)::int as count FROM contacts
    `
    const totalContacts = contactsResult[0]?.count || 0

    // Get active contacts
    const activeContactsResult = await sql`
      SELECT COUNT(*)::int as count FROM contacts WHERE status = 'active'
    `
    const activeContacts = activeContactsResult[0]?.count || 0

    // Get total campaigns
    const campaignsResult = await sql`
      SELECT COUNT(*)::int as count FROM campaigns
    `
    const totalCampaigns = campaignsResult[0]?.count || 0

    // Get email tracking stats
    const trackingData = await sql`
      SELECT status FROM email_tracking
    `

    const stats = {
      totalContacts,
      activeContacts,
      totalCampaigns,
      totalEmails: trackingData?.length || 0,
      sent: trackingData?.filter(t => t.status === 'sent' || t.status === 'delivered' || t.status === 'opened' || t.status === 'clicked').length || 0,
      opened: trackingData?.filter(t => t.status === 'opened' || t.status === 'clicked').length || 0,
      clicked: trackingData?.filter(t => t.status === 'clicked').length || 0,
      bounced: trackingData?.filter(t => t.status === 'bounced').length || 0,
      failed: trackingData?.filter(t => t.status === 'failed').length || 0,
    }

    return NextResponse.json(stats)
  } catch (error: any) {
    console.error('Error in stats API:', error)
    return NextResponse.json({ 
      error: error.message || 'Failed to fetch statistics',
      totalContacts: 0,
      activeContacts: 0,
      totalCampaigns: 0,
      totalEmails: 0,
      sent: 0,
      opened: 0,
      clicked: 0,
      bounced: 0,
      failed: 0,
    }, { status: 500 })
  }
}

