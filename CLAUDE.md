# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Uso de skills (regla del proyecto)

Usa por iniciativa propia la skill que corresponda cada vez que mejore el resultado o ahorre pasos. No esperes a que el usuario la pida. Antes de una tarea, revisa si alguna skill de `.claude/skills/` (o de las disponibles en la sesión) la cubre y cárgala primero. Correspondencias habituales en este proyecto:

| Tarea | Skill |
|---|---|
| UI para celular, PWA, inputs, safe areas | `mobile-native` |
| Diseño visual y pulido de componentes | `emil-design-eng`, `minimalist-ui`, `high-end-visual-design` |
| Animaciones y transiciones | `animate`, `review-animations`, `animation-performance` |
| Probar una pantalla con datos extremos | `break-ui` |
| Toasts (Sonner) | `ask-sonner` |
| Gráficos, reportes y dashboards | `dataviz` |
| Código que llama a Claude (`@anthropic-ai/sdk`) | `claude-api` |
| Revisar cambios antes de cerrar | `code-review`, `simplify`, `security-review` |
| Correr la app y verificar un cambio | `run` |

Cuando uses una skill, dilo en una línea.

## Producto

Wasted es una app de finanzas personales (Colombia, COP), multiusuario por invitación. Lo prioritario es que **registrar un gasto o ingreso tome segundos**: el usuario abandonó otras apps y Notion por tener demasiados pasos. Ninguna feature debe añadir pasos al registro. El plan por fases está en `~/.claude/plans/valiant-growing-eclipse.md`.

Las categorías por defecto y las palabras clave salen del dashboard que el usuario tenía en Notion: cuota semanal como ingreso principal, mucho transporte (Uber, DiDi, Yango) y la métrica "te quedan $X esta semana".

## Comandos

```bash
npm run dev          # Next.js en http://localhost:3000
npm test             # Vitest (una vez)
npx vitest run src/lib/quick-add/parse.test.ts   # un archivo
npx vitest run -t "montos"                        # tests por nombre
npm run typecheck    # tsc --noEmit
npm run lint
npx supabase start   # Postgres/Auth local en Docker (Docker Desktop debe estar abierto)
npx supabase db reset  # recrea la BD local aplicando supabase/migrations
```

## Arquitectura

- **Next.js 16 (App Router)**. `cacheComponents` está apagado a propósito: casi todo depende de la sesión. El middleware se llama `src/proxy.ts`. Antes de usar una API de Next, consulta `node_modules/next/dist/docs/`.
- **Supabase**: Postgres + Auth (Google y enlace mágico) + RLS por `user_id`. El esquema está en `supabase/migrations/`. Un trigger sobre `auth.users` crea las categorías y la cuenta por defecto. Los montos se guardan como `bigint` en pesos y las fechas como `date` en hora de Colombia (`src/lib/dates.ts`).
- **Auth**: `requireUser()` en `src/lib/auth.ts` es la puerta de toda página y Server Action. Solo entran correos de la tabla `members` (los dueños invitan desde /ajustes); RLS además exige `is_member()`.
- **Registro en la web (vía principal)**: `src/app/add/`. `AddLauncher` pinta la barra de pestañas (`TabBar` con el ＋) y abre `AddSheet` la primera vez que se entra al inicio en la visita (al volver por la pestaña ya no; se abre con el ＋).
  - El sheet tiene 2 pasos: monto con teclado propio (`src/lib/amount-keypad.ts`) y luego fecha (hoy por defecto) y categoría; "Agregar gasto · <categoría>" guarda con la Server Action `addTransaction`.
  - Las categorías salen ordenadas por uso (`src/lib/category-usage.ts`).
  - El sheet agrega una entrada al historial para que Atrás lo cierre.
  - `?nuevo=gasto|ingreso` (accesos directos del manifest y el ＋ de las otras pestañas) la abre con ese tipo; `?recurrente=&ocurrencia=` (y `monto`, `nombre`, `categoria`, `tx`, `dia` desde el Plan) la abre lista para marcar ese recurrente pagado.
  - El ⌨ del sheet abre el modo texto secundario (`text-step.tsx`).
