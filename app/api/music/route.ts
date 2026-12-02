// What the badge and the "On repeat" section poll each minute. Same answer the page was rendered with, kept 60 s.
import { getListening } from '@/lib/music/server'

export async function GET() {
  const data = await getListening()
  if (!data) return Response.json({ success: false, data: null, error: 'No listening to show right now.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  return Response.json({ success: true, data, error: null }, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } })
}
