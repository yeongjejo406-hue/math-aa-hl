-- 자료를 올릴 때만 잠깐 만드는 함수. 다 올리면 반드시 맨 아래 줄로 지운다.
-- TOKEN_SHA256에는 tools/upload.py token이 찍어 주는 해시, UNTIL에는 한 시간 뒤의 시각을 넣는다. 지우지 못해도 그 뒤에는 막힌다.
create or replace function public.math_ingest(token text, kind text, key text, payload text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if now() > 'UNTIL'::timestamptz or encode(extensions.digest(token, 'sha256'), 'hex') <> 'TOKEN_SHA256' then
    raise exception 'no';
  end if;
  if kind = 'topic' then
    insert into public.math_topics (id, v, data) values (key, (payload::jsonb ->> 'v')::int, payload::jsonb)
    on conflict (id) do update set v = excluded.v, data = excluded.data, updated_at = now();
  elsif kind = 'src' then
    insert into public.math_src (path, body) values (key, payload)
    on conflict (path) do update set body = excluded.body, updated_at = now();
  else
    raise exception 'kind';
  end if;
  return 'ok';
end $$;
revoke all on function public.math_ingest(text, text, text, text) from public;
grant execute on function public.math_ingest(text, text, text, text) to anon;

-- 다 올린 뒤:
-- drop function if exists public.math_ingest(text, text, text, text);