- **Registro por texto** (modo ⌨, Telegram y atajos): todo pasa por `recordQuickEntry()` en `src/lib/record.ts`. El flujo es:
  1. `parseQuickAdd` (`src/lib/quick-add/parse.ts`) interpreta montos como `25k`, `1.5M`, `20 lucas` o `$25.000`, fechas como `ayer`, `el lunes` o `15/10`, y decide si es gasto o ingreso (`+` o palabras clave).
  2. `matchCategory` busca en las reglas aprendidas (`category_rules`) y luego en las palabras clave integradas (`keywords.ts`, indexadas por `categories.key`).
  3. Si nada coincide, `suggestCategory` le pregunta a Claude Haiku (`src/lib/ai/categorize.ts`, se omite sin `ANTHROPIC_API_KEY`).
  4. Si tampoco hay respuesta, usa "Varios" u "Otros".
- **Navegación**: barra de pestañas abajo Inicio · Movimientos · ＋ · Plan · Reportes. Ajustes se abre con el engranaje del inicio.
  - `src/components/tab-bar.tsx` (en el inicio la pinta `AddLauncher` con el toast encima; las otras pestañas la ponen al final de la página). Encabezados con `ScreenHeader` y filas con `ListSection`/`ListRow` (`src/components/`).
  - En computador (`lg`, desde 1024 px) las pestañas pasan a la barra lateral `src/components/side-nav.tsx` (en el layout raíz; no sale en /login, /privacidad ni /auth): "Registrar" arriba, Bandeja y Ajustes. El cuerpo deja su espacio con `lg:has-[[data-side-nav]]:pl-60` y de la barra de abajo solo queda el toast.
  - En computador el inicio es un tablero de tres columnas (dos entre 1024 y 1279 px): saldo y los últimos movimientos, cada uno en su tarjeta (`Panel` con `fromLg` y `SummaryCard card`, marco `frame`/`frameLg` de `src/app/dashboard/panel.tsx`); "Esta semana" (`src/app/dashboard/report-panel.tsx`, reutiliza `Delta`, `DailyChart` y `CategoryBars`); la bandeja, el Plan del mes (`plan-panel.tsx`, con `ScheduleRows` de `src/app/plan/schedule-list.tsx`, que también usa /plan) y el correo (`mail-panel.tsx`, con `getMailOverview`: cuándo se revisó, lo de esta semana, lo último que llegó y "Revisar correo ahora"; solo si el buzón es de ese usuario). El tablero mide lo alto de la pantalla (`lg:h-dvh`): la lista de movimientos baja dentro de su panel (`Panel fill`, con los días fijos arriba) y cada columna de la derecha baja sola si no cabe; la página no se desplaza. `MailCheck refreshAfterSync` vuelve a pedir el inicio tras la revisión automática para que el panel diga cuándo se revisó. Se decide en el servidor con `userAgent()`: con un celular (`device.type === "mobile"`) no se piden `getReport` ni `getPlan`. Las dos promesas arrancan junto con lo demás y cada panel las espera dentro de `<Suspense>`. Tocar una fecha pagable del panel abre el registro ahí mismo (`openPayment` con `charge`).
  - Las pestañas en computador (`lg`, `max-w-5xl`, solo clases `lg:`; el celular y el orden del DOM no cambian): Movimientos con los controles fijos a la izquierda (`lg:sticky`) y la lista a la derecha; Reportes en pares (cifras | gasto por día, dona | categorías); Plan con los pagos fijos a la izquierda y préstamos y metas a la derecha.
  - Las ventanas (registro y opciones de un movimiento) usan `sheetPanel` (`src/components/sheet.ts`): hoja desde abajo en el celular, ventana centrada en `lg`. Tailwind 4 mueve con `translate`/`scale`, así que la transición nombra esas propiedades, no `transform`.
  - Teclado en computador: N registra (en el inicio por el evento `requestAdd` de `src/app/add/add-event.ts`; en otra página va a `/?nuevo=gasto`), / busca en Movimientos (`#buscar` desde otra página). En el registro: el monto con los dígitos, K agrega 000, Enter sigue; 1–9 eligen la categoría, Backspace vuelve, Enter guarda, Esc cierra. La variante `desk:` (ancho `lg` y `pointer: fine`, en `globals.css`) oculta el teclado en pantalla: en una tableta horizontal sigue visible.
  - Enlaces viejos: `/?vista=dashboard` redirige a `/reportes` y `/ajustes/recurrentes` a `/recurrentes`.
