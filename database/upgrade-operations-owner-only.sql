-- Upgrade an existing Rifqy deployment with the operational RPCs installed.
-- Run on staging first. This file changes function authorization only.
begin;

do $migration$
declare
  target_signature text;
  target_function regprocedure;
  definition text;
  previous_guard constant text := 'coalesce(rifqy.actor_role(), '''') NOT IN (''owner'',''admin'') then raise exception ''Akses ditolak'';';
  owner_guard constant text := 'rifqy.actor_role() IS DISTINCT FROM ''owner'' then raise exception ''Akses ditolak'' using errcode = ''42501'';';
begin
  foreach target_signature in array array[
    'rifqy.operations_state()',
    'rifqy.operations_write(text,jsonb)',
    'rifqy.supplier_payment(jsonb)'
  ] loop
    target_function := pg_catalog.to_regprocedure(target_signature);
    if target_function is null then
      raise exception 'Missing operational function: %', target_signature;
    end if;

    definition := pg_catalog.pg_get_functiondef(target_function);
    if pg_catalog.strpos(definition, previous_guard) = 0
       and pg_catalog.strpos(definition, owner_guard) > 0 then
      continue;
    end if;

    if length(definition) - length(replace(definition, previous_guard, ''))
       <> length(previous_guard) then
      raise exception 'Unexpected authorization guard in %', target_signature;
    end if;

    execute replace(definition, previous_guard, owner_guard);
  end loop;
end;
$migration$;

commit;
