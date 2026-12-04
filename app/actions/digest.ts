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

      // Tasks — today/late itemized (the actionable ones), the rest counts
      const taskLines = [
        ...lateAct.map(a => `• ${link(clip(a.what) || 'Task', a.case_id)} — ${firstOf(a.case)} (late)`),
        ...todayAct.map(a => `• ${link(clip(a.what) || 'Task', a.case_id)} — ${firstOf(a.case)}`),
      ]
      if (taskLines.length || upcoming.length || undated.length || tasks.length) {
        const head = [
          n(todayAct.length, 'today'),
          n(lateAct.length, 'late'),
          n(upcoming.length, 'upcoming'),
          n(undated.length, 'undated'),
          n(tasks.length, 'board task'),
        ].filter(Boolean).join(' · ')
        const shown = taskLines.slice(0, 5)
        sections.push([
          `Tasks — ${head}`,
          ...shown,
          taskLines.length > 5 ? `• …and ${taskLines.length - 5} more` : '',
        ].filter(Boolean).join('\n'))
      }

      // Requests — unanswered itemized, answered compresses to one line
      const reqLines = [
        ...toAnswer.filter(q => q.late).map(q => `• ${link(clip(q.about) || 'Request', q.case_id)} — ${firstOf(q.case)} (late)`),
        ...toAnswer.filter(q => !q.late).map(q => `• ${link(clip(q.about) || 'Request', q.case_id)} — ${firstOf(q.case)}`),
      ]
      if (reqLines.length || review.length) {
        const head = [
          n(newReq, 'new'),
          n(lateReq, 'late'),
          review.length ? `${review.length} answered` : '',
        ].filter(Boolean).join(' · ')
        const shown = reqLines.slice(0, 5)
        sections.push([
          `Requests — ${head}`,
          ...shown,
          reqLines.length > 5 ? `• …and ${reqLines.length - 5} more` : '',
          review.length ? `• ${review.length} ${review.length === 1 ? 'answer' : 'answers'} to review: ${names(review.map(q => q.case))}` : '',
        ].filter(Boolean).join('\n'))
      }

      // Neglected — always one compressed line
      if (neglected.length) {
        sections.push(`Neglected (${neglected.length}) — ${names(neglected.map((c: any) => c.case))}`)
      }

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
