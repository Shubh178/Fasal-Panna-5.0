-- ============================================================================
-- FASAL PANNA v65.31 — 10,000+ USER REAL-TIME POSTGRES FEED & UNRESTRICTED
-- FULL-HD (200 MB) PHOTO / VIDEO CLOUD MIGRATION
-- Run once in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Safe & idempotent: can be re-run anytime without losing existing data.
-- ============================================================================

-- 1. UNRESTRICTED FULL-HD MEDIA BUCKET (200 MB per file, all HD photo/video types;
--    increase file_size_limit anytime when upgrading storage capacity)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fasal-media', 'fasal-media', true, 209715200, null)
on conflict (id) do update
  set public = true,
      file_size_limit = greatest(coalesce(storage.buckets.file_size_limit, 0), 209715200),
      allowed_mime_types = null;

drop policy if exists "fasal_media_public_read" on storage.objects;
create policy "fasal_media_public_read"
  on storage.objects for select to public
  using (bucket_id = 'fasal-media');

drop policy if exists "fasal_media_public_insert" on storage.objects;
create policy "fasal_media_public_insert"
  on storage.objects for insert to public
  with check (bucket_id = 'fasal-media' and length(name) >= 3 and name not like '..%');

drop policy if exists "fasal_media_public_update" on storage.objects;
create policy "fasal_media_public_update"
  on storage.objects for update to public
  using (bucket_id = 'fasal-media' and name not like '..%')
  with check (bucket_id = 'fasal-media' and name not like '..%');

-- 2. NATIVE REAL-TIME & CURSOR-PAGINATED COMMUNITY POSTS TABLE (public.fp_posts)
create table if not exists public.fp_posts (
  id text primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_at_label text default '',
  uid text default '',
  username text not null default '',
  author_name text not null default 'Farmer',
  author_avatar text default '',
  role text default 'farmer',
  position text default '',
  verified boolean default false,
  location text default 'India',
  crop_tag text default '',
  topic text default 'yield',
  intent text default 'hack',
  body_text jsonb not null default '""'::jsonb,
  poll jsonb,
  song jsonb,
  music_track jsonb,
  video_url text default '',
  embed_url text default '',
  is_reel boolean default false,
  duration numeric default 0,
  global_pinned boolean default false,
  media_type text default 'none',
  media_url text default '',
  media_thumb text default '',
  media_shape text default 'portrait',
  focal_x numeric default 50,
  focal_y numeric default 50,
  likes_count integer not null default 0,
  views_count integer not null default 1,
  comments_count integer not null default 0,
  comments jsonb not null default '[]'::jsonb,
  is_deleted boolean not null default false
);

create index if not exists idx_fp_posts_feed_cursor
  on public.fp_posts (is_deleted, global_pinned desc, created_at desc, id desc);

create index if not exists idx_fp_posts_updated_delta
  on public.fp_posts (updated_at desc);

create index if not exists idx_fp_posts_reels_cursor
  on public.fp_posts (is_deleted, is_reel, created_at desc, id desc);

create index if not exists idx_fp_posts_author_handle
  on public.fp_posts (username, created_at desc);

create index if not exists idx_fp_posts_author_uid
  on public.fp_posts (uid, created_at desc);

create index if not exists idx_fp_posts_crop_topic
  on public.fp_posts (crop_tag, topic, created_at desc);

alter table public.fp_posts enable row level security;

drop policy if exists "fp_posts_public_select" on public.fp_posts;
drop policy if exists "fp_posts_public_insert" on public.fp_posts;
drop policy if exists "fp_posts_public_update" on public.fp_posts;

create policy "fp_posts_public_select"
  on public.fp_posts for select to public
  using (true);

create policy "fp_posts_public_insert"
  on public.fp_posts for insert to public
  with check (length(id) >= 3);

create policy "fp_posts_public_update"
  on public.fp_posts for update to public
  using (true)
  with check (length(id) >= 3);

-- Auto-update updated_at timestamp on row edits / soft-deletes / counter bumps
create or replace function public.fp_touch_posts_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_fp_posts_updated_at on public.fp_posts;
create trigger trg_fp_posts_updated_at
  before update on public.fp_posts
  for each row execute function public.fp_touch_posts_updated_at();

-- 3. DEDICATED SOCIAL, DM, ENGAGEMENT & TELEMETRY TABLES (Idempotent)
create table if not exists public.fp_direct_messages (
  id text primary key,
  created_at timestamptz default now(),
  from_uid text,
  from_handle text not null,
  from_name text,
  from_avatar text,
  to_uid text,
  to_handle text not null,
  to_name text,
  body text not null,
  reply_to jsonb,
  seen_at timestamptz,
  edited_at timestamptz,
  deleted boolean default false
);

create index if not exists idx_fp_dm_participants
  on public.fp_direct_messages (from_handle, to_handle, created_at desc);

alter table public.fp_direct_messages enable row level security;
drop policy if exists "fp_dm_public_rw" on public.fp_direct_messages;
drop policy if exists "fp_dm_public_select" on public.fp_direct_messages;
drop policy if exists "fp_dm_public_insert" on public.fp_direct_messages;
drop policy if exists "fp_dm_public_update" on public.fp_direct_messages;
create policy "fp_dm_public_select" on public.fp_direct_messages for select to public using (true);
create policy "fp_dm_public_insert" on public.fp_direct_messages for insert to public with check (length(from_handle) >= 2 and length(to_handle) >= 2);
create policy "fp_dm_public_update" on public.fp_direct_messages for update to public using (true) with check (length(from_handle) >= 2);

create table if not exists public.fp_social_follows (
  follower_handle text not null,
  follower_uid text,
  follower_name text,
  follower_avatar text,
  follower_role text,
  target_handle text not null,
  target_uid text,
  created_at timestamptz default now(),
  primary key (follower_handle, target_handle)
);

create index if not exists idx_fp_follows_target on public.fp_social_follows (target_handle, created_at desc);
create index if not exists idx_fp_follows_follower on public.fp_social_follows (follower_handle, created_at desc);
alter table public.fp_social_follows enable row level security;
drop policy if exists "fp_follows_public_rw" on public.fp_social_follows;
create policy "fp_follows_public_rw" on public.fp_social_follows for all to public using (true) with check (true);

create table if not exists public.fp_ops_telemetry (
  id text primary key,
  created_at timestamptz default now(),
  severity text default 'error',
  kind text not null,
  message text not null,
  platform text,
  vertical text,
  district text,
  app_version text,
  meta jsonb
);

create index if not exists idx_fp_ops_telemetry_created on public.fp_ops_telemetry (created_at desc);
alter table public.fp_ops_telemetry enable row level security;
drop policy if exists "fp_ops_public_select" on public.fp_ops_telemetry;
drop policy if exists "fp_ops_public_insert" on public.fp_ops_telemetry;
drop policy if exists "fp_ops_public_delete" on public.fp_ops_telemetry;
create policy "fp_ops_public_select" on public.fp_ops_telemetry for select to public using (true);
create policy "fp_ops_public_insert" on public.fp_ops_telemetry for insert to public with check (length(kind) >= 2);
create policy "fp_ops_public_delete" on public.fp_ops_telemetry for delete to public using (true);

create table if not exists public.fp_post_likes (
  post_id text not null,
  user_handle text not null,
  user_uid text,
  user_name text,
  user_avatar text,
  user_role text default 'farmer',
  verified boolean default false,
  reaction text default 'heart',
  created_at timestamptz default now(),
  primary key (post_id, user_handle)
);

create index if not exists idx_fp_post_likes_post on public.fp_post_likes (post_id, created_at desc);
alter table public.fp_post_likes enable row level security;
drop policy if exists "fp_likes_public_select" on public.fp_post_likes;
drop policy if exists "fp_likes_public_insert" on public.fp_post_likes;
drop policy if exists "fp_likes_public_update" on public.fp_post_likes;
drop policy if exists "fp_likes_public_delete" on public.fp_post_likes;
create policy "fp_likes_public_select" on public.fp_post_likes for select to public using (true);
create policy "fp_likes_public_insert" on public.fp_post_likes for insert to public with check (length(post_id) >= 2 and length(user_handle) >= 2);
create policy "fp_likes_public_update" on public.fp_post_likes for update to public using (true) with check (length(user_handle) >= 2);
create policy "fp_likes_public_delete" on public.fp_post_likes for delete to public using (true);

create table if not exists public.fp_post_views (
  post_id text not null,
  viewer_key text not null,
  user_handle text,
  user_uid text,
  user_name text,
  user_avatar text,
  user_role text default 'visitor',
  verified boolean default false,
  district text,
  platform text,
  view_count int default 1,
  last_viewed_at timestamptz default now(),
  primary key (post_id, viewer_key)
);

create index if not exists idx_fp_post_views_post on public.fp_post_views (post_id, last_viewed_at desc);
alter table public.fp_post_views enable row level security;
drop policy if exists "fp_views_public_rw" on public.fp_post_views;
create policy "fp_views_public_rw" on public.fp_post_views for all to public using (true) with check (true);

-- 4. DENORMALISED O(1) COUNTER TRIGGERS & ATOMIC COMMENT RPC FOR 10K+ CONCURRENCY
create or replace function public.fp_sync_post_likes_count_trg()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_pid text;
begin
  target_pid := coalesce(new.post_id, old.post_id);
  if target_pid is not null then
    update public.fp_posts
       set likes_count = (select count(*)::int from public.fp_post_likes where post_id = target_pid)
     where id = target_pid;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_fp_sync_post_likes_count on public.fp_post_likes;
create trigger trg_fp_sync_post_likes_count
  after insert or delete on public.fp_post_likes
  for each row execute function public.fp_sync_post_likes_count_trg();

create or replace function public.fp_sync_post_views_count_trg()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  delta_v int := 0;
begin
  if tg_op = 'INSERT' then
    delta_v := greatest(1, coalesce(new.view_count, 1));
  elsif tg_op = 'UPDATE' then
    delta_v := greatest(0, coalesce(new.view_count, 1) - coalesce(old.view_count, 0));
  end if;
  if delta_v > 0 and new.post_id is not null then
    update public.fp_posts
       set views_count = greatest(1, coalesce(views_count, 1) + delta_v)
     where id = new.post_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_fp_sync_post_views_count on public.fp_post_views;
create trigger trg_fp_sync_post_views_count
  after insert or update on public.fp_post_views
  for each row execute function public.fp_sync_post_views_count_trg();

