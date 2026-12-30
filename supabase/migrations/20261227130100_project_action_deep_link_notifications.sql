-- Deep-link the existing project notification triggers to the action area.
-- Replace their functions in place; do not add duplicate quote/payment/delivery triggers.
begin;

create or replace function public.notify_project_changes()
returns trigger language plpgsql security definer set search_path = pg_catalog, public
as $function$
declare
  v_changed text := '';
  v_href text := '/projects/' || new.id::text || '#project-plan';
begin
  if new.status is distinct from old.status then
    v_changed := v_changed || 'status';
    if new.status = 'delivered' then
      v_href := '/projects/' || new.id::text || '#project-delivery-files';
    elsif new.status = 'client_review' then
      v_href := '/projects/' || new.id::text || '#project-artwork-approvals';
    end if;
  end if;
  if new.progress_note is distinct from old.progress_note then
    if v_changed <> '' then v_changed := v_changed || ', '; end if;
    v_changed := v_changed || 'update';
    v_href := '/projects/' || new.id::text || '#project-plan';
  end if;
  if new.payment_stage is distinct from old.payment_stage then
    if v_changed <> '' then v_changed := v_changed || ', '; end if;
    v_changed := v_changed || 'payment stage';
    v_href := '/projects/' || new.id::text || '#project-invoice';
  end if;
  if new.delivery_files is distinct from old.delivery_files then
    if v_changed <> '' then v_changed := v_changed || ', '; end if;
    v_changed := v_changed || 'delivery files';
    v_href := '/projects/' || new.id::text || '#project-delivery-files';
  end if;
  if v_changed = '' then return new; end if;

  if exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    perform public.create_user_notification(new.user_id,'Your project has been updated',
      new.title || ': ' || v_changed || ' changed. Open your project to see the details.',
      v_href,'project',new.id);
  else
    perform public.create_user_notification(admin.user_id,'Client project activity',
      new.title || ': project details were updated by the client.',
      '/admin','project',new.id)
    from public.user_roles admin where admin.role = 'admin';
  end if;
  return new;
end;
$function$;

create or replace function public.notify_quote_changes()
returns trigger language plpgsql security definer set search_path = pg_catalog, public
as $function$
declare
  v_project public.client_projects%rowtype;
begin
  select * into v_project from public.client_projects where id = new.project_id;
  if not found then return new; end if;

  if tg_op = 'INSERT' and new.status = 'sent' then
    perform public.create_user_notification(v_project.user_id,'A new quote is ready',
      'Muchera has sent a formal quote for ' || v_project.title || '. Review it in your project portal.',
      '/projects/' || v_project.id::text || '#project-invoice','quote',new.id);
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status and new.status in ('accepted','declined') then
    perform public.create_user_notification(admin.user_id,
      case when new.status = 'accepted' then 'Quote accepted' else 'Quote declined' end,
      v_project.contact_name || ' has ' || new.status || ' the quote for ' || v_project.title || '.',
      '/admin','quote',new.id)
    from public.user_roles admin where admin.role = 'admin';
  end if;
  return new;
end;
$function$;

create or replace function public.notify_payment_changes()
returns trigger language plpgsql security definer set search_path = pg_catalog, public
as $function$
declare
  v_project public.client_projects%rowtype;
begin
  select * into v_project from public.client_projects where id = new.project_id;
  if not found then return new; end if;

  if tg_op = 'INSERT' and new.status = 'pending' then
    perform public.create_user_notification(v_project.user_id,'M-PESA payment requested',
      'A payment request is ready for ' || v_project.title || '. Check your project portal and phone.',
      '/projects/' || v_project.id::text || '#project-invoice','payment',new.id);
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status and new.status in ('paid','failed') then
    perform public.create_user_notification(v_project.user_id,
      case when new.status = 'paid' then 'Payment confirmed' else 'Payment not completed' end,
      case when new.status = 'paid' then 'Your payment for ' || v_project.title || ' has been verified by Safaricom.' else 'The payment attempt for ' || v_project.title || ' was not completed.' end,
      '/projects/' || v_project.id::text || '#project-invoice','payment',new.id);
    perform public.create_user_notification(admin.user_id,
      case when new.status = 'paid' then 'Client payment confirmed' else 'Client payment failed' end,
      v_project.contact_name || ': payment for ' || v_project.title || ' is ' || new.status || '.',
      '/admin','payment',new.id)
    from public.user_roles admin where admin.role = 'admin';
  end if;
  return new;
end;
$function$;

