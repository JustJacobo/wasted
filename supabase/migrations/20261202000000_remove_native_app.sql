-- Sin la app nativa de Android (retirada el 2026-12-02: Wasted sigue solo como
-- web). Se revocan las claves que cada celular creó al entrar y se borra el
-- registro de las notificaciones que leía. Queda una clave por usuario, la de
-- atajos y widgets, como antes de 20261107000000_device_keys.
--
-- Los movimientos que llegaron por notificación se quedan (source
-- 'notification'): siguen en el historial, la bandeja y los reportes.

delete from public.api_tokens where device is not null;

drop index public.api_tokens_one_shortcut_key;
drop index public.api_tokens_user_id_idx;
alter table public.api_tokens drop column device;
create unique index api_tokens_one_per_user on public.api_tokens (user_id);

drop table public.notification_log;
