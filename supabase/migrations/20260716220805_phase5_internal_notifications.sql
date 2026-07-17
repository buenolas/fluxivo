create function private.notify_space_achievement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'achieved' and old.status is distinct from 'achieved' then
    insert into public.notifications (user_id, space_id, type, title, body, action_url)
    select
      sm.user_id,
      new.id,
      'status'::public.notification_type,
      'Objetivo alcançado',
      'As entradas confirmadas atingiram a meta de ' || new.name || '. A finalização continua manual.',
      '/espacos/' || new.id::text
    from public.space_members as sm
    where sm.space_id = new.id
      and sm.removed_at is null
      and not exists (
        select 1
        from public.notifications as n
        where n.user_id = sm.user_id
          and n.space_id = new.id
          and n.type = 'status'
          and n.title = 'Objetivo alcançado'
          and n.read_at is null
      );
  end if;
  return new;
end;
$$;

create trigger notify_space_achievement
after update of status on public.spaces
for each row execute function private.notify_space_achievement();

revoke all on function private.notify_space_achievement() from public, anon, authenticated, service_role;
