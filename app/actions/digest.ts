'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { runTool, type BotUser } from '@/lib/bot/tools'
import { sendPushToUsers } from '@/app/actions/push'

/** Morning digest — one push per member summarising their queue. Runs from
 *  the daily /api/cron/mrc job (the project's single Vercel cron). Reuses the
 *  assistant's read tools so the buckets match what the member sees in-app. */
export async function sendMorningDigests(onlyUserId?: string): Promise<{ sent: number; skipped: number; errors: string[] }> {
  const admin = createAdminClient()
  const { data: allUsers } = await admin
    .from('users')
    .select('id, display_name, email')
  const users = (allUsers || []).filter(u =>
    onlyUserId ? u.id === onlyUserId
               : u.display_name !== 'System' && u.display_name !== 'test',
  )

  let sent = 0
  let skipped = 0
  const errors: string[] = []
  for (const u of users) {
    try {
      const me: BotUser = { id: u.id, display_name: u.display_name, email: u.email }
      const [req, act] = await Promise.all([
        runTool(admin, me, 'list_requests', {}),
        runTool(admin, me, 'list_actions', {}),
      ])

      const toAnswer = (req?.to_answer || []) as any[]
      const review = (req?.answered_awaiting_seen || []) as any[]
      const tasks = (req?.tasks || []) as any[]
      const todayAct = (act?.today || []) as any[]
      const lateAct = (act?.late || []) as any[]
      const upcoming = (act?.upcoming || []) as any[]
      const undated = (act?.undated || []) as any[]
      const neglected = (act?.neglected_cases || []) as any[]
      const total = toAnswer.length + review.length + tasks.length + todayAct.length + lateAct.length + upcoming.length + undated.length + neglected.length
      if (!total) { skipped++; continue }

      const n = (x: number, s: string, p?: string) => x ? `${x} ${x === 1 ? s : (p ?? s + 's')}` : null
      // Grouped taxonomy — matches the in-app Tasks/Requests pages:
      // Tasks: today / late / neglected (+ upcoming/undated when present)
      // Requests: new / late / answered
      const newReq = toAnswer.filter(q => !q.late).length
      const lateReq = toAnswer.filter(q => q.late).length
      const taskParts = [
        n(todayAct.length, 'today'),
        n(lateAct.length, 'late'),
        n(neglected.length, 'neglected', 'neglected'),
        n(upcoming.length, 'upcoming'),
        n(undated.length, 'undated'),
        n(tasks.length, 'board task'),
      ].filter(Boolean).join(' · ')
      const reqParts = [
        n(newReq, 'new'),
        n(lateReq, 'late'),
        n(review.length, 'answered'),
      ].filter(Boolean).join(' · ')
      const body = [
        taskParts && `Tasks: ${taskParts}`,
        reqParts && `Requests: ${reqParts}`,
      ].filter(Boolean).join(' — ')

      // Structured digest — sections mirror the app's taxonomy. Lines are
      // clipped hard, acknowledgment-only groups compress to one line, and
      // future work is a count in the header rather than itemized noise.
      const link = (label: string | null, caseId: string | null) =>
        label && caseId ? `[${label}](/cases/${caseId}/progress)` : (label || 'a case')
      const firstOf = (label: string | null) =>
        (label || '').replace(/\s*\([^)]*\)\s*$/, '').split(' ')[0] || '—'
      const clip = (text: string | null, max = 55) => {
        const t = (text || '').replace(/\s+/g, ' ').trim()
        return t.length > max ? `${t.slice(0, max - 1)}…` : t
      }
      const names = (labels: (string | null)[], cap = 4) => {
        const firsts = labels.map(firstOf)
        return firsts.length > cap ? `${firsts.slice(0, cap).join(', ')} +${firsts.length - cap}` : firsts.join(', ')
      }

      const sections: string[] = []
      const shortCase = (label: string | null) => {
        const l = (label || '')
        const code = (l.match(/\(([^)]*)\)\s*$/) || [])[1] || ''
        const first = l.replace(/\s*\([^)]*\)\s*$/, '').split(' ')[0] || 'case'
        return code ? `${first} (${code})` : first
      }
      const taskBullet = (a: any) => `• ${link(clip(a.what) || 'Task', a.case_id)} — ${firstOf(a.case)}`
      const reqBullet = (q: any) => `• ${link(clip(q.about) || 'Request', q.case_id)} — ${firstOf(q.case)}`

      // Tasks — subcategories only when non-empty
      const taskSubs: string[] = []
      if (todayAct.length) taskSubs.push('Today:', ...todayAct.map(taskBullet))
      if (lateAct.length) taskSubs.push('Late:', ...lateAct.map(a => `${taskBullet(a)} (late)`))
      if (upcoming.length) taskSubs.push('Upcoming:', ...upcoming.map(taskBullet))
      if (undated.length) taskSubs.push('Undated:', ...undated.map(taskBullet))
      if (tasks.length) taskSubs.push('Board:', ...tasks.map(t => `• ${clip(t.title) || 'Task'}${t.board ? ` — ${t.board}` : ''}`))
      if (neglected.length) taskSubs.push('Neglected:', ...neglected.map((c: any) => `• ${link(shortCase(c.case), c.case_id)}`))
      if (taskSubs.length) sections.push(['Tasks', ...taskSubs].join('\n'))

      // Requests — same treatment, everything clickable
      const lateQ = toAnswer.filter(q => q.late)
      const newQ = toAnswer.filter(q => !q.late)
      const reqSubs: string[] = []
      if (newQ.length) reqSubs.push('New:', ...newQ.map(reqBullet))
      if (lateQ.length) reqSubs.push('Late:', ...lateQ.map(reqBullet))
      if (review.length) reqSubs.push('Answered:', ...review.map(reqBullet))
      if (reqSubs.length) sections.push(['Requests', ...reqSubs].join('\n'))

      const chatText = `Morning — your queue:\n\n${sections.join('\n\n')}`

      // Chat message too — visible without push, and proves the cron ran.
      await admin.from('bot_messages').insert({
        user_id: u.id,
        role: 'model',
        text: chatText,
      })

      // In-app notification row so it shows on the notifications page too.
      await admin.from('user_alerts').insert({
        user_id: u.id,
        kind: 'deadline',
        title: `Morning — ${total} open`,
        body,
        link: '/assistant',
        actor_id: null,
        case_id: null,
      })

      await sendPushToUsers([u.id], {
        title: `Morning — ${total} open`,
        body,
        url: '/home',
      })
      sent++
    } catch (e: any) {
      errors.push(`${u.display_name}: ${e?.message || e}`)
    }
  }
  return { sent, skipped, errors }
}
