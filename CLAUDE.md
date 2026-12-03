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

# App nativa (desde mobile/)
npx tsc --noEmit && npx eslint src modules plugins
npx expo start --dev-client --port 8081   # Metro para la build debug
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
- **Navegación** (web y app iguales): barra de pestañas abajo Inicio · Movimientos · ＋ · Plan · Reportes. Ajustes se abre con el engranaje del inicio.
  - Web: `src/components/tab-bar.tsx` (en el inicio la pinta `AddLauncher` con el toast encima; las otras pestañas la ponen al final de la página). Encabezados con `ScreenHeader` y filas con `ListSection`/`ListRow` (`src/components/`).
  - En computador (`lg`, desde 1024 px) las pestañas pasan a la barra lateral `src/components/side-nav.tsx` (en el layout raíz; no sale en /login, /privacidad ni /auth): "Registrar" arriba, Bandeja y Ajustes. El cuerpo deja su espacio con `lg:has-[[data-side-nav]]:pl-60` y de la barra de abajo solo queda el toast. El inicio va en dos columnas (saldo y movimientos; bandeja, préstamos y metas y lo que viene).
  - Las ventanas usan `sheetPanel` (`src/components/sheet.ts`): hoja desde abajo en el celular, ventana centrada en `lg`. Tailwind 4 mueve con `translate`/`scale`, así que la transición nombra esas propiedades, no `transform`.
  - Teclado en computador: N registra (en el inicio por el evento `requestAdd` de `src/app/add/add-event.ts`; en otra página va a `/?nuevo=gasto`), / busca en Movimientos (`#buscar` desde otra página). En el registro: el monto con los dígitos, K agrega 000, Enter sigue; 1–9 eligen la categoría, Backspace vuelve, Enter guarda, Esc cierra. La variante `desk:` (ancho `lg` y `pointer: fine`, en `globals.css`) oculta el teclado en pantalla: en una tableta horizontal sigue visible.
  - App: grupo `mobile/src/app/(app)/(tabs)/` con `Tabs` de expo-router y la barra propia `features/nav/tab-bar.tsx` (el ＋ abre `/registrar`; mantenerlo presionado, Ingreso). El toast de lo guardado se pinta encima de la barra, en cualquier pestaña. Lo demás se apila encima (Stack anclado en `(tabs)`). Encabezado único `ui/header.tsx` y filas `ui/list.tsx`.
  - Enlaces viejos: `/?vista=dashboard` redirige a `/reportes` y `/ajustes/recurrentes` a `/recurrentes` (web y app).
- **Plan** (`/plan`, pestaña de la app; datos con `getPlan` en `src/lib/data.ts`, op `plan`):
  - Pagos fijos del mes: `schedule()` en `src/lib/recurring-schedule.ts` (puro y testeado) da cada fecha de cada recurrente activo con su estado (`paid`, `pending`, `overdue`, `upcoming`, `skipped`) y los totales del mes ("Falta pagar"). Un pago adelantado se une por `raw.paidOccurrence`. Lo vencido y la primera fecha que viene se pueden marcar pagados con un toque (abre el registro listo).
  - Préstamos abiertos y metas activas (`getOpenMoney`, sin lo cerrado ni lo archivado).
  - "Administrar" lleva a `/recurrentes` (antes en Ajustes); `?nuevo=1` abre el formulario.
- **Ajustes** solo tiene configuración: cuenta, categorías, CSV, tema, reportes. Telegram, correo, la app de Android, notificaciones y atajos están en `/ajustes/conexiones`; quién tiene acceso, en `/ajustes/personas` (web y app).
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
- **Aprendizaje**: cuando el usuario corrige una categoría, `learnCategory` guarda la descripción plegada (sin tildes, en minúsculas) como regla.
- **Telegram** (`src/lib/telegram/`, webhook en `src/app/api/telegram/route.ts`):
  - El webhook valida `X-Telegram-Bot-Api-Secret-Token`, que se deriva del token del bot (`webhookSecret`). `ensureWebhook` lo registra (con los comandos) al tocar "Conectar Telegram" si no apunta a esta app; `/api/telegram/setup` (con `CRON_SECRET`) hace lo mismo a mano.
  - Vinculación: Ajustes › Conexiones crea un código de un solo uso (15 min, guardado como hash) y abre `t.me/<bot>?start=<código>`. Tabla `telegram_links`: un chat por usuario, solo chats privados, y en cada mensaje se verifica que el usuario siga en `members`.
  - Todo usa el cliente de servicio, así que cada consulta filtra por `user_id`. `recordQuickEntry` recibe `userId` y `externalId = tg:<chat>:<mensaje>` para que un reintento de Telegram no duplique.
  - Mensajes y botones puros y testeados en `format.ts` (HTML de Telegram escapado; los uuid van en base64url para caber en `callback_data`).
  - Los reportes programados salen por correo y por Telegram; registrar desde la web avisa por Telegram al cruzar el 80% o el 100% de lo disponible en la semana (`notify.ts`, dentro de `after()`).
  - En local: `TELEGRAM_API_URL` apunta a un servidor falso del Bot API.
