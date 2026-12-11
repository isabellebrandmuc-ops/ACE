-- Ace Lerncoach – Datenbankschema (PostgreSQL)
create extension if not exists pgcrypto;

create table if not exists familien (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  pw_hash text not null,
  einwilligung_am timestamptz not null default now(),
  erstellt_am timestamptz not null default now()
);

create table if not exists kinder (
  id uuid primary key default gen_random_uuid(),
  familie_id uuid not null references familien(id) on delete cascade,
  name text not null,
  profil jsonb not null default '{}'::jsonb,
  login_code text unique not null,
  pin_hash text,
  fehlversuche int not null default 0,
  gesperrt_bis timestamptz,
  erstellt_am timestamptz not null default now()
);

create table if not exists lerntage (
  kind_id uuid not null references kinder(id) on delete cascade,
  tag text not null,
  auswertung jsonb,
  erledigt jsonb not null default '{}'::jsonb,
  chat jsonb not null default '[]'::jsonb,
  abschluss jsonb,
  aktualisiert_am timestamptz not null default now(),
  primary key (kind_id, tag)
);

create table if not exists vokabeln (
  id uuid primary key default gen_random_uuid(),
  kind_id uuid not null references kinder(id) on delete cascade,
  fach text not null default '',
  wort text not null,
  bedeutung text not null,
  kasten int not null default 0,
  faellig text not null,
  erstellt_am timestamptz not null default now()
);
create index if not exists vokabeln_kind on vokabeln(kind_id, faellig);

-- Version 2: Passwort zurücksetzen und Kostenbremse
alter table familien add column if not exists reset_hash text;
alter table familien add column if not exists reset_bis timestamptz;

create table if not exists ki_nutzung (
  familie_id uuid not null references familien(id) on delete cascade,
  tag text not null,
  chat int not null default 0,
  fotos int not null default 0,
  abschluss int not null default 0,
  primary key (familie_id, tag)
);

-- Version 3: Merkhilfen und Wochenberichte
alter table vokabeln add column if not exists merkhilfe text;
alter table familien add column if not exists wochenbericht_mail boolean not null default true;

create table if not exists wochenberichte (
  kind_id uuid not null references kinder(id) on delete cascade,
  woche text not null,
  inhalt jsonb not null,
  erstellt_am timestamptz not null default now(),
  gemailt_am timestamptz,
  primary key (kind_id, woche)
);

-- Version 4: Lernmaterial im Chat
alter table lerntage add column if not exists material jsonb not null default '[]'::jsonb;

-- Version 5: interne Einstellungen (automatisch erzeugte Schlüssel)
create table if not exists app_einstellungen (
  schluessel text primary key,
  wert text not null
);

-- Version 6: tägliches Eltern-Update
alter table familien add column if not exists tagesupdate_mail boolean not null default true;

-- Version 7: Tagesplan
alter table lerntage add column if not exists aufgaben jsonb not null default '{}'::jsonb;
alter table vokabeln add column if not exists zuletzt_geuebt text;

-- Version 8: Verantwortung, Fokus, Schulbücher
alter table lerntage add column if not exists reflexion jsonb;
alter table lerntage add column if not exists fokusrunden int not null default 0;

create table if not exists wochenziele (
  kind_id uuid not null references kinder(id) on delete cascade,
  woche text not null,
  ziel text not null,
  bilanz jsonb,
  erstellt_am timestamptz not null default now(),
  primary key (kind_id, woche)
);

create table if not exists buecher (
  id uuid primary key default gen_random_uuid(),
  kind_id uuid not null references kinder(id) on delete cascade,
  fach text not null default '',
  titel text not null default '',
  kapitel jsonb not null default '[]'::jsonb,
  aktuell text not null default '',
  aktualisiert_am timestamptz not null default now()
);
create index if not exists buecher_kind on buecher(kind_id);

-- v9: eigenes Limit für Eltern-Scans (Zeugnisse, Inhaltsverzeichnisse)
alter table ki_nutzung add column if not exists scans int not null default 0;

-- v10: große PDFs in Teilen hochladen (werden nach dem Auslesen gelöscht)
create table if not exists uploads (
  id uuid not null,
  familie_id uuid not null references familien(id) on delete cascade,
  nr int not null,
  daten text not null,
  erstellt_am timestamptz not null default now(),
  primary key (id, nr)
);

-- v11: Unterlagen pro Fach (ausgelesener Text, keine Originaldateien)
create table if not exists dokumente (
  id uuid primary key default gen_random_uuid(),
  kind_id uuid not null references kinder(id) on delete cascade,
  fach text not null default '',
  art text not null default 'Sonstiges',
  titel text not null default '',
  zusammenfassung text not null default '',
  inhalt text not null default '',
  von text not null default 'eltern',
  erstellt_am timestamptz not null default now()
);
create index if not exists dokumente_kind on dokumente(kind_id, fach);

