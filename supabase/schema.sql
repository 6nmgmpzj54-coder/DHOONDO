-- Dhoondo brand partner database (Supabase / Postgres).
-- Run this once: Supabase dashboard > SQL Editor > New query > paste this whole file > Run.
-- It is safe to run again after changes.
--
-- What it makes:
--   partner_brands    brands that signed up in the partner portal (partner.html)
--   partner_products  the products each brand added, or that were imported from its shop feed
--   admin_emails      who can approve brands and switch on feed imports (you)
--   catalog_brands / catalog_products   the public, read-only lists the Dhoondo app shows
--   product-images    a storage folder for product photos brands upload

create extension if not exists pgcrypto;

-- ---------- admins ----------
create table if not exists public.admin_emails (email text primary key);
alter table public.admin_emails enable row level security; -- nobody can read or change it from the app

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_emails a where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- brands ----------
create table if not exists public.partner_brands (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  website text,
  types text not null default '',
  logo_url text,
  contact_name text,
  phone text,
  city text,
  agreed_terms_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  -- automatic import from the brand's own shop
  feed_type text not null default 'shopify' check (feed_type in ('shopify')),
  feed_url text,
  feed_permission boolean not null default false,
  feed_permission_by text,
  feed_permission_at timestamptz,
  feed_enabled boolean not null default false,   -- only an admin can switch this on
  feed_last_run timestamptz,
  feed_last_result text,
  created_at timestamptz not null default now()
);
create unique index if not exists partner_brands_one_per_owner on public.partner_brands (owner);

-- Brands can't approve themselves or switch on their own import, and changing the shop address
-- or taking back permission switches the import off until an admin checks it again.
create or replace function public.trusted() returns boolean
language sql stable as $$
  -- the importer (secret key), the SQL editor, or an admin
  select current_user in ('service_role', 'postgres', 'supabase_admin') or public.is_admin();
$$;

create or replace function public.partner_brands_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if not public.trusted() then
    if tg_op = 'INSERT' then
      new.owner := auth.uid(); new.status := 'pending'; new.feed_enabled := false;
      new.feed_last_run := null; new.feed_last_result := null;
    else
      new.owner := old.owner; new.status := old.status; new.feed_enabled := old.feed_enabled;
      new.feed_last_run := old.feed_last_run; new.feed_last_result := old.feed_last_result;
      if new.feed_url is distinct from old.feed_url then new.feed_enabled := false; end if;
    end if;
  end if;
  if new.feed_permission and (tg_op = 'INSERT' or not old.feed_permission) then new.feed_permission_at := now(); end if;
  if not new.feed_permission then new.feed_enabled := false; new.feed_permission_at := null; end if;
  return new;
end $$;
drop trigger if exists partner_brands_guard on public.partner_brands;
create trigger partner_brands_guard before insert or update on public.partner_brands
  for each row execute function public.partner_brands_guard();

alter table public.partner_brands enable row level security;
drop policy if exists "brand owner or admin reads" on public.partner_brands;
create policy "brand owner or admin reads" on public.partner_brands for select to authenticated
  using (owner = auth.uid() or public.is_admin());
drop policy if exists "signed-in user adds own brand" on public.partner_brands;
create policy "signed-in user adds own brand" on public.partner_brands for insert to authenticated
  with check (owner = auth.uid());
drop policy if exists "brand owner or admin edits" on public.partner_brands;
create policy "brand owner or admin edits" on public.partner_brands for update to authenticated
  using (owner = auth.uid() or public.is_admin()) with check (owner = auth.uid() or public.is_admin());
drop policy if exists "brand owner or admin deletes" on public.partner_brands;
create policy "brand owner or admin deletes" on public.partner_brands for delete to authenticated
  using (owner = auth.uid() or public.is_admin());

-- ---------- products ----------
create table if not exists public.partner_products (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.partner_brands (id) on delete cascade,
  title text not null check (length(title) between 1 and 140),
  category text not null check (category in ('Women', 'Men', 'Kids', 'Jewellery', 'Accessories', 'Bags', 'Footwear', 'Fragrance', 'Home')),
  price integer not null check (price >= 0),          -- Pakistani rupees
  sale_price integer check (sale_price >= 0),         -- optional, lower than price
  tags text not null default '',                       -- colours, fabric, words people search for
  image_url text,
  product_url text,
  in_stock boolean not null default true,
  active boolean not null default true,               -- feed imports switch this off when a product leaves the shop
  hidden boolean not null default false,              -- the brand hid it from Dhoondo
  source text not null default 'manual' check (source in ('manual', 'feed')),
  external_id text,                                    -- the product's id in the brand's shop (feed imports)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, external_id)
);
alter table public.partner_products add column if not exists hidden boolean not null default false;
create index if not exists partner_products_brand on public.partner_products (brand_id);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists partner_products_touch on public.partner_products;
create trigger partner_products_touch before update on public.partner_products
  for each row execute function public.touch_updated_at();

create or replace function public.owns_brand(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.partner_brands where id = b and owner = auth.uid()) or public.is_admin();
$$;
grant execute on function public.owns_brand(uuid) to authenticated;

