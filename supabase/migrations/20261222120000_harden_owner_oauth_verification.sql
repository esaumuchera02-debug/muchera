-- Harden the owner bootstrap against unverified Microsoft/Azure email claims.
-- Supabase's email_confirmed_at remains required for every provider. For Azure,
-- additionally require an explicit verified-email claim from the provider metadata.
create or replace function public.grant_owner_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_provider text;
  provider_email_verified boolean;
begin
  auth_provider := lower(coalesce(new.raw_app_meta_data ->> 'provider', ''));
  provider_email_verified :=
    lower(coalesce(new.raw_user_meta_data ->> 'email_verified', 'false')) = 'true'
    or exists (
      select 1
      from auth.identities identity
      where identity.user_id = new.id
        and lower(coalesce(identity.provider, '')) in ('azure', 'microsoft')
        and lower(coalesce(identity.identity_data ->> 'email', '')) = lower(coalesce(new.email, ''))
        and lower(coalesce(identity.identity_data ->> 'email_verified', 'false')) = 'true'
    );

  if lower(coalesce(new.email, '')) = 'mucheramodani@outlook.com'
     and new.email_confirmed_at is not null
     and (
       auth_provider not in ('azure', 'microsoft')
       or provider_email_verified
     )
  then
    insert into public.user_roles (user_id, role)
    values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;

  return new;
end;
$$;
