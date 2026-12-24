create table public.reservations (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  phone text not null check (phone ~ '^01[0125][0-9]{8}$'),
  field text not null check (field in ('human','vet','dental','other')),
  organization text check (char_length(organization) <= 120),
  -- starter is Standard; pro was merged into premium and stays valid for older rows
  interest text not null check (interest in ('starter','pro','premium','refill','course','institution','question')),
  quantity integer not null default 1 check (quantity between 1 and 5000),
  note text check (char_length(note) <= 500),
  consent boolean not null check (consent)
);
alter table public.reservations enable row level security;
revoke all on public.reservations from anon, authenticated;
grant insert (full_name, phone, field, organization, interest, quantity, note, consent)
  on public.reservations to anon;
create policy "Visitors can register interest"
  on public.reservations for insert to anon with check (consent);