- **Plan** (`/plan`, pestaña; datos con `getPlan` en `src/lib/data.ts`):
  - Pagos fijos del mes: `schedule()` en `src/lib/recurring-schedule.ts` (puro y testeado) da cada fecha de cada recurrente activo con su estado (`paid`, `pending`, `overdue`, `upcoming`, `skipped`) y los totales del mes ("Falta pagar"). Un pago adelantado se une por `raw.paidOccurrence`. Lo vencido y la primera fecha que viene se pueden marcar pagados con un toque (abre el registro listo).
  - Préstamos abiertos y metas activas (`getOpenMoney`, sin lo cerrado ni lo archivado).
  - "Administrar" lleva a `/recurrentes` (antes en Ajustes); `?nuevo=1` abre el formulario.
- **Ajustes** solo tiene configuración: cuenta, categorías, CSV, tema, reportes. Telegram, correo y atajos están en `/ajustes/conexiones`; quién tiene acceso, en `/ajustes/personas`.
- **Dashboard / reportes** (`/reportes?periodo=semana|mes&fecha=YYYY-MM-DD`, pestaña Reportes; contenido en `src/app/reportes/report-view.tsx`, datos con `getReport`):
  - Toda la agregación es pura y está testeada en `src/lib/report.ts` (`buildReport`, rangos lunes–domingo y mes calendario, comparación con el periodo anterior).
  - Los gráficos son HTML/CSS a mano, en un solo tono `--viz`, validado con la skill `dataviz` para modo claro y oscuro.
  - Las variaciones llevan ▲▼ coloreado y el texto en tinta neutra.
  - Las cifras grandes ajustan su tamaño con `sizeForLength` (`src/lib/money.ts`) en vez de recortarse.
- **Proyección y próximos movimientos** (`src/lib/week-plan.ts`, puro y testeado):
  - `upcomingCharges` reúne lo que viene de los recurrentes en 7 días (`fetchUpcoming` en `report-data.ts`, `UPCOMING_DAYS`): las próximas fechas de cada regla activa y los pendientes con `recurring_id` de la bandeja. Una fecha que ya tiene un movimiento unido cerca (`linkWindow`) se omite para no contarla dos veces.
  - `weekPlan` descuenta del saldo lo comprometido hasta el domingo (gastos menos ingresos recurrentes) y lo reparte en los días que faltan (`perDay`, redondeado a $100). Desde el martes también mira el ritmo de la semana (`runsOutOn`).
  - `weekPlanMessage` es la frase: "Puedes gastar $X por día hasta el domingo", "A este ritmo te alcanza hasta el jueves" o "Lo que queda ya está comprometido en cobros de esta semana".
  - Sale en el inicio (debajo de "Te quedan", y la lista `upcoming-charges.tsx`), en `/semana` de Telegram y en `/api/atajos/saldo` (`porDia`, `comprometido`, `proyeccion`).
