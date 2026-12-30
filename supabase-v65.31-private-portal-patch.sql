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
