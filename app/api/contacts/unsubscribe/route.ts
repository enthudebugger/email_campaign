import { getDb } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    const sql = getDb()
    const { searchParams } = new URL(request.url)
    const contactId = searchParams.get('contact_id')
    const email = searchParams.get('email')

    if (!contactId && !email) {
      return NextResponse.json({ error: 'contact_id or email parameter is required' }, { status: 400 })
    }

    let contact
    if (contactId) {
      const [result] = await sql`
        UPDATE contacts
        SET status = 'unsubscribed', updated_at = NOW()
        WHERE id = ${contactId} AND status != 'unsubscribed'
        RETURNING *
      `
      contact = result
    } else if (email) {
      const [result] = await sql`
        UPDATE contacts
        SET status = 'unsubscribed', updated_at = NOW()
        WHERE email = ${email} AND status != 'unsubscribed'
        RETURNING *
      `
      contact = result
    }

    if (!contact) {
      return NextResponse.json({ 
        error: 'Contact not found or already unsubscribed',
        message: 'This email address is not in our system or has already been unsubscribed.'
      }, { status: 404 })
    }

    // Return HTML page for better user experience
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Unsubscribed</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background-color: #f4f4f4;
    }
    .container {
      background: white;
      padding: 40px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      text-align: center;
      max-width: 500px;
    }
    h1 {
      color: #333;
      margin-bottom: 20px;
    }
    p {
      color: #666;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>✓ Successfully Unsubscribed</h1>
    <p>You have been successfully unsubscribed from our email list.</p>
    <p>You will no longer receive emails from us.</p>
  </div>
</body>
</html>`

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
      },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const sql = getDb()
    const body = await request.json()
    const { contact_id, email } = body

    if (!contact_id && !email) {
      return NextResponse.json({ error: 'contact_id or email is required' }, { status: 400 })
    }

    let contact
    if (contact_id) {
      const [result] = await sql`
        UPDATE contacts
        SET status = 'unsubscribed', updated_at = NOW()
        WHERE id = ${contact_id} AND status != 'unsubscribed'
        RETURNING *
      `
      contact = result
    } else if (email) {
      const [result] = await sql`
        UPDATE contacts
        SET status = 'unsubscribed', updated_at = NOW()
        WHERE email = ${email} AND status != 'unsubscribed'
        RETURNING *
      `
      contact = result
    }

    if (!contact) {
      return NextResponse.json({ 
        error: 'Contact not found or already unsubscribed'
      }, { status: 404 })
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Successfully unsubscribed',
      contact 
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

