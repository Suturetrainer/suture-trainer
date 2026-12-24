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
  consent boolean not null check (consent),
  order_code text unique check (order_code ~ '^ST-[A-HJ-NP-Z2-9]{6}$'),
  governorate text check (char_length(btrim(governorate)) between 2 and 40),
  address text check (char_length(btrim(address)) between 5 and 300),
  -- the team fills these two in; visitors cannot write them
  status text not null default 'new' check (status in ('new','called','confirmed','delivered','cancelled')),
  team_note text,
  constraint reservations_delivery_check check (
    order_code is null or interest not in ('starter','premium','refill') or (governorate is not null and address is not null))
);
alter table public.reservations enable row level security;
revoke all on public.reservations from anon, authenticated;
grant insert (full_name, phone, field, organization, interest, quantity, note, consent, order_code, governorate, address)
  on public.reservations to anon;
create policy "Visitors can register interest"
  on public.reservations for insert to anon with check (consent);
