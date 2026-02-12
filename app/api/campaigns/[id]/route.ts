import { getDb } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const sql = getDb()
    
    const [campaign] = await sql`
      SELECT * FROM campaigns WHERE id = ${id}
    `

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    // Fetch related data
    const [template] = campaign.template_id
      ? await sql`SELECT * FROM templates WHERE id = ${campaign.template_id}`
      : [null]

    const campaignContacts = await sql`
      SELECT contact_id FROM campaign_contacts WHERE campaign_id = ${id}
    `

    return NextResponse.json({
      ...campaign,
      templates: template,
      campaign_contacts: campaignContacts,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const sql = getDb()
    const body = await request.json()

    // Check if campaign exists
    const [existing] = await sql`
      SELECT * FROM campaigns WHERE id = ${id}
    `

    if (!existing) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    // Don't allow editing if campaign is already sent
    if (existing.status === 'completed' || existing.status === 'sending') {
      return NextResponse.json({ 
        error: 'Cannot edit campaign that has already been sent' 
      }, { status: 400 })
    }

    // Update campaign
    const [updated] = await sql`
      UPDATE campaigns
      SET name = ${body.name},
          template_id = ${body.template_id || null},
          scheduled_at = ${body.scheduled_at || null},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `

    // Update contacts - remove all existing, then add new ones
    await sql`
      DELETE FROM campaign_contacts WHERE campaign_id = ${id}
    `

    if (body.contact_ids && body.contact_ids.length > 0) {
      for (const contactId of body.contact_ids) {
        await sql`
          INSERT INTO campaign_contacts (campaign_id, contact_id)
          VALUES (${id}, ${contactId})
          ON CONFLICT (campaign_id, contact_id) DO NOTHING
        `
      }
    }

    return NextResponse.json(updated)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const sql = getDb()

    // Check if campaign exists
    const [existing] = await sql`
      SELECT * FROM campaigns WHERE id = ${id}
    `

    if (!existing) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    // Delete campaign (cascade will handle related records)
    await sql`
      DELETE FROM campaigns WHERE id = ${id}
    `

    return NextResponse.json({ success: true, id })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

