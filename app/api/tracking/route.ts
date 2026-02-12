import { getDb } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    const sql = getDb()
    const { searchParams } = new URL(request.url)
    const campaignId = searchParams.get('campaign_id')

    let trackingData
    if (campaignId) {
      trackingData = await sql`
        SELECT * FROM email_tracking
        WHERE campaign_id = ${campaignId}
        ORDER BY created_at DESC
      `
    } else {
      trackingData = await sql`
        SELECT * FROM email_tracking
        ORDER BY created_at DESC
      `
    }

    // Fetch related data for each tracking record
    const dataWithRelations = await Promise.all(
      trackingData.map(async (tracking) => {
        const [campaign] = tracking.campaign_id
          ? await sql`SELECT * FROM campaigns WHERE id = ${tracking.campaign_id}`
          : [null]

        const [contact] = tracking.contact_id
          ? await sql`SELECT * FROM contacts WHERE id = ${tracking.contact_id}`
          : [null]

        return {
          ...tracking,
          campaigns: campaign,
          contacts: contact,
        }
      })
    )

    return NextResponse.json(dataWithRelations)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

