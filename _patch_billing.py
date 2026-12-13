p = 'app/(dashboard)/cases/[id]/billing/[installmentId]/page.tsx'
s = open(p, encoding='utf8').read()
orig = s

# ---------- 1) panel merge ----------
old_a = '''            {/* Details */}
            <div className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-5 space-y-3">
              <h3 className="text-base font-semibold text-[hsl(var(--color-text-primary))]">Details</h3>'''
new_a = '''            <div className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-5 space-y-5">
              <div className="space-y-3">
              <h3 className="text-base font-semibold text-[hsl(var(--color-text-primary))]">Installment</h3>'''
assert s.count(old_a) == 1, 'boundary A'
s = s.replace(old_a, new_a)

old_b = '''            </div>

            {/* Invoice & payment */}
            <div className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-5 space-y-4">
              <div className="flex items-center justify-between">'''
new_b = '''              </div>

              <div className="border-t border-[hsl(var(--color-border))]" />

              <div className="flex items-center justify-between">'''
assert s.count(old_b) == 1, 'boundary B'
s = s.replace(old_b, new_b)

# ---------- 2) confirm/flash state ----------
# anchor: first useState in component — place helpers near others. Find the submitting state line.
anchor_state = '  const [submitting, setSubmitting] = useState(false)'
assert s.count(anchor_state) == 1, 'submitting state'
s = s.replace(anchor_state, anchor_state + '''
  const [flash, setFlash] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)
  const [confirmState, setConfirmState] = useState<{ text: string; danger?: boolean; resolve: (v: boolean) => void } | null>(null)
  const askConfirm = (text: string, danger = false) =>
    new Promise<boolean>(resolve => setConfirmState({ text, danger, resolve }))
  const flashError = (text: string) => setFlash({ kind: 'error', text })
  const flashSuccess = (text: string) => setFlash({ kind: 'success', text })
  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 5000)
    return () => clearTimeout(t)
  }, [flash])''')

# ---------- 3) replace confirm() usages ----------
s = s.replace(
  'if (!confirm(`Send ${doc} to ${to || \'the customer\'}?`)) return',
  'if (!(await askConfirm(`Send ${doc} to ${to || \'the customer\'}?`))) return')
s = s.replace(
  'if (!confirm(`Send invoice to ${recipientEmails.join(\', \') || to || \'the client\'}?`)) return',
  'if (!(await askConfirm(`Send invoice to ${recipientEmails.join(\', \') || to || \'the client\'}?`))) return')
s = s.replace(
  "if (!confirm('Cancel this invoice? This will void it in Stripe and it cannot be undone.')) return",
  "if (!(await askConfirm('Cancel this invoice? This will void it in Stripe and it cannot be undone.', true))) return")

# ---------- 4) replace alert() usages ----------
import re
def alert_repl(m):
    inner = m.group(1)
    # success-ish messages
    if 'Invoice sent' in inner or inner.strip().startswith('`Invoice sent'):
        return f'flashSuccess({inner})'
    if "doc === 'invoice' ? 'Invoice sent' : 'Receipt sent'" in inner:
        return f"flashSuccess(doc === 'invoice' ? 'Invoice sent' : 'Receipt sent')"
    return f'flashError({inner})'

s = re.sub(r'alert\((`[^`]*`|\'[^\']*\'|err\.message \|\| \'[^\']*\'|doc === \'invoice\' \? \'Invoice sent\' : \'Receipt sent\')\)', alert_repl, s)
# catch template-literal alerts with nested backticks already covered; handle alert(`Invoice sent to ${...}`)
s = s.replace("alert(`Invoice sent to ${result.sentTo?.join(', ')}`)", "flashSuccess(`Invoice sent to ${result.sentTo?.join(', ')}`)")

# ---------- 5) render confirm modal + flash toast ----------
render_anchor = '      {/* Make recurring (MRC) */}'
assert s.count(render_anchor) == 1, 'render anchor'
ui_block = '''      {/* Themed confirm */}
      <Modal isOpen={!!confirmState} onClose={() => { confirmState?.resolve(false); setConfirmState(null) }} title="Confirm" maxWidth="sm">
        <div className="space-y-4">
          <p className="text-sm text-[hsl(var(--color-text-primary))]">{confirmState?.text}</p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => { confirmState?.resolve(false); setConfirmState(null) }}>Cancel</Button>
            <Button
              className={confirmState?.danger ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
              onClick={() => { confirmState?.resolve(true); setConfirmState(null) }}
            >
              Confirm
            </Button>
          </div>
        </div>
      </Modal>

      {/* Flash toast */}
      {flash && (
        <button
          onClick={() => setFlash(null)}
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] px-4 py-2.5 rounded-xl border text-sm font-medium shadow-xl backdrop-blur-md ${
            flash.kind === 'error'
              ? 'bg-red-500/20 border-red-500/40 text-red-300'
              : 'bg-green-500/20 border-green-500/40 text-green-300'
          }`}
        >
          {flash.text}
        </button>
      )}

      {/* Make recurring (MRC) */}'''
s = s.replace(render_anchor, ui_block)

open(p, 'w', encoding='utf8').write(s)
print('installment page patched, delta:', len(s) - len(orig))
