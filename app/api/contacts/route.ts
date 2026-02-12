import { getDb } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const sql = getDb()
    const data = await sql`
      SELECT * FROM contacts
      ORDER BY created_at DESC
    `

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const sql = getDb()
    const body = await request.json()

    // Handle bulk import
    if (Array.isArray(body)) {
      const data = []
      for (const contact of body) {
        const [result] = await sql`
          INSERT INTO contacts (email, first_name, last_name)
          VALUES (${contact.email}, ${contact.first_name || null}, ${contact.last_name || null})
          ON CONFLICT (email) DO UPDATE
          SET first_name = EXCLUDED.first_name,
              last_name = EXCLUDED.last_name,
              updated_at = NOW()
          RETURNING *
        `
        data.push(result)
      }

      return NextResponse.json(data)
    }

    // Handle single contact
    const [data] = await sql`
      INSERT INTO contacts (email, first_name, last_name)
      VALUES (${body.email}, ${body.first_name || null}, ${body.last_name || null})
      ON CONFLICT (email) DO UPDATE
      SET first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name,
          updated_at = NOW()
      RETURNING *
    `

    return NextResponse.json(data)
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
      return NextResponse.json({ error: 'Contact IDs are required' }, { status: 400 })
    }

    // Parse comma-separated IDs
    const contactIds = ids.split(',').filter(id => id.trim())

    if (contactIds.length === 0) {
      return NextResponse.json({ error: 'No valid contact IDs provided' }, { status: 400 })
    }

    // Delete contacts
    const result = await sql`
      DELETE FROM contacts
      WHERE id = ANY(${contactIds})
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

