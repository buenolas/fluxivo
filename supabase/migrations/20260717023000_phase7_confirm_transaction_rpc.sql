create function public.confirm_transaction(
  p_space_id uuid,
  p_transaction_id uuid
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.transactions
  set
    status = 'confirmed',
    confirmed_date = current_date
  where id = p_transaction_id
    and space_id = p_space_id
    and status not in ('confirmed', 'cancelled');

  if not found then
    raise exception using errcode = 'P0001', message = 'TRANSACTION_NOT_CONFIRMABLE';
  end if;
end;
$$;

revoke all on function public.confirm_transaction(uuid, uuid) from public, anon;
grant execute on function public.confirm_transaction(uuid, uuid) to authenticated;
