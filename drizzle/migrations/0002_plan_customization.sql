
alter table public.plans
  add column countries text not null default '',
  add column features text not null default '',
  add column color text not null default '',
  add column badge text not null default '',
  add column description text not null default '';
update public.plans set countries = '🇷🇺 Russia, 🇩🇪 Germany, 🇳🇱 Netherlands',
  features = E'Работает на всех операторах\nTüm operatörlerde çalışır\nBeyaz liste / lossless TM'
  where true;
update public.plans set badge = 'Popular' where title = '3';
