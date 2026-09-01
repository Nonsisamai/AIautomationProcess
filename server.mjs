#!/usr/bin/env node
/**
 * Vakuumprotokoll — server pre domácu sieť.
 *
 * Servíruje appku do celej domácej siete (aj na mobil) a zapisuje protokol
 * priamo na sieťový disk. Žiadne závislosti — stačí Node.js 18+.
 *
 *   node server.mjs
 *
 * Nastavenie cez premenné prostredia (alebo cez súbor server.config.json):
 *   PROTOKOL_DIR    kam sa zapisuje  (napr. "\\\\NAS\\Protokoly"  alebo "/volume1/protokoly")
 *   PROTOKOL_XLSX   názov súboru     (predvolene 50514_HV_Module_Coil_1_Vakuumprotokoll.xlsx)
 *   PROTOKOL_TOKEN  heslo na zápis   (odporúčané; bez neho môže zapisovať ktokoľvek v sieti)
 *   PROTOKOL_PORT   port             (predvolene 8080)
 *   PROTOKOL_HOST   adresa           (predvolene 0.0.0.0 = celá domáca sieť)
 */

import http from "node:http";
import fs   from "node:fs";
import fsp  from "node:fs/promises";
import path from "node:path";
import os   from "node:os";
import crypto from "node:crypto";

const ROOT = path.dirname(new URL(import.meta.url).pathname);

/* ---------- konfigurácia ---------- */

let fileCfg = {};
try { fileCfg = JSON.parse(fs.readFileSync(path.join(ROOT, "server.config.json"), "utf8")); }
catch { /* nepovinné */ }

const CFG = {
  dir:   process.env.PROTOKOL_DIR   || fileCfg.dir   || path.join(ROOT, "data-live"),
  xlsx:  process.env.PROTOKOL_XLSX  || fileCfg.xlsx  || "50514_HV_Module_Coil_1_Vakuumprotokoll.xlsx",
  token: process.env.PROTOKOL_TOKEN || fileCfg.token || "",
  port:  +(process.env.PROTOKOL_PORT || fileCfg.port || 8080),
  host:  process.env.PROTOKOL_HOST  || fileCfg.host  || "0.0.0.0",
};

const JSON_PATH = () => path.join(CFG.dir, "protokol.json");
const XLSX_PATH = () => path.join(CFG.dir, CFG.xlsx);
const HIST_DIR  = () => path.join(CFG.dir, "historia");

const MAX_BODY = 24 * 1024 * 1024;          // 24 MB strop na jeden zápis

/* ---------- stav ---------- */

let rev = 0;                                 // rastie s každým zápisom
let lastWrite = null;

/* ---------- pomocné ---------- */

/** Zápis cez dočasný súbor + premenovanie: pri výpadku neostane polovičný súbor. */
async function atomicWrite(target, data){
  const tmp = target + ".tmp-" + crypto.randomBytes(4).toString("hex");
  await fsp.writeFile(tmp, data);
  await fsp.rename(tmp, target);
}

