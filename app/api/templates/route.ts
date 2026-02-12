import { getDb } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const sql = getDb()
    const data = await sql`
      SELECT * FROM templates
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

    const [data] = await sql`
      INSERT INTO templates (name, subject, body)
      VALUES (${body.name}, ${body.subject}, ${body.body})
      RETURNING *
    `

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

