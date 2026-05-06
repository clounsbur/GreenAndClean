create extension if not exists pgcrypto;

create table if not exists public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  review_token text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  service_address text not null,
  service_type text not null,
  preferred_date date not null,
  preferred_time text,
  job_notes text,
  sms_consent boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'denied', 'change_suggested')),
  owner_response text,
  suggested_time text,
  customer_notified_at timestamptz,
  owner_notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists booking_requests_status_created_at_idx
  on public.booking_requests (status, created_at desc);

create or replace function public.set_booking_requests_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_booking_requests_updated_at on public.booking_requests;
create trigger set_booking_requests_updated_at
before update on public.booking_requests
for each row
execute function public.set_booking_requests_updated_at();

alter table public.booking_requests enable row level security;