- **Exportar a CSV** (solo exportar; no hay importación):
  - `src/lib/export-csv.ts` (puro y testeado): punto y coma y BOM para que Excel en español lo abra con doble clic (Google Sheets lo detecta solo). El monto lleva signo (gastos en negativo) y la hora es la de Colombia. Los textos que empiezan por `= + - @` llevan un apóstrofo para que Excel no los ejecute como fórmula: los comercios vienen de correos ajenos.
  - `GET /movimientos/exportar` (Route Handler; la sesión la piden el proxy y `requireUser`): sin `todo` es el mes del Historial con sus filtros (`historyParams` en `src/app/movimientos/params.ts`, compartido con la página); `?todo=1` trae todo lo confirmado (`getAllTransactions`, en páginas de 1000).
  - Se baja con "CSV" en Movimientos y "Exportar a CSV" en Ajustes. Son `<a>` sin `download`: `<Link>` precargaría el archivo y, si la sesión venció, `download` guardaría la página de /login.
- **Saldo y presupuesto** (`src/lib/budget.ts`, puro y testeado): el saldo no se reinicia cada lunes.
  - `carry` es lo que sobró o faltó antes del lunes (función SQL `totals_before`, llamada desde `fetchSummary`; incluye lo movido a préstamos y metas).
  - Lo disponible en la semana es `carry` + lo que entró + `moved` (préstamos y metas de la semana, con signo). "Te quedan" es lo disponible menos lo que salió, es decir, el saldo total.
  - La mecha y los avisos del 80% y del 100% miden el gasto de la semana contra lo disponible (`WeekBudget`).
- **Préstamos y metas** (plata que no es gasto ni ingreso; tablas `loans`, `goals` y `balance_moves`):
  - Cada `balance_moves` guarda su efecto en el saldo: prestar o apartar es negativo; que te paguen, que te presten o sacar de una meta es positivo. Mueve "Te quedan" pero los reportes, el Historial y el CSV no lo ven (solo leen `transactions`). RLS: un movimiento solo apunta a préstamos o metas del mismo usuario.
  - `src/lib/money-moves.ts` (puro y testeado): `parseMoneyMove` entiende "le presté 20k a juan", "juan me prestó 50k", "juan me pagó 10k", "le pagué 50k a juan", "aparté 50k para el viaje", "saqué 20k del viaje"; `summarizeLoans`, `summarizeGoals` y los mensajes.
  - `src/lib/record-move.ts`: `recordMoneyMove` va antes de `recordQuickEntry` en el modo ⌨, Telegram y los atajos.
    - Siguen siendo un ingreso o gasto normal: los pagos sin préstamo abierto con esa persona ("me pagó el jefe"), "saqué" sin meta y "guardé 15k parqueadero" (sin "para"/"en" solo cuenta si la meta existe; con "para" o "en" la crea). Pagar a alguien necesita "le" ("le pagué 50k a Juan"): "pagué 80k luz" es la factura.
    - Un pago no puede pasar de lo pendiente ni sacar de lo apartado. Un préstamo se cierra solo (`closed_at`) cuando lo pendiente llega a 0.
    - Telegram confirma con ↩️ Deshacer (callback `m:<movimiento>`, `undoMove`), que no deshace si el préstamo o la meta quedarían en negativo (ya se sacó o ya te pagaron).
    - Desde las pantallas, los pagos van por `loanId` y las metas por `goalId` (no por nombre).
  - `/prestamos` (te deben / debes, pagos parciales, historial) y `/metas` (apartar, sacar sin pasar de lo apartado, meta con barra de avance; archivar solo vacía). En el inicio, `money-rows.tsx` y la línea "Préstamos y metas" bajo lo de la semana.
