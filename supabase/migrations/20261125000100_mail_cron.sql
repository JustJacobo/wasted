-- Revisar el correo cada 15 min aunque nadie abra la app (el cron de Vercel va
-- una vez al día). pg_cron llama a /api/correo/sincronizar con pg_net.
--
-- La URL de la app y CRON_SECRET viven en Vault, no aquí (el repo es público).
-- Se crean una sola vez en cada base, desde el editor SQL:
--   select vault.create_secret('https://<app>', 'app_url');
--   select vault.create_secret('<CRON_SECRET de Vercel>', 'cron_secret');
-- Sin esos dos secretos la función no hace nada (así en local no llama a nadie).

create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.run_mail_sync()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text;
  secret text;
begin
  select decrypted_secret into base from vault.decrypted_secrets where name = 'app_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'cron_secret';
  if base is null or secret is null then
    return;
  end if;
  -- La revisión puede tardar (IMAP); la ruta tiene maxDuration = 60.
  perform net.http_get(
    url := rtrim(base, '/') || '/api/correo/sincronizar',
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret),
    timeout_milliseconds := 60000
  );
end;
$$;

-- Solo la usa pg_cron (como postgres): nadie de la API puede llamarla.
revoke all on function public.run_mail_sync() from public, anon, authenticated;

select cron.schedule('correo-cada-15-min', '*/15 * * * *', 'select public.run_mail_sync()');
