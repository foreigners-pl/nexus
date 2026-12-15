alter table public.installments
  add column if not exists agreement_id uuid references public.case_agreements(id) on delete set null;

create index if not exists installments_agreement_id_idx
  on public.installments(agreement_id);
