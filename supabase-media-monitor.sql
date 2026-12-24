-- ============================================================================
-- FASAL PANNA — 200 MB PRO BUCKET + TUS RESUMABLE + ADMIN STORAGE TELEMETRY RPC
-- Run once in Supabase Dashboard -> SQL Editor -> New Query
-- (On Supabase Pro, also set Storage -> Settings -> Global file size limit >= 200 MB)
-- ============================================================================

-- 1. Configure 'fasal-media' bucket for 200 MB (209,715,200 bytes)
insert into storage.buckets (id, name, public, file_size_limit)
values ('fasal-media', 'fasal-media', true, 209715200)
on conflict (id) do update
  set public = true,
      file_size_limit = 209715200;

-- 2. Storage RLS Policies (Read + Insert + TUS Chunk Update; NO public delete!)
drop policy if exists "fasal_media_public_read" on storage.objects;
create policy "fasal_media_public_read" on storage.objects
  for select to public
  using (bucket_id = 'fasal-media');

drop policy if exists "fasal_media_public_insert" on storage.objects;
create policy "fasal_media_public_insert" on storage.objects
  for insert to public
  with check (bucket_id = 'fasal-media');

drop policy if exists "fasal_media_public_update" on storage.objects;
create policy "fasal_media_public_update" on storage.objects
  for update to public
  using (bucket_id = 'fasal-media')
  with check (bucket_id = 'fasal-media');

-- 3. Fast (<15ms) Read-Only Admin Storage Telemetry RPC for admin.fasalpanna.in
create or replace function public.fp_get_media_storage_report(p_bucket text default 'fasal-media')
returns jsonb
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_bucket_id text := coalesce(nullif(trim(p_bucket), ''), 'fasal-media');
  v_limit bigint := 52428800;
  v_public boolean := true;
  v_total_bytes bigint := 0;
  v_total_files bigint := 0;
  v_folders jsonb := '[]'::jsonb;
  v_daily jsonb := '[]'::jsonb;
  v_largest jsonb := '[]'::jsonb;
  v_recent jsonb := '[]'::jsonb;
begin
  -- Strictly restrict report to public buckets only (never exposes private buckets)
  select coalesce(b.file_size_limit, 52428800), coalesce(b.public, false)
    into v_limit, v_public
    from storage.buckets b
   where b.id = v_bucket_id;

  if not coalesce(v_public, false) then
    return jsonb_build_object('ok', false, 'error', 'Bucket not found or not public');
  end if;

  -- Overall totals
  select count(*),
         coalesce(sum(case when (o.metadata->>'size') ~ '^[0-9]+$' then (o.metadata->>'size')::bigint else 0 end), 0)
    into v_total_files, v_total_bytes
    from storage.objects o
   where o.bucket_id = v_bucket_id
     and o.name not like '%.emptyFolderPlaceholder';

  -- Per-folder breakdown (posts, reels, chat, avatars, _health, other)
  select coalesce(jsonb_agg(row_to_json(f) order by f.total_bytes desc), '[]'::jsonb)
    into v_folders
    from (
      select
        case
          when position('/' in o.name) > 0 then split_part(o.name, '/', 1)
          else 'root'
        end as folder,
        count(*)::bigint as file_count,
        coalesce(sum(case when (o.metadata->>'size') ~ '^[0-9]+$' then (o.metadata->>'size')::bigint else 0 end), 0)::bigint as total_bytes,
        coalesce(max(case when (o.metadata->>'size') ~ '^[0-9]+$' then (o.metadata->>'size')::bigint else 0 end), 0)::bigint as max_bytes,
        max(o.created_at) as last_uploaded_at
      from storage.objects o
      where o.bucket_id = v_bucket_id
        and o.name not like '%.emptyFolderPlaceholder'
      group by 1
    ) f;

  -- Last 14 days daily upload volume
  select coalesce(jsonb_agg(row_to_json(d) order by d.day asc), '[]'::jsonb)
    into v_daily
    from (
      select
        to_char(date_trunc('day', o.created_at at time zone 'Asia/Kolkata'), 'YYYY-MM-DD') as day,
        count(*)::bigint as file_count,
        coalesce(sum(case when (o.metadata->>'size') ~ '^[0-9]+$' then (o.metadata->>'size')::bigint else 0 end), 0)::bigint as total_bytes
      from storage.objects o
      where o.bucket_id = v_bucket_id
        and o.created_at >= (now() - interval '14 days')
        and o.name not like '%.emptyFolderPlaceholder'
      group by 1
    ) d;

  -- Top 40 largest files (spot 50-200 MB Reels & heavy attachments immediately)
  select coalesce(jsonb_agg(row_to_json(l)), '[]'::jsonb)
    into v_largest
    from (
      select
        o.name,
        case when position('/' in o.name) > 0 then split_part(o.name, '/', 1) else 'root' end as folder,
        coalesce(case when (o.metadata->>'size') ~ '^[0-9]+$' then (o.metadata->>'size')::bigint else 0 end, 0) as size_bytes,
        coalesce(o.metadata->>'mimetype', 'application/octet-stream') as mimetype,
        o.created_at
      from storage.objects o
      where o.bucket_id = v_bucket_id
        and o.name not like '%.emptyFolderPlaceholder'
      order by size_bytes desc, o.created_at desc
      limit 40
    ) l;

  -- Latest 25 uploads
  select coalesce(jsonb_agg(row_to_json(r)), '[]'::jsonb)
    into v_recent
    from (
      select
        o.name,
        case when position('/' in o.name) > 0 then split_part(o.name, '/', 1) else 'root' end as folder,
        coalesce(case when (o.metadata->>'size') ~ '^[0-9]+$' then (o.metadata->>'size')::bigint else 0 end, 0) as size_bytes,
        coalesce(o.metadata->>'mimetype', 'application/octet-stream') as mimetype,
        o.created_at
      from storage.objects o
      where o.bucket_id = v_bucket_id
        and o.name not like '%.emptyFolderPlaceholder'
      order by o.created_at desc
      limit 25
    ) r;

  return jsonb_build_object(
    'ok', true,
    'source', 'rpc_v65',
    'bucket', v_bucket_id,
    'file_size_limit', v_limit,
    'total_files', v_total_files,
    'total_bytes', v_total_bytes,
    'folders', v_folders,
    'daily_14d', v_daily,
    'largest_files', v_largest,
    'recent_files', v_recent,
    'generated_at', now()
  );
end;
$$;

grant execute on function public.fp_get_media_storage_report(text) to anon, authenticated;