- **Redondear** (un viaje de $4.500 contado como $5.000): mantener presionada una fila (o clic derecho) abre la hoja de `src/app/transaction-actions.tsx` con "Redondear a", "Volver a", Editar y Eliminar. `roundOptions`/`roundAmount` (`src/lib/money.ts`, paso `ROUND_STEP` de mil) y las Server Actions `roundTransaction`/`unroundTransaction`. El original queda en `transactions.rounded_from`; editar el monto lo olvida. `sameCharge` reconoce un movimiento por su monto original, y lo registrado a mano redondeado (hasta 25 %) va a la bandeja como posible repetido.
- **Aprendizaje**: cuando el usuario corrige una categoría, `learnCategory` guarda la descripción plegada (sin tildes, en minúsculas) como regla.
- **Telegram** (`src/lib/telegram/`, webhook en `src/app/api/telegram/route.ts`):
  - El webhook valida `X-Telegram-Bot-Api-Secret-Token`, que se deriva del token del bot (`webhookSecret`). `ensureWebhook` lo registra (con los comandos) al tocar "Conectar Telegram" si no apunta a esta app; `/api/telegram/setup` (con `CRON_SECRET`) hace lo mismo a mano.
  - Vinculación: Ajustes › Conexiones crea un código de un solo uso (15 min, guardado como hash) y abre `t.me/<bot>?start=<código>`. Tabla `telegram_links`: un chat por usuario, solo chats privados, y en cada mensaje se verifica que el usuario siga en `members`.
  - Todo usa el cliente de servicio, así que cada consulta filtra por `user_id`. `recordQuickEntry` recibe `userId` y `externalId = tg:<chat>:<mensaje>` para que un reintento de Telegram no duplique.
  - Mensajes y botones puros y testeados en `format.ts` (HTML de Telegram escapado; los uuid van en base64url para caber en `callback_data`).
  - Los reportes programados salen por correo y por Telegram; registrar desde la web avisa por Telegram al cruzar el 80% o el 100% de lo disponible en la semana (`notify.ts`, dentro de `after()`).
  - En local: `TELEGRAM_API_URL` apunta a un servidor falso del Bot API.
- **Atajos y widgets** (Atajos y Scriptable en iPhone, HTTP Shortcuts en Android; guía en `/ajustes/atajos`):
  - Clave personal `wst_…` creada en Ajustes › Conexiones. En `api_tokens` queda solo su hash (`src/lib/api-token.ts`), una por usuario: crear otra reemplaza la anterior.
  - `userFromRequest` (`src/lib/api-auth.ts`) lee `Authorization: Bearer`, busca el hash con el cliente de servicio y verifica `members` en cada llamada (`memberInfo`, `src/lib/members.ts`).
  - `POST /api/atajos/registrar` (JSON `texto`, formulario o texto plano) pasa por `recordQuickEntry` con `source = 'shortcut'`. `GET /api/atajos/saldo` da el saldo para widgets.
  - Con `?formato=texto` responden solo el mensaje, para mostrarlo tal cual. Los textos son puros y testeados en `src/lib/shortcut-format.ts`.
