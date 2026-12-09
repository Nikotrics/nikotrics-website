create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (pg_catalog.char_length(full_name) between 2 and 120),
  department text not null check (pg_catalog.char_length(department) between 1 and 160),
  institution_name text not null check (pg_catalog.char_length(institution_name) between 1 and 300),
  institution_country text not null check (pg_catalog.char_length(institution_country) between 1 and 100),
  date_of_birth date not null,
  contact_number text not null check (
    pg_catalog.char_length(contact_number) between 7 and 24
    and contact_number ~ '^[+0-9(). -]+$'
  ),
  created_at timestamptz not null default pg_catalog.now()
);

alter table public.user_profiles enable row level security;

revoke all on public.user_profiles from anon, authenticated;
grant select, update on public.user_profiles to authenticated;

drop policy if exists "Users can read their own profile" on public.user_profiles;
create policy "Users can read their own profile"
  on public.user_profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.user_profiles;
create policy "Users can update their own profile"
  on public.user_profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.create_user_profile_from_auth_metadata()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_profiles (
    id,
    full_name,
    department,
    institution_name,
    institution_country,
    date_of_birth,
    contact_number
  )
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'department',
    new.raw_user_meta_data ->> 'institution_name',
    new.raw_user_meta_data ->> 'institution_country',
    (new.raw_user_meta_data ->> 'date_of_birth')::date,
    new.raw_user_meta_data ->> 'contact_number'
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    department = excluded.department,
    institution_name = excluded.institution_name,
    institution_country = excluded.institution_country,
    date_of_birth = excluded.date_of_birth,
    contact_number = excluded.contact_number;

  return new;
end;
$$;

revoke all on function public.create_user_profile_from_auth_metadata() from public, anon, authenticated;

drop trigger if exists create_user_profile_after_auth_signup on auth.users;
create trigger create_user_profile_after_auth_signup
  after insert on auth.users
  for each row
  execute function public.create_user_profile_from_auth_metadata();