- **Atajos y widgets** (Atajos y Scriptable en iPhone, HTTP Shortcuts en Android; guía en `/ajustes/atajos`):
  - Clave personal `wst_…` creada en Ajustes › Conexiones. En `api_tokens` queda solo su hash (`src/lib/api-token.ts`): una de atajos por usuario (`device` nulo) y una por celular con la app.
  - `userFromRequest` (`src/lib/api-auth.ts`) lee `Authorization: Bearer`, busca el hash con el cliente de servicio y verifica `members` en cada llamada (`memberInfo`, `src/lib/members.ts`).
  - `POST /api/atajos/registrar` (JSON `texto`, formulario o texto plano) pasa por `recordQuickEntry` con `source = 'shortcut'`. `GET /api/atajos/saldo` da el saldo para widgets.
  - Con `?formato=texto` responden solo el mensaje, para mostrarlo tal cual. Los textos son puros y testeados en `src/lib/shortcut-format.ts`.
- **App nativa de Android** (`mobile/`, Expo SDK 58 + React Native 0.88 + Expo Router; se instala como APK, sin tienda). Reemplazó a la TWA (la 1.x), que se retiró con la 2.0.0:
  - Mismo paquete (`app.wasted.android`) y mismo keystore que la TWA: se instala encima. `public/.well-known/assetlinks.json` guarda la huella y el workflow la verifica.
  - Los datos van por `POST /api/app/<op>` (`src/app/api/app/ops.ts`, lista blanca): las mismas consultas y Server Actions de la web. La sesión de Supabase viaja como `Authorization: Bearer` (`bearerSession` en `src/lib/supabase/server.ts`; `requireUser` verifica el JWT y `members`). Las claves `wst_` no sirven como sesión.
    - `cache()` no guarda nada en un Route Handler: la ruta corre cada llamada en `inAppCall` (`src/lib/auth.ts`) para verificar la sesión una sola vez. Responde 401 (sesión vencida: la app la cierra), 403 (sin invitación) o 503 (Auth no respondió: se reintenta, no se cierra la sesión).
    - Salir (web y app) cierra solo la sesión de ese dispositivo (`scope: "local"`). Si la app pierde la sesión, `forgetDevice` desconecta el widget.
  - Login: Google en la pestaña del sistema (`expo-web-browser`) y enlace mágico, los dos con PKCE (`expo-crypto` da WebCrypto a Hermes) y vuelta por `wasted://auth/callback` (en la lista de redirects de Supabase, local y producción).
  - Arranque y fluidez (medido con las marcas `[arranque]` de `mobile/src/core/perf.ts`, solo en desarrollo, y el encabezado `Server-Timing` de `/api/app`):
    - Lo último leído (`me`, `home`, `plan`, `report`, `settings`) queda en el teléfono con `PersistQueryClientProvider` y AsyncStorage (`mobile/src/core/query.ts`, 7 días, `buster` = versión de la app). El inicio pinta con eso y se actualiza detrás. Salir lo borra (`forgetCache`).
    - Con una sesión guardada se entra sin esperar el refresco del token (`AuthProvider` lee la clave `sb-<proyecto>-auth-token`); si el token ya no sirve, `getSession` cierra la sesión. Sin caché, `(app)/_layout.tsx` pide `home` a la vez que `me`.
    - Al registrar, `homeAfterSave` (`features/add/optimistic.ts`) actualiza el inicio con el `week` que devuelve la acción antes de recargar. Reportes y Plan se piden cuando el inicio ya pintó.
    - Movimientos es una `SectionList` (solo dibuja lo que se ve). Las fuentes Geist van dentro del APK (plugin de `expo-font` en `app.config.ts`): no hay `useFonts`.
  - La lógica pura se importa de `src/lib` como `@/lib/...` (alias en `mobile/tsconfig.json`, `watchFolders` en `metro.config.js`). Desde la app no se importa nada `server-only`; los tipos de las respuestas se redefinen en `mobile/`.
  - Después de escribir, `refreshAfterWrite()` (`mobile/src/core/query.ts`) deja viejo todo lo leído, como `revalidatePath` en la web.
  - Lo nativo vive en el módulo local `mobile/modules/wasted-android` (Java del widget, el registro rápido y el lector de notificaciones, más el puente `WastedAndroidModule.kt`):
    - Cada celular tiene su clave `wst_` (columna `device` de `api_tokens`): `connectDevice` (`mobile/src/core/device.ts`) la pide con `createDeviceKey` al entrar y `signOut` la revoca. Ajustes › Conexiones (web y app) lista los celulares. Si el widget recibe 401 borra la clave y la app crea otra al abrirse.
    - `BalanceWidget` muestra "Te quedan" (cada 30 min, con ↻ y cuando el inicio trae datos nuevos). `QuickAddActivity` es el cuadro "¿Qué registras?" con botones fijos.
    - `NotificationReader` lee solo `Packages.WATCHED` (la misma lista que `WATCHED_PACKAGES` del servidor) y manda a `/api/notificaciones`, con cola sin señal (`NotificationQueue`). Si la respuesta trae `preguntas`, `ClassifyNotifier` muestra "¿Qué fue?" con un botón por categoría (las 3 más usadas); `ClassifyReceiver` llama a `/api/atajos/clasificar`. Sin el permiso de notificaciones (Android 13+, se pide en "Pagos automáticos") no se muestra y queda la fila del inicio. El permiso se da en la pantalla "Pagos automáticos" (`mobile/src/app/(app)/notificaciones.tsx`, también `wasted://notificaciones`). Android 13+ lo bloquea en apps instaladas por APK hasta "Permitir ajustes restringidos".
    - Los accesos del ícono están en `mobile/plugins/shortcuts.xml` (el plugin `with-app-shortcuts` los copia a la app).
    - `android.blockedPermissions` (`app.config.ts`) quita los permisos que la plantilla de Expo agrega sin usarse (mostrarse encima de otras apps, almacenamiento). Mostrarse encima de otras apps junto con leer notificaciones de bancos es el patrón de un troyano bancario: Play Protect bloqueó la instalación de la 2.0.0-beta.3 por eso. Por lo mismo el módulo ya no declara `<queries>` de las apps de bancos. El APK solo debe pedir `INTERNET`, `VIBRATE`, `ACCESS_NETWORK_STATE` y `POST_NOTIFICATIONS` (revisar con `aapt2 dump permissions`).
    - `connectDevice` devuelve el motivo si no consigue la clave (`lastConnectError`) y Ajustes › Conexiones › "Este celular" lo muestra con **Reintentar**: sin clave no funcionan el widget, el registro rápido ni las notificaciones.
  - Publicar: tag `android-vX.Y.Z` (o `android-vX.Y.Z-beta.N`, que sale como prerelease y queda por debajo de la final: 2.0.0-beta.3 → 19903). `.github/workflows/android-release.yml` hace `expo prebuild`, firma con los secretos del repo (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`; el plugin `with-release-signing` lee `mobile/keystore.properties`), verifica la huella y sube `wasted.apk`, solo para 64 bits (`arm64-v8a`): no se instala en celulares de 32 bits. Ajustes y el README enlazan a `releases/latest/download/wasted.apk`.
  - Para probar pantallas con datos extremos (nombres de 60 caracteres, montos de $999.999.999.999, 130 movimientos, bandeja con repetidos) está `supabase/dev/peor-caso.sql`, para la base local; las instrucciones están en el archivo.
  - En local (Windows): la ruta del repo pasa el límite de 260 caracteres de CMake, así que se compila desde una copia corta (`robocopy mobile C:\w\mobile` y `src\lib` a `C:\w\src\lib`; ojo: `/XD android` también salta `modules/wasted-android/android`, que se copia aparte) con `JAVA_HOME` en el JBR de Android Studio. La debug usa `mobile/.env.development.local` (API y Supabase en `10.0.2.2`, el computador visto desde el emulador); Metro corre desde `mobile/`.
  - Firma: el keystore está en `%USERPROFILE%\.wasted\` y la contraseña en `mobile/keystore.properties` (copia de `%USERPROFILE%\.wasted\keystore.properties`); los dos quedan fuera de git. Sin ese keystore no se pueden instalar actualizaciones encima: hay que respaldarlo.
- **Importar del correo** (`src/lib/mail-import/`; solo el buzón de `GMAIL_USER`, por IMAP con la contraseña de aplicación):
  - `source.ts` busca en Gmail (`X-GM-RAW`) desde el lunes en que se activó, salta los Message-ID ya procesados y convierte el HTML a texto con `html.ts` (separa las celdas de las tablas).
  - `parsers.ts` (puro y testeado con textos reales): Nequi (Bre-B, PSE, Cívica), Uber, DiDi (el recibo de cada viaje, `didiglobal.com`: "Tu solicitud DiDi Moto del jueves en la tarde"), Rappi, facturas DIAN (XML dentro del ZIP, con límite de tamaño) y un genérico por "Total". Las transferencias propias (tu nombre o el pago a la tarjeta Nu) no cuentan.
  - Un viaje de DiDi pagado con Nequi solo trae el monto en el correo de DiDi: la notificación de Nequi dice "Envío exitoso, la plata ya está en el Nequi destino", sin monto ni persona, y Nequi no manda correo.
  - `ingest.ts` pasa por `ingestCharge` (ver "Lo que llega solo") y anota cada correo en `mail_messages`. Descartar en la bandeja lo deja `discarded` (conserva su `external_id`, así no vuelve).
  - Se revisa al abrir la app (`after()`, cada 10 min como máximo), con "Revisar correo ahora", con el cron diario `/api/correo/sincronizar` y con `/correo` en Telegram.
  - En local: `MAIL_FIXTURES_DIR` (carpeta de `.eml`) y `MAIL_FIXTURES_USER` reemplazan a Gmail.
- **Transferencias a personas** ("Enviaste $15.000 a Juan Pérez", notificación o correo de Nequi; `transfer: true` en los parsers): el aviso no dice qué se compró (el conductor, la tienda).
  - Si `matchCategory` no la reconoce, se guarda **confirmada** (cuenta en el saldo) con `category_id` nulo y `raw.toClassify` (`ingestCharge`). Nunca va a Varios.
  - `src/lib/classify.ts`: `listToClassify` (últimos 30 días; la op `home` las trae como `toClassify`) y `classifyTransaction`, que pone la categoría y llama a `learnCategory` con la persona: la próxima transferencia a ella se clasifica sola.
  - Se clasifica con un toque en el inicio de la app ("N transferencias por clasificar" › `mobile/src/app/(app)/clasificar.tsx`, también `wasted://clasificar`), con la op `classifyTransaction` o desde la notificación con botones (`POST /api/atajos/clasificar`).
- **Notificaciones del teléfono** (`POST /api/notificaciones`, con la clave `wst_`; las manda la app de Android, una o un lote de hasta 50):
  - `src/lib/notifications/parsers.ts` (puro y testeado): formatos estrictos (pagaste/compraste en, compra aprobada por, enviaste a, recibiste de) se registran solos; lo demás con un monto va a la bandeja con confianza `low` (los viajes de DiDi/Uber/Yango, por ahora). No cuentan: tu nombre como contraparte, Colchón/Bolsillos/Metas, pagar la tarjeta, pasar entre Nu y Nequi. Rechazadas, códigos y publicidad se ignoran.
  - `src/lib/notifications/ingest.ts`: solo guarda las de apps de la lista; `notification_log` (id = hash de paquete, hora y texto) evita repetirlas, también si la app la vuelve a publicar con otra hora (mismo texto, ±10 min). Ajustes muestra las últimas 8 con su resultado.
  - Los textos reales quedan en `notification_log`: de ahí salen los formatos nuevos (los de DiDi/Uber/Yango aún no se conocen).
- **Lo que llega solo** (correo y notificaciones; `src/lib/ingest-charge.ts`, `IMPORTED_SOURCES`):
  - `ingestCharge` busca candidatos del mismo tipo, ±1 día y monto ±10 % y decide con `sameCharge` (`src/lib/charge-match.ts`, puro y testeado):
    - Con otro aviso automático de **otro canal** (`channel`: correo o notificación + app), monto exacto y un nombre en común ("UBER *TRIP" y "Uber"): es el mismo cobro. No se crea otro; el que estaba anota el canal en `raw.twins` (un aviso por canal) y, si esperaba solo por baja confianza, se confirma.
    - El aviso de un viaje (notificación o recibo por correo de DiDi, Uber o Yango) y una transferencia a una persona de otro canal, con monto exacto y a menos de `RIDE_TRANSFER_WINDOW_MIN` (60 min, por `occurred_at`): es el mismo cobro aunque no compartan nombre (`rideAndTransfer`). Queda un movimiento "DiDi · Juan Pérez" en la categoría del viaje.
    - Mismo canal con monto exacto, o lo registrado a mano con monto exacto o hasta 10 % de diferencia y el mismo nombre o categoría: va a la bandeja como posible repetido (`possibleDuplicateOf`). Nunca se une solo con algo registrado a mano.
  - Después, el enlace con recurrentes (`linkForCharge`) y la inserción, igual para las dos fuentes.
- **Recurrentes** (arriendo, suscripciones, cuota semanal; tabla `recurring`):
  - `src/lib/recurring.ts` (puro y testeado): frecuencia `every` + `unit` (día, semana, mes, año). Cada fecha se calcula desde `starts_on`, así un mensual del 31 cae el 30 en noviembre y vuelve al 31. `next_on` es la próxima por generar.
  - `generateDue` (`src/lib/recurring-run.ts`, cliente de servicio) crea lo vencido como `pending` con `source = 'recurring'`, `recurring_id` y `external_id = rec:<regla>:<fecha>` (correr dos veces no duplica; lo omitido no vuelve). Si ya hay algo igual (±1 día, confirmado) lo marca `possibleDuplicateOf`.
  - **Con el correo, un solo movimiento por cobro** (`src/lib/recurring-match.ts` puro y testeado; `src/lib/recurring-link.ts` con la base):
    - `matchCharge` da `same` con el monto exacto, o con el nombre aprendido (`recurring.match_hint`, p. ej. "google play") y hasta 25% de diferencia (subió el precio); da `maybe` si solo comparten una palabra del nombre. Ventana ±3 días (`linkWindow`, menor en series de pocos días).
    - `same`: el movimiento del correo queda `pending` con `recurring_id`, el nombre y la categoría de la regla, y es la única tarjeta. Si el recurrente ya tenía pendiente, ese queda `discarded` con `raw.mergedInto` (los botones de Telegram del aviso viejo actúan sobre el del correo); si el correo llegó antes, `next_on` salta a la fecha siguiente. Al generar, un correo ya importado (pendiente o confirmado) se une en vez de crear otro pendiente.
    - `maybe`: el correo y el recurrente se apuntan con `possibleDuplicateOf` y la bandeja los muestra en una tarjeta "¿Es el mismo cobro?" (`pending-pair.tsx`: `mergePending` o `splitPending`).
    - Al confirmar un cobro del correo unido, `learnFromCharge` guarda `match_hint` y el monto cobrado en la regla.
  - Corre en el cron diario `/api/recurrentes/generar` (6:00) y en el `after()` del inicio; avisa por Telegram con [✓ Agregar] [Esta vez no] (callbacks `p:` y `n:`). Solo cuenta en el saldo cuando se confirma.
  - **Marcar pagado al registrar** (`src/lib/recurring-suggest.ts` puro y testeado; `payRecurring` en `src/app/actions.ts`, también op de la app):
    - El paso del monto muestra "Vence pronto" (`payableCharges`: los pendientes y la próxima fecha de cada regla, máximo 3). Un toque llena monto y categoría. En el paso 2, "Es el pago de …" aparece apagado si el monto escrito coincide (±25 %, `matchingCharges`).
    - Con un pendiente lo confirma con lo elegido, en la fecha del cobro (`payDate`), y guarda cómo estaba en `raw.before` (con el monto y el nombre de la regla si aprendió del correo). Si aún no vence, inserta el movimiento (`source = 'manual'`, `recurring_id`, `raw.paidOccurrence`) y avanza `next_on`. Si el inicio generó el pendiente entretanto, confirma ese.
    - Un pago adelantado cuenta por la fecha que cubre (`raw.paidOccurrence`), no por el día en que se pagó: `alreadyLinked` no genera esa fecha, `upcomingCharges` no la cuenta (`paid_occurrence`) y `linkForCharge` devuelve `kind: "paid"`, así el correo o la notificación del cobro va a la bandeja como posible repetido en vez de contar doble.
    - Deshacer usa `undoRecurringPayment` (vuelve a la bandeja o devuelve `next_on`); borrar el pago desde el Historial también devuelve la fecha.
    - `UpcomingCharge` trae `txId` (el pendiente) y `occurrence` (la fecha de la serie). Las filas de "Próximos movimientos" abren la ventana con esa fecha (`findCharge`): `/registrar?recurrente=&ocurrencia=` en la app, `openPayment` (`src/app/add/pay-event.ts`) o `/?recurrente=&ocurrencia=` en la web.
  - Se crea desde un movimiento ("Repetir" en `/movimientos/[id]`: ese movimiento es la primera vez) o en Plan › Administrar (`/recurrentes`), donde se edita, pausa (al reanudar no trae lo vencido en la pausa) o elimina (borra lo que generó sin confirmar).
