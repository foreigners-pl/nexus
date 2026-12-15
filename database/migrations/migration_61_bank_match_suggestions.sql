-- migration_61: bank match suggestions — proposed transfer→installment matches
-- sent to the case CSR for confirm/reject instead of silent auto-matching.

create table if not exists public.bank_match_suggestions (
  id uuid primary key default gen_random_uuid(),
  bank_transaction_id uuid not null references public.bank_transactions(id) on delete cascade,
  installment_id uuid not null references public.installments(id) on delete cascade,
  case_id uuid references public.cases(id) on delete cascade,
  recipient_user_id uuid references public.users(id) on delete set null,
  status text not null default 'pending',
  rationale text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.users(id) on delete set null,
  unique (bank_transaction_id, installment_id)
);

create index if not exists idx_bank_match_suggestions_status on public.bank_match_suggestions(status);
create index if not exists idx_bank_match_suggestions_recipient on public.bank_match_suggestions(recipient_user_id, status);

-- Server-only table, same posture as bank_transactions: RLS enabled with no
-- client policies — all access goes through server actions which verify the
-- recipient/admin identity explicitly.
alter table public.bank_match_suggestions enable row level security;