-- Atomic row-locked comment append / edit / delete (prevents lost-update races)
create or replace function public.fp_mutate_post_comment(
  p_post_id text,
  p_op text,
  p_comment jsonb default null,
  p_comment_id text default null,
  p_new_text text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  cur_comments jsonb;
  next_comments jsonb := '[]'::jsonb;
  cid text;
begin
  select coalesce(comments, '[]'::jsonb)
    into cur_comments
    from public.fp_posts
   where id = p_post_id
     for update;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'post_not_found');
  end if;

  if p_op = 'create' and p_comment is not null then
    cid := coalesce(p_comment->>'id', '');
    select coalesce(jsonb_agg(elem), '[]'::jsonb)
      into next_comments
      from jsonb_array_elements(cur_comments) as elem
     where coalesce(elem->>'id', '') <> cid;
    next_comments := next_comments || jsonb_build_array(p_comment);
  elsif p_op = 'edit' and p_comment_id is not null then
    select coalesce(
             jsonb_agg(
               case
                 when coalesce(elem->>'id', '') = p_comment_id
                 then elem || jsonb_build_object('text', coalesce(p_new_text, elem->>'text'), 'editedAt', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI'))
                 else elem
               end
             ),
             '[]'::jsonb
           )
      into next_comments
      from jsonb_array_elements(cur_comments) as elem;
  elsif p_op = 'delete' and p_comment_id is not null then
    select coalesce(jsonb_agg(elem), '[]'::jsonb)
      into next_comments
      from jsonb_array_elements(cur_comments) as elem
     where coalesce(elem->>'id', '') <> p_comment_id;
  else
    next_comments := cur_comments;
  end if;

  update public.fp_posts
     set comments = next_comments,
         comments_count = jsonb_array_length(next_comments)
   where id = p_post_id;

  return jsonb_build_object('ok', true, 'comments_count', jsonb_array_length(next_comments));
end;
$$;

grant execute on function public.fp_mutate_post_comment(text, text, jsonb, text, text) to anon, authenticated, public;

-- 5. REALTIME PUBLICATION REGISTRATION
do $$
begin
  begin alter publication supabase_realtime add table public.fp_posts; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.fp_direct_messages; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.fp_social_follows; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.fp_ops_telemetry; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.fp_post_likes; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.fp_post_views; exception when duplicate_object then null; end;
end $$;
-- ============================================================================
-- 6. FASAL PANNA v65.31 — TRUSTED PRIVATE-LABEL & DEALER ALIGNMENT GOVERNANCE
--    - Interns / Field Staff can ONLY insert 'PENDING' drafts
--    - Public SELECT on fp_admin_secrets is blocked by RLS
--    - Only SECURITY DEFINER RPCs with valid Admin/Agronomist Passkey can
--      verify ('VERIFIED') or reject/pause dealers & private-label SKUs
--    - Default passkey below is 'FP-ADMIN-2027' — change anytime via:
--      update public.fp_admin_secrets set secret_val = 'YOUR_NEW_KEY' where secret_key = 'agronomist_passkey';
-- ============================================================================

create table if not exists public.fp_admin_secrets (
  secret_key text primary key,
  secret_val text not null,
  updated_at timestamptz default now()
);

alter table public.fp_admin_secrets enable row level security;
-- Intentionally NO public policies on fp_admin_secrets so anon key cannot read passkey!

insert into public.fp_admin_secrets (secret_key, secret_val)
values ('agronomist_passkey', 'FP-ADMIN-2027')
on conflict (secret_key) do nothing;

-- A. Partner Krishi Seva Kendras / Dealers Table
create table if not exists public.fp_dealers (
  dealer_code text primary key,
  shop_name text not null,
  owner_name text default '',
  whatsapp text not null,
  state_code text default 'RJ',
  district text not null,
  tehsil text default '',
  villages_covered text default '',
  license_no text default '',
  onboarded_by_staff text not null default '',
  status text not null default 'PENDING' check (status in ('PENDING', 'VERIFIED', 'PAUSED')),
  verified_by text default '',
  reviewer_note text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fp_dealers_dist_status
  on public.fp_dealers (status, state_code, district);

alter table public.fp_dealers enable row level security;
drop policy if exists "fp_dealers_public_select" on public.fp_dealers;
drop policy if exists "fp_dealers_public_insert_pending" on public.fp_dealers;

create policy "fp_dealers_public_select"
  on public.fp_dealers for select to public
  using (true);

create policy "fp_dealers_public_insert_pending"
  on public.fp_dealers for insert to public
  with check (
    status = 'PENDING'
    and length(dealer_code) >= 3
    and length(shop_name) >= 3
    and length(whatsapp) >= 10
  );

-- B. Trusted Private-Label & Dealer-Aligned Input Catalog
create table if not exists public.fp_dealer_products (
  id text primary key,
  brand_name text not null,
  category text not null default 'crop_protection',
  technical_molecule text not null,
  target_crops text not null default 'all',
  disorder_hint text default '',
  reg_authority text not null default 'CIB&RC',
  reg_number text not null,
  manufacturer_name text not null,
  dose_per_acre text not null,
  phi_days text default '',
  pack_size text default '',
  mrp_inr numeric default 0,
  indicative_price_inr numeric default 0,
  pack_photo_url text default '',
  aligned_dealer_codes text[] not null default '{}',
  target_districts text default '',
  submitted_by_staff text not null default '',
  field_trial_note text default '',
  status text not null default 'PENDING' check (status in ('PENDING', 'VERIFIED', 'REJECTED')),
  verified_by text default '',
  reviewer_note text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fp_dealer_products_status_mol
  on public.fp_dealer_products (status, technical_molecule);

alter table public.fp_dealer_products enable row level security;
drop policy if exists "fp_dealer_products_public_select" on public.fp_dealer_products;
drop policy if exists "fp_dealer_products_insert_pending" on public.fp_dealer_products;

create policy "fp_dealer_products_public_select"
  on public.fp_dealer_products for select to public
  using (true);

create policy "fp_dealer_products_insert_pending"
  on public.fp_dealer_products for insert to public
  with check (
    status = 'PENDING'
    and length(brand_name) >= 2
    and length(technical_molecule) >= 4
    and length(reg_number) >= 3
    and length(manufacturer_name) >= 2
  );

-- C. Attributed Farmer-to-Dealer Inquiry & Trust Audit Log
create table if not exists public.fp_dealer_leads (
  id text primary key,
  created_at timestamptz not null default now(),
  event_kind text not null default 'whatsapp_inquiry',
  dealer_code text default '',
  product_id text default '',
  brand_name text default '',
  crop_id text default '',
  district text default '',
  farmer_handle text default ''
);

create index if not exists idx_fp_dealer_leads_dealer
  on public.fp_dealer_leads (dealer_code, created_at desc);

alter table public.fp_dealer_leads enable row level security;
drop policy if exists "fp_dealer_leads_public_select" on public.fp_dealer_leads;
drop policy if exists "fp_dealer_leads_public_insert" on public.fp_dealer_leads;

create policy "fp_dealer_leads_public_select"
  on public.fp_dealer_leads for select to public
  using (true);

create policy "fp_dealer_leads_public_insert"
  on public.fp_dealer_leads for insert to public
  with check (length(id) >= 4);

-- D. Agronomist / Admin Passkey-Gated Verification RPCs
create or replace function public.fp_review_dealer(
  p_dealer_code text,
  p_new_status text,
  p_admin_passkey text,
  p_verified_by text default 'Lead Agronomist',
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_key text;
begin
  select secret_val into expected_key
    from public.fp_admin_secrets
   where secret_key = 'agronomist_passkey';

  if expected_key is null or coalesce(p_admin_passkey, '') <> expected_key then
    return jsonb_build_object('ok', false, 'error', 'Invalid Admin / Agronomist Passkey');
  end if;

  if p_new_status not in ('PENDING', 'VERIFIED', 'PAUSED') then
    return jsonb_build_object('ok', false, 'error', 'Invalid dealer status');
  end if;

  update public.fp_dealers
     set status = p_new_status,
         verified_by = coalesce(nullif(p_verified_by, ''), 'Lead Agronomist'),
         reviewer_note = coalesce(p_note, ''),
         updated_at = now()
   where dealer_code = p_dealer_code;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Dealer code not found');
  end if;

  return jsonb_build_object('ok', true, 'dealer_code', p_dealer_code, 'status', p_new_status);
end;
$$;

create or replace function public.fp_review_dealer_product(
  p_product_id text,
  p_new_status text,
  p_admin_passkey text,
  p_verified_by text default 'Lead Agronomist',
  p_note text default '',
  p_aligned_dealers text[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_key text;
begin
  select secret_val into expected_key
    from public.fp_admin_secrets
   where secret_key = 'agronomist_passkey';

  if expected_key is null or coalesce(p_admin_passkey, '') <> expected_key then
    return jsonb_build_object('ok', false, 'error', 'Invalid Admin / Agronomist Passkey');
  end if;

  if p_new_status not in ('PENDING', 'VERIFIED', 'REJECTED') then
    return jsonb_build_object('ok', false, 'error', 'Invalid product status');
  end if;

  update public.fp_dealer_products
     set status = p_new_status,
         verified_by = coalesce(nullif(p_verified_by, ''), 'Lead Agronomist'),
         reviewer_note = coalesce(p_note, ''),
         aligned_dealer_codes = coalesce(p_aligned_dealers, aligned_dealer_codes),
         updated_at = now()
   where id = p_product_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Product ID not found');
  end if;

  return jsonb_build_object('ok', true, 'id', p_product_id, 'status', p_new_status);
end;
$$;

grant execute on function public.fp_review_dealer(text, text, text, text, text) to anon, authenticated, public;
grant execute on function public.fp_review_dealer_product(text, text, text, text, text, text[]) to anon, authenticated, public;

create or replace function public.fp_rotate_agronomist_passkey(
  p_current_passkey text,
  p_new_passkey text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_key text;
begin
  select secret_val into expected_key
    from public.fp_admin_secrets
   where secret_key = 'agronomist_passkey';

  if expected_key is null or coalesce(p_current_passkey, '') <> expected_key then
    return jsonb_build_object('ok', false, 'error', 'Current passkey is incorrect');
  end if;

  if length(trim(coalesce(p_new_passkey, ''))) < 6 then
    return jsonb_build_object('ok', false, 'error', 'New passkey must be at least 6 characters');
  end if;

  update public.fp_admin_secrets
     set secret_val = trim(p_new_passkey),
         updated_at = now()
   where secret_key = 'agronomist_passkey';

  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.fp_rotate_agronomist_passkey(text, text) to anon, authenticated, public;

-- ============================================================================
-- 7. FASAL PANNA v65.31 — MULTI-STAFF PIN ACCESS, DEALER COUNTER SELF-SERVICE,
--    HYPERLOCAL INVENTORY WATERFALL & STAGED EDIT / UNEDIT GOVERNANCE
-- ============================================================================

-- A. Scoped Ground Staff Roster (RLS enabled with NO public SELECT so PINs stay secret)
create table if not exists public.fp_field_staff (
  staff_code text primary key,
  full_name text not null,
  phone text default '',
  assigned_districts text default '',
  assigned_tehsils text default '',
  pin_code text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.fp_field_staff enable row level security;

-- B. Dealer Counter PIN Store (RLS enabled with NO public SELECT so Counter PINs stay secret)
create table if not exists public.fp_dealer_secrets (
  dealer_code text primary key references public.fp_dealers(dealer_code) on delete cascade,
  pin_code text not null,
  updated_at timestamptz not null default now()
);

alter table public.fp_dealer_secrets enable row level security;

-- C. Hyperlocal Counter-to-Product Inventory & Local Offer Pricing
create table if not exists public.fp_dealer_inventory (
  dealer_code text not null references public.fp_dealers(dealer_code) on delete cascade,
  product_id text not null references public.fp_dealer_products(id) on delete cascade,
  counter_price_inr numeric default 0,
  in_stock boolean not null default true,
  priority_villages text default '',
  updated_by text default '',
  updated_at timestamptz not null default now(),
  primary key (dealer_code, product_id)
);

create index if not exists idx_fp_dealer_inv_prod
  on public.fp_dealer_inventory (product_id, in_stock);

alter table public.fp_dealer_inventory enable row level security;
drop policy if exists "fp_dealer_inventory_public_select" on public.fp_dealer_inventory;
create policy "fp_dealer_inventory_public_select"
  on public.fp_dealer_inventory for select to public
  using (true);

-- D. Governance, Hyperlocal Targeting, Staged Edit & Snapshot Rollback ("Unedit") Columns
alter table public.fp_dealers
  add column if not exists staff_code text default '',
  add column if not exists has_counter_pin boolean not null default false,
  add column if not exists is_edit_locked boolean not null default false,
  add column if not exists pending_edit jsonb,
  add column if not exists pending_edit_by text default '',
  add column if not exists pending_edit_at timestamptz,
  add column if not exists last_verified_snapshot jsonb,
  add column if not exists edit_history jsonb not null default '[]'::jsonb;

alter table public.fp_dealer_products
  add column if not exists staff_code text default '',
  add column if not exists tehsil_targets text default '',
  add column if not exists village_targets text default '',
  add column if not exists is_edit_locked boolean not null default false,
  add column if not exists pending_edit jsonb,
  add column if not exists pending_edit_by text default '',
  add column if not exists pending_edit_at timestamptz,
  add column if not exists last_verified_snapshot jsonb,
  add column if not exists edit_history jsonb not null default '[]'::jsonb;

-- Seamless backfill of fp_dealer_inventory from any existing v65.18 aligned_dealer_codes
insert into public.fp_dealer_inventory (dealer_code, product_id, counter_price_inr, in_stock, updated_by)
select d.dealer_code, p.id, coalesce(p.indicative_price_inr, 0), true, 'v65.19_backfill'
  from public.fp_dealer_products p
  cross join lateral unnest(p.aligned_dealer_codes) as c(code)
  join public.fp_dealers d on d.dealer_code = c.code
on conflict (dealer_code, product_id) do nothing;

-- E. Upgrade fp_review_dealer_product to auto-snapshot & sync fp_dealer_inventory on VERIFIED
create or replace function public.fp_review_dealer_product(
  p_product_id text,
  p_new_status text,
  p_admin_passkey text,
  p_verified_by text default 'Lead Agronomist',
  p_note text default '',
  p_aligned_dealers text[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_key text;
  cur_row public.fp_dealer_products%rowtype;
  final_codes text[];
  d_code text;
begin
  select secret_val into expected_key
    from public.fp_admin_secrets
   where secret_key = 'agronomist_passkey';

  if expected_key is null or coalesce(p_admin_passkey, '') <> expected_key then
    return jsonb_build_object('ok', false, 'error', 'Invalid Admin / Agronomist Passkey');
  end if;

  if p_new_status not in ('PENDING', 'VERIFIED', 'REJECTED') then
    return jsonb_build_object('ok', false, 'error', 'Invalid product status');
  end if;

  select * into cur_row from public.fp_dealer_products where id = p_product_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Product ID not found');
  end if;

  final_codes := coalesce(p_aligned_dealers, cur_row.aligned_dealer_codes, '{}'::text[]);

  update public.fp_dealer_products
     set status = p_new_status,
         verified_by = coalesce(nullif(p_verified_by, ''), 'Lead Agronomist'),
         reviewer_note = coalesce(p_note, ''),
         aligned_dealer_codes = final_codes,
         last_verified_snapshot = case
           when p_new_status = 'VERIFIED' then jsonb_build_object(
             'brand_name', cur_row.brand_name,
             'category', cur_row.category,
             'technical_molecule', cur_row.technical_molecule,
             'target_crops', cur_row.target_crops,
             'disorder_hint', cur_row.disorder_hint,
             'reg_authority', cur_row.reg_authority,
             'reg_number', cur_row.reg_number,
             'manufacturer_name', cur_row.manufacturer_name,
             'dose_per_acre', cur_row.dose_per_acre,
             'phi_days', cur_row.phi_days,
             'pack_size', cur_row.pack_size,
             'mrp_inr', cur_row.mrp_inr,
             'indicative_price_inr', cur_row.indicative_price_inr,
             'pack_photo_url', cur_row.pack_photo_url,
             'aligned_dealer_codes', to_jsonb(final_codes),
             'target_districts', cur_row.target_districts,
             'tehsil_targets', cur_row.tehsil_targets,
             'village_targets', cur_row.village_targets,
             'field_trial_note', cur_row.field_trial_note
           )
           else cur_row.last_verified_snapshot
         end,
         updated_at = now()
   where id = p_product_id;

  if array_length(final_codes, 1) is not null then
    foreach d_code in array final_codes loop
      if exists (select 1 from public.fp_dealers where dealer_code = d_code) then
        insert into public.fp_dealer_inventory (dealer_code, product_id, counter_price_inr, in_stock, updated_by)
        values (d_code, p_product_id, coalesce(cur_row.indicative_price_inr, 0), true, coalesce(nullif(p_verified_by, ''), 'Agronomist'))
        on conflict (dealer_code, product_id) do nothing;
      end if;
    end loop;
  end if;

  return jsonb_build_object('ok', true, 'id', p_product_id, 'status', p_new_status);
end;
$$;

-- F. Public Safe Staff Directory RPC (Never exposes pin_code)
create or replace function public.fp_list_field_staff_public()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  out_arr jsonb;
begin
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'staff_code', staff_code,
        'full_name', full_name,
        'phone', phone,
        'assigned_districts', assigned_districts,
        'assigned_tehsils', assigned_tehsils,
        'active', active
      ) order by active desc, full_name asc
    ),
    '[]'::jsonb
  ) into out_arr
  from public.fp_field_staff;

  return out_arr;
end;
$$;

-- G. Portal Session Verification RPC (Validates Staff PIN, Dealer Counter PIN, or Agronomist Passkey)
create or replace function public.fp_verify_portal_session(
  p_role text,
  p_code text,
  p_secret text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_adm text;
  st_rec public.fp_field_staff%rowtype;
  dl_rec public.fp_dealers%rowtype;
  dl_pin text;
  clean_code text := lower(trim(coalesce(p_code, '')));
  clean_sec  text := trim(coalesce(p_secret, ''));
begin
  if p_role = 'agronomist' then
    select secret_val into expected_adm
      from public.fp_admin_secrets
     where secret_key = 'agronomist_passkey';
    if expected_adm is null or clean_sec <> expected_adm then
      return jsonb_build_object('ok', false, 'error', 'Invalid Agronomist Passkey');
    end if;
    return jsonb_build_object('ok', true, 'role', 'agronomist', 'code', 'agronomist', 'name', 'Lead Agronomist');

  elsif p_role = 'staff' then
    select * into st_rec
      from public.fp_field_staff
     where lower(staff_code) = clean_code;
    if not found or not st_rec.active then
      return jsonb_build_object('ok', false, 'error', 'Staff ID not found or inactive');
    end if;
    if st_rec.pin_code <> clean_sec then
      return jsonb_build_object('ok', false, 'error', 'Incorrect Staff PIN');
    end if;
    return jsonb_build_object(
      'ok', true,
      'role', 'staff',
      'code', st_rec.staff_code,
      'name', st_rec.full_name,
      'districts', st_rec.assigned_districts,
      'tehsils', st_rec.assigned_tehsils
    );

  elsif p_role = 'dealer' then
    select * into dl_rec
      from public.fp_dealers
     where lower(dealer_code) = clean_code;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Dealer code not found');
    end if;
    if dl_rec.status = 'PAUSED' then
      return jsonb_build_object('ok', false, 'error', 'Counter is currently paused by Agronomy Desk');
    end if;
    select pin_code into dl_pin
      from public.fp_dealer_secrets
     where dealer_code = dl_rec.dealer_code;
    if dl_pin is null or dl_pin <> clean_sec then
      return jsonb_build_object('ok', false, 'error', 'Invalid Counter PIN (ask Agronomy Desk to issue your 4-digit PIN)');
    end if;
    return jsonb_build_object(
      'ok', true,
      'role', 'dealer',
      'code', dl_rec.dealer_code,
      'name', dl_rec.shop_name,
      'district', dl_rec.district,
      'tehsil', dl_rec.tehsil,
      'villages', dl_rec.villages_covered
    );
  end if;

  return jsonb_build_object('ok', false, 'error', 'Unknown session role');
end;
$$;

-- H. Agronomist Team Roster & Dealer Counter PIN Manager RPC
create or replace function public.fp_manage_staff_and_pins(
  p_admin_passkey text,
  p_op text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_key text;
  s_code text;
  s_pin  text;
  d_code text;
  d_pin  text;
begin
  select secret_val into expected_key
    from public.fp_admin_secrets
   where secret_key = 'agronomist_passkey';

  if expected_key is null or coalesce(p_admin_passkey, '') <> expected_key then
    return jsonb_build_object('ok', false, 'error', 'Invalid Agronomist Passkey');
  end if;

  if p_op = 'upsert_staff' then
    s_code := lower(regexp_replace(trim(coalesce(p_payload->>'staff_code', '')), '[^a-zA-Z0-9_-]+', '-', 'g'));
    s_pin  := trim(coalesce(p_payload->>'pin_code', ''));
    if length(s_code) < 3 or length(trim(coalesce(p_payload->>'full_name', ''))) < 2 then
      return jsonb_build_object('ok', false, 'error', 'Staff code (3+ chars) and full name required');
    end if;
    if exists (select 1 from public.fp_field_staff where staff_code = s_code) then
      update public.fp_field_staff
         set full_name = trim(p_payload->>'full_name'),
             phone = coalesce(trim(p_payload->>'phone'), ''),
             assigned_districts = coalesce(trim(p_payload->>'assigned_districts'), ''),
             assigned_tehsils = coalesce(trim(p_payload->>'assigned_tehsils'), ''),
             pin_code = case when length(s_pin) >= 4 then s_pin else pin_code end,
             active = coalesce(nullif(trim(p_payload->>'active'), '')::boolean, true),
             updated_at = now()
       where staff_code = s_code;
    else
      if length(s_pin) < 4 then
        return jsonb_build_object('ok', false, 'error', 'PIN must be at least 4 characters for new staff');
      end if;
      insert into public.fp_field_staff (staff_code, full_name, phone, assigned_districts, assigned_tehsils, pin_code, active)
      values (
        s_code,
        trim(p_payload->>'full_name'),
        coalesce(trim(p_payload->>'phone'), ''),
        coalesce(trim(p_payload->>'assigned_districts'), ''),
        coalesce(trim(p_payload->>'assigned_tehsils'), ''),
        s_pin,
        true
      );
    end if;
    return jsonb_build_object('ok', true, 'staff_code', s_code);

  elsif p_op = 'toggle_staff' then
    s_code := lower(trim(coalesce(p_payload->>'staff_code', '')));
    update public.fp_field_staff
       set active = not active,
           updated_at = now()
     where staff_code = s_code;
    return jsonb_build_object('ok', true, 'staff_code', s_code);

  elsif p_op = 'set_dealer_pin' then
    d_code := lower(trim(coalesce(p_payload->>'dealer_code', '')));
    d_pin  := trim(coalesce(p_payload->>'pin_code', ''));
    if length(d_pin) < 4 then
      return jsonb_build_object('ok', false, 'error', 'Counter PIN must be at least 4 digits/chars');
    end if;
    if not exists (select 1 from public.fp_dealers where dealer_code = d_code) then
      return jsonb_build_object('ok', false, 'error', 'Dealer code not found');
    end if;
    insert into public.fp_dealer_secrets (dealer_code, pin_code, updated_at)
    values (d_code, d_pin, now())
    on conflict (dealer_code) do update
      set pin_code = excluded.pin_code,
          updated_at = now();
    update public.fp_dealers set has_counter_pin = true, updated_at = now() where dealer_code = d_code;
    return jsonb_build_object('ok', true, 'dealer_code', d_code);

  elsif p_op = 'revoke_dealer_pin' then
    d_code := lower(trim(coalesce(p_payload->>'dealer_code', '')));
    delete from public.fp_dealer_secrets where dealer_code = d_code;
    update public.fp_dealers set has_counter_pin = false, updated_at = now() where dealer_code = d_code;
    return jsonb_build_object('ok', true, 'dealer_code', d_code);
  end if;

  return jsonb_build_object('ok', false, 'error', 'Unsupported management operation');
end;
$$;

-- I. Scoped Ground Staff & Dealer Self-Service Edit / Inventory / Draft Withdraw RPC
create or replace function public.fp_submit_scoped_edit(
  p_actor_role text,
  p_actor_code text,
  p_actor_secret text,
  p_target_type text,
  p_target_id text,
  p_action text,
  p_changes jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_res jsonb;
  actor_lbl text;
  actor_dists text := '';
  prod_row public.fp_dealer_products%rowtype;
  dl_row public.fp_dealers%rowtype;
  inv_dealer text;
  inv_price numeric;
  inv_stock boolean;
  inv_villages text;
  codes_arr text[];
begin
  auth_res := public.fp_verify_portal_session(p_actor_role, p_actor_code, p_actor_secret);
  if not coalesce((auth_res->>'ok')::boolean, false) then
    return auth_res;
  end if;

  actor_lbl := p_actor_role || ':' || coalesce(auth_res->>'code', '');
  actor_dists := lower(trim(coalesce(auth_res->>'districts', '')));

  -- 1. FAST COUNTER INVENTORY & LOCAL OFFER PRICE UPDATE (Staff, Dealer, or Agronomist)
  if p_action = 'update_inventory' then
    inv_dealer := lower(trim(coalesce(p_changes->>'dealer_code', case when p_actor_role = 'dealer' then auth_res->>'code' else '' end)));
    if p_actor_role = 'dealer' and inv_dealer <> lower(coalesce(auth_res->>'code', '')) then
      return jsonb_build_object('ok', false, 'error', 'Dealers can only update their own counter stock');
    end if;

    select * into prod_row from public.fp_dealer_products where id = p_target_id;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Product not found');
    end if;
    if prod_row.is_edit_locked and p_actor_role <> 'agronomist' then
      return jsonb_build_object('ok', false, 'error', 'This product is locked by Lead Agronomist');
    end if;

    select * into dl_row from public.fp_dealers where dealer_code = inv_dealer;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Counter code not found');
    end if;

    if p_actor_role = 'staff' and actor_dists <> '' and actor_dists <> 'all' then
      if position(lower(dl_row.district) in actor_dists) = 0 then
        return jsonb_build_object('ok', false, 'error', 'Counter district is outside your assigned staff territory');
      end if;
    end if;

    inv_price := greatest(0, coalesce(nullif(trim(p_changes->>'counter_price_inr'), '')::numeric, prod_row.indicative_price_inr, 0));
    if coalesce(prod_row.mrp_inr, 0) > 0 and inv_price > prod_row.mrp_inr then
      return jsonb_build_object('ok', false, 'error', 'Counter price (Rs ' || inv_price || ') cannot exceed printed MRP (Rs ' || prod_row.mrp_inr || ')');
    end if;
    inv_stock := coalesce(nullif(trim(p_changes->>'in_stock'), '')::boolean, true);
    inv_villages := coalesce(trim(p_changes->>'priority_villages'), '');

    insert into public.fp_dealer_inventory (dealer_code, product_id, counter_price_inr, in_stock, priority_villages, updated_by, updated_at)
    values (inv_dealer, p_target_id, inv_price, inv_stock, inv_villages, actor_lbl, now())
    on conflict (dealer_code, product_id) do update
      set counter_price_inr = excluded.counter_price_inr,
          in_stock = excluded.in_stock,
          priority_villages = excluded.priority_villages,
          updated_by = excluded.updated_by,
          updated_at = now();

    if not (inv_dealer = any(coalesce(prod_row.aligned_dealer_codes, '{}'::text[]))) and p_actor_role in ('staff', 'agronomist') then
      update public.fp_dealer_products
         set aligned_dealer_codes = array_append(coalesce(aligned_dealer_codes, '{}'::text[]), inv_dealer),
             updated_at = now()
       where id = p_target_id;
    end if;

    update public.fp_dealer_products
       set edit_history = (
             coalesce(edit_history, '[]'::jsonb) ||
             jsonb_build_array(jsonb_build_object('ts', now(), 'by', actor_lbl, 'op', 'inventory_update', 'dealer', inv_dealer, 'price', inv_price, 'in_stock', inv_stock))
           )
     where id = p_target_id;

    return jsonb_build_object('ok', true, 'mode', 'live_inventory_updated', 'dealer_code', inv_dealer, 'product_id', p_target_id);
  end if;

  -- 2. PRODUCT DRAFT EDIT / WITHDRAW / STAGED CORE EDIT
  if p_target_type = 'product' then
    if p_actor_role = 'dealer' then
      return jsonb_build_object('ok', false, 'error', 'Dealers can update counter stock/price; core label edits require Field Staff or Agronomist');
    end if;

    select * into prod_row from public.fp_dealer_products where id = p_target_id for update;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Product not found');
    end if;
    if prod_row.is_edit_locked and p_actor_role <> 'agronomist' then
      return jsonb_build_object('ok', false, 'error', 'Record is locked by Lead Agronomist');
    end if;

    if p_action = 'withdraw_draft' then
      if prod_row.status <> 'PENDING' then
        return jsonb_build_object('ok', false, 'error', 'Only PENDING unapproved drafts can be withdrawn');
      end if;
      delete from public.fp_dealer_products where id = p_target_id;
      return jsonb_build_object('ok', true, 'mode', 'draft_withdrawn', 'id', p_target_id);
    end if;

    if jsonb_typeof(p_changes->'aligned_dealer_codes') = 'array' then
      select coalesce(array_agg(lower(trim(x))), '{}'::text[])
        into codes_arr
        from jsonb_array_elements_text(p_changes->'aligned_dealer_codes') as x
       where length(trim(x)) > 0;
    else
      codes_arr := prod_row.aligned_dealer_codes;
    end if;

    if prod_row.status = 'PENDING' and p_action in ('update_draft', 'propose_edit') then
      update public.fp_dealer_products
         set brand_name = coalesce(nullif(trim(p_changes->>'brand_name'), ''), brand_name),
             category = coalesce(nullif(trim(p_changes->>'category'), ''), category),
             technical_molecule = coalesce(nullif(trim(p_changes->>'technical_molecule'), ''), technical_molecule),
             target_crops = coalesce(nullif(trim(p_changes->>'target_crops'), ''), target_crops),
             disorder_hint = coalesce(trim(p_changes->>'disorder_hint'), disorder_hint),
             reg_authority = coalesce(nullif(trim(p_changes->>'reg_authority'), ''), reg_authority),
             reg_number = coalesce(nullif(trim(p_changes->>'reg_number'), ''), reg_number),
             manufacturer_name = coalesce(nullif(trim(p_changes->>'manufacturer_name'), ''), manufacturer_name),
             dose_per_acre = coalesce(nullif(trim(p_changes->>'dose_per_acre'), ''), dose_per_acre),
             phi_days = coalesce(trim(p_changes->>'phi_days'), phi_days),
             pack_size = coalesce(trim(p_changes->>'pack_size'), pack_size),
             mrp_inr = coalesce(nullif(trim(p_changes->>'mrp_inr'), '')::numeric, mrp_inr),
             indicative_price_inr = coalesce(nullif(trim(p_changes->>'indicative_price_inr'), '')::numeric, indicative_price_inr),
             pack_photo_url = coalesce(nullif(trim(p_changes->>'pack_photo_url'), ''), pack_photo_url),
             aligned_dealer_codes = codes_arr,
             target_districts = coalesce(trim(p_changes->>'target_districts'), target_districts),
             tehsil_targets = coalesce(trim(p_changes->>'tehsil_targets'), tehsil_targets),
             village_targets = coalesce(trim(p_changes->>'village_targets'), village_targets),
             field_trial_note = coalesce(trim(p_changes->>'field_trial_note'), field_trial_note),
             staff_code = case when p_actor_role = 'staff' then coalesce(auth_res->>'code', staff_code) else staff_code end,
             updated_at = now()
       where id = p_target_id;
      return jsonb_build_object('ok', true, 'mode', 'pending_draft_updated', 'id', p_target_id);
    end if;

    -- Staged Core Edit on VERIFIED / live SKU (leaves live columns untouched until Agronomist approves!)
    update public.fp_dealer_products
       set pending_edit = p_changes,
           pending_edit_by = actor_lbl,
           pending_edit_at = now(),
           edit_history = (
             coalesce(edit_history, '[]'::jsonb) ||
             jsonb_build_array(jsonb_build_object('ts', now(), 'by', actor_lbl, 'op', 'proposed_core_edit'))
           ),
           updated_at = now()
     where id = p_target_id;

    return jsonb_build_object('ok', true, 'mode', 'staged_for_agronomist', 'id', p_target_id);
  end if;

  -- 3. DEALER RECORD DRAFT EDIT / WITHDRAW / STAGED EDIT
  if p_target_type = 'dealer' then
    select * into dl_row from public.fp_dealers where dealer_code = lower(trim(p_target_id)) for update;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Dealer not found');
    end if;
    if dl_row.is_edit_locked and p_actor_role <> 'agronomist' then
      return jsonb_build_object('ok', false, 'error', 'Counter record is locked by Lead Agronomist');
    end if;
    if p_actor_role = 'dealer' and lower(coalesce(auth_res->>'code', '')) <> dl_row.dealer_code then
      return jsonb_build_object('ok', false, 'error', 'You can only edit your own counter profile');
    end if;

    if p_action = 'withdraw_draft' then
      if dl_row.status <> 'PENDING' or p_actor_role = 'dealer' then
        return jsonb_build_object('ok', false, 'error', 'Only PENDING drafts can be withdrawn by staff');
      end if;
      delete from public.fp_dealers where dealer_code = dl_row.dealer_code;
      return jsonb_build_object('ok', true, 'mode', 'draft_withdrawn', 'dealer_code', dl_row.dealer_code);
    end if;

    if dl_row.status = 'PENDING' then
      update public.fp_dealers
         set shop_name = coalesce(nullif(trim(p_changes->>'shop_name'), ''), shop_name),
             owner_name = coalesce(trim(p_changes->>'owner_name'), owner_name),
             whatsapp = coalesce(nullif(trim(p_changes->>'whatsapp'), ''), whatsapp),
             district = coalesce(nullif(trim(p_changes->>'district'), ''), district),
             tehsil = coalesce(trim(p_changes->>'tehsil'), tehsil),
             villages_covered = coalesce(trim(p_changes->>'villages_covered'), villages_covered),
             license_no = coalesce(trim(p_changes->>'license_no'), license_no),
             updated_at = now()
       where dealer_code = dl_row.dealer_code;
      return jsonb_build_object('ok', true, 'mode', 'pending_draft_updated', 'dealer_code', dl_row.dealer_code);
    end if;

    update public.fp_dealers
       set pending_edit = p_changes,
           pending_edit_by = actor_lbl,
           pending_edit_at = now(),
           edit_history = (
             coalesce(edit_history, '[]'::jsonb) ||
             jsonb_build_array(jsonb_build_object('ts', now(), 'by', actor_lbl, 'op', 'proposed_dealer_edit'))
           ),
           updated_at = now()
     where dealer_code = dl_row.dealer_code;

    return jsonb_build_object('ok', true, 'mode', 'staged_for_agronomist', 'dealer_code', dl_row.dealer_code);
  end if;

  return jsonb_build_object('ok', false, 'error', 'Invalid edit target or action');
end;
$$;

-- J. Agronomist Edit & Unedit Governance RPC (Approve Diff, Discard Edit, Revert Snapshot, Hard Lock, Direct Edit)
create or replace function public.fp_agronomist_govern_record(
  p_admin_passkey text,
  p_target_type text,
  p_target_id text,
  p_op text,
  p_verifier text default 'Lead Agronomist',
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_key text;
  prod_row public.fp_dealer_products%rowtype;
  dl_row public.fp_dealers%rowtype;
  src jsonb;
  snap jsonb;
  codes_arr text[];
  d_code text;
  ver_lbl text := coalesce(nullif(trim(p_verifier), ''), 'Lead Agronomist');
begin
  select secret_val into expected_key
    from public.fp_admin_secrets
   where secret_key = 'agronomist_passkey';

  if expected_key is null or coalesce(p_admin_passkey, '') <> expected_key then
    return jsonb_build_object('ok', false, 'error', 'Invalid Agronomist Passkey');
  end if;

  -- PRODUCT GOVERNANCE
  if p_target_type = 'product' then
    select * into prod_row from public.fp_dealer_products where id = p_target_id for update;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Product not found');
    end if;

    if p_op = 'toggle_lock' then
      update public.fp_dealer_products
         set is_edit_locked = not coalesce(is_edit_locked, false),
             edit_history = coalesce(edit_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', now(), 'by', ver_lbl, 'op', case when not coalesce(is_edit_locked, false) then 'locked' else 'unlocked' end)),
             updated_at = now()
       where id = p_target_id;
      return jsonb_build_object('ok', true, 'id', p_target_id, 'is_edit_locked', not coalesce(prod_row.is_edit_locked, false));

    elsif p_op = 'discard_edit' then
      update public.fp_dealer_products
         set pending_edit = null,
             pending_edit_by = '',
             pending_edit_at = null,
             edit_history = coalesce(edit_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', now(), 'by', ver_lbl, 'op', 'discarded_pending_edit')),
             updated_at = now()
       where id = p_target_id;
      return jsonb_build_object('ok', true, 'id', p_target_id, 'op', 'discard_edit');

    elsif p_op in ('approve_edit', 'direct_edit') then
      src := case when p_op = 'approve_edit' then prod_row.pending_edit else p_payload end;
      if src is null or jsonb_typeof(src) <> 'object' then
        return jsonb_build_object('ok', false, 'error', 'No pending edit payload found');
      end if;

      snap := jsonb_build_object(
        'brand_name', prod_row.brand_name,
        'category', prod_row.category,
        'technical_molecule', prod_row.technical_molecule,
        'target_crops', prod_row.target_crops,
        'disorder_hint', prod_row.disorder_hint,
        'reg_authority', prod_row.reg_authority,
        'reg_number', prod_row.reg_number,
        'manufacturer_name', prod_row.manufacturer_name,
        'dose_per_acre', prod_row.dose_per_acre,
        'phi_days', prod_row.phi_days,
        'pack_size', prod_row.pack_size,
        'mrp_inr', prod_row.mrp_inr,
        'indicative_price_inr', prod_row.indicative_price_inr,
        'pack_photo_url', prod_row.pack_photo_url,
        'aligned_dealer_codes', to_jsonb(prod_row.aligned_dealer_codes),
        'target_districts', prod_row.target_districts,
        'tehsil_targets', prod_row.tehsil_targets,
        'village_targets', prod_row.village_targets,
        'field_trial_note', prod_row.field_trial_note
      );

      if jsonb_typeof(src->'aligned_dealer_codes') = 'array' then
        select coalesce(array_agg(lower(trim(x))), '{}'::text[])
          into codes_arr
          from jsonb_array_elements_text(src->'aligned_dealer_codes') as x
         where length(trim(x)) > 0;
      else
        codes_arr := prod_row.aligned_dealer_codes;
      end if;

      update public.fp_dealer_products
         set last_verified_snapshot = snap,
             brand_name = coalesce(nullif(trim(src->>'brand_name'), ''), brand_name),
             category = coalesce(nullif(trim(src->>'category'), ''), category),
             technical_molecule = coalesce(nullif(trim(src->>'technical_molecule'), ''), technical_molecule),
             target_crops = coalesce(nullif(trim(src->>'target_crops'), ''), target_crops),
             disorder_hint = coalesce(trim(src->>'disorder_hint'), disorder_hint),
             reg_authority = coalesce(nullif(trim(src->>'reg_authority'), ''), reg_authority),
             reg_number = coalesce(nullif(trim(src->>'reg_number'), ''), reg_number),
             manufacturer_name = coalesce(nullif(trim(src->>'manufacturer_name'), ''), manufacturer_name),
             dose_per_acre = coalesce(nullif(trim(src->>'dose_per_acre'), ''), dose_per_acre),
             phi_days = coalesce(trim(src->>'phi_days'), phi_days),
             pack_size = coalesce(trim(src->>'pack_size'), pack_size),
             mrp_inr = coalesce(nullif(trim(src->>'mrp_inr'), '')::numeric, mrp_inr),
             indicative_price_inr = coalesce(nullif(trim(src->>'indicative_price_inr'), '')::numeric, indicative_price_inr),
             pack_photo_url = coalesce(nullif(trim(src->>'pack_photo_url'), ''), pack_photo_url),
             aligned_dealer_codes = codes_arr,
             target_districts = coalesce(trim(src->>'target_districts'), target_districts),
             tehsil_targets = coalesce(trim(src->>'tehsil_targets'), tehsil_targets),
             village_targets = coalesce(trim(src->>'village_targets'), village_targets),
             field_trial_note = coalesce(trim(src->>'field_trial_note'), field_trial_note),
             verified_by = ver_lbl,
             pending_edit = null,
             pending_edit_by = '',
             pending_edit_at = null,
             edit_history = coalesce(edit_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', now(), 'by', ver_lbl, 'op', p_op)),
             updated_at = now()
       where id = p_target_id;

      if array_length(codes_arr, 1) is not null then
        foreach d_code in array codes_arr loop
          if exists (select 1 from public.fp_dealers where dealer_code = d_code) then
            insert into public.fp_dealer_inventory (dealer_code, product_id, counter_price_inr, in_stock, updated_by)
            values (d_code, p_target_id, coalesce(nullif(trim(src->>'indicative_price_inr'), '')::numeric, prod_row.indicative_price_inr, 0), true, ver_lbl)
            on conflict (dealer_code, product_id) do nothing;
          end if;
        end loop;
      end if;

      return jsonb_build_object('ok', true, 'id', p_target_id, 'op', p_op);

    elsif p_op = 'revert_snapshot' then
      snap := prod_row.last_verified_snapshot;
      if snap is null or jsonb_typeof(snap) <> 'object' then
        return jsonb_build_object('ok', false, 'error', 'No previous snapshot stored to revert to');
      end if;

      if jsonb_typeof(snap->'aligned_dealer_codes') = 'array' then
        select coalesce(array_agg(lower(trim(x))), '{}'::text[])
          into codes_arr
          from jsonb_array_elements_text(snap->'aligned_dealer_codes') as x
         where length(trim(x)) > 0;
      else
        codes_arr := prod_row.aligned_dealer_codes;
      end if;

      update public.fp_dealer_products
         set brand_name = coalesce(snap->>'brand_name', brand_name),
             category = coalesce(snap->>'category', category),
             technical_molecule = coalesce(snap->>'technical_molecule', technical_molecule),
             target_crops = coalesce(snap->>'target_crops', target_crops),
             disorder_hint = coalesce(snap->>'disorder_hint', disorder_hint),
             reg_authority = coalesce(snap->>'reg_authority', reg_authority),
             reg_number = coalesce(snap->>'reg_number', reg_number),
             manufacturer_name = coalesce(snap->>'manufacturer_name', manufacturer_name),
             dose_per_acre = coalesce(snap->>'dose_per_acre', dose_per_acre),
             phi_days = coalesce(snap->>'phi_days', phi_days),
             pack_size = coalesce(snap->>'pack_size', pack_size),
             mrp_inr = coalesce(nullif(trim(snap->>'mrp_inr'), '')::numeric, mrp_inr),
             indicative_price_inr = coalesce(nullif(trim(snap->>'indicative_price_inr'), '')::numeric, indicative_price_inr),
             pack_photo_url = coalesce(snap->>'pack_photo_url', pack_photo_url),
             aligned_dealer_codes = codes_arr,
             target_districts = coalesce(snap->>'target_districts', target_districts),
             tehsil_targets = coalesce(snap->>'tehsil_targets', tehsil_targets),
             village_targets = coalesce(snap->>'village_targets', village_targets),
             field_trial_note = coalesce(snap->>'field_trial_note', field_trial_note),
             pending_edit = null,
             pending_edit_by = '',
             pending_edit_at = null,
             edit_history = coalesce(edit_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', now(), 'by', ver_lbl, 'op', 'reverted_to_snapshot')),
             updated_at = now()
       where id = p_target_id;

      return jsonb_build_object('ok', true, 'id', p_target_id, 'op', 'revert_snapshot');
    end if;
  end if;

  -- DEALER GOVERNANCE
  if p_target_type = 'dealer' then
    select * into dl_row from public.fp_dealers where dealer_code = lower(trim(p_target_id)) for update;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Dealer not found');
    end if;

    if p_op = 'toggle_lock' then
      update public.fp_dealers
         set is_edit_locked = not coalesce(is_edit_locked, false),
             edit_history = coalesce(edit_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', now(), 'by', ver_lbl, 'op', case when not coalesce(is_edit_locked, false) then 'locked' else 'unlocked' end)),
             updated_at = now()
       where dealer_code = dl_row.dealer_code;
      return jsonb_build_object('ok', true, 'dealer_code', dl_row.dealer_code, 'is_edit_locked', not coalesce(dl_row.is_edit_locked, false));

    elsif p_op = 'discard_edit' then
      update public.fp_dealers
         set pending_edit = null,
             pending_edit_by = '',
             pending_edit_at = null,
             edit_history = coalesce(edit_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', now(), 'by', ver_lbl, 'op', 'discarded_pending_edit')),
             updated_at = now()
       where dealer_code = dl_row.dealer_code;
      return jsonb_build_object('ok', true, 'dealer_code', dl_row.dealer_code, 'op', 'discard_edit');

    elsif p_op in ('approve_edit', 'direct_edit') then
      src := case when p_op = 'approve_edit' then dl_row.pending_edit else p_payload end;
      if src is null or jsonb_typeof(src) <> 'object' then
        return jsonb_build_object('ok', false, 'error', 'No pending edit payload found');
      end if;

      snap := jsonb_build_object(
        'shop_name', dl_row.shop_name,
        'owner_name', dl_row.owner_name,
        'whatsapp', dl_row.whatsapp,
        'district', dl_row.district,
        'tehsil', dl_row.tehsil,
        'villages_covered', dl_row.villages_covered,
        'license_no', dl_row.license_no
      );

      update public.fp_dealers
         set last_verified_snapshot = snap,
             shop_name = coalesce(nullif(trim(src->>'shop_name'), ''), shop_name),
             owner_name = coalesce(trim(src->>'owner_name'), owner_name),
             whatsapp = coalesce(nullif(trim(src->>'whatsapp'), ''), whatsapp),
             district = coalesce(nullif(trim(src->>'district'), ''), district),
             tehsil = coalesce(trim(src->>'tehsil'), tehsil),
             villages_covered = coalesce(trim(src->>'villages_covered'), villages_covered),
             license_no = coalesce(trim(src->>'license_no'), license_no),
             verified_by = ver_lbl,
             pending_edit = null,
             pending_edit_by = '',
             pending_edit_at = null,
             edit_history = coalesce(edit_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', now(), 'by', ver_lbl, 'op', p_op)),
             updated_at = now()
       where dealer_code = dl_row.dealer_code;

      return jsonb_build_object('ok', true, 'dealer_code', dl_row.dealer_code, 'op', p_op);

    elsif p_op = 'revert_snapshot' then
      snap := dl_row.last_verified_snapshot;
      if snap is null or jsonb_typeof(snap) <> 'object' then
        return jsonb_build_object('ok', false, 'error', 'No previous snapshot stored to revert to');
      end if;

      update public.fp_dealers
         set shop_name = coalesce(snap->>'shop_name', shop_name),
             owner_name = coalesce(snap->>'owner_name', owner_name),
             whatsapp = coalesce(snap->>'whatsapp', whatsapp),
             district = coalesce(snap->>'district', district),
             tehsil = coalesce(snap->>'tehsil', tehsil),
             villages_covered = coalesce(snap->>'villages_covered', villages_covered),
             license_no = coalesce(snap->>'license_no', license_no),
             pending_edit = null,
             pending_edit_by = '',
             pending_edit_at = null,
             edit_history = coalesce(edit_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', now(), 'by', ver_lbl, 'op', 'reverted_to_snapshot')),
             updated_at = now()
       where dealer_code = dl_row.dealer_code;

      return jsonb_build_object('ok', true, 'dealer_code', dl_row.dealer_code, 'op', 'revert_snapshot');
    end if;
  end if;

  return jsonb_build_object('ok', false, 'error', 'Unsupported governance operation');
end;
$$;

grant execute on function public.fp_list_field_staff_public() to anon, authenticated, public;
grant execute on function public.fp_verify_portal_session(text, text, text) to anon, authenticated, public;
grant execute on function public.fp_manage_staff_and_pins(text, text, jsonb) to anon, authenticated, public;
grant execute on function public.fp_submit_scoped_edit(text, text, text, text, text, text, jsonb) to anon, authenticated, public;
grant execute on function public.fp_agronomist_govern_record(text, text, text, text, text, jsonb) to anon, authenticated, public;

-- ============================================================================
-- 8. FASAL PANNA v65.31 — COUNTER-CONSENTED FARMER CRM, FOLLOW-UP TRACKER &
--    PERSONALIZED ONLINE CROP / PRODUCT SUGGESTION ENGINE
--    - Farmer PII (Name, Mobile, Village, Crop, Acre) is protected by RLS
--      with ZERO public SELECT policy (unreadable by anonymous scrapers)
--    - Accessible strictly via SECURITY DEFINER RPCs gated by:
--      * Respective Dealer (Dealer Code + Counter PIN) -> own counter only
--      * Assigned Ground Staff (Staff ID + PIN) -> assigned territory counters
--        where dealer has not disabled staff_crm_allowed
--      * Lead Agronomist (Agronomist Passkey) -> full audit & governance
-- ============================================================================

-- A. Counter-Level Farmer CRM Consent & Staff-Assist Toggle on fp_dealers
alter table public.fp_dealers
  add column if not exists farmer_crm_consent boolean not null default false,
  add column if not exists farmer_crm_consent_by text default '',
  add column if not exists farmer_crm_consent_at timestamptz,
  add column if not exists staff_crm_allowed boolean not null default true;

-- B. Private RLS-Protected Consented Farmer CRM Table
create table if not exists public.fp_dealer_farmers (
  id text primary key,
  dealer_code text not null references public.fp_dealers(dealer_code) on delete cascade,
  farmer_name text not null,
  farmer_mobile text not null,
  village text not null default '',
  crop_id text not null default 'mustard',
  secondary_crops text default '',
  land_acres numeric not null default 1,
  crop_stage_note text default '',
  dealer_consent_confirmed boolean not null default true,
  farmer_consent_confirmed boolean not null default true,
  consent_mode text not null default 'counter_consented',
  consent_recorded_by text not null default '',
  consent_at timestamptz not null default now(),
  followup_status text not null default 'ACTIVE' check (followup_status in ('ACTIVE', 'FOLLOWUP_DUE', 'ADVISED', 'OPTED_OUT')),
  next_followup_date date,
  last_followup_at timestamptz,
  followup_count integer not null default 0,
  last_suggested_sku_id text default '',
  last_suggested_label text default '',
  followup_history jsonb not null default '[]'::jsonb,
  created_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (dealer_code, farmer_mobile)
);

create index if not exists idx_fp_dealer_farmers_dealer_crop
  on public.fp_dealer_farmers (dealer_code, crop_id, updated_at desc);

create index if not exists idx_fp_dealer_farmers_followup
  on public.fp_dealer_farmers (dealer_code, followup_status, next_followup_date);

alter table public.fp_dealer_farmers enable row level security;
-- Intentionally NO public policies on fp_dealer_farmers so farmer mobile numbers stay private!

-- C. Non-PII Aggregate KPI RPC for Field Desk Header Strip
create or replace function public.fp_get_farmer_crm_kpis()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  total_farmers int := 0;
  consented_dealers int := 0;
  due_followups int := 0;
  total_acres numeric := 0;
begin
  select count(*)::int,
         coalesce(sum(land_acres), 0),
         count(*) filter (where followup_status <> 'OPTED_OUT' and next_followup_date is not null and next_followup_date <= current_date)::int
    into total_farmers, total_acres, due_followups
    from public.fp_dealer_farmers
   where followup_status <> 'OPTED_OUT';

  select count(*)::int
    into consented_dealers
    from public.fp_dealers
   where farmer_crm_consent = true;

  return jsonb_build_object(
    'ok', true,
    'total_farmers', total_farmers,
    'total_acres', round(total_acres, 2),
    'due_followups', due_followups,
    'consented_dealers', consented_dealers
  );
end;
$$;

-- D. Scoped Farmer List RPC (Dealer PIN -> Own Counter; Staff PIN -> Territory & Allowed; Agronomist -> All)
create or replace function public.fp_list_scoped_farmers(
  p_actor_role text,
  p_actor_code text,
  p_actor_secret text,
  p_dealer_filter text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_res jsonb;
  actor_code_clean text;
  actor_dists text;
  filt_dl text := lower(trim(coalesce(p_dealer_filter, '')));
  rows_arr jsonb;
begin
  auth_res := public.fp_verify_portal_session(p_actor_role, p_actor_code, p_actor_secret);
  if not coalesce((auth_res->>'ok')::boolean, false) then
    return auth_res;
  end if;

  actor_code_clean := lower(trim(coalesce(auth_res->>'code', '')));
  actor_dists := lower(trim(coalesce(auth_res->>'districts', '')));

  if p_actor_role = 'dealer' then
    select coalesce(jsonb_agg(to_jsonb(f) order by
      (case when f.followup_status <> 'OPTED_OUT' and f.next_followup_date is not null and f.next_followup_date <= current_date then 0 else 1 end),
      f.updated_at desc
    ), '[]'::jsonb)
      into rows_arr
      from public.fp_dealer_farmers f
     where f.dealer_code = actor_code_clean;

  elsif p_actor_role = 'staff' then
    select coalesce(jsonb_agg(to_jsonb(f) order by
      (case when f.followup_status <> 'OPTED_OUT' and f.next_followup_date is not null and f.next_followup_date <= current_date then 0 else 1 end),
      f.updated_at desc
    ), '[]'::jsonb)
      into rows_arr
      from public.fp_dealer_farmers f
      join public.fp_dealers d on d.dealer_code = f.dealer_code
     where coalesce(d.staff_crm_allowed, true) = true
       and (filt_dl = '' or f.dealer_code = filt_dl)
       and (actor_dists = '' or actor_dists = 'all' or position(lower(d.district) in actor_dists) > 0);

  elsif p_actor_role = 'agronomist' then
    select coalesce(jsonb_agg(to_jsonb(f) order by
      (case when f.followup_status <> 'OPTED_OUT' and f.next_followup_date is not null and f.next_followup_date <= current_date then 0 else 1 end),
      f.updated_at desc
    ), '[]'::jsonb)
      into rows_arr
      from public.fp_dealer_farmers f
     where (filt_dl = '' or f.dealer_code = filt_dl);
  else
    return jsonb_build_object('ok', false, 'error', 'Invalid actor role');
  end if;

  return jsonb_build_object('ok', true, 'farmers', coalesce(rows_arr, '[]'::jsonb));
end;
$$;

-- E. Scoped Farmer Consent, Upsert, Follow-Up & Online Suggestion Logger RPC
create or replace function public.fp_manage_scoped_farmer(
  p_actor_role text,
  p_actor_code text,
  p_actor_secret text,
  p_op text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_res jsonb;
  actor_code_clean text;
  actor_lbl text;
  actor_dists text;
  target_dl text;
  dl_row public.fp_dealers%rowtype;
  fm_row public.fp_dealer_farmers%rowtype;
  f_id text;
  f_name text;
  f_digits text;
  f_mobile text;
  f_village text;
  f_crop text;
  f_sec_crops text;
  f_acres numeric;
  f_note text;
  f_next_dt date;
  f_consent_ok boolean;
  f_consent_mode text;
  sug_sku_id text;
  sug_label text;
  sug_channel text;
  sug_note text;
begin
  auth_res := public.fp_verify_portal_session(p_actor_role, p_actor_code, p_actor_secret);
  if not coalesce((auth_res->>'ok')::boolean, false) then
    return auth_res;
  end if;

  actor_code_clean := lower(trim(coalesce(auth_res->>'code', '')));
  actor_lbl := p_actor_role || ':' || actor_code_clean;
  actor_dists := lower(trim(coalesce(auth_res->>'districts', '')));

  -- Resolve target dealer_code (from payload or existing farmer row)
  target_dl := lower(trim(coalesce(
    case when p_actor_role = 'dealer' then actor_code_clean else p_payload->>'dealer_code' end,
    ''
  )));

  if target_dl = '' and trim(coalesce(p_payload->>'id', '')) <> '' then
    select dealer_code into target_dl
      from public.fp_dealer_farmers
     where id = trim(p_payload->>'id');
  end if;

  if target_dl = '' then
    return jsonb_build_object('ok', false, 'error', 'Select a valid Partner Counter first');
  end if;

  select * into dl_row from public.fp_dealers where dealer_code = target_dl;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Partner Counter not found');
  end if;

  if p_actor_role = 'dealer' and target_dl <> actor_code_clean then
    return jsonb_build_object('ok', false, 'error', 'Dealers can only manage consented farmers for their own counter');
  end if;

  if p_actor_role = 'staff' then
    if not coalesce(dl_row.staff_crm_allowed, true) then
      return jsonb_build_object('ok', false, 'error', 'This dealer has restricted Farmer CRM access to Counter PIN only');
    end if;
    if actor_dists <> '' and actor_dists <> 'all' and position(lower(dl_row.district) in actor_dists) = 0 then
      return jsonb_build_object('ok', false, 'error', 'Counter district is outside your assigned staff territory');
    end if;
  end if;

  -- 1. SET / UPDATE DEALER-LEVEL FARMER CRM CONSENT & STAFF ASSIST PERMISSION
  if p_op = 'set_dealer_consent' then
    update public.fp_dealers
       set farmer_crm_consent = coalesce(nullif(trim(p_payload->>'farmer_crm_consent'), '')::boolean, true),
           farmer_crm_consent_by = actor_lbl,
           farmer_crm_consent_at = now(),
           staff_crm_allowed = case
             when p_actor_role in ('dealer', 'agronomist') and trim(coalesce(p_payload->>'staff_crm_allowed', '')) <> ''
             then nullif(trim(p_payload->>'staff_crm_allowed'), '')::boolean
             else staff_crm_allowed
           end,
           updated_at = now()
     where dealer_code = target_dl;

    return jsonb_build_object('ok', true, 'dealer_code', target_dl, 'op', 'set_dealer_consent');
  end if;

  -- 2. ADD OR UPDATE CONSENTED FARMER RECORD (Name, Mobile, Village, Crop, Acre)
  if p_op = 'upsert_farmer' then
    f_consent_ok := coalesce(nullif(trim(p_payload->>'dealer_consent_confirmed'), '')::boolean, false);
    if not f_consent_ok then
      return jsonb_build_object('ok', false, 'error', 'Respective dealer & farmer consent confirmation is required');
    end if;

    f_name := trim(coalesce(p_payload->>'farmer_name', ''));
    f_digits := regexp_replace(coalesce(p_payload->>'farmer_mobile', ''), '[^0-9]+', '', 'g');
    if length(f_digits) = 10 then
      f_mobile := '91' || f_digits;
    elsif length(f_digits) = 12 and left(f_digits, 2) = '91' then
      f_mobile := f_digits;
    else
      return jsonb_build_object('ok', false, 'error', 'Enter a valid 10-digit Indian mobile / WhatsApp number');
    end if;

    if length(f_name) < 2 then
      return jsonb_build_object('ok', false, 'error', 'Farmer name must be at least 2 characters');
    end if;

    f_village := trim(coalesce(p_payload->>'village', ''));
    if length(f_village) < 2 then
      return jsonb_build_object('ok', false, 'error', 'Enter farmer village / tehsil name');
    end if;

    f_crop := lower(trim(coalesce(nullif(p_payload->>'crop_id', ''), 'mustard')));
    f_sec_crops := trim(coalesce(p_payload->>'secondary_crops', ''));
    f_acres := greatest(0.05, coalesce(nullif(regexp_replace(trim(coalesce(p_payload->>'land_acres', '')), '[^0-9.]+', '', 'g'), '')::numeric, 1));
    f_note := trim(coalesce(p_payload->>'crop_stage_note', ''));
    f_consent_mode := coalesce(nullif(trim(p_payload->>'consent_mode'), ''), case when p_actor_role = 'dealer' then 'dealer_pin_direct' else 'staff_with_dealer_consent' end);

    if trim(coalesce(p_payload->>'next_followup_date', '')) ~ '^\d{4}-\d{2}-\d{2}$' then
      f_next_dt := trim(p_payload->>'next_followup_date')::date;
    else
      f_next_dt := null;
    end if;

    f_id := trim(coalesce(p_payload->>'id', ''));
    if f_id = '' then
      f_id := 'frm_' || to_char(now(), 'YYMMDDHH24MISS') || '_' || substr(md5(target_dl || f_mobile || random()::text), 1, 5);
    end if;

    -- Ensure counter-level consent stamp is recorded when consented farmer is added
    if not coalesce(dl_row.farmer_crm_consent, false) then
      update public.fp_dealers
         set farmer_crm_consent = true,
             farmer_crm_consent_by = actor_lbl,
             farmer_crm_consent_at = now(),
             updated_at = now()
       where dealer_code = target_dl;
    end if;

    -- If editing by explicit existing ID, update that row; otherwise upsert on (dealer_code, farmer_mobile)
    if exists (select 1 from public.fp_dealer_farmers where id = f_id and dealer_code = target_dl) then
      update public.fp_dealer_farmers
         set farmer_name = f_name,
             farmer_mobile = f_mobile,
             village = f_village,
             crop_id = f_crop,
             secondary_crops = f_sec_crops,
             land_acres = f_acres,
             crop_stage_note = f_note,
             dealer_consent_confirmed = true,
             farmer_consent_confirmed = true,
             consent_mode = f_consent_mode,
             followup_status = case when followup_status = 'OPTED_OUT' then 'ACTIVE' else followup_status end,
             next_followup_date = coalesce(f_next_dt, next_followup_date),
             updated_at = now()
       where id = f_id and dealer_code = target_dl;
    else
      insert into public.fp_dealer_farmers (
        id, dealer_code, farmer_name, farmer_mobile, village, crop_id, secondary_crops,
        land_acres, crop_stage_note, dealer_consent_confirmed, farmer_consent_confirmed,
        consent_mode, consent_recorded_by, consent_at, followup_status, next_followup_date, created_by
      )
      values (
        f_id, target_dl, f_name, f_mobile, f_village, f_crop, f_sec_crops,
        f_acres, f_note, true, true,
        f_consent_mode, actor_lbl, now(),
        case when f_next_dt is not null and f_next_dt <= current_date then 'FOLLOWUP_DUE' else 'ACTIVE' end,
        f_next_dt, actor_lbl
      )
      on conflict (dealer_code, farmer_mobile) do update
        set farmer_name = excluded.farmer_name,
            village = excluded.village,
            crop_id = excluded.crop_id,
            secondary_crops = case when excluded.secondary_crops <> '' then excluded.secondary_crops else public.fp_dealer_farmers.secondary_crops end,
            land_acres = excluded.land_acres,
            crop_stage_note = case when excluded.crop_stage_note <> '' then excluded.crop_stage_note else public.fp_dealer_farmers.crop_stage_note end,
            dealer_consent_confirmed = true,
            farmer_consent_confirmed = true,
            followup_status = case when public.fp_dealer_farmers.followup_status = 'OPTED_OUT' then 'ACTIVE' else public.fp_dealer_farmers.followup_status end,
            next_followup_date = coalesce(excluded.next_followup_date, public.fp_dealer_farmers.next_followup_date),
            updated_at = now()
      returning id into f_id;
    end if;

    return jsonb_build_object('ok', true, 'id', f_id, 'dealer_code', target_dl, 'farmer_mobile', f_mobile);
  end if;

  -- 3. LOG FOLLOW-UP & ONLINE CROP / PRODUCT SUGGESTION
  if p_op = 'log_online_followup' then
    f_id := trim(coalesce(p_payload->>'id', ''));
    select * into fm_row from public.fp_dealer_farmers where id = f_id and dealer_code = target_dl for update;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Farmer record not found');
    end if;
    if fm_row.followup_status = 'OPTED_OUT' then
      return jsonb_build_object('ok', false, 'error', 'Farmer has opted out of follow-ups');
    end if;

    sug_sku_id  := trim(coalesce(p_payload->>'sku_id', ''));
    sug_label   := trim(coalesce(p_payload->>'suggested_label', 'Crop Advisory'));
    sug_channel := trim(coalesce(p_payload->>'channel', 'whatsapp_online'));
    sug_note    := trim(coalesce(p_payload->>'note', ''));

    if trim(coalesce(p_payload->>'next_followup_date', '')) ~ '^\d{4}-\d{2}-\d{2}$' then
      f_next_dt := trim(p_payload->>'next_followup_date')::date;
    else
      f_next_dt := fm_row.next_followup_date;
    end if;

    update public.fp_dealer_farmers
       set last_followup_at = now(),
           followup_count = coalesce(followup_count, 0) + 1,
           followup_status = 'ADVISED',
           next_followup_date = f_next_dt,
           last_suggested_sku_id = case when sug_sku_id <> '' then sug_sku_id else last_suggested_sku_id end,
           last_suggested_label = sug_label,
           crop_stage_note = case when sug_note <> '' then sug_note else crop_stage_note end,
           followup_history = (
             coalesce(followup_history, '[]'::jsonb) ||
             jsonb_build_array(jsonb_build_object(
               'ts', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI'),
               'by', actor_lbl,
               'channel', sug_channel,
               'sku_id', sug_sku_id,
               'label', sug_label,
               'note', sug_note
             ))
           ),
           updated_at = now()
     where id = f_id;

    -- Also log outbound online suggestion in fp_dealer_leads for unified attribution analytics
    insert into public.fp_dealer_leads (id, event_kind, dealer_code, product_id, brand_name, crop_id, district, farmer_handle)
    values (
      'ld_' || to_char(now(), 'YYMMDDHH24MISS') || '_' || substr(md5(f_id || random()::text), 1, 5),
      'dealer_online_suggestion',
      target_dl,
      sug_sku_id,
      sug_label,
      fm_row.crop_id,
      dl_row.district,
      fm_row.village
    );

    return jsonb_build_object('ok', true, 'id', f_id, 'followup_count', coalesce(fm_row.followup_count, 0) + 1);
  end if;

  -- 4. OPT-OUT / WITHDRAW CONSENT
  if p_op = 'opt_out_farmer' then
    f_id := trim(coalesce(p_payload->>'id', ''));
    update public.fp_dealer_farmers
       set followup_status = 'OPTED_OUT',
           next_followup_date = null,
           followup_history = coalesce(followup_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI'), 'by', actor_lbl, 'channel', 'consent_opt_out')),
           updated_at = now()
     where id = f_id and dealer_code = target_dl;
    return jsonb_build_object('ok', true, 'id', f_id, 'status', 'OPTED_OUT');
  end if;

  -- 5. DELETE FARMER RECORD
  if p_op = 'delete_farmer' then
    f_id := trim(coalesce(p_payload->>'id', ''));
    delete from public.fp_dealer_farmers where id = f_id and dealer_code = target_dl;
    return jsonb_build_object('ok', true, 'id', f_id, 'deleted', true);
  end if;

  return jsonb_build_object('ok', false, 'error', 'Unsupported Farmer CRM operation');
end;
$$;

grant execute on function public.fp_get_farmer_crm_kpis() to anon, authenticated, public;
grant execute on function public.fp_list_scoped_farmers(text, text, text, text) to anon, authenticated, public;
grant execute on function public.fp_manage_scoped_farmer(text, text, text, text, jsonb) to anon, authenticated, public;

-- ============================================================================
-- 9. FASAL PANNA v65.31 — RAPID WALK-IN COUNTER ENTRY & FIRST-PARTY FARMER
--    QR SELF-OPT-IN ENGINE (DPDP ACT SECTION 5/6 & WHATSAPP OPT-IN ALIGNED)
--    - Auto-defaults counter authorization on verified dealers (removes extra
--      Tab 4 confirmation friction while keeping counter-level staff toggle)
--    - Upgrades fp_manage_scoped_farmer so Mobile + Crop + Acres saves in ~5s
--      (optional name defaults to 'Kisan' without overwriting real names;
--      blank village defaults to counter tehsil/district; auto +7d follow-up)
--    - Adds write-only SECURITY DEFINER RPC public.fp_farmer_self_optin(...)
--      so farmers scanning ?dl=<dealer_code> QR standees can opt in directly
--      from their own phone with an unticked-by-default affirmative action
-- ============================================================================

-- A. Default Dealer Authorization to True & Backfill Verified Counters
alter table public.fp_dealers
  alter column farmer_crm_consent set default true;

update public.fp_dealers
   set farmer_crm_consent = true,
       farmer_crm_consent_by = coalesce(nullif(farmer_crm_consent_by, ''), 'v65.28_auto_onboard'),
       farmer_crm_consent_at = coalesce(farmer_crm_consent_at, now())
 where status = 'VERIFIED'
   and farmer_crm_consent = false;

-- B. Upgrade Aggregate KPI RPC with schema_version & qr_optin_farmers count
create or replace function public.fp_get_farmer_crm_kpis()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  total_farmers int := 0;
  qr_optins int := 0;
  consented_dealers int := 0;
  due_followups int := 0;
  total_acres numeric := 0;
begin
  select count(*)::int,
         count(*) filter (where consent_mode = 'qr_self_optin')::int,
         coalesce(sum(land_acres), 0),
         count(*) filter (where followup_status <> 'OPTED_OUT' and next_followup_date is not null and next_followup_date <= current_date)::int
    into total_farmers, qr_optins, total_acres, due_followups
    from public.fp_dealer_farmers
   where followup_status <> 'OPTED_OUT';

  select count(*)::int
    into consented_dealers
    from public.fp_dealers
   where farmer_crm_consent = true;

  return jsonb_build_object(
    'ok', true,
    'schema_version', 'v65.28',
    'total_farmers', total_farmers,
    'qr_optins', qr_optins,
    'total_acres', round(total_acres, 2),
    'due_followups', due_followups,
    'consented_dealers', consented_dealers
  );
end;
$$;

-- C. Upgrade fp_manage_scoped_farmer for Rapid 5-Second Counter Entry
create or replace function public.fp_manage_scoped_farmer(
  p_actor_role text,
  p_actor_code text,
  p_actor_secret text,
  p_op text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_res jsonb;
  actor_code_clean text;
  actor_lbl text;
  actor_dists text;
  target_dl text;
  dl_row public.fp_dealers%rowtype;
  fm_row public.fp_dealer_farmers%rowtype;
  f_id text;
  f_name text;
  f_digits text;
  f_mobile text;
  f_village text;
  f_crop text;
  f_sec_crops text;
  f_acres numeric;
  f_note text;
  f_next_dt date;
  f_clear_dt boolean;
  f_consent_ok boolean;
  f_consent_mode text;
  sug_sku_id text;
  sug_label text;
  sug_channel text;
  sug_note text;
begin
  auth_res := public.fp_verify_portal_session(p_actor_role, p_actor_code, p_actor_secret);
  if not coalesce((auth_res->>'ok')::boolean, false) then
    return auth_res;
  end if;

  actor_code_clean := lower(trim(coalesce(auth_res->>'code', '')));
  actor_lbl := p_actor_role || ':' || actor_code_clean;
  actor_dists := lower(trim(coalesce(auth_res->>'districts', '')));

  target_dl := lower(trim(coalesce(
    case when p_actor_role = 'dealer' then actor_code_clean else p_payload->>'dealer_code' end,
    ''
  )));

  if target_dl = '' and trim(coalesce(p_payload->>'id', '')) <> '' then
    select dealer_code into target_dl
      from public.fp_dealer_farmers
     where id = trim(p_payload->>'id');
  end if;

  if target_dl = '' then
    return jsonb_build_object('ok', false, 'error', 'Select a valid Partner Counter first');
  end if;

  select * into dl_row from public.fp_dealers where dealer_code = target_dl;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Partner Counter not found');
  end if;

  if p_actor_role = 'dealer' and target_dl <> actor_code_clean then
    return jsonb_build_object('ok', false, 'error', 'Dealers can only manage farmers for their own counter');
  end if;

  if p_actor_role = 'staff' then
    if not coalesce(dl_row.staff_crm_allowed, true) then
      return jsonb_build_object('ok', false, 'error', 'This dealer has restricted Farmer CRM access to Counter PIN only');
    end if;
    if actor_dists <> '' and actor_dists <> 'all' and position(lower(dl_row.district) in actor_dists) = 0 then
      return jsonb_build_object('ok', false, 'error', 'Counter district is outside your assigned staff territory');
    end if;
  end if;

  -- 1. SET / UPDATE DEALER-LEVEL FARMER CRM CONSENT & STAFF ASSIST PERMISSION
  if p_op = 'set_dealer_consent' then
    update public.fp_dealers
       set farmer_crm_consent = coalesce(nullif(trim(p_payload->>'farmer_crm_consent'), '')::boolean, true),
           farmer_crm_consent_by = actor_lbl,
           farmer_crm_consent_at = now(),
           staff_crm_allowed = case
             when p_actor_role in ('dealer', 'agronomist') and trim(coalesce(p_payload->>'staff_crm_allowed', '')) <> ''
             then nullif(trim(p_payload->>'staff_crm_allowed'), '')::boolean
             else staff_crm_allowed
           end,
           updated_at = now()
     where dealer_code = target_dl;

    return jsonb_build_object('ok', true, 'dealer_code', target_dl, 'op', 'set_dealer_consent');
  end if;

  -- 2. RAPID ADD OR UPDATE FARMER RECORD (Mobile + Crop + Acres required; Name & Village smart-defaulted)
  if p_op = 'upsert_farmer' then
    f_consent_ok := coalesce(nullif(trim(p_payload->>'dealer_consent_confirmed'), '')::boolean, true);
    if not f_consent_ok then
      return jsonb_build_object('ok', false, 'error', 'Verbal counter permission / notice confirmation is required');
    end if;

    f_digits := regexp_replace(coalesce(p_payload->>'farmer_mobile', ''), '[^0-9]+', '', 'g');
    if length(f_digits) = 10 and left(f_digits, 1) ~ '^[6-9]$' then
      f_mobile := '91' || f_digits;
    elsif length(f_digits) = 12 and left(f_digits, 2) = '91' and substr(f_digits, 3, 1) ~ '^[6-9]$' then
      f_mobile := f_digits;
    else
      return jsonb_build_object('ok', false, 'error', 'Enter a valid 10-digit Indian mobile / WhatsApp number');
    end if;

    f_name := coalesce(nullif(trim(coalesce(p_payload->>'farmer_name', '')), ''), 'Kisan');
    f_village := coalesce(
      nullif(trim(coalesce(p_payload->>'village', '')), ''),
      nullif(trim(coalesce(dl_row.tehsil, '')), ''),
      nullif(trim(coalesce(dl_row.district, '')), ''),
      'Local'
    );
    f_crop := lower(trim(coalesce(nullif(p_payload->>'crop_id', ''), 'mustard')));
    f_sec_crops := trim(coalesce(p_payload->>'secondary_crops', ''));
    f_acres := greatest(0.05, coalesce(nullif(regexp_replace(trim(coalesce(p_payload->>'land_acres', '')), '[^0-9.]+', '', 'g'), '')::numeric, 1));
    f_note := trim(coalesce(p_payload->>'crop_stage_note', ''));
    f_clear_dt := coalesce(nullif(trim(p_payload->>'clear_followup'), '')::boolean, false);
    f_consent_mode := coalesce(
      nullif(trim(p_payload->>'consent_mode'), ''),
      case when p_actor_role = 'dealer' then 'dealer_counter_notice' else 'staff_counter_notice' end
    );

    if f_clear_dt then
      f_next_dt := null;
    elsif trim(coalesce(p_payload->>'next_followup_date', '')) ~ '^\d{4}-\d{2}-\d{2}$' then
      f_next_dt := trim(p_payload->>'next_followup_date')::date;
    else
      f_next_dt := current_date + 7;
    end if;

    f_id := trim(coalesce(p_payload->>'id', ''));
    if f_id = '' then
      f_id := 'frm_' || to_char(now(), 'YYMMDDHH24MISS') || '_' || substr(md5(target_dl || f_mobile || random()::text), 1, 5);
    end if;

    if not coalesce(dl_row.farmer_crm_consent, false) then
      update public.fp_dealers
         set farmer_crm_consent = true,
             farmer_crm_consent_by = actor_lbl,
             farmer_crm_consent_at = now(),
             updated_at = now()
       where dealer_code = target_dl;
    end if;

    if exists (select 1 from public.fp_dealer_farmers where id = f_id and dealer_code = target_dl) then
      update public.fp_dealer_farmers
         set farmer_name = case when f_name = 'Kisan' and farmer_name <> '' and farmer_name <> 'Kisan' then farmer_name else f_name end,
             farmer_mobile = f_mobile,
             village = f_village,
             crop_id = f_crop,
             secondary_crops = f_sec_crops,
             land_acres = f_acres,
             crop_stage_note = f_note,
             dealer_consent_confirmed = true,
             farmer_consent_confirmed = true,
             followup_status = case when followup_status = 'OPTED_OUT' then 'ACTIVE' else followup_status end,
             next_followup_date = case when f_clear_dt then null else coalesce(f_next_dt, next_followup_date) end,
             updated_at = now()
       where id = f_id and dealer_code = target_dl;
    else
      insert into public.fp_dealer_farmers (
        id, dealer_code, farmer_name, farmer_mobile, village, crop_id, secondary_crops,
        land_acres, crop_stage_note, dealer_consent_confirmed, farmer_consent_confirmed,
        consent_mode, consent_recorded_by, consent_at, followup_status, next_followup_date, created_by
      )
      values (
        f_id, target_dl, f_name, f_mobile, f_village, f_crop, f_sec_crops,
        f_acres, f_note, true, true,
        f_consent_mode, actor_lbl, now(),
        case when f_next_dt is not null and f_next_dt <= current_date then 'FOLLOWUP_DUE' else 'ACTIVE' end,
        f_next_dt, actor_lbl
      )
      on conflict (dealer_code, farmer_mobile) do update
        set farmer_name = case
              when excluded.farmer_name = 'Kisan' and public.fp_dealer_farmers.farmer_name <> '' and public.fp_dealer_farmers.farmer_name <> 'Kisan'
              then public.fp_dealer_farmers.farmer_name
              else excluded.farmer_name
            end,
            village = case
              when excluded.village in ('Local', '') and public.fp_dealer_farmers.village <> ''
              then public.fp_dealer_farmers.village
              else excluded.village
            end,
            crop_id = excluded.crop_id,
            secondary_crops = case when excluded.secondary_crops <> '' then excluded.secondary_crops else public.fp_dealer_farmers.secondary_crops end,
            land_acres = excluded.land_acres,
            crop_stage_note = case when excluded.crop_stage_note <> '' then excluded.crop_stage_note else public.fp_dealer_farmers.crop_stage_note end,
            dealer_consent_confirmed = true,
            farmer_consent_confirmed = true,
            followup_status = case when public.fp_dealer_farmers.followup_status = 'OPTED_OUT' then 'ACTIVE' else public.fp_dealer_farmers.followup_status end,
            next_followup_date = coalesce(excluded.next_followup_date, public.fp_dealer_farmers.next_followup_date),
            updated_at = now()
      returning id into f_id;
    end if;

    return jsonb_build_object(
      'ok', true,
      'id', f_id,
      'dealer_code', target_dl,
      'farmer_mobile', f_mobile,
      'farmer_name', f_name,
      'village', f_village,
      'crop_id', f_crop,
      'land_acres', f_acres
    );
  end if;

  -- 3. LOG FOLLOW-UP & ONLINE CROP / PRODUCT SUGGESTION
  if p_op = 'log_online_followup' then
    f_id := trim(coalesce(p_payload->>'id', ''));
    select * into fm_row from public.fp_dealer_farmers where id = f_id and dealer_code = target_dl for update;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Farmer record not found');
    end if;
    if fm_row.followup_status = 'OPTED_OUT' then
      return jsonb_build_object('ok', false, 'error', 'Farmer has opted out of follow-ups');
    end if;

    sug_sku_id  := trim(coalesce(p_payload->>'sku_id', ''));
    sug_label   := trim(coalesce(p_payload->>'suggested_label', 'Crop Advisory'));
    sug_channel := trim(coalesce(p_payload->>'channel', 'whatsapp_online'));
    sug_note    := trim(coalesce(p_payload->>'note', ''));

    if trim(coalesce(p_payload->>'next_followup_date', '')) ~ '^\d{4}-\d{2}-\d{2}$' then
      f_next_dt := trim(p_payload->>'next_followup_date')::date;
    else
      f_next_dt := coalesce(fm_row.next_followup_date, current_date + 7);
    end if;

    update public.fp_dealer_farmers
       set last_followup_at = now(),
           followup_count = coalesce(followup_count, 0) + 1,
           followup_status = 'ADVISED',
           next_followup_date = f_next_dt,
           last_suggested_sku_id = case when sug_sku_id <> '' then sug_sku_id else last_suggested_sku_id end,
           last_suggested_label = sug_label,
           crop_stage_note = case when sug_note <> '' then sug_note else crop_stage_note end,
           followup_history = (
             coalesce(followup_history, '[]'::jsonb) ||
             jsonb_build_array(jsonb_build_object(
               'ts', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI'),
               'by', actor_lbl,
               'channel', sug_channel,
               'sku_id', sug_sku_id,
               'label', sug_label,
               'note', sug_note
             ))
           ),
           updated_at = now()
     where id = f_id;

    insert into public.fp_dealer_leads (id, event_kind, dealer_code, product_id, brand_name, crop_id, district, farmer_handle)
    values (
      'ld_' || to_char(now(), 'YYMMDDHH24MISS') || '_' || substr(md5(f_id || random()::text), 1, 5),
      'dealer_online_suggestion',
      target_dl,
      sug_sku_id,
      sug_label,
      fm_row.crop_id,
      dl_row.district,
      fm_row.village
    );

    return jsonb_build_object('ok', true, 'id', f_id, 'followup_count', coalesce(fm_row.followup_count, 0) + 1);
  end if;

  -- 4. OPT-OUT / WITHDRAW CONSENT
  if p_op = 'opt_out_farmer' then
    f_id := trim(coalesce(p_payload->>'id', ''));
    update public.fp_dealer_farmers
       set followup_status = 'OPTED_OUT',
           next_followup_date = null,
           followup_history = coalesce(followup_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI'), 'by', actor_lbl, 'channel', 'consent_opt_out')),
           updated_at = now()
     where id = f_id and dealer_code = target_dl;
    return jsonb_build_object('ok', true, 'id', f_id, 'status', 'OPTED_OUT');
  end if;

  -- 5. DELETE FARMER RECORD
  if p_op = 'delete_farmer' then
    f_id := trim(coalesce(p_payload->>'id', ''));
    delete from public.fp_dealer_farmers where id = f_id and dealer_code = target_dl;
    return jsonb_build_object('ok', true, 'id', f_id, 'deleted', true);
  end if;

  return jsonb_build_object('ok', false, 'error', 'Unsupported Farmer CRM operation');
end;
$$;

-- D. Write-Only First-Party Farmer QR Self-Opt-In RPC (Zero PII Read Exposure!)
create or replace function public.fp_farmer_self_optin(
  p_dealer_code text,
  p_farmer_mobile text,
  p_farmer_name text default '',
  p_village text default '',
  p_crop_id text default 'mustard',
  p_land_acres numeric default 1,
  p_affirmative_optin boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_dl text := lower(trim(coalesce(p_dealer_code, '')));
  dl_row public.fp_dealers%rowtype;
  digits text;
  f_mobile text;
  f_name text;
  f_village text;
  f_crop text;
  f_acres numeric;
  f_id text;
begin
  if not coalesce(p_affirmative_optin, false) then
    return jsonb_build_object('ok', false, 'error', 'Please tick the WhatsApp crop advisory opt-in box first');
  end if;

  select * into dl_row
    from public.fp_dealers
   where lower(dealer_code) = clean_dl
     and status = 'VERIFIED';

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Verified partner counter not found');
  end if;

  digits := regexp_replace(coalesce(p_farmer_mobile, ''), '[^0-9]+', '', 'g');
  if length(digits) = 10 and left(digits, 1) ~ '^[6-9]$' then
    f_mobile := '91' || digits;
  elsif length(digits) = 12 and left(digits, 2) = '91' and substr(digits, 3, 1) ~ '^[6-9]$' then
    f_mobile := digits;
  else
    return jsonb_build_object('ok', false, 'error', 'Enter a valid 10-digit Indian WhatsApp mobile number');
  end if;

  f_name := left(coalesce(nullif(trim(coalesce(p_farmer_name, '')), ''), 'Kisan'), 80);
  f_village := left(coalesce(
    nullif(trim(coalesce(p_village, '')), ''),
    nullif(trim(coalesce(dl_row.tehsil, '')), ''),
    nullif(trim(coalesce(dl_row.district, '')), ''),
    'Local'
  ), 80);
  f_crop := left(lower(trim(coalesce(nullif(p_crop_id, ''), 'mustard'))), 32);
  f_acres := least(2000, greatest(0.05, coalesce(p_land_acres, 1)));
  f_id := 'frm_' || to_char(now(), 'YYMMDDHH24MISS') || '_' || substr(md5(dl_row.dealer_code || f_mobile || random()::text), 1, 5);

  insert into public.fp_dealer_farmers (
    id, dealer_code, farmer_name, farmer_mobile, village, crop_id,
    land_acres, crop_stage_note, dealer_consent_confirmed, farmer_consent_confirmed,
    consent_mode, consent_recorded_by, consent_at, followup_status, next_followup_date,
    followup_history, created_by
  )
  values (
    f_id, dl_row.dealer_code, f_name, f_mobile, f_village, f_crop,
    f_acres, 'Direct QR Self-Opt-In on fasalpanna.in', true, true,
    'qr_self_optin', 'farmer:self_qr', now(), 'ACTIVE', current_date + 7,
    jsonb_build_array(jsonb_build_object(
      'ts', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI'),
      'by', 'farmer:self_qr',
      'channel', 'qr_self_optin',
      'label', 'DPDP Affirmative WhatsApp Opt-In (' || f_crop || ', ' || round(f_acres, 2) || ' Ac)'
    )),
    'farmer:self_qr'
  )
  on conflict (dealer_code, farmer_mobile) do update
    set farmer_name = case
          when excluded.farmer_name = 'Kisan' and public.fp_dealer_farmers.farmer_name <> '' and public.fp_dealer_farmers.farmer_name <> 'Kisan'
          then public.fp_dealer_farmers.farmer_name
          else excluded.farmer_name
        end,
        village = case
          when excluded.village in ('Local', '') and public.fp_dealer_farmers.village <> ''
          then public.fp_dealer_farmers.village
          else excluded.village
        end,
        crop_id = excluded.crop_id,
        land_acres = excluded.land_acres,
        dealer_consent_confirmed = true,
        farmer_consent_confirmed = true,
        consent_mode = 'qr_self_optin',
        consent_at = now(),
        followup_status = 'ACTIVE',
        next_followup_date = coalesce(public.fp_dealer_farmers.next_followup_date, current_date + 7),
        followup_history = coalesce(public.fp_dealer_farmers.followup_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
          'ts', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI'),
          'by', 'farmer:self_qr',
          'channel', 'qr_self_optin_refresh',
          'label', 'Updated Crop/Plot via QR (' || f_crop || ', ' || round(f_acres, 2) || ' Ac)'
        )),
        updated_at = now()
  returning id into f_id;

  insert into public.fp_dealer_leads (id, event_kind, dealer_code, product_id, brand_name, crop_id, district, farmer_handle)
  values (
    'ld_' || to_char(now(), 'YYMMDDHH24MISS') || '_' || substr(md5(f_id || random()::text), 1, 5),
    'farmer_qr_optin',
    dl_row.dealer_code,
    '',
    'QR WhatsApp Opt-In (' || round(f_acres, 2) || ' Ac)',
    f_crop,
    dl_row.district,
    f_village
  );

  return jsonb_build_object(
    'ok', true,
    'dealer_code', dl_row.dealer_code,
    'shop_name', dl_row.shop_name,
    'crop_id', f_crop,
    'land_acres', round(f_acres, 2)
  );
end;
$$;

grant execute on function public.fp_get_farmer_crm_kpis() to anon, authenticated, public;
grant execute on function public.fp_manage_scoped_farmer(text, text, text, text, jsonb) to anon, authenticated, public;
grant execute on function public.fp_farmer_self_optin(text, text, text, text, text, numeric, boolean) to anon, authenticated, public;

-- ============================================================================
-- FASAL PANNA v65.31 — ADDITIVE PRIVATE PORTAL, MAIN ID & DISTRICT STAFF PATCH
-- Run once in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Safe & idempotent: preserves all existing dealers, products, PINs & farmers.
-- ============================================================================

-- ============================================================================
-- 10. FASAL PANNA v65.31 — PRIVATE FIELD DESK PORTAL, MAIN ADMIN LOGIN ID &
--     DISTRICT-SCOPED STAFF PORTAL / FARMER & DEALER OUTREACH ACCESS
--     - Locks Field Desk behind mandatory Login ID + Password/PIN authentication
--     - Main Login ID (default 'fp-admin'; also accepts 'shubham'/'admin' until
--       customized via fp_update_main_admin_credentials) + Main Passkey
--     - District-wise Staff Access with granular flags:
--       can_reach_dealers, can_reach_farmers, can_export_csv
--     - Seals public SELECT on PENDING drafts, leads & staff roster; releases
--       256-bit AES-GCM Vault Key (portal_vault_dek) ONLY to authenticated
--       Main ID & authorized District Staff sessions
-- ============================================================================

-- A. Main Admin Login ID & 256-Bit Encrypted Vault DEK in RLS-Locked Secrets
insert into public.fp_admin_secrets (secret_key, secret_val)
values ('main_admin_id', 'fp-admin')
on conflict (secret_key) do nothing;

insert into public.fp_admin_secrets (secret_key, secret_val, updated_at)
values ('portal_vault_dek', '/7JUTj2mdMcq0wvAg4uLQg2LdQLNkjg44+uIFcOrI50=', now())
on conflict (secret_key) do update
  set secret_val = excluded.secret_val,
      updated_at = now();

-- B. District-Wise Data & Outreach Permission Columns on fp_field_staff
alter table public.fp_field_staff
  add column if not exists assigned_states text default '',
  add column if not exists can_reach_dealers boolean not null default true,
  add column if not exists can_reach_farmers boolean not null default true,
  add column if not exists can_export_csv boolean not null default false;

-- C. Private RLS-Locked Staff Outreach Tracker (Calls & WhatsApp to Dealers/Farmers)
create table if not exists public.fp_outreach_logs (
  target_key text primary key,
  target_kind text not null default 'retailer_lead',
  target_label text default '',
  target_mobile text default '',
  state_code text default '',
  district text default '',
  tehsil_village text default '',
  stage text not null default 'NEW' check (stage in ('NEW', 'CALLED', 'WA_SENT', 'INTERESTED', 'ONBOARDED', 'NOT_INTERESTED')),
  note text default '',
  updated_by_code text not null default '',
  updated_by_name text default '',
  touch_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fp_outreach_logs_dist_stage
  on public.fp_outreach_logs (district, stage, updated_at desc);

alter table public.fp_outreach_logs enable row level security;
-- Intentionally NO public policies on fp_outreach_logs!

-- D. Tighten Public RLS on fp_dealers, fp_dealer_products & fp_dealer_leads
drop policy if exists "fp_dealers_public_select" on public.fp_dealers;
drop policy if exists "fp_dealers_public_select_verified_only" on public.fp_dealers;
create policy "fp_dealers_public_select_verified_only"
  on public.fp_dealers for select to public
  using (status = 'VERIFIED');

drop policy if exists "fp_dealers_public_insert_pending" on public.fp_dealers;

drop policy if exists "fp_dealer_products_public_select" on public.fp_dealer_products;
drop policy if exists "fp_dealer_products_public_select_verified_only" on public.fp_dealer_products;
create policy "fp_dealer_products_public_select_verified_only"
  on public.fp_dealer_products for select to public
  using (status = 'VERIFIED');

drop policy if exists "fp_dealer_products_insert_pending" on public.fp_dealer_products;

drop policy if exists "fp_dealer_leads_public_select" on public.fp_dealer_leads;

-- Disable anonymous staff roster enumeration
create or replace function public.fp_list_field_staff_public()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return '[]'::jsonb;
end;
$$;

-- E. District / Territory Boundary Matcher Helper
create or replace function public.fp_staff_matches_territory(
  p_staff_states text,
  p_staff_dists text,
  p_rec_state text,
  p_rec_dist text
)
returns boolean
language plpgsql
immutable
as $$
declare
  s_st text := lower(trim(coalesce(p_staff_states, '')));
  s_dt text := lower(trim(coalesce(p_staff_dists, '')));
  r_st text := lower(trim(coalesce(p_rec_state, '')));
  r_dt text := lower(trim(coalesce(p_rec_dist, '')));
  tok text;
begin
  if s_dt = 'all' or s_st = 'all' then
    return true;
  end if;
  if s_dt = '' and s_st = '' then
    return false;
  end if;

  if s_dt <> '' and r_dt <> '' then
    foreach tok in array regexp_split_to_array(s_dt, '[,;|/]+') loop
      tok := trim(tok);
      if length(tok) >= 2 then
        if r_dt = tok or position(tok in r_dt) > 0 or position(r_dt in tok) > 0 then
          return true;
        end if;
      end if;
    end loop;
  end if;

  if r_st <> '' then
    foreach tok in array regexp_split_to_array(s_st || ',' || s_dt, '[,;|/\s]+') loop
      tok := trim(tok);
      if length(tok) = 2 and tok = r_st then
        if s_dt = '' or s_dt = r_st or r_dt = '' then
          return true;
        end if;
      end if;
    end loop;
  end if;

  return false;
end;
$$;

-- F. Upgraded Unified Login Verification RPC (Main ID + District Staff + Partner Counter)
create or replace function public.fp_verify_portal_session(
  p_role text,
  p_code text,
  p_secret text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_adm_key text;
  expected_main_id text;
  v_dek text;
  st_rec public.fp_field_staff%rowtype;
  dl_rec public.fp_dealers%rowtype;
  dl_pin text;
  clean_role text := lower(trim(coalesce(p_role, '')));
  clean_code text := lower(trim(coalesce(p_code, '')));
  clean_sec  text := trim(coalesce(p_secret, ''));
  is_main_id_match boolean := false;
begin
  select secret_val into expected_adm_key from public.fp_admin_secrets where secret_key = 'agronomist_passkey';
  select lower(trim(secret_val)) into expected_main_id from public.fp_admin_secrets where secret_key = 'main_admin_id';
  select secret_val into v_dek from public.fp_admin_secrets where secret_key = 'portal_vault_dek';

  expected_main_id := coalesce(nullif(expected_main_id, ''), 'fp-admin');

  if clean_code = expected_main_id
     or (expected_main_id = 'fp-admin' and clean_code in ('fp-admin', 'shubham', 'admin', 'agronomist')) then
    is_main_id_match := true;
  end if;

  if clean_role in ('agronomist', 'main', 'admin') or (is_main_id_match and clean_sec = expected_adm_key) then
    if not is_main_id_match then
      return jsonb_build_object('ok', false, 'error', 'Invalid Main Login ID');
    end if;
    if expected_adm_key is null or clean_sec <> expected_adm_key then
      return jsonb_build_object('ok', false, 'error', 'Invalid Main Password / Passkey');
    end if;
    return jsonb_build_object(
      'ok', true,
      'schema_version', 'v65.31',
      'role', 'agronomist',
      'code', expected_main_id,
      'name', 'Main Admin (' || expected_main_id || ')',
      'states', 'ALL',
      'districts', 'ALL',
      'tehsils', 'ALL',
      'can_reach_dealers', true,
      'can_reach_farmers', true,
      'can_export_csv', true,
      'vault_dek', coalesce(v_dek, '')
    );

  elsif clean_role = 'staff' then
    select * into st_rec
      from public.fp_field_staff
     where lower(staff_code) = clean_code;
    if not found or not st_rec.active then
      return jsonb_build_object('ok', false, 'error', 'Staff Login ID not found or currently paused');
    end if;
    if st_rec.pin_code <> clean_sec then
      return jsonb_build_object('ok', false, 'error', 'Incorrect Staff PIN');
    end if;
    if trim(coalesce(st_rec.assigned_districts, '')) = '' and trim(coalesce(st_rec.assigned_states, '')) = '' then
      return jsonb_build_object('ok', false, 'error', 'No district assigned to this Staff ID yet — ask Main Admin to assign districts');
    end if;
    return jsonb_build_object(
      'ok', true,
      'schema_version', 'v65.31',
      'role', 'staff',
      'code', st_rec.staff_code,
      'name', st_rec.full_name,
      'states', coalesce(st_rec.assigned_states, ''),
      'districts', coalesce(st_rec.assigned_districts, ''),
      'tehsils', coalesce(st_rec.assigned_tehsils, ''),
      'can_reach_dealers', coalesce(st_rec.can_reach_dealers, true),
      'can_reach_farmers', coalesce(st_rec.can_reach_farmers, true),
      'can_export_csv', coalesce(st_rec.can_export_csv, false),
      'vault_dek', case when coalesce(st_rec.can_reach_dealers, true) or coalesce(st_rec.can_reach_farmers, true) then coalesce(v_dek, '') else '' end
    );

  elsif clean_role = 'dealer' then
    select * into dl_rec
      from public.fp_dealers
     where lower(dealer_code) = clean_code;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'Counter Code not found');
    end if;
    if dl_rec.status = 'PAUSED' then
      return jsonb_build_object('ok', false, 'error', 'Counter is currently paused by Main Admin');
    end if;
    select pin_code into dl_pin
      from public.fp_dealer_secrets
     where dealer_code = dl_rec.dealer_code;
    if dl_pin is null or dl_pin <> clean_sec then
      return jsonb_build_object('ok', false, 'error', 'Invalid Counter PIN (ask Main Admin to issue your 4-digit PIN)');
    end if;
    return jsonb_build_object(
      'ok', true,
      'schema_version', 'v65.31',
      'role', 'dealer',
      'code', dl_rec.dealer_code,
      'name', dl_rec.shop_name,
      'states', coalesce(dl_rec.state_code, 'RJ'),
      'districts', coalesce(dl_rec.district, ''),
      'district', coalesce(dl_rec.district, ''),
      'tehsils', coalesce(dl_rec.tehsil, ''),
      'tehsil', coalesce(dl_rec.tehsil, ''),
      'villages', coalesce(dl_rec.villages_covered, ''),
      'can_reach_dealers', false,
      'can_reach_farmers', true,
      'can_export_csv', true,
      'vault_dek', ''
    );
  end if;

  return jsonb_build_object('ok', false, 'error', 'Invalid login role');
end;
$$;

-- G. Main Admin Login ID & Password Updater RPC
create or replace function public.fp_update_main_admin_credentials(
  p_current_passkey text,
  p_new_main_id text,
  p_new_passkey text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_key text;
  clean_id text := lower(regexp_replace(trim(coalesce(p_new_main_id, '')), '[^a-zA-Z0-9_.-]+', '-', 'g'));
  clean_new_pw text := trim(coalesce(p_new_passkey, ''));
begin
  select secret_val into expected_key
    from public.fp_admin_secrets
   where secret_key = 'agronomist_passkey';

  if expected_key is null or coalesce(p_current_passkey, '') <> expected_key then
    return jsonb_build_object('ok', false, 'error', 'Current Main Passkey is incorrect');
  end if;

  if length(clean_id) < 3 then
    return jsonb_build_object('ok', false, 'error', 'Main Login ID must be at least 3 characters');
  end if;

  insert into public.fp_admin_secrets (secret_key, secret_val, updated_at)
  values ('main_admin_id', clean_id, now())
  on conflict (secret_key) do update
    set secret_val = excluded.secret_val,
        updated_at = now();

  if clean_new_pw <> '' then
    if length(clean_new_pw) < 6 then
      return jsonb_build_object('ok', false, 'error', 'New Main Passkey must be at least 6 characters');
    end if;
    update public.fp_admin_secrets
       set secret_val = clean_new_pw,
           updated_at = now()
     where secret_key = 'agronomist_passkey';
  end if;

  return jsonb_build_object('ok', true, 'main_admin_id', clean_id, 'passkey_rotated', (clean_new_pw <> ''));
end;
$$;

-- H. Upgraded Staff Roster, District Permissions & Counter PIN Manager RPC
create or replace function public.fp_manage_staff_and_pins(
  p_admin_passkey text,
  p_op text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  expected_key text;
  s_code text;
  s_pin  text;
  s_dists text;
  s_states text;
  d_code text;
  d_pin  text;
begin
  select secret_val into expected_key
    from public.fp_admin_secrets
   where secret_key = 'agronomist_passkey';

  if expected_key is null or coalesce(p_admin_passkey, '') <> expected_key then
    return jsonb_build_object('ok', false, 'error', 'Invalid Main Admin Passkey');
  end if;

  if p_op = 'upsert_staff' then
    s_code   := lower(regexp_replace(trim(coalesce(p_payload->>'staff_code', '')), '[^a-zA-Z0-9_-]+', '-', 'g'));
    s_pin    := trim(coalesce(p_payload->>'pin_code', ''));
    s_dists  := trim(coalesce(p_payload->>'assigned_districts', ''));
    s_states := upper(trim(coalesce(p_payload->>'assigned_states', '')));

    if length(s_code) < 3 or length(trim(coalesce(p_payload->>'full_name', ''))) < 2 then
      return jsonb_build_object('ok', false, 'error', 'Staff ID (3+ chars) and Full Name are required');
    end if;
    if s_dists = '' and s_states = '' then
      return jsonb_build_object('ok', false, 'error', 'Assign at least one District (e.g. Dausa) or ALL');
    end if;

    if exists (select 1 from public.fp_field_staff where staff_code = s_code) then
      update public.fp_field_staff
         set full_name = trim(p_payload->>'full_name'),
             phone = coalesce(trim(p_payload->>'phone'), ''),
             assigned_states = s_states,
             assigned_districts = s_dists,
             assigned_tehsils = coalesce(trim(p_payload->>'assigned_tehsils'), ''),
             can_reach_dealers = coalesce(nullif(trim(p_payload->>'can_reach_dealers'), '')::boolean, can_reach_dealers, true),
             can_reach_farmers = coalesce(nullif(trim(p_payload->>'can_reach_farmers'), '')::boolean, can_reach_farmers, true),
             can_export_csv = coalesce(nullif(trim(p_payload->>'can_export_csv'), '')::boolean, can_export_csv, false),
             pin_code = case when length(s_pin) >= 4 then s_pin else pin_code end,
             active = coalesce(nullif(trim(p_payload->>'active'), '')::boolean, true),
             updated_at = now()
       where staff_code = s_code;
    else
      if length(s_pin) < 4 then
        return jsonb_build_object('ok', false, 'error', 'PIN must be at least 4 digits/characters for new staff');
      end if;
      insert into public.fp_field_staff (
        staff_code, full_name, phone, assigned_states, assigned_districts, assigned_tehsils,
        can_reach_dealers, can_reach_farmers, can_export_csv, pin_code, active
      )
      values (
        s_code,
        trim(p_payload->>'full_name'),
        coalesce(trim(p_payload->>'phone'), ''),
        s_states,
        s_dists,
        coalesce(trim(p_payload->>'assigned_tehsils'), ''),
        coalesce(nullif(trim(p_payload->>'can_reach_dealers'), '')::boolean, true),
        coalesce(nullif(trim(p_payload->>'can_reach_farmers'), '')::boolean, true),
        coalesce(nullif(trim(p_payload->>'can_export_csv'), '')::boolean, false),
        s_pin,
        true
      );
    end if;
    return jsonb_build_object('ok', true, 'staff_code', s_code);

  elsif p_op = 'toggle_staff' then
    s_code := lower(trim(coalesce(p_payload->>'staff_code', '')));
    update public.fp_field_staff
       set active = not active,
           updated_at = now()
     where staff_code = s_code;
    return jsonb_build_object('ok', true, 'staff_code', s_code);

  elsif p_op = 'delete_staff' then
    s_code := lower(trim(coalesce(p_payload->>'staff_code', '')));
    delete from public.fp_field_staff where staff_code = s_code;
    return jsonb_build_object('ok', true, 'staff_code', s_code, 'deleted', true);

  elsif p_op = 'set_dealer_pin' then
    d_code := lower(trim(coalesce(p_payload->>'dealer_code', '')));
    d_pin  := trim(coalesce(p_payload->>'pin_code', ''));
    if length(d_pin) < 4 then
      return jsonb_build_object('ok', false, 'error', 'Counter PIN must be at least 4 digits/chars');
    end if;
    if not exists (select 1 from public.fp_dealers where dealer_code = d_code) then
      return jsonb_build_object('ok', false, 'error', 'Dealer code not found');
    end if;
    insert into public.fp_dealer_secrets (dealer_code, pin_code, updated_at)
    values (d_code, d_pin, now())
    on conflict (dealer_code) do update
      set pin_code = excluded.pin_code,
          updated_at = now();
    update public.fp_dealers set has_counter_pin = true, updated_at = now() where dealer_code = d_code;
    return jsonb_build_object('ok', true, 'dealer_code', d_code);

  elsif p_op = 'revoke_dealer_pin' then
    d_code := lower(trim(coalesce(p_payload->>'dealer_code', '')));
    delete from public.fp_dealer_secrets where dealer_code = d_code;
    update public.fp_dealers set has_counter_pin = false, updated_at = now() where dealer_code = d_code;
    return jsonb_build_object('ok', true, 'dealer_code', d_code);
  end if;

  return jsonb_build_object('ok', false, 'error', 'Unsupported management operation');
end;
$$;

-- I. Authenticated District-Scoped Private Portal Data Bundle RPC
create or replace function public.fp_get_private_portal_bundle(
  p_actor_role text,
  p_actor_code text,
  p_actor_secret text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_res jsonb;
  eff_role text;
  eff_code text;
  st_states text;
  st_dists text;
  main_id_val text := 'fp-admin';
  dealers_arr jsonb := '[]'::jsonb;
  prods_arr jsonb := '[]'::jsonb;
  inv_arr jsonb := '[]'::jsonb;
  leads_arr jsonb := '[]'::jsonb;
  outreach_arr jsonb := '[]'::jsonb;
  staff_arr jsonb := '[]'::jsonb;
  f_total int := 0;
  f_qr int := 0;
  f_due int := 0;
  f_acres numeric := 0;
begin
  auth_res := public.fp_verify_portal_session(p_actor_role, p_actor_code, p_actor_secret);
  if not coalesce((auth_res->>'ok')::boolean, false) then
    return auth_res;
  end if;

  eff_role  := auth_res->>'role';
  eff_code  := lower(trim(coalesce(auth_res->>'code', '')));
  st_states := coalesce(auth_res->>'states', '');
  st_dists  := coalesce(auth_res->>'districts', '');

  if eff_role = 'agronomist' then
    select coalesce(secret_val, 'fp-admin') into main_id_val from public.fp_admin_secrets where secret_key = 'main_admin_id';

    select coalesce(jsonb_agg(to_jsonb(d) order by d.created_at desc), '[]'::jsonb) into dealers_arr from public.fp_dealers d;
    select coalesce(jsonb_agg(to_jsonb(p) order by p.created_at desc), '[]'::jsonb) into prods_arr from public.fp_dealer_products p;
    select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) into inv_arr from public.fp_dealer_inventory i;
    select coalesce(jsonb_agg(to_jsonb(l) order by l.created_at desc), '[]'::jsonb) into leads_arr
      from (select * from public.fp_dealer_leads order by created_at desc limit 400) l;
    select coalesce(jsonb_agg(to_jsonb(o) order by o.updated_at desc), '[]'::jsonb) into outreach_arr
      from (select * from public.fp_outreach_logs order by updated_at desc limit 2500) o;

    select coalesce(jsonb_agg(jsonb_build_object(
      'staff_code', s.staff_code,
      'full_name', s.full_name,
      'phone', s.phone,
      'assigned_states', coalesce(s.assigned_states, ''),
      'assigned_districts', coalesce(s.assigned_districts, ''),
      'assigned_tehsils', coalesce(s.assigned_tehsils, ''),
      'can_reach_dealers', coalesce(s.can_reach_dealers, true),
      'can_reach_farmers', coalesce(s.can_reach_farmers, true),
      'can_export_csv', coalesce(s.can_export_csv, false),
      'active', s.active
    ) order by s.active desc, s.full_name asc), '[]'::jsonb)
      into staff_arr
      from public.fp_field_staff s;

    select count(*)::int,
           count(*) filter (where consent_mode = 'qr_self_optin')::int,
           coalesce(sum(land_acres), 0),
           count(*) filter (where followup_status <> 'OPTED_OUT' and next_followup_date is not null and next_followup_date <= current_date)::int
      into f_total, f_qr, f_acres, f_due
      from public.fp_dealer_farmers
     where followup_status <> 'OPTED_OUT';

  elsif eff_role = 'staff' then
    select coalesce(jsonb_agg(to_jsonb(d) order by d.created_at desc), '[]'::jsonb)
      into dealers_arr
      from public.fp_dealers d
     where public.fp_staff_matches_territory(st_states, st_dists, d.state_code, d.district);

    select coalesce(jsonb_agg(to_jsonb(p) order by p.created_at desc), '[]'::jsonb)
      into prods_arr
      from public.fp_dealer_products p
     where lower(coalesce(p.staff_code, '')) = eff_code
        or public.fp_staff_matches_territory(st_states, st_dists, '', p.target_districts)
        or exists (
             select 1 from public.fp_dealers d
              where d.dealer_code = any(coalesce(p.aligned_dealer_codes, '{}'::text[]))
                and public.fp_staff_matches_territory(st_states, st_dists, d.state_code, d.district)
           );

    select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb)
      into inv_arr
      from public.fp_dealer_inventory i
      join public.fp_dealers d on d.dealer_code = i.dealer_code
     where public.fp_staff_matches_territory(st_states, st_dists, d.state_code, d.district);

    select coalesce(jsonb_agg(to_jsonb(l) order by l.created_at desc), '[]'::jsonb)
      into leads_arr
      from (
        select l0.*
          from public.fp_dealer_leads l0
         where public.fp_staff_matches_territory(st_states, st_dists, '', l0.district)
            or exists (
                 select 1 from public.fp_dealers d
                  where d.dealer_code = l0.dealer_code
                    and public.fp_staff_matches_territory(st_states, st_dists, d.state_code, d.district)
               )
         order by l0.created_at desc
         limit 250
      ) l;

    select coalesce(jsonb_agg(to_jsonb(o) order by o.updated_at desc), '[]'::jsonb)
      into outreach_arr
      from (
        select o0.*
          from public.fp_outreach_logs o0
         where public.fp_staff_matches_territory(st_states, st_dists, o0.state_code, o0.district)
            or lower(o0.updated_by_code) = eff_code
         order by o0.updated_at desc
         limit 1500
      ) o;

    select count(*)::int,
           count(*) filter (where f.consent_mode = 'qr_self_optin')::int,
           coalesce(sum(f.land_acres), 0),
           count(*) filter (where f.followup_status <> 'OPTED_OUT' and f.next_followup_date is not null and f.next_followup_date <= current_date)::int
      into f_total, f_qr, f_acres, f_due
      from public.fp_dealer_farmers f
      join public.fp_dealers d on d.dealer_code = f.dealer_code
     where f.followup_status <> 'OPTED_OUT'
       and coalesce(d.staff_crm_allowed, true) = true
       and public.fp_staff_matches_territory(st_states, st_dists, d.state_code, d.district);

  elsif eff_role = 'dealer' then
    select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) into dealers_arr from public.fp_dealers d where d.dealer_code = eff_code;
    select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) into inv_arr from public.fp_dealer_inventory i where i.dealer_code = eff_code;
    select coalesce(jsonb_agg(to_jsonb(p) order by p.created_at desc), '[]'::jsonb)
      into prods_arr
      from public.fp_dealer_products p
     where eff_code = any(coalesce(p.aligned_dealer_codes, '{}'::text[]))
        or exists (select 1 from public.fp_dealer_inventory iv where iv.dealer_code = eff_code and iv.product_id = p.id);

    select coalesce(jsonb_agg(to_jsonb(l) order by l.created_at desc), '[]'::jsonb)
      into leads_arr
      from (select * from public.fp_dealer_leads where dealer_code = eff_code order by created_at desc limit 150) l;

    select count(*)::int,
           count(*) filter (where consent_mode = 'qr_self_optin')::int,
           coalesce(sum(land_acres), 0),
           count(*) filter (where followup_status <> 'OPTED_OUT' and next_followup_date is not null and next_followup_date <= current_date)::int
      into f_total, f_qr, f_acres, f_due
      from public.fp_dealer_farmers
     where dealer_code = eff_code
       and followup_status <> 'OPTED_OUT';
  end if;

  return jsonb_build_object(
    'ok', true,
    'schema_version', 'v65.31',
    'session', auth_res,
    'main_admin_id', case when eff_role = 'agronomist' then main_id_val else '' end,
    'dealers', dealers_arr,
    'products', prods_arr,
    'inventory', inv_arr,
    'leads', leads_arr,
    'outreach_logs', outreach_arr,
    'staff_roster', staff_arr,
    'farmer_kpis', jsonb_build_object(
      'ok', true,
      'schema_version', 'v65.31',
      'total_farmers', f_total,
      'qr_optins', f_qr,
      'total_acres', round(f_acres, 2),
      'due_followups', f_due
    )
  );
end;
$$;

-- J. Authenticated District-Scoped Draft Creation RPC (Dealers & Private Labels)
create or replace function public.fp_create_scoped_draft(
  p_actor_role text,
  p_actor_code text,
  p_actor_secret text,
  p_kind text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_res jsonb;
  eff_role text;
  eff_code text;
  st_states text;
  st_dists text;
  d_code text;
  d_state text;
  d_dist text;
  p_id text;
  p_dists text;
  codes_arr text[] := '{}'::text[];
begin
  auth_res := public.fp_verify_portal_session(p_actor_role, p_actor_code, p_actor_secret);
  if not coalesce((auth_res->>'ok')::boolean, false) then
    return auth_res;
  end if;

  eff_role  := auth_res->>'role';
  eff_code  := lower(trim(coalesce(auth_res->>'code', '')));
  st_states := coalesce(auth_res->>'states', '');
  st_dists  := coalesce(auth_res->>'districts', '');

  if eff_role not in ('agronomist', 'staff') then
    return jsonb_build_object('ok', false, 'error', 'Only Main Admin or District Staff can submit new dealer/product drafts');
  end if;

  if p_kind = 'dealer' then
    d_code  := lower(regexp_replace(trim(coalesce(p_payload->>'dealer_code', '')), '[^a-z0-9_-]+', '-', 'g'));
    d_state := upper(trim(coalesce(nullif(p_payload->>'state_code', ''), 'RJ')));
    d_dist  := trim(coalesce(p_payload->>'district', ''));

    if length(d_code) < 3 or length(trim(coalesce(p_payload->>'shop_name', ''))) < 2 or length(d_dist) < 2 then
      return jsonb_build_object('ok', false, 'error', 'Valid Dealer Code, Shop Name, and District are required');
    end if;

    if eff_role = 'staff' and not public.fp_staff_matches_territory(st_states, st_dists, d_state, d_dist) then
      return jsonb_build_object('ok', false, 'error', 'District (' || d_dist || ') is outside your assigned staff territory (' || st_dists || ')');
    end if;

    if exists (select 1 from public.fp_dealers where dealer_code = d_code) then
      return jsonb_build_object('ok', false, 'error', 'Dealer Code already exists — pick a unique code');
    end if;

    insert into public.fp_dealers (
      dealer_code, shop_name, owner_name, whatsapp, state_code, district, tehsil,
      villages_covered, license_no, onboarded_by_staff, staff_code, farmer_crm_consent, status
    )
    values (
      d_code,
      trim(p_payload->>'shop_name'),
      coalesce(trim(p_payload->>'owner_name'), ''),
      trim(coalesce(p_payload->>'whatsapp', '')),
      d_state,
      d_dist,
      coalesce(trim(p_payload->>'tehsil'), ''),
      coalesce(trim(p_payload->>'villages_covered'), ''),
      coalesce(trim(p_payload->>'license_no'), ''),
      coalesce(nullif(trim(p_payload->>'onboarded_by_staff'), ''), auth_res->>'name'),
      case when eff_role = 'staff' then eff_code else coalesce(trim(p_payload->>'staff_code'), '') end,
      coalesce(nullif(trim(p_payload->>'farmer_crm_consent'), '')::boolean, true),
      case when eff_role = 'agronomist' and coalesce(p_payload->>'auto_verify', '') = 'true' then 'VERIFIED' else 'PENDING' end
    );

    return jsonb_build_object('ok', true, 'dealer_code', d_code);

  elsif p_kind = 'product' then
    p_id    := trim(coalesce(p_payload->>'id', ''));
    p_dists := trim(coalesce(p_payload->>'target_districts', ''));
    if p_id = '' then
      p_id := 'sku_' || to_char(now(), 'YYMMDDHH24MISS') || '_' || substr(md5(random()::text), 1, 4);
    end if;

    if eff_role = 'staff' then
      if p_dists = '' or lower(p_dists) = 'all' then
        p_dists := st_dists;
      elsif not public.fp_staff_matches_territory(st_states, st_dists, '', p_dists) then
        return jsonb_build_object('ok', false, 'error', 'Target Districts must be within your assigned territory (' || st_dists || ')');
      end if;
    end if;

    if jsonb_typeof(p_payload->'aligned_dealer_codes') = 'array' then
      select coalesce(array_agg(lower(trim(x))), '{}'::text[])
        into codes_arr
        from jsonb_array_elements_text(p_payload->'aligned_dealer_codes') as x
       where length(trim(x)) > 0;
    end if;

    insert into public.fp_dealer_products (
      id, brand_name, category, technical_molecule, target_crops, disorder_hint,
      reg_authority, reg_number, manufacturer_name, dose_per_acre, phi_days, pack_size,
      mrp_inr, indicative_price_inr, pack_photo_url, aligned_dealer_codes,
      target_districts, tehsil_targets, village_targets, submitted_by_staff, staff_code,
      field_trial_note, status
    )
    values (
      p_id,
      trim(coalesce(p_payload->>'brand_name', '')),
      coalesce(nullif(trim(p_payload->>'category'), ''), 'crop_protection'),
      trim(coalesce(p_payload->>'technical_molecule', '')),
      coalesce(nullif(trim(p_payload->>'target_crops'), ''), 'all'),
      coalesce(trim(p_payload->>'disorder_hint'), ''),
      coalesce(nullif(trim(p_payload->>'reg_authority'), ''), 'CIB&RC'),
      trim(coalesce(p_payload->>'reg_number', '')),
      trim(coalesce(p_payload->>'manufacturer_name', '')),
      trim(coalesce(p_payload->>'dose_per_acre', '')),
      coalesce(trim(p_payload->>'phi_days'), ''),
      coalesce(trim(p_payload->>'pack_size'), ''),
      coalesce(nullif(trim(p_payload->>'mrp_inr'), '')::numeric, 0),
      coalesce(nullif(trim(p_payload->>'indicative_price_inr'), '')::numeric, 0),
      coalesce(trim(p_payload->>'pack_photo_url'), ''),
      codes_arr,
      p_dists,
      coalesce(trim(p_payload->>'tehsil_targets'), ''),
      coalesce(trim(p_payload->>'village_targets'), ''),
      coalesce(nullif(trim(p_payload->>'submitted_by_staff'), ''), auth_res->>'name'),
      case when eff_role = 'staff' then eff_code else '' end,
      coalesce(trim(p_payload->>'field_trial_note'), ''),
      'PENDING'
    );

    return jsonb_build_object('ok', true, 'id', p_id);
  end if;

  return jsonb_build_object('ok', false, 'error', 'Invalid draft kind');
end;
$$;

-- K. Authenticated District-Scoped Staff Outreach Logger RPC (Dealers & Farmers)
create or replace function public.fp_upsert_outreach_log(
  p_actor_role text,
  p_actor_code text,
  p_actor_secret text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_res jsonb;
  eff_role text;
  eff_code text;
  eff_name text;
  st_states text;
  st_dists text;
  t_key text;
  t_kind text;
  t_state text;
  t_dist text;
  t_stage text;
begin
  auth_res := public.fp_verify_portal_session(p_actor_role, p_actor_code, p_actor_secret);
  if not coalesce((auth_res->>'ok')::boolean, false) then
    return auth_res;
  end if;

  eff_role  := auth_res->>'role';
  eff_code  := lower(trim(coalesce(auth_res->>'code', '')));
  eff_name  := coalesce(auth_res->>'name', eff_code);
  st_states := coalesce(auth_res->>'states', '');
  st_dists  := coalesce(auth_res->>'districts', '');

  if eff_role not in ('agronomist', 'staff') then
    return jsonb_build_object('ok', false, 'error', 'Outreach logging requires Main Admin or District Staff login');
  end if;

  t_key   := trim(coalesce(p_payload->>'target_key', ''));
  t_kind  := coalesce(nullif(trim(p_payload->>'target_kind'), ''), 'retailer_lead');
  t_state := upper(trim(coalesce(p_payload->>'state_code', '')));
  t_dist  := trim(coalesce(p_payload->>'district', ''));
  t_stage := upper(trim(coalesce(nullif(p_payload->>'stage', ''), 'CALLED')));

  if t_key = '' then
    return jsonb_build_object('ok', false, 'error', 'target_key is required');
  end if;
  if t_stage not in ('NEW', 'CALLED', 'WA_SENT', 'INTERESTED', 'ONBOARDED', 'NOT_INTERESTED') then
    t_stage := 'CALLED';
  end if;

  if eff_role = 'staff' then
    if t_kind in ('network_dealer', 'retailer_lead') and not coalesce((auth_res->>'can_reach_dealers')::boolean, true) then
      return jsonb_build_object('ok', false, 'error', 'Dealer outreach permission is disabled for your Staff ID');
    end if;
    if t_kind = 'district_farmer' and not coalesce((auth_res->>'can_reach_farmers')::boolean, true) then
      return jsonb_build_object('ok', false, 'error', 'Farmer outreach permission is disabled for your Staff ID');
    end if;
    if (t_dist <> '' or t_state <> '') and not public.fp_staff_matches_territory(st_states, st_dists, t_state, t_dist) then
      return jsonb_build_object('ok', false, 'error', 'Target district is outside your assigned territory');
    end if;
  end if;

  insert into public.fp_outreach_logs (
    target_key, target_kind, target_label, target_mobile, state_code, district,
    tehsil_village, stage, note, updated_by_code, updated_by_name, touch_count, updated_at
  )
  values (
    t_key,
    t_kind,
    left(trim(coalesce(p_payload->>'target_label', '')), 140),
    left(regexp_replace(coalesce(p_payload->>'target_mobile', ''), '[^0-9]+', '', 'g'), 14),
    t_state,
    t_dist,
    left(trim(coalesce(p_payload->>'tehsil_village', '')), 120),
    t_stage,
    left(trim(coalesce(p_payload->>'note', '')), 280),
    eff_code,
    eff_name,
    1,
    now()
  )
  on conflict (target_key) do update
    set stage = excluded.stage,
        note = case when excluded.note <> '' then excluded.note else public.fp_outreach_logs.note end,
        updated_by_code = excluded.updated_by_code,
        updated_by_name = excluded.updated_by_name,
        touch_count = coalesce(public.fp_outreach_logs.touch_count, 1) + 1,
        updated_at = now();

  return jsonb_build_object('ok', true, 'target_key', t_key, 'stage', t_stage);
end;
$$;

-- Upgrade fp_list_scoped_farmers to use fp_staff_matches_territory & check can_reach_farmers
create or replace function public.fp_list_scoped_farmers(
  p_actor_role text,
  p_actor_code text,
  p_actor_secret text,
  p_dealer_filter text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_res jsonb;
  eff_role text;
  actor_code_clean text;
  st_states text;
  st_dists text;
  filt_dl text := lower(trim(coalesce(p_dealer_filter, '')));
  rows_arr jsonb := '[]'::jsonb;
begin
  auth_res := public.fp_verify_portal_session(p_actor_role, p_actor_code, p_actor_secret);
  if not coalesce((auth_res->>'ok')::boolean, false) then
    return auth_res;
  end if;

  eff_role := auth_res->>'role';
  actor_code_clean := lower(trim(coalesce(auth_res->>'code', '')));
  st_states := coalesce(auth_res->>'states', '');
  st_dists  := coalesce(auth_res->>'districts', '');

  if eff_role = 'dealer' then
    select coalesce(jsonb_agg(to_jsonb(f) order by
      (case when f.followup_status <> 'OPTED_OUT' and f.next_followup_date is not null and f.next_followup_date <= current_date then 0 else 1 end),
      f.updated_at desc
    ), '[]'::jsonb)
      into rows_arr
      from public.fp_dealer_farmers f
     where f.dealer_code = actor_code_clean;

  elsif eff_role = 'staff' then
    if not coalesce((auth_res->>'can_reach_farmers')::boolean, true) then
      return jsonb_build_object('ok', true, 'farmers', '[]'::jsonb);
    end if;
    select coalesce(jsonb_agg(to_jsonb(f) order by
      (case when f.followup_status <> 'OPTED_OUT' and f.next_followup_date is not null and f.next_followup_date <= current_date then 0 else 1 end),
      f.updated_at desc
    ), '[]'::jsonb)
      into rows_arr
      from public.fp_dealer_farmers f
      join public.fp_dealers d on d.dealer_code = f.dealer_code
     where coalesce(d.staff_crm_allowed, true) = true
       and (filt_dl = '' or f.dealer_code = filt_dl)
       and public.fp_staff_matches_territory(st_states, st_dists, d.state_code, d.district);

  elsif eff_role = 'agronomist' then
    select coalesce(jsonb_agg(to_jsonb(f) order by
      (case when f.followup_status <> 'OPTED_OUT' and f.next_followup_date is not null and f.next_followup_date <= current_date then 0 else 1 end),
      f.updated_at desc
    ), '[]'::jsonb)
      into rows_arr
      from public.fp_dealer_farmers f
     where (filt_dl = '' or f.dealer_code = filt_dl);
  else
    return jsonb_build_object('ok', false, 'error', 'Invalid actor role');
  end if;

  return jsonb_build_object('ok', true, 'farmers', coalesce(rows_arr, '[]'::jsonb));
end;
$$;

grant execute on function public.fp_staff_matches_territory(text, text, text, text) to anon, authenticated, public;
grant execute on function public.fp_verify_portal_session(text, text, text) to anon, authenticated, public;
grant execute on function public.fp_update_main_admin_credentials(text, text, text) to anon, authenticated, public;
grant execute on function public.fp_manage_staff_and_pins(text, text, jsonb) to anon, authenticated, public;
grant execute on function public.fp_get_private_portal_bundle(text, text, text) to anon, authenticated, public;
grant execute on function public.fp_create_scoped_draft(text, text, text, text, jsonb) to anon, authenticated, public;
grant execute on function public.fp_upsert_outreach_log(text, text, text, jsonb) to anon, authenticated, public;
grant execute on function public.fp_list_scoped_farmers(text, text, text, text) to anon, authenticated, public;
