-- MyCharts alerte pe server: baza D1. Rulează: npx wrangler@3 d1 execute mycharts-alerts --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS users (uid TEXT PRIMARY KEY, notify TEXT NOT NULL DEFAULT '{}', tt INTEGER NOT NULL DEFAULT 0, ct INTEGER NOT NULL DEFAULT 0);
-- id = id-ul alertei din pagină, ca JSON (număr sau text); cfg = setările alertei (JSON); act = pornită; lf = ultima declanșare (ms); fb = bara de 1m la care s-a declanșat
CREATE TABLE IF NOT EXISTS alerts (uid TEXT NOT NULL, id TEXT NOT NULL, sym TEXT NOT NULL, cfg TEXT NOT NULL, act INTEGER NOT NULL, ct INTEGER NOT NULL, lf INTEGER, fb INTEGER, PRIMARY KEY (uid, id));
CREATE INDEX IF NOT EXISTS alerts_act ON alerts (act);
-- pe simbol: bursa care a răspuns ultima dată, ultima bară de 1m verificată (lb), când a fost verificat (chk)
CREATE TABLE IF NOT EXISTS syms (sym TEXT PRIMARY KEY, ex TEXT, lb INTEGER, chk INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS log (rid INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, t INTEGER NOT NULL, id TEXT, s TEXT, m TEXT, n TEXT);
CREATE INDEX IF NOT EXISTS log_uid ON log (uid, t);
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS draws (uid TEXT PRIMARY KEY, t INTEGER NOT NULL, data TEXT NOT NULL);