/** Raz za hodinu odloží snímku protokolu do podpriečinka historia/. */
async function snapshot(json){
  try{
    await fsp.mkdir(HIST_DIR(), { recursive:true });
    const files = (await fsp.readdir(HIST_DIR())).filter(f => f.endsWith(".json")).sort();
    const newest = files[files.length - 1];
    if (newest){
      const st = await fsp.stat(path.join(HIST_DIR(), newest));
      if (Date.now() - st.mtimeMs < 60 * 60 * 1000) return;
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    await atomicWrite(path.join(HIST_DIR(), `protokol-${stamp}.json`), json);
  }catch(e){ console.warn("  ! snímku sa nepodarilo uložiť:", e.message); }
}

function send(res, code, body, type = "application/json; charset=utf-8"){
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
  res.writeHead(code, {
    "content-type": type,
    "content-length": buf.length,
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    /* appka je celá lokálna — nič nesmie ísť von */
    "content-security-policy":
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'; frame-ancestors 'none'",
    "referrer-policy": "no-referrer",
  });
  res.end(buf);
}
const sendJson = (res, code, obj) => send(res, code, JSON.stringify(obj));

function readBody(req){
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", c => {
      size += c.length;
      if (size > MAX_BODY){ reject(new Error("telo požiadavky je príliš veľké")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

/** Porovnanie tokenu v konštantnom čase. */
function tokenOk(req){
  if (!CFG.token) return true;
  const got = String(req.headers["x-protokol-token"] || "");
  const a = Buffer.from(got), b = Buffer.from(CFG.token);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const MIME = { ".html":"text/html; charset=utf-8", ".json":"application/json; charset=utf-8",
               ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8",
               ".png":"image/png", ".svg":"image/svg+xml", ".ico":"image/x-icon" };

/* ---------- server ---------- */

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost");
  const p = decodeURIComponent(u.pathname);

  try{
    /* --- stav: appka sa ním pýta, či vôbec beží server --- */
    if (p === "/api/status" && req.method === "GET"){
      return sendJson(res, 200, {
        ok: true, rev, lastWrite,
        xlsx: CFG.xlsx, dir: CFG.dir, path: XLSX_PATH(),
        needsToken: !!CFG.token,
        tokenOk: tokenOk(req),
      });
    }

    /* --- načítanie spoločného protokolu --- */
    if (p === "/api/data" && req.method === "GET"){
      if (!tokenOk(req)) return sendJson(res, 401, { error:"zlé heslo" });
      try{
        const raw = await fsp.readFile(JSON_PATH(), "utf8");
        return sendJson(res, 200, { rev, state: JSON.parse(raw) });
      }catch{
        return sendJson(res, 200, { rev, state: null });   // ešte nič nezapísané
      }
    }

    /* --- zápis: protokol.json + .xlsx na sieťový disk --- */
    if (p === "/api/data" && req.method === "PUT"){
      if (!tokenOk(req)) return sendJson(res, 401, { error:"zlé heslo" });

      let body;
      try { body = JSON.parse((await readBody(req)).toString("utf8")); }
      catch(e){ return sendJson(res, 400, { error:"neplatné dáta: " + e.message }); }

      if (!body || typeof body.state !== "object" || body.state === null || !Array.isArray(body.state.rows))
        return sendJson(res, 400, { error:"chýba protokol" });

      /* medzitým zapísalo iné zariadenie */
      if (!body.force && typeof body.rev === "number" && body.rev !== rev)
        return sendJson(res, 409, { error:"konflikt", rev });

      await fsp.mkdir(CFG.dir, { recursive:true });

      const json = JSON.stringify(body.state, null, 2);
      await atomicWrite(JSON_PATH(), json);

      if (typeof body.xlsx === "string" && body.xlsx.length){
        const buf = Buffer.from(body.xlsx, "base64");
        if (buf.length > MAX_BODY) return sendJson(res, 400, { error:"xlsx je príliš veľký" });
        await atomicWrite(XLSX_PATH(), buf);
      }

      await snapshot(json);

      rev += 1;
      lastWrite = new Date().toISOString();
      console.log(`  → zapísané (rev ${rev}, ${body.state.rows.length} meraní) ${XLSX_PATH()}`);
      return sendJson(res, 200, { ok:true, rev, lastWrite });
    }

    /* --- statické súbory appky --- */
    if (req.method === "GET" || req.method === "HEAD"){
      const rel  = p === "/" ? "index.html" : p.replace(/^\/+/, "");
      const full = path.resolve(ROOT, rel);
      if (!full.startsWith(ROOT + path.sep) && full !== path.join(ROOT, "index.html"))
        return send(res, 403, "Zakázané", "text/plain; charset=utf-8");
      try{
        const data = await fsp.readFile(full);
        return send(res, 200, data, MIME[path.extname(full).toLowerCase()] || "application/octet-stream");
      }catch{
        return send(res, 404, "Nenájdené", "text/plain; charset=utf-8");
      }
    }

    send(res, 405, "Nepodporovaná metóda", "text/plain; charset=utf-8");
  }catch(e){
    console.error("chyba:", e);
    sendJson(res, 500, { error: e.message });
  }
});

/* ---------- štart ---------- */

function lanAddresses(){
  const out = [];
  for (const list of Object.values(os.networkInterfaces()))
    for (const ni of list || [])
      if (ni.family === "IPv4" && !ni.internal) out.push(ni.address);
  return out;
}

server.listen(CFG.port, CFG.host, () => {
  console.log("\n  Vakuumprotokoll — server pre domácu sieť\n");
  console.log("  Zapisuje do : " + XLSX_PATH());
  console.log("  Heslo       : " + (CFG.token ? "áno (zapnuté)" : "NIE — ktokoľvek v sieti môže zapisovať"));
  console.log("\n  Otvor v prehliadači (aj na mobile na tej istej WiFi):");
  console.log("    http://localhost:" + CFG.port);
  for (const ip of lanAddresses()) console.log("    http://" + ip + ":" + CFG.port);
  console.log("\n  Ukončenie: Ctrl+C\n");
});
