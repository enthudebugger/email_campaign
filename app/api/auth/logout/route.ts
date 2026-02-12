import { NextResponse } from 'next/server'

const AUTH_COOKIE = 'app_auth'

export async function POST() {
  const res = NextResponse.json({ success: true })
  res.cookies.set(AUTH_COOKIE, '', { maxAge: 0, path: '/' })
  return res
}