- **Solo web** (desde el 2026-12-02): la app nativa de Android (Expo, en `mobile/`) se retiró para que Wasted sirva en cualquier dispositivo. Se fueron con ella `/api/app`, la sesión por `Authorization: Bearer`, las claves por celular (`api_tokens.device`), la lectura de notificaciones (`/api/notificaciones`, `notification_log`) y `/api/atajos/clasificar` (migración `20261202000000_remove_native_app`). Los movimientos con `source = 'notification'` se quedan y se siguen mostrando. El keystore de la app sigue en `%USERPROFILE%\.wasted\`.
- **Datos extremos**: para probar pantallas con nombres de 60 caracteres, montos de $999.999.999.999, 130 movimientos o la bandeja con repetidos está `supabase/dev/peor-caso.sql`, para la base local; las instrucciones están en el archivo.
- **Importar del correo** (`src/lib/mail-import/`; solo el buzón de `GMAIL_USER`, por IMAP con la contraseña de aplicación):
  - `source.ts` busca en Gmail (`X-GM-RAW`) desde el lunes en que se activó, salta los Message-ID ya procesados y convierte el HTML a texto con `html.ts` (separa las celdas de las tablas).
  - `parsers.ts` (puro y testeado con textos reales): Nequi (Bre-B, PSE, Cívica), Uber, DiDi (el recibo de cada viaje, `didiglobal.com`: "Tu solicitud DiDi Moto del jueves en la tarde"), Rappi, facturas DIAN (XML dentro del ZIP, con límite de tamaño) y un genérico por "Total". Las transferencias propias (tu nombre o el pago a la tarjeta Nu) no cuentan.
  - Un viaje de DiDi pagado con Nequi solo trae el monto en el correo de DiDi: la notificación de Nequi dice "Envío exitoso, la plata ya está en el Nequi destino", sin monto ni persona, y Nequi no manda correo.
  - `ingest.ts` pasa por `ingestCharge` (ver "Lo que llega solo") y anota cada correo en `mail_messages`. Descartar en la bandeja lo deja `discarded` (conserva su `external_id`, así no vuelve).
  - Se revisa al abrir el inicio (`MailCheck` llama a `syncMailIfDue`, cada 10 min como máximo, y refresca la página si llegó algo), con "Revisar correo ahora", cada 15 min desde Supabase (`pg_cron` + `pg_net`, migración `mail_cron`; la URL y `CRON_SECRET` van en Vault como `app_url` y `cron_secret`, sin ellos no llama a nadie), con el cron diario de Vercel `/api/correo/sincronizar` y con `/correo` en Telegram.
  - Telegram avisa solo si algo quedó por revisar en la bandeja; lo que se registró solo no avisa.
  - En local: `MAIL_FIXTURES_DIR` (carpeta de `.eml`) y `MAIL_FIXTURES_USER` reemplazan a Gmail.
- **Transferencias a personas** ("Enviaste $15.000 a Juan Pérez", correo de Nequi; `transfer: true` en los parsers): el aviso no dice qué se compró (el conductor, la tienda).
  - Si `matchCategory` no la reconoce, se guarda **confirmada** (cuenta en el saldo) con `category_id` nulo y `raw.toClassify` (`ingestCharge`). Nunca va a Varios.
  - `src/lib/classify.ts`: `listToClassify` y `countToClassify` (últimos 30 días) y `classifyTransaction`, que pone la categoría y llama a `learnCategory` con la persona: la próxima transferencia a ella se clasifica sola.
  - En el inicio, "N transferencias por clasificar" (`classify-row.tsx`, con `getToClassifyCount`) lleva a `/clasificar`: cada una con sus 6 categorías más usadas (y "Más") y un toque guarda con la Server Action `classify` (`src/app/clasificar/actions.ts`). También se puede corregir desde el movimiento.
- **Lo que llega solo** (el correo; `src/lib/ingest-charge.ts`, `IMPORTED_SOURCES`, que también incluye `notification` por los movimientos viejos de la app):
  - `ingestCharge` busca candidatos del mismo tipo, ±1 día y monto ±10 % y decide con `sameCharge` (`src/lib/charge-match.ts`, puro y testeado):
    - Con otro aviso automático de **otro canal** (`channel`: la app que lo manda, p. ej. el aviso de Nequi y el recibo de Uber), monto exacto y un nombre en común ("UBER *TRIP" y "Uber"): es el mismo cobro. No se crea otro; el que estaba anota el canal en `raw.twins` (un aviso por canal) y, si esperaba solo por baja confianza, se confirma.
    - El recibo por correo de un viaje (DiDi, Uber o Yango) y una transferencia a una persona de otro canal, con monto exacto y a menos de `RIDE_TRANSFER_WINDOW_MIN` (60 min, por `occurred_at`): es el mismo cobro aunque no compartan nombre (`rideAndTransfer`). Queda un movimiento "DiDi · Juan Pérez" en la categoría del viaje.
    - Mismo canal con monto exacto, o lo registrado a mano con monto exacto o hasta 10 % de diferencia y el mismo nombre o categoría: va a la bandeja como posible repetido (`possibleDuplicateOf`). Nunca se une solo con algo registrado a mano.
  - Después, el enlace con recurrentes (`linkForCharge`) y la inserción.
- **Recurrentes** (arriendo, suscripciones, cuota semanal; tabla `recurring`):
  - `src/lib/recurring.ts` (puro y testeado): frecuencia `every` + `unit` (día, semana, mes, año). Cada fecha se calcula desde `starts_on`, así un mensual del 31 cae el 30 en noviembre y vuelve al 31. `next_on` es la próxima por generar.
  - `generateDue` (`src/lib/recurring-run.ts`, cliente de servicio) crea lo vencido como `pending` con `source = 'recurring'`, `recurring_id` y `external_id = rec:<regla>:<fecha>` (correr dos veces no duplica; lo omitido no vuelve). Si ya hay algo igual (±1 día, confirmado) lo marca `possibleDuplicateOf`.
  - **Con el correo, un solo movimiento por cobro** (`src/lib/recurring-match.ts` puro y testeado; `src/lib/recurring-link.ts` con la base):
    - `matchCharge` da `same` con el monto exacto, o con el nombre aprendido (`recurring.match_hint`, p. ej. "google play") y hasta 25% de diferencia (subió el precio); da `maybe` si solo comparten una palabra del nombre. Ventana ±3 días (`linkWindow`, menor en series de pocos días).
    - `same`: el movimiento del correo queda `pending` con `recurring_id`, el nombre y la categoría de la regla, y es la única tarjeta. Si el recurrente ya tenía pendiente, ese queda `discarded` con `raw.mergedInto` (los botones de Telegram del aviso viejo actúan sobre el del correo); si el correo llegó antes, `next_on` salta a la fecha siguiente. Al generar, un correo ya importado (pendiente o confirmado) se une en vez de crear otro pendiente.
    - `maybe`: el correo y el recurrente se apuntan con `possibleDuplicateOf` y la bandeja los muestra en una tarjeta "¿Es el mismo cobro?" (`pending-pair.tsx`: `mergePending` o `splitPending`).
    - Al confirmar un cobro del correo unido, `learnFromCharge` guarda `match_hint` y el monto cobrado en la regla.
  - Corre en el cron diario `/api/recurrentes/generar` (6:00) y en el `after()` del inicio; avisa por Telegram con [✓ Agregar] [Esta vez no] (callbacks `p:` y `n:`). Solo cuenta en el saldo cuando se confirma.
  - **Marcar pagado al registrar** (`src/lib/recurring-suggest.ts` puro y testeado; `payRecurring` en `src/app/actions.ts`):
    - El paso del monto muestra "Vence pronto" (`payableCharges`: los pendientes y la próxima fecha de cada regla, máximo 3). Un toque llena monto y categoría. En el paso 2, "Es el pago de …" aparece apagado si el monto escrito coincide (±25 %, `matchingCharges`).
    - Con un pendiente lo confirma con lo elegido, en la fecha del cobro (`payDate`), y guarda cómo estaba en `raw.before` (con el monto y el nombre de la regla si aprendió del correo). Si aún no vence, inserta el movimiento (`source = 'manual'`, `recurring_id`, `raw.paidOccurrence`) y avanza `next_on`. Si el inicio generó el pendiente entretanto, confirma ese.
    - Un pago adelantado cuenta por la fecha que cubre (`raw.paidOccurrence`), no por el día en que se pagó: `alreadyLinked` no genera esa fecha, `upcomingCharges` no la cuenta (`paid_occurrence`) y `linkForCharge` devuelve `kind: "paid"`, así el correo del cobro va a la bandeja como posible repetido en vez de contar doble.
    - Deshacer usa `undoRecurringPayment` (vuelve a la bandeja o devuelve `next_on`); borrar el pago desde el Historial también devuelve la fecha.
    - `UpcomingCharge` trae `txId` (el pendiente) y `occurrence` (la fecha de la serie). Las filas de "Próximos movimientos" abren la ventana con esa fecha (`findCharge`): `openPayment` (`src/app/add/pay-event.ts`) o `/?recurrente=&ocurrencia=`.
  - Se crea desde un movimiento ("Repetir" en `/movimientos/[id]`: ese movimiento es la primera vez) o en Plan › Administrar (`/recurrentes`), donde se edita, pausa (al reanudar no trae lo vencido en la pausa) o elimina (borra lo que generó sin confirmar).
