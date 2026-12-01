-- ============================================================================
-- Đồng bộ dữ liệu học giữa các thiết bị (plan.md mục 8.5, 9).
-- Chạy 1 lần trong Supabase: Dashboard → SQL Editor → New query → dán toàn bộ → Run.
-- ============================================================================

create table if not exists public.sync_records (
  user_id           uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  course_id         text        not null check (course_id in ('vstep-b2', 'hsk4')),
  collection        text        not null,
  record_id         text        not null,
  data              jsonb       not null,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, course_id, collection, record_id)
);

create index if not exists sync_records_pull_idx
  on public.sync_records (user_id, course_id, server_updated_at);

-- Thời điểm máy chủ nhận bản ghi (dùng làm "con trỏ" khi tải về thay đổi mới)
create or replace function public.sync_records_touch()
returns trigger language plpgsql as $$
begin
  new.server_updated_at := now();
  return new;
end $$;

drop trigger if exists sync_records_touch on public.sync_records;
create trigger sync_records_touch
  before insert or update on public.sync_records
  for each row execute function public.sync_records_touch();

-- Quyền truy cập bảng: chỉ tài khoản ĐÃ ĐĂNG NHẬP (khách ẩn danh không có quyền gì)
-- (các project Supabase mới không tự cấp quyền cho bảng tạo bằng SQL)
revoke all on public.sync_records from anon;
grant select, insert, update, delete on public.sync_records to authenticated;

-- Bảo mật theo dòng: mỗi tài khoản chỉ thấy & sửa dữ liệu của chính mình
alter table public.sync_records enable row level security;

drop policy if exists "own rows: select" on public.sync_records;
drop policy if exists "own rows: insert" on public.sync_records;
drop policy if exists "own rows: update" on public.sync_records;
drop policy if exists "own rows: delete" on public.sync_records;

create policy "own rows: select" on public.sync_records
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows: insert" on public.sync_records
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows: update" on public.sync_records
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows: delete" on public.sync_records
  for delete to authenticated using ((select auth.uid()) = user_id);
