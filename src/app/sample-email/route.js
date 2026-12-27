// SAMPLE BRANCH ONLY. Never merge. Shows the approval email for the invented firm.
import { claimResultEmail } from '@/lib/claims/emails';
import { userClient } from '@/lib/claims/server';
export const dynamic = 'force-dynamic';
export async function GET() {
  const { data: firm } = await userClient().from('firms').select('*').eq('slug', 'sample-accounting').maybeSingle();
  const m = claimResultEmail({ firm, status: 'approved', firmUrl: '/professional/sample-accounting', dashboardUrl: '/dashboard' });
  return new Response(m.html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
