import { getDb } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const sql = getDb()
    const campaigns = await sql`
      SELECT * FROM campaigns
      ORDER BY created_at DESC
    `

    // Fetch related data for each campaign
    const campaignsWithRelations = await Promise.all(
      campaigns.map(async (campaign) => {
        const [template] = campaign.template_id
          ? await sql`SELECT * FROM templates WHERE id = ${campaign.template_id}`
          : [null]

        const campaignContacts = await sql`
          SELECT contact_id FROM campaign_contacts WHERE campaign_id = ${campaign.id}
        `

        const emailTracking = await sql`
          SELECT * FROM email_tracking WHERE campaign_id = ${campaign.id}
        `

        return {
          ...campaign,
          templates: template,
          campaign_contacts: campaignContacts,
          email_tracking: emailTracking,
        }
      })
    )

    return NextResponse.json(campaignsWithRelations)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const sql = getDb()
    const body = await request.json()

    const [campaign] = await sql`
      INSERT INTO campaigns (name, template_id, status, scheduled_at)
      VALUES (${body.name}, ${body.template_id || null}, ${body.status || 'draft'}, ${body.scheduled_at || null})
      RETURNING *
    `

    // Add contacts to campaign
    if (body.contact_ids && body.contact_ids.length > 0) {
      for (const contactId of body.contact_ids) {
        await sql`
          INSERT INTO campaign_contacts (campaign_id, contact_id)
          VALUES (${campaign.id}, ${contactId})
          ON CONFLICT (campaign_id, contact_id) DO NOTHING
        `
      }
    }

    return NextResponse.json(campaign)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const sql = getDb()
    const { searchParams } = new URL(request.url)
    const ids = searchParams.get('ids')

    if (!ids) {
      return NextResponse.json({ error: 'Campaign IDs are required' }, { status: 400 })
    }

    // Parse comma-separated IDs
    const campaignIds = ids.split(',').filter(id => id.trim())

    if (campaignIds.length === 0) {
      return NextResponse.json({ error: 'No valid campaign IDs provided' }, { status: 400 })
    }

    // Delete campaigns (cascade will handle related records)
    const result = await sql`
      DELETE FROM campaigns
      WHERE id = ANY(${campaignIds})
      RETURNING id
    `

    return NextResponse.json({ 
      success: true, 
      deleted: result.length,
      ids: result.map(r => r.id)
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