create or replace function public.notify_artwork_review_changes()
returns trigger language plpgsql security definer set search_path = pg_catalog, public
as $function$
declare v_project public.client_projects%rowtype;
begin
  select * into v_project from public.client_projects where id = new.project_id;
  if not found then return new; end if;
  if tg_op = 'INSERT' then
    perform public.create_user_notification(v_project.user_id,
      'Artwork ready for your review',
      'Version ' || new.version || ' of ' || v_project.title || ' is ready. Review it, add pinned notes or approve it.',
      '/projects/' || v_project.id::text || '#project-artwork-approvals','artwork',new.id);
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    perform public.create_user_notification(admin.user_id,
      case when new.status = 'approved' then 'Artwork approved' else 'Artwork changes requested' end,
      v_project.contact_name || ' has ' || replace(new.status,'_',' ') || ' version ' || new.version || ' of ' || v_project.title || '.',
      '/admin','artwork',new.id)
    from public.user_roles admin where admin.role = 'admin';
  end if;
  return new;
end;
$function$;

create or replace function public.append_project_milestone_activity()
returns trigger language plpgsql security definer set search_path = pg_catalog, public
as $function$
declare
  v_project public.client_projects;
  v_actor uuid;
  v_event text;
  v_body text;
  v_notification_title text;
  v_notification_body text;
begin
  select * into v_project from public.client_projects where id = new.project_id;
  if not found then return new; end if;
  v_actor := coalesce(auth.uid(), new.created_by);
  if tg_op = 'INSERT' then
    v_event := 'milestone_created';
    v_body := 'Project milestone added: ' || new.title || '.';
    v_notification_title := 'New project milestone';
    v_notification_body := 'Muchera added "' || new.title || '" to your project.';
  else
    if new.title is not distinct from old.title
       and new.description is not distinct from old.description
       and new.due_date is not distinct from old.due_date
       and new.status is not distinct from old.status
       and new.sort_order is not distinct from old.sort_order then
      return new;
    end if;
    v_event := case when new.status = 'completed' and old.status <> 'completed' then 'milestone_completed' else 'milestone_updated' end;
    v_body := case when v_event = 'milestone_completed'
      then 'Milestone completed: ' || new.title || '.'
      else 'Milestone updated: ' || new.title || ' · ' || replace(new.status, '_', ' ') || '.' end;
    v_notification_title := case when v_event = 'milestone_completed' then 'Project milestone completed' else 'Project milestone updated' end;
    v_notification_body := case when v_event = 'milestone_completed'
      then 'Muchera marked "' || new.title || '" as completed.'
      else 'Muchera updated "' || new.title || '" to ' || replace(new.status, '_', ' ') || '.' end;
  end if;
  insert into public.project_messages(project_id, sender_id, body, kind, metadata)
  values (new.project_id, v_actor, v_body, 'event', jsonb_build_object(
    'event_type', v_event, 'milestone_id', new.id, 'milestone_title', new.title,
    'milestone_status', new.status, 'due_date', new.due_date
  ));
  if v_project.user_id is not null then
    perform public.create_user_notification(
      v_project.user_id, v_notification_title, v_notification_body,
      '/projects/' || v_project.id::text || '#project-plan', 'milestone', new.id
    );
  end if;
  return new;
end;
$function$;

create or replace function public.add_project_artwork_feedback(
  p_review_id uuid,
  p_body text,
  p_timestamp_seconds integer default null,
  p_x_percent numeric default null,
  p_y_percent numeric default null
) returns public.project_artwork_feedback
language plpgsql security definer set search_path = pg_catalog, public
as $function$
declare
  v_project_id uuid;
  v_feedback public.project_artwork_feedback;
begin
  if auth.uid() is null then raise exception 'Sign in to leave proof feedback'; end if;
  if length(trim(coalesce(p_body,''))) not between 1 and 1200 then raise exception 'Feedback must be between 1 and 1,200 characters'; end if;
  if p_timestamp_seconds is not null and p_timestamp_seconds < 0 then raise exception 'Invalid video timestamp'; end if;
  if (p_x_percent is null) <> (p_y_percent is null)
     or p_x_percent < 0 or p_x_percent > 100
     or p_y_percent < 0 or p_y_percent > 100 then
    raise exception 'Invalid proof annotation position';
  end if;
  select r.project_id into v_project_id
  from public.project_artwork_reviews r
  join public.client_projects p on p.id = r.project_id
  where r.id = p_review_id and p.user_id = auth.uid() and r.status = 'pending';
  if v_project_id is null then raise exception 'This proof is no longer open for feedback'; end if;
  insert into public.project_artwork_feedback(
    review_id, project_id, author_id, body, timestamp_seconds, x_percent, y_percent
  ) values (
    p_review_id, v_project_id, auth.uid(), trim(p_body), p_timestamp_seconds, p_x_percent, p_y_percent
  ) returning * into v_feedback;
  perform public.create_user_notification(
    admin.user_id, 'New proof feedback',
    'The client left feedback on a proof. Open the artwork review section to see the exact pin or timestamp.',
    '/admin', 'artwork_feedback', v_feedback.id
  ) from public.user_roles admin where admin.role = 'admin';
  return v_feedback;
end;
$function$;
revoke all on function public.add_project_artwork_feedback(uuid,text,integer,numeric,numeric) from public, anon;
grant execute on function public.add_project_artwork_feedback(uuid,text,integer,numeric,numeric) to authenticated;

commit;
