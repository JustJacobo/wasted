-- Redondear un movimiento (un viaje de $4.500 contado como $5.000) guarda el
-- monto original: se puede volver a él, se muestra en el detalle y el aviso de
-- otro canal (que trae el original) se sigue reconociendo como el mismo cobro.

alter table public.transactions
  add column rounded_from bigint check (rounded_from > 0);