-- v12: konkrete Schritt-für-Schritt-Anleitung pro Tagesplan-Punkt
alter table lerntage add column if not exists anleitung jsonb;

-- v13: ganze PDFs (auch eingescannte) Seite für Seite auslesen
alter table dokumente add column if not exists seiten int not null default 0;
alter table dokumente add column if not exists status text not null default 'fertig';
alter table dokumente add column if not exists quelle uuid;
alter table dokumente add column if not exists gelesen int not null default 0;

-- v14: Noten, Familienpunkte, Belohnungen, weitere Elternteile, Hausaufgaben-Check
create table if not exists noten (
  id uuid primary key default gen_random_uuid(),
  kind_id uuid not null references kinder(id) on delete cascade,
  fach text not null,
  art text not null default 'Ex',
  note numeric(3,1) not null,
  datum date not null default current_date,
  thema text not null default '',
  von text not null default 'kind',
  erstellt_am timestamptz not null default now()
);
create index if not exists noten_kind on noten(kind_id, fach);
create table if not exists punkte (
  id uuid primary key default gen_random_uuid(),
  kind_id uuid not null references kinder(id) on delete cascade,
  tag date not null default current_date,
  grund text not null,
  punkte int not null,
  erstellt_am timestamptz not null default now(),
  unique (kind_id, tag, grund)
);
create table if not exists belohnungen (
  id uuid primary key default gen_random_uuid(),
  familie_id uuid not null references familien(id) on delete cascade,
  titel text not null,
  kosten int not null,
  aktiv boolean not null default true,
  erstellt_am timestamptz not null default now()
);
create table if not exists einloesungen (
  id uuid primary key default gen_random_uuid(),
  kind_id uuid not null references kinder(id) on delete cascade,
  belohnung_id uuid references belohnungen(id) on delete set null,
  titel text not null,
  kosten int not null,
  status text not null default 'offen',
  erstellt_am timestamptz not null default now()
);
create table if not exists eltern (
  id uuid primary key default gen_random_uuid(),
  familie_id uuid not null references familien(id) on delete cascade,
  email text unique not null,
  pw_hash text not null,
  erstellt_am timestamptz not null default now()
);
create table if not exists einladungen (
  token text primary key,
  familie_id uuid not null references familien(id) on delete cascade,
  gueltig_bis timestamptz not null
);
alter table lerntage add column if not exists hausaufgaben jsonb;
alter table kinder add column if not exists zielnoten jsonb not null default '{}'::jsonb;

-- v15: dauerhafter Chat pro Fach, Originaldateien
create table if not exists fach_chats (
  kind_id uuid not null references kinder(id) on delete cascade,
  fach text not null,
  nachrichten jsonb not null default '[]'::jsonb,
  aktualisiert_am timestamptz not null default now(),
  primary key (kind_id, fach)
);
create table if not exists dateien (
  id uuid primary key default gen_random_uuid(),
  kind_id uuid not null references kinder(id) on delete cascade,
  bezug text not null,
  name text not null default '',
  typ text not null,
  groesse int not null default 0,
  blob_url text,
  daten bytea,
  erstellt_am timestamptz not null default now()
);
create index if not exists dateien_bezug on dateien(kind_id, bezug);

-- v16: dauerhafte Hausaufgabenliste (Fach, Aufgabe, bis wann) über Tage hinweg
create table if not exists hausaufgaben (
  id uuid primary key default gen_random_uuid(),
  kind_id uuid not null references kinder(id) on delete cascade,
  fach text not null default '',
  aufgabe text not null,
  bis date,
  erledigt_am timestamptz,
  quelle text not null default 'kind',
  erstellt_am timestamptz not null default now()
);
create index if not exists hausaufgaben_kind on hausaufgaben(kind_id, erledigt_am);
-- einmalig: Einträge aus den Hausaufgaben-Checks der letzten 14 Tage übernehmen
insert into hausaufgaben (kind_id, fach, aufgabe, bis, erledigt_am, quelle, erstellt_am)
select l.kind_id, coalesce(x->>'fach', ''), x->>'aufgabe',
  case when (x->>'bis') ~ '^\d{4}-\d{2}-\d{2}$' then (x->>'bis')::date end,
  case when (x->>'erledigt')::boolean then now() end, 'check', now()
from lerntage l, jsonb_array_elements(coalesce(l.hausaufgaben->'liste', '[]'::jsonb)) x
where (x->>'hat')::boolean and coalesce(x->>'aufgabe', '') <> '' and l.tag >= to_char(current_date - 14, 'YYYY-MM-DD')
  and not exists (select 1 from app_einstellungen where schluessel = 'ha_v16');
insert into app_einstellungen (schluessel, wert) values ('ha_v16', 'ok') on conflict do nothing;
