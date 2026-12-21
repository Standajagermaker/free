-- Extend existing service-only score validation without changing privileges.
begin;
do $migration$
declare f regprocedure := 'public.mindmix_record(uuid,uuid,text,text,text,text,text,date,jsonb,boolean,uuid)'::regprocedure;
 d text; old text := $s$h->>'type' not in ('trail','number','word','quad','signal')$s$;
 new text := $s$h->>'type' not in ('trail','number','word','quad','signal','block')$s$;
begin
 select pg_get_functiondef(f::oid) into d;
 if strpos(d,new)>0 then return; end if;
 if strpos(d,old)=0 then raise exception 'Unexpected MindMix validation; no changes made'; end if;
 execute replace(d,old,new);
end $migration$;
commit;
