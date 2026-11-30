begin;

alter table public.vibedeck_users
  add column if not exists firebase_uid text;

create unique index if not exists vibedeck_users_firebase_uid_unique
  on public.vibedeck_users (firebase_uid)
  where firebase_uid is not null;

alter table public.vibedeck_users
  alter column password_hash drop not null;

alter table public.vibedeck_decks
  drop constraint if exists vibedeck_decks_user_id_fkey;

alter table public.vibedeck_decks
  add constraint vibedeck_decks_user_id_fkey
  foreign key (user_id) references public.vibedeck_users (id) on delete cascade;

alter table public.vibedeck_subscriptions
  drop constraint if exists vibedeck_subscriptions_user_id_fkey;

alter table public.vibedeck_subscriptions
  add constraint vibedeck_subscriptions_user_id_fkey
  foreign key (user_id) references public.vibedeck_users (id) on delete cascade;

alter table public.vibedeck_views
  drop constraint if exists vibedeck_views_deck_id_fkey;

alter table public.vibedeck_views
  add constraint vibedeck_views_deck_id_fkey
  foreign key (deck_id) references public.vibedeck_decks (id) on delete cascade;

alter table public.vibedeck_inquiries
  drop constraint if exists vibedeck_inquiries_deck_id_fkey;

alter table public.vibedeck_inquiries
  add constraint vibedeck_inquiries_deck_id_fkey
  foreign key (deck_id) references public.vibedeck_decks (id) on delete cascade;

commit;
