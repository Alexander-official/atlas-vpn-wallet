
create type public.app_role as enum ('admin','user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  tg_username text,
  balance_rub numeric(12,2) not null default 0,
  balance_tmt numeric(12,2) not null default 0,
  trial_used boolean not null default false,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  duration_days int not null,
  price_rub numeric(12,2) not null,
  price_tmt numeric(12,2) not null,
  traffic_gb_month int not null default 80,
  is_trial boolean not null default false,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid references public.plans(id) on delete set null,
  plan_title text not null,
  currency text not null,
  price numeric(12,2) not null,
  traffic_gb_month int not null,
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  config text,
  created_at timestamptz not null default now()
);
create index on public.subscriptions (user_id, created_at desc);
create table public.topups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  method text not null check (method in ('rub','tmt','binance')),
  amount numeric(12,2) not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  created_at timestamptz not null default now()
);
create index on public.topups (user_id, created_at desc);
create index on public.topups (status);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text,
  image_path text,
  created_at timestamptz not null default now()
);
create index on public.messages (user_id, created_at);

grant select on public.profiles to authenticated;
grant update (tg_username, last_seen) on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select on public.plans to anon;
grant select, insert, update, delete on public.plans to authenticated;
grant select, update on public.subscriptions to authenticated;
grant select, insert, update on public.topups to authenticated;
grant select, insert on public.messages to authenticated;
grant all on public.profiles, public.user_roles, public.plans, public.subscriptions, public.topups, public.messages to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.topups enable row level security;
alter table public.messages enable row level security;

create policy "own or admin read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "own update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create policy "anon read plans" on public.plans for select to anon using (active);
create policy "auth read plans" on public.plans for select to authenticated
  using (active or (select public.has_role((select auth.uid()),'admin')));
create policy "admin ins plans" on public.plans for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "admin upd plans" on public.plans for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "admin del plans" on public.plans for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "own or admin subs" on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "admin upd subs" on public.subscriptions for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "own or admin topups" on public.topups for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "own insert topups" on public.topups for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and admin_note is null);
create policy "admin upd topups" on public.topups for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "thread read" on public.messages for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "thread write" on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin'))));

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, tg_username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)),
          nullif(new.raw_user_meta_data->>'tg_username',''));
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.buy_plan(p_plan uuid, p_currency text) returns uuid
language plpgsql security definer set search_path = public as $$
declare pl public.plans; pr public.profiles; price numeric; sid uuid;
begin
  if p_currency not in ('rub','tmt') then raise exception 'bad_currency'; end if;
  select * into pl from public.plans where id = p_plan and active;
  if not found then raise exception 'plan_not_found'; end if;
  select * into pr from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'not_signed_in'; end if;
  if pl.is_trial and pr.trial_used then raise exception 'trial_used'; end if;
  price := case when p_currency='rub' then pl.price_rub else pl.price_tmt end;
  if (case when p_currency='rub' then pr.balance_rub else pr.balance_tmt end) < price then
    raise exception 'insufficient_balance'; end if;
  update public.profiles set
    balance_rub = balance_rub - case when p_currency='rub' then price else 0 end,
    balance_tmt = balance_tmt - case when p_currency='tmt' then price else 0 end,
    trial_used = trial_used or pl.is_trial
  where id = pr.id;
  insert into public.subscriptions (user_id, plan_id, plan_title, currency, price, traffic_gb_month, expires_at)
  values (pr.id, pl.id, pl.title, p_currency, price, pl.traffic_gb_month, now() + make_interval(days => pl.duration_days))
  returning id into sid;
  return sid;
end $$;

create or replace function public.approve_topup(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t public.topups;
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'forbidden'; end if;
  select * into t from public.topups where id = p_id and status = 'pending' for update;
  if not found then raise exception 'not_pending'; end if;
  update public.topups set status = 'approved' where id = p_id;
  if t.method = 'tmt' then
    update public.profiles set balance_tmt = balance_tmt + t.amount where id = t.user_id;
  else
    update public.profiles set balance_rub = balance_rub + t.amount where id = t.user_id;
  end if;
end $$;

create or replace function public.support_last_seen() returns timestamptz
language sql stable security definer set search_path = public as $$
  select max(p.last_seen) from public.profiles p join public.user_roles r on r.user_id = p.id and r.role = 'admin'
$$;

revoke execute on function public.buy_plan(uuid,text), public.approve_topup(uuid), public.support_last_seen() from public, anon;
grant execute on function public.buy_plan(uuid,text), public.approve_topup(uuid), public.support_last_seen() to authenticated;

insert into public.plans (title, duration_days, price_rub, price_tmt, traffic_gb_month, is_trial, sort) values
 ('Test', 3, 10, 10, 5, true, 0),
 ('1', 30, 199, 150, 80, false, 1),
 ('3', 90, 549, 430, 80, false, 2),
 ('6', 180, 999, 800, 80, false, 3);

create policy "chat upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-images' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role((select auth.uid()),'admin'))));
create policy "chat read" on storage.objects for select to authenticated
  using (bucket_id = 'chat-images' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role((select auth.uid()),'admin'))));