alter table public.partner_products enable row level security;
drop policy if exists "brand owner or admin manages products" on public.partner_products;
create policy "brand owner or admin manages products" on public.partner_products for all to authenticated
  using (public.owns_brand(brand_id)) with check (public.owns_brand(brand_id));

-- ---------- what the app shows (approved brands and their live products only, no contact details) ----------
-- The brand's own sales assistant in the app (set up on the partner portal).
alter table public.partner_brands add column if not exists bot_on boolean not null default true;
alter table public.partner_brands add column if not exists bot_name text check (length(bot_name) <= 40);
alter table public.partner_brands add column if not exists bot_greeting text check (length(bot_greeting) <= 200);
alter table public.partner_brands add column if not exists bot_pitch text check (length(bot_pitch) <= 400);
-- The salesman's colour (Dhoondu dressed in the brand's colour), like #c8102e.
alter table public.partner_brands add column if not exists bot_colour text check (bot_colour ~ '^#[0-9a-fA-F]{6}$');
-- The WhatsApp number shoppers send orders to (optional, set by the brand on the partner portal; shown to shoppers).
alter table public.partner_brands add column if not exists order_whatsapp text check (order_whatsapp ~ '^\+?[0-9 -]{10,20}$');

create or replace view public.catalog_brands as
  select id, name, slug, website, types, logo_url, created_at, bot_on, bot_name, bot_greeting, bot_pitch, bot_colour, order_whatsapp
  from public.partner_brands where status = 'approved';
create or replace view public.catalog_products as
  select p.id, p.brand_id, b.slug as brand_slug, p.title, p.category, p.price, p.sale_price, p.tags,
         p.image_url, p.product_url, p.in_stock, p.source, p.created_at
  from public.partner_products p join public.partner_brands b on b.id = p.brand_id
  where b.status = 'approved' and p.active and not p.hidden;
grant select on public.catalog_brands, public.catalog_products to anon, authenticated;

-- ---------- product photos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Photos go in a folder named after the brand's id; only that brand (or an admin) can add or remove them.
drop policy if exists "brand uploads own photos" on storage.objects;
create policy "brand uploads own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.owns_brand(((storage.foldername(name))[1])::uuid));
drop policy if exists "brand changes own photos" on storage.objects;
create policy "brand changes own photos" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.owns_brand(((storage.foldername(name))[1])::uuid));
drop policy if exists "brand deletes own photos" on storage.objects;
create policy "brand deletes own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.owns_brand(((storage.foldername(name))[1])::uuid));

-- ---------- make yourself the admin ----------
-- Put the email you will log in to the partner portal with between the quotes, then run.
-- insert into public.admin_emails (email) values ('you@example.com') on conflict do nothing;

-- ---------- owner picks (owner.html) ----------
-- Products the owner features on the home page or hides from shoppers. Everyone can read the list;
-- only an admin can change it. product_key is "b-<number>" for built-in products, "p-<id>" for partner products.
create table if not exists public.site_picks (
  product_key text primary key,
  featured boolean not null default false,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.site_picks enable row level security;
drop policy if exists "anyone reads picks" on public.site_picks;
create policy "anyone reads picks" on public.site_picks for select to anon, authenticated using (true);
drop policy if exists "admin changes picks" on public.site_picks;
create policy "admin changes picks" on public.site_picks for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.site_picks to anon, authenticated;
grant insert, update, delete on public.site_picks to authenticated;

-- ---------- order requests (js/orders.js) ----------
-- One row each time a shopper orders a brand's items through Dhoondo (on the brand's website or WhatsApp).
-- No name, phone or address is stored. Anyone can add a request; only the brand it went to and admins can read it.
-- brand_key is the app's brand id ("khaadi", "p-<slug>"); brand_id is set for partner brands.
create table if not exists public.order_requests (
  id uuid primary key default gen_random_uuid(),
  ref text not null check (length(ref) <= 20),
  brand_key text not null check (length(brand_key) <= 80),
  brand_id uuid references public.partner_brands(id) on delete set null,
  channel text not null check (channel in ('website', 'whatsapp')),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50),
  total integer not null check (total >= 0 and total < 100000000),
  status text not null default 'sent' check (status in ('sent', 'confirmed', 'delivered', 'cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists order_requests_brand on public.order_requests (brand_id, created_at desc);
alter table public.order_requests enable row level security;
drop policy if exists "anyone adds an order request" on public.order_requests;
create policy "anyone adds an order request" on public.order_requests for insert to anon, authenticated
  with check (status = 'sent');
drop policy if exists "brand or admin reads its orders" on public.order_requests;
create policy "brand or admin reads its orders" on public.order_requests for select to authenticated
  using (public.is_admin() or (brand_id is not null and public.owns_brand(brand_id)));
drop policy if exists "brand or admin updates status" on public.order_requests;
create policy "brand or admin updates status" on public.order_requests for update to authenticated
  using (public.is_admin() or (brand_id is not null and public.owns_brand(brand_id)))
  with check (public.is_admin() or (brand_id is not null and public.owns_brand(brand_id)));
grant insert on public.order_requests to anon, authenticated;
grant select on public.order_requests to authenticated;
grant update (status) on public.order_requests to authenticated;
