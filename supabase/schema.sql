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
  voucher text check (voucher ~ '^SIX-[A-HJ-NP-Z2-9]{6}$'),
  discount integer, -- EGP off, set by the use_voucher trigger
  constraint reservations_delivery_check check (
    order_code is null or interest not in ('starter','premium','refill') or (governorate is not null and address is not null))
);
alter table public.reservations enable row level security;
revoke all on public.reservations from anon, authenticated;
grant insert (full_name, phone, field, organization, interest, quantity, note, consent, order_code, governorate, address, voucher)
  on public.reservations to anon;
create policy "Visitors can register interest"
  on public.reservations for insert to anon with check (consent);

-- ---------- Six stitch posters ----------
-- Each poster's QR link carries a secret code from poster_tokens. The codes are kept in the database only, never in this file.
create table public.poster_tokens (
  token text primary key check (token ~ '^[A-HJ-NP-Z2-9]{6}$'),
  stitch text not null unique check (stitch in ('interrupted','continuous','ford','horizontal','vertical','cruciate'))
);
-- To start the offer: update public.poster_offer set amount = <EGP>, active = true;
-- To stop it:         update public.poster_offer set active = false;
create table public.poster_offer (
  id boolean primary key default true check (id),
  active boolean not null default false,
  amount integer check (amount between 1 and 250),
  check (not active or amount is not null)
);
insert into public.poster_offer default values;
-- Anonymous: a random code kept on the visitor's phone, never a name or a number.
create table public.poster_collections (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{10}$'),
  stitches text[] not null default '{}',
  created_at timestamptz not null default now(),
  voucher text unique check (voucher ~ '^SIX-[A-HJ-NP-Z2-9]{6}$'),
  amount integer,
  used_by text
);
-- First scans per poster per day, for comparing the posters.
create table public.poster_scans (
  stitch text not null,
  day date not null default current_date,
  scans integer not null default 0,
  primary key (stitch, day)
);
alter table public.poster_tokens enable row level security;
alter table public.poster_offer enable row level security;
alter table public.poster_collections enable row level security;
alter table public.poster_scans enable row level security;
revoke all on public.poster_tokens, public.poster_offer, public.poster_collections, public.poster_scans from anon, authenticated;

create function public.random_code(n integer) returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 32, 1), '')
  from (select extensions.gen_random_bytes(n) as b) r, generate_series(0, n - 1) i
$$;
revoke all on function public.random_code(integer) from public, anon, authenticated;

-- The only way in for visitors. With a poster code it adds that stitch to the collection (a new one if needed);
-- without one it only reports. It never lists poster codes or other people's collections.
create function public.poster_scan(p_token text default null, p_collection text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  c public.poster_collections;
  o public.poster_offer;
  s text;
begin
  select * into o from public.poster_offer;
  if p_collection is not null then
    select * into c from public.poster_collections where code = p_collection for update;
  end if;
  if p_token is not null then
    select stitch into s from public.poster_tokens where token = p_token;
    if s is not null then
      if c.code is null then
        insert into public.poster_collections (code) values (public.random_code(10)) returning * into c;
      end if;
      if not s = any (c.stitches) then
        update public.poster_collections set stitches = stitches || s where code = c.code returning * into c;
        insert into public.poster_scans (stitch, scans) values (s, 1)
          on conflict (stitch, day) do update set scans = public.poster_scans.scans + 1;
      end if;
    end if;
  end if;
  if o.active and c.voucher is null and cardinality(c.stitches) = 6 then
    update public.poster_collections set voucher = 'SIX-' || public.random_code(6), amount = o.amount
      where code = c.code returning * into c;
  end if;
  return jsonb_build_object('active', o.active, 'amount', case when o.active then o.amount end,
    'stitch', s, 'collection', c.code, 'stitches', coalesce(to_jsonb(c.stitches), '[]'::jsonb),
    'voucher', case when o.active then c.voucher end, 'used', c.used_by is not null);
end $$;
revoke all on function public.poster_scan(text, text) from public, authenticated;
grant execute on function public.poster_scan(text, text) to anon;

-- Checks a discount code typed into the order form.
create function public.poster_voucher(p_voucher text) returns integer
language sql stable security definer set search_path = '' as $$
  select c.amount from public.poster_collections c, public.poster_offer o
  where c.voucher = p_voucher and c.used_by is null and o.active
$$;
revoke all on function public.poster_voucher(text) from public, authenticated;
grant execute on function public.poster_voucher(text) to anon;

-- One code, one order, and one discounted order per phone number.
create function public.use_voucher() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v integer;
begin
  new.discount := null;
  if new.voucher is null then return new; end if;
  if new.order_code is null or new.interest not in ('starter', 'premium') then
    raise exception 'voucher_invalid' using errcode = 'P0001';
  end if;
  -- the same order sent twice falls through to the unique order code
  if exists (select 1 from public.reservations r where r.order_code = new.order_code) then return new; end if;
  update public.poster_collections c set used_by = new.order_code
    where c.voucher = new.voucher and c.used_by is null and (select o.active from public.poster_offer o)
    returning c.amount into v;
  if v is null then raise exception 'voucher_invalid' using errcode = 'P0001'; end if;
  -- checked last, so nobody without a real code can learn who has ordered; the error undoes the update above
  if exists (select 1 from public.reservations r where r.phone = new.phone and r.voucher is not null and r.status <> 'cancelled') then
    raise exception 'voucher_phone' using errcode = 'P0001';
  end if;
  new.discount := v;
  return new;
end $$;
revoke all on function public.use_voucher() from public, anon, authenticated;
create trigger use_voucher before insert on public.reservations for each row execute function public.use_voucher();
