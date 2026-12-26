-- Per-user browser push subscriptions and email preferences for project-message alerts.
begin;
create table if not exists public.project_push_subscriptions(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique,
 p256dh text not null,
 auth text not null,
 user_agent text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists project_push_subscriptions_user_idx on public.project_push_subscriptions(user_id);
alter table public.project_push_subscriptions enable row level security;
revoke all on public.project_push_subscriptions from anon,authenticated;
grant select,insert,update,delete on public.project_push_subscriptions to authenticated;
drop policy if exists "Users manage their own push subscriptions" on public.project_push_subscriptions;
create policy "Users manage their own push subscriptions" on public.project_push_subscriptions for all to authenticated
 using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create table if not exists public.project_notification_preferences(
 user_id uuid primary key references auth.users(id) on delete cascade,
 email_project_messages boolean not null default true,
 updated_at timestamptz not null default now()
);
alter table public.project_notification_preferences enable row level security;
revoke all on public.project_notification_preferences from anon,authenticated;
grant select,insert,update on public.project_notification_preferences to authenticated;
drop policy if exists "Users manage their own project notification preferences" on public.project_notification_preferences;
create policy "Users manage their own project notification preferences" on public.project_notification_preferences for all to authenticated
 using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create or replace function public.project_message_email_enabled(p_user_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select coalesce((select pref.email_project_messages from public.project_notification_preferences pref where pref.user_id=p_user_id),true)
 where auth.uid()=p_user_id or public.has_role(auth.uid(),'admin'::public.app_role);
$$;
revoke all on function public.project_message_email_enabled(uuid) from public,anon;
grant execute on function public.project_message_email_enabled(uuid) to authenticated;

-- Push dispatch is optional until the Edge Function and Vault secrets are configured.
-- Notification content is deliberately not sent to the push provider.
create or replace function public.dispatch_project_notification_push()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_url text; v_secret text;
begin
 if to_regclass('vault.decrypted_secrets') is null or to_regclass('net._http_response') is null then return new; end if;
 select decrypted_secret into v_url from vault.decrypted_secrets where name='project_push_function_url' limit 1;
 select decrypted_secret into v_secret from vault.decrypted_secrets where name='project_push_dispatch_secret' limit 1;
 if coalesce(v_url,'')='' or coalesce(v_secret,'')='' then return new; end if;
 perform net.http_post(
   url:=v_url,
   headers:=jsonb_build_object('Content-Type','application/json','x-push-dispatch-secret',v_secret),
   body:=jsonb_build_object('recipient_user_id',new.recipient_user_id,'href',new.href,'notification_id',new.id)
 );
 return new;
end;
$$;
drop trigger if exists notifications_push_dispatch_trigger on public.notifications;
create trigger notifications_push_dispatch_trigger after insert on public.notifications
for each row execute function public.dispatch_project_notification_push();
commit;
