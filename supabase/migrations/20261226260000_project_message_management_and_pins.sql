-- Message editing/deletion with server-enforced ownership and audit history, plus project pins.
begin;
alter table public.project_messages add column if not exists edited_at timestamptz, add column if not exists deleted_at timestamptz, add column if not exists deleted_by uuid references auth.users(id);
create table if not exists public.project_message_audit (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.client_projects(id) on delete cascade,
 message_id uuid not null, actor_id uuid not null references auth.users(id),
 action text not null check(action in ('edited','deleted')), previous_body text not null, created_at timestamptz not null default now()
);
alter table public.project_message_audit enable row level security;
revoke all on public.project_message_audit from anon, authenticated;
grant select on public.project_message_audit to authenticated;
drop policy if exists "Studio admins read message audit" on public.project_message_audit;
create policy "Studio admins read message audit" on public.project_message_audit for select to authenticated using(public.has_role((select auth.uid()),'admin'::app_role));

create or replace function public.edit_project_message(p_message_id uuid,p_body text)
returns public.project_messages language plpgsql security definer set search_path='' as $$
declare v_message public.project_messages;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if p_body is null or length(btrim(p_body))<1 or length(btrim(p_body))>5000 then raise exception 'Message must contain 1–5,000 characters'; end if;
 select m.* into v_message from public.project_messages m join public.client_projects p on p.id=m.project_id
 where m.id=p_message_id and m.sender_id=auth.uid() and m.kind='text' and m.deleted_at is null
 and m.created_at>=now()-interval '15 minutes' and (p.user_id=auth.uid() or public.has_role(auth.uid(),'admin'::app_role)) for update of m;
 if not found then raise exception 'Message cannot be edited: it may be too old or not yours'; end if;
 insert into public.project_message_audit(project_id,message_id,actor_id,action,previous_body) values(v_message.project_id,v_message.id,auth.uid(),'edited',v_message.body);
 update public.project_messages set body=btrim(p_body),edited_at=now() where id=p_message_id returning * into v_message;
 return v_message;
end $$;

create or replace function public.delete_project_message(p_message_id uuid)
returns public.project_messages language plpgsql security definer set search_path='' as $$
declare v_message public.project_messages;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select m.* into v_message from public.project_messages m join public.client_projects p on p.id=m.project_id
 where m.id=p_message_id and m.sender_id=auth.uid() and m.kind='text' and m.deleted_at is null
 and m.created_at>=now()-interval '15 minutes' and (p.user_id=auth.uid() or public.has_role(auth.uid(),'admin'::app_role)) for update of m;
 if not found then raise exception 'Message cannot be deleted: it may be too old or not yours'; end if;
 insert into public.project_message_audit(project_id,message_id,actor_id,action,previous_body) values(v_message.project_id,v_message.id,auth.uid(),'deleted',v_message.body);
 update public.project_messages set body='This message was deleted.',deleted_at=now(),deleted_by=auth.uid(),metadata='{}'::jsonb where id=p_message_id returning * into v_message;
 delete from public.project_message_reactions where message_id=p_message_id;
 delete from public.project_message_pins where message_id=p_message_id;
 return v_message;
end $$;
revoke all on function public.edit_project_message(uuid,text) from public,anon;
revoke all on function public.delete_project_message(uuid) from public,anon;
grant execute on function public.edit_project_message(uuid,text) to authenticated;
grant execute on function public.delete_project_message(uuid) to authenticated;

create table if not exists public.project_message_pins(
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.client_projects(id) on delete cascade,
 message_id uuid not null references public.project_messages(id) on delete cascade,
 pinned_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 constraint project_message_pins_project_message_unique unique(project_id,message_id)
);
create index if not exists project_message_pins_project_created_idx on public.project_message_pins(project_id,created_at desc);
alter table public.project_message_pins enable row level security;
alter table public.project_message_pins replica identity full;
revoke all on public.project_message_pins from anon,authenticated;
grant select,insert,delete on public.project_message_pins to authenticated;
drop policy if exists "Project members read pins" on public.project_message_pins;
create policy "Project members read pins" on public.project_message_pins for select to authenticated using(exists(select 1 from public.client_projects p where p.id=project_message_pins.project_id and (p.user_id=auth.uid() or public.has_role(auth.uid(),'admin'::app_role))));
drop policy if exists "Project members pin text messages" on public.project_message_pins;
create policy "Project members pin text messages" on public.project_message_pins for insert to authenticated with check(pinned_by=auth.uid() and exists(select 1 from public.project_messages m join public.client_projects p on p.id=m.project_id where m.id=project_message_pins.message_id and m.project_id=project_message_pins.project_id and m.kind='text' and m.deleted_at is null and (p.user_id=auth.uid() or public.has_role(auth.uid(),'admin'::app_role))));
drop policy if exists "Project members unpin messages" on public.project_message_pins;
create policy "Project members unpin messages" on public.project_message_pins for delete to authenticated using(exists(select 1 from public.client_projects p where p.id=project_message_pins.project_id and (p.user_id=auth.uid() or public.has_role(auth.uid(),'admin'::app_role))));
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='project_message_pins') then alter publication supabase_realtime add table public.project_message_pins; end if;
end $$;
commit;
