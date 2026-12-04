/* Plancia v0.1.0 — pannello auto-configurante per Home Assistant.
 * Legge piani, aree, dispositivi ed entità da `hass` e costruisce le pagine da solo.
 * Una pagina compare solo se in casa c'è qualcosa che la usa. */

const PAGES = [
  { id: "home", label: "Home", icon: "mdi:home-variant" },
  { id: "light", label: "Luci", icon: "mdi:lightbulb-group", domains: ["light"] },
  { id: "climate", label: "Clima", icon: "mdi:thermostat", domains: ["climate"] },
  { id: "cover", label: "Tapparelle", icon: "mdi:window-shutter", domains: ["cover"] },
  { id: "plugs", label: "Prese", icon: "mdi:power-socket-eu", domains: ["switch", "fan"] },
  { id: "security", label: "Sicurezza", icon: "mdi:shield-home", domains: ["lock", "alarm_control_panel"] },
];

const CONTROL_DOMAINS = ["light", "climate", "cover", "switch", "fan", "lock", "alarm_control_panel"];
const DOMAIN_LABEL = {
  light: "Luci", climate: "Clima", cover: "Tapparelle", switch: "Prese",
  fan: "Ventilatori", lock: "Serrature", alarm_control_panel: "Allarme",
};
const OPENING_CLASSES = ["door", "window", "garage_door", "opening"];

const ROOM_ICONS = [
  [/cucina/i, "mdi:silverware-fork-knife"], [/camera|letto|notte/i, "mdi:bed"],
  [/bagno/i, "mdi:shower"], [/soggiorno|salotto|living/i, "mdi:sofa"],
  [/garage|box/i, "mdi:garage"], [/ingresso|entrata/i, "mdi:door"],
  [/studio|ufficio/i, "mdi:desk"], [/giardino|esterno/i, "mdi:flower"],
  [/terrazz|balcon|veranda/i, "mdi:balcony"], [/lavanderia/i, "mdi:washing-machine"],
  [/corridoio|disimpegno/i, "mdi:door-open"], [/cantina|taverna/i, "mdi:stairs-down"],
  [/cameretta|bimbi|bambin/i, "mdi:teddy-bear"],
];

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CSS = `
:host{display:block;height:100%;overflow:auto;
  --fg:#1d2433;--muted:#5f6b7d;--glass:rgba(255,255,255,.58);--glass2:rgba(255,255,255,.8);
  --border:rgba(255,255,255,.75);--shadow:0 8px 28px rgba(30,40,70,.12);
  --accent:#ff6a2b;--on:#ffb703;--bg:linear-gradient(135deg,#dfe9f7 0%,#f7e8dd 100%)}
:host([dark]){--fg:#eef1f7;--muted:#a3adbf;--glass:rgba(40,46,62,.62);--glass2:rgba(56,64,84,.85);
  --border:rgba(255,255,255,.1);--shadow:0 8px 28px rgba(0,0,0,.4);
  --bg:linear-gradient(135deg,#12161f 0%,#241a1f 100%)}
*{box-sizing:border-box}
.wrap{min-height:100%;padding:16px 16px 40px;background:var(--bg);color:var(--fg);
  font-family:var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif)}
.top{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.top h1{font-size:20px;margin:0;font-weight:600}
.nav{display:flex;gap:8px;overflow-x:auto;padding:2px 0 12px;scrollbar-width:none}
.nav::-webkit-scrollbar{display:none}
button{font:inherit;color:inherit;cursor:pointer;border:none;background:none;padding:0}
.pill{display:flex;align-items:center;gap:6px;white-space:nowrap;padding:9px 14px;border-radius:999px;
  background:var(--glass);border:1px solid var(--border);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);font-size:14px}
.pill.active{background:var(--accent);color:#fff;border-color:transparent}
.icon-btn{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;
  background:var(--glass);border:1px solid var(--border);backdrop-filter:blur(14px)}
.hello{margin:4px 0 18px}
.hello h2{margin:0;font-size:26px;font-weight:600}
.hello p{margin:4px 0 0;color:var(--muted);font-size:14px}
.section{margin:22px 0 10px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.section h3{margin:0;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px}
.glass{background:var(--glass);border:1px solid var(--border);border-radius:20px;box-shadow:var(--shadow);
  backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.room{padding:14px;text-align:left;display:flex;flex-direction:column;gap:6px;min-height:118px}
.room ha-icon{--mdc-icon-size:26px;color:var(--accent)}
.room .rname{font-weight:600;font-size:16px}
.room .rmeta{color:var(--muted);font-size:13px}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto}
.chip{display:flex;align-items:center;gap:3px;font-size:12px;padding:3px 8px;border-radius:999px;background:var(--glass2)}
.chip ha-icon{--mdc-icon-size:14px;color:var(--on)}
.tile{padding:12px;display:flex;flex-direction:column;gap:10px;--tint:var(--on)}
.tile.on{background:color-mix(in srgb,var(--tint) 30%,var(--glass))}
.tile.unav{opacity:.5}
.tile .main{display:flex;align-items:center;gap:10px;text-align:left;width:100%}
.tile .main ha-icon{--mdc-icon-size:28px;flex:none}
.tile.on .main ha-icon{color:var(--tint)}
.tile .txt{display:flex;flex-direction:column;min-width:0}
.tile .txt b{font-weight:600;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tile .txt small{color:var(--muted);font-size:12px}
.row{display:flex;align-items:center;justify-content:space-between;gap:6px}
.row .val{font-weight:600;font-size:16px}
.sbtn{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:var(--glass2)}
.sbtn:active{background:var(--accent);color:#fff}
input[type=range]{width:100%;accent-color:var(--accent);height:28px;margin:0}
.bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.bar .pill{font-size:13px;padding:7px 12px}
.hint{margin-top:22px;padding:14px;font-size:14px;color:var(--muted)}
.hint button{color:var(--accent);font-weight:600;margin-top:6px}
.empty{padding:40px 16px;text-align:center;color:var(--muted)}
`;


class PlanciaPanel extends HTMLElement {
  constructor() {
    super();
    this._page = "home";
    this._room = null;
    this._sig = "";
    this._dragging = false;
    this._pending = false;
    this._raf = 0;
    this._longFired = false;
    this._timer = 0;
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="wrap" id="root"></div>`;
    this._root = this.shadowRoot.getElementById("root");

    const sr = this.shadowRoot;
    sr.addEventListener("click", (e) => this._onClick(e));
    sr.addEventListener("pointerdown", (e) => this._onDown(e));
    sr.addEventListener("pointerup", () => this._cancelLong());
    sr.addEventListener("pointercancel", () => { this._cancelLong(); this._endDrag(); });
    sr.addEventListener("pointermove", (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) this._cancelLong(); });
    sr.addEventListener("change", (e) => this._onChange(e));
  }

  set hass(h) {
    this._hass = h;
    this.toggleAttribute("dark", !!(h.themes && h.themes.darkMode));
    this._schedule();
  }
  set narrow(v) { this._narrow = v; this._sig = ""; this._schedule(); }

  /* ---------- rendering ---------- */
  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = 0; this._render(); });
  }

  _render(force) {
    if (!this._hass) return;
    if (this._dragging && !force) { this._pending = true; return; }
    const m = this._model();
    if (m.sig === this._sig && !force) return;
    this._sig = m.sig;
    const top = this.scrollTop;
    this._root.innerHTML = this._html(m);
    this.scrollTop = top;
  }

  _endDrag() {
    this._dragging = false;
    if (this._pending) { this._pending = false; this._schedule(); }
  }

  /* ---------- modello: scopre la casa da solo ---------- */
  _model() {
    const h = this._hass;
    const areas = h.areas || {}, devices = h.devices || {}, regs = h.entities || {}, floors = h.floors || {};
    const rooms = {};
    for (const [id, a] of Object.entries(areas)) {
      rooms[id] = { id, name: a.name, icon: a.icon, floor: a.floor_id || null, items: [], temp: null, hum: null, open: 0 };
    }
    const unassigned = [], all = [];
    const sig = [this._page, this._room, this._narrow ? "n" : "w", h.themes && h.themes.darkMode ? "d" : "l", Object.keys(areas).length];

    for (const [eid, st] of Object.entries(h.states)) {
      const dom = eid.split(".")[0];
      const reg = regs[eid];
      if (reg && (reg.hidden || reg.entity_category)) continue;
      const areaId = reg ? (reg.area_id || (reg.device_id && devices[reg.device_id] && devices[reg.device_id].area_id)) || null : null;
      const room = areaId ? rooms[areaId] : null;
      const a = st.attributes;

      if (CONTROL_DOMAINS.includes(dom)) {
        const item = { id: eid, dom, st, name: this._name(st, room) };
        all.push(item);
        (room ? room.items : unassigned).push(item);
        sig.push(eid, st.state, a.brightness, a.temperature, a.current_position, a.current_temperature, a.hvac_action, a.rgb_color);
      } else if (room && dom === "sensor") {
        const v = parseFloat(st.state);
        if (isNaN(v)) continue;
        if (a.device_class === "temperature" && !room.temp) { room.temp = { v, unit: a.unit_of_measurement || "°C" }; sig.push(eid, st.state); }
        if (a.device_class === "humidity" && !room.hum) { room.hum = { v }; sig.push(eid, st.state); }
      } else if (room && dom === "binary_sensor" && OPENING_CLASSES.includes(a.device_class)) {
        sig.push(eid, st.state);
        if (st.state === "on") room.open++;
      }
    }
    for (const r of Object.values(rooms)) {
      if (!r.temp) {
        const c = r.items.find((i) => i.dom === "climate" && typeof i.st.attributes.current_temperature === "number");
        if (c) r.temp = { v: c.st.attributes.current_temperature, unit: h.config.unit_system.temperature || "°C" };
      }
    }
    sig.push(unassigned.length);

    const ordered = Object.values(rooms)
      .filter((r) => r.items.length || r.temp || r.hum || r.open)
      .sort((x, y) => this._level(floors, x) - this._level(floors, y) || x.name.localeCompare(y.name, "it"));
    return { rooms, ordered, floors, unassigned, all, sig: sig.join("|") };
  }

  _level(floors, r) {
    const f = r.floor && floors[r.floor];
    return f && typeof f.level === "number" ? f.level : 9999;
  }

  _name(st, room) {
    let n = st.attributes.friendly_name || st.entity_id;
    if (room && n.toLowerCase().startsWith(room.name.toLowerCase() + " ") && n.length > room.name.length + 1) {
      n = n.slice(room.name.length + 1);
      n = n.charAt(0).toUpperCase() + n.slice(1);
    }
    return n;
  }

  _fmt(st) {
    const h = this._hass;
    try { if (h.formatEntityState) return h.formatEntityState(st); } catch (e) { /* ripiega */ }
    return st.state;
  }

  _roomIcon(r) {
    if (r.icon) return r.icon;
    for (const [re, ic] of ROOM_ICONS) if (re.test(r.name)) return ic;
    return "mdi:door-closed";
  }

  /* ---------- viste ---------- */
  _html(m) {
    const pages = PAGES.filter((p) => p.id === "home" || m.all.some((i) => p.domains.includes(i.dom)));
    if (!pages.some((p) => p.id === this._page)) { this._page = "home"; this._room = null; }
    const nav = pages.map((p) =>
      `<button class="pill ${p.id === this._page && !this._room ? "active" : ""}" data-action="page" data-page="${p.id}">
         <ha-icon icon="${p.icon}"></ha-icon>${p.label}</button>`).join("");
    const burger = this._narrow
      ? `<button class="icon-btn" data-action="menu" aria-label="Menu"><ha-icon icon="mdi:menu"></ha-icon></button>` : "";

    let body;
    if (this._room && m.rooms[this._room]) body = this._roomView(m, m.rooms[this._room]);
    else if (this._page === "home") body = this._home(m);
    else body = this._domainPage(m, PAGES.find((p) => p.id === this._page));

    return `<div class="top">${burger}<h1>Plancia</h1></div><div class="nav">${nav}</div>${body}`;
  }

  _home(m) {
    const h = this._hass;
    const hr = new Date().getHours();
    const hello = hr < 6 ? "Buonanotte" : hr < 13 ? "Buongiorno" : hr < 18 ? "Buon pomeriggio" : "Buonasera";
    const first = h.user && h.user.name ? h.user.name.split(" ")[0] : "";
    const lights = m.all.filter((i) => i.dom === "light" && i.st.state === "on").length;
    const open = m.ordered.reduce((n, r) => n + r.open, 0);
    const parts = [];
    if (lights) parts.push(`${lights} ${lights === 1 ? "luce accesa" : "luci accese"}`);
    if (open) parts.push(`${open} ${open === 1 ? "apertura" : "aperture"}`);
    const summary = parts.length ? parts.join(" · ") : "Tutto tranquillo";

    let out = `<div class="hello"><h2>${hello}${first ? ", " + esc(first) : ""}</h2><p>${summary}</p></div>`;
    if (!m.ordered.length) {
      out += `<div class="empty glass">Non ho trovato stanze con dispositivi.<br>Assegna i dispositivi alle aree e le aree ai piani.</div>`;
    }
    const groups = new Map();
    for (const r of m.ordered) {
      const key = r.floor && m.floors[r.floor] ? r.floor : "_none";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    for (const [key, list] of groups) {
      const title = key === "_none" ? (groups.size > 1 ? "Altre stanze" : "Stanze") : m.floors[key].name;
      out += `<div class="section"><h3>${esc(title)}</h3></div><div class="grid">${list.map((r) => this._roomCard(r)).join("")}</div>`;
    }
    if (m.unassigned.length) {
      out += `<div class="hint glass">${m.unassigned.length} dispositivi non hanno una stanza e compaiono solo nelle pagine per tipo.
        <br><button data-action="nav" data-path="/config/devices/dashboard">Assegna le aree →</button></div>`;
    }
    return out;
  }

  _roomCard(r) {
    const meta = [];
    if (r.temp) meta.push(`${r.temp.v.toFixed(1).replace(/\.0$/, "")}${esc(r.temp.unit)}`);
    if (r.hum) meta.push(`${Math.round(r.hum.v)}%`);
    const lightsOn = r.items.filter((i) => i.dom === "light" && i.st.state === "on").length;
    const chips = [];
    if (lightsOn) chips.push(`<span class="chip"><ha-icon icon="mdi:lightbulb-on"></ha-icon>${lightsOn}</span>`);
    if (r.open) chips.push(`<span class="chip"><ha-icon icon="mdi:window-open-variant"></ha-icon>${r.open}</span>`);
    const clim = r.items.find((i) => i.dom === "climate" && i.st.state !== "off" && i.st.state !== "unavailable");
    if (clim) chips.push(`<span class="chip"><ha-icon icon="mdi:thermostat"></ha-icon>${esc(this._fmt(clim.st))}</span>`);
    return `<button class="room glass" data-action="room" data-room="${esc(r.id)}">
      <ha-icon icon="${esc(this._roomIcon(r))}"></ha-icon>
      <div class="rname">${esc(r.name)}</div>
      <div class="rmeta">${meta.join(" · ") || "&nbsp;"}</div>
      <div class="chips">${chips.join("")}</div></button>`;
  }

  _roomView(m, r) {
    let out = `<div class="bar"><button class="pill" data-action="back"><ha-icon icon="mdi:arrow-left"></ha-icon>Indietro</button></div>
      <div class="hello"><h2>${esc(r.name)}</h2><p>${[r.temp ? r.temp.v.toFixed(1) + r.temp.unit : "", r.hum ? Math.round(r.hum.v) + "%" : ""].filter(Boolean).join(" · ")}</p></div>`;
    for (const dom of CONTROL_DOMAINS) {
      const items = r.items.filter((i) => i.dom === dom);
      if (!items.length) continue;
      out += `<div class="section"><h3>${DOMAIN_LABEL[dom]}</h3></div><div class="grid">${items.map((i) => this._tile(i)).join("")}</div>`;
    }
    return out;
  }

  _domainPage(m, page) {
    const doms = page.domains;
    let out = "";
    const bar = [];
    if (doms.includes("light")) {
      bar.push(`<button class="pill" data-action="alloff" data-dom="light"><ha-icon icon="mdi:lightbulb-off-outline"></ha-icon>Spegni tutte</button>`);
    }
    if (doms.includes("cover")) {
      bar.push(`<button class="pill" data-action="allcover" data-svc="open_cover"><ha-icon icon="mdi:arrow-up"></ha-icon>Apri tutte</button>`,
        `<button class="pill" data-action="allcover" data-svc="close_cover"><ha-icon icon="mdi:arrow-down"></ha-icon>Chiudi tutte</button>`);
    }
    if (bar.length) out += `<div class="bar">${bar.join("")}</div>`;

    for (const r of m.ordered) {
      const items = r.items.filter((i) => doms.includes(i.dom));
      if (!items.length) continue;
      out += `<div class="section"><h3>${esc(r.name)}</h3></div><div class="grid">${items.map((i) => this._tile(i)).join("")}</div>`;
    }
    const free = m.unassigned.filter((i) => doms.includes(i.dom));
    if (free.length) {
      out += `<div class="section"><h3>Senza stanza</h3></div><div class="grid">${free.map((i) => this._tile(i)).join("")}</div>`;
    }
    return out || `<div class="empty glass">Niente da mostrare.</div>`;
  }

  /* ---------- tessere ---------- */
  _tile(it) {
    const { id, dom, st, name } = it;
    const a = st.attributes;
    const unav = st.state === "unavailable";
    const stateTxt = this._fmt(st);
    const dis = unav ? "disabled" : "";
    let on = st.state === "on" || st.state === "unlocked" || st.state === "open" || st.state === "opening";
    let icon = a.icon, tint = "", main = "toggle", extra = "";

    if (dom === "light") {
      icon = icon || (on ? "mdi:lightbulb-on" : "mdi:lightbulb-outline");
      if (on && Array.isArray(a.rgb_color)) tint = `--tint:rgb(${a.rgb_color.join(",")});`;
      const modes = a.supported_color_modes || [];
      if (modes.some((x) => x !== "onoff" && x !== "unknown") && on) {
        const pct = Math.round(((a.brightness || 0) / 255) * 100);
        extra = `<input type="range" min="1" max="100" value="${pct}" data-action="bright" data-eid="${esc(id)}" ${dis}>`;
      }
    } else if (dom === "switch") {
      icon = icon || "mdi:power-socket-eu";
    } else if (dom === "fan") {
      icon = icon || (on ? "mdi:fan" : "mdi:fan-off");
    } else if (dom === "lock") {
      icon = icon || (on ? "mdi:lock-open-variant" : "mdi:lock");
    } else if (dom === "alarm_control_panel") {
      icon = icon || "mdi:shield-home";
      on = st.state.startsWith("armed") || st.state === "triggered";
      main = "info";
    } else if (dom === "cover") {
      icon = icon || (st.state === "closed" ? "mdi:window-shutter" : "mdi:window-shutter-open");
      main = "info";
      extra = `<div class="row">
        <button class="sbtn" data-action="cover" data-svc="open_cover" data-eid="${esc(id)}" ${dis}><ha-icon icon="mdi:arrow-up"></ha-icon></button>
        <button class="sbtn" data-action="cover" data-svc="stop_cover" data-eid="${esc(id)}" ${dis}><ha-icon icon="mdi:stop"></ha-icon></button>
        <button class="sbtn" data-action="cover" data-svc="close_cover" data-eid="${esc(id)}" ${dis}><ha-icon icon="mdi:arrow-down"></ha-icon></button></div>`;
    } else if (dom === "climate") {
      icon = icon || "mdi:thermostat";
      on = st.state !== "off" && !unav;
      main = "info";
      const tgt = typeof a.temperature === "number" ? a.temperature : null;
      extra = `<div class="row">
        <button class="sbtn" data-action="tdown" data-eid="${esc(id)}" ${dis || tgt === null ? "disabled" : ""}><ha-icon icon="mdi:minus"></ha-icon></button>
        <span class="val">${tgt === null ? "—" : tgt.toString().replace(".", ",") + "°"}</span>
        <button class="sbtn" data-action="tup" data-eid="${esc(id)}" ${dis || tgt === null ? "disabled" : ""}><ha-icon icon="mdi:plus"></ha-icon></button>
        <button class="sbtn" data-action="power" data-eid="${esc(id)}" ${dis}><ha-icon icon="mdi:power"></ha-icon></button></div>`;
    }

    let sub = stateTxt;
    if (dom === "light" && on && typeof a.brightness === "number") sub = `${stateTxt} · ${Math.round((a.brightness / 255) * 100)}%`;
    if (dom === "cover" && typeof a.current_position === "number") sub = `${stateTxt} · ${a.current_position}%`;
    if (dom === "climate" && typeof a.current_temperature === "number") sub = `${a.current_temperature.toString().replace(".", ",")}° · ${stateTxt}`;

    return `<div class="tile glass ${on ? "on" : ""} ${unav ? "unav" : ""}" data-eid="${esc(id)}" style="${tint}">
      <button class="main" data-action="${main}" data-eid="${esc(id)}" ${main === "toggle" ? dis : ""}>
        <ha-icon icon="${esc(icon)}"></ha-icon>
        <span class="txt"><b>${esc(name)}</b><small>${esc(sub)}</small></span></button>${extra}</div>`;
  }

  /* ---------- interazione ---------- */
  _fire(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  _moreInfo(entityId) { this._fire("hass-more-info", { entityId }); }

  _onDown(e) {
    this._longFired = false;
    const input = e.target.closest("input[type=range]");
    if (input) { this._dragging = true; return; }
    if (e.target.closest("button.sbtn")) return;
    const tile = e.target.closest(".tile[data-eid]");
    if (!tile) return;
    clearTimeout(this._timer);
    this._timer = setTimeout(() => { this._longFired = true; this._moreInfo(tile.dataset.eid); }, 550);
  }

  _cancelLong() { clearTimeout(this._timer); }

  _onChange(e) {
    const el = e.target.closest("[data-action=bright]");
    if (!el) return;
    this._hass.callService("light", "turn_on", { entity_id: el.dataset.eid, brightness_pct: Number(el.value) });
    this._endDrag();
  }

  _onClick(e) {
    const el = e.target.closest("[data-action]");
    if (!el || el.tagName === "INPUT") return;
    if (this._longFired) { this._longFired = false; return; }
    const h = this._hass, d = el.dataset, eid = d.eid, st = eid ? h.states[eid] : null;

    switch (d.action) {
      case "page": this._page = d.page; this._room = null; this._render(true); break;
      case "room": this._room = d.room; this._render(true); break;
      case "back": this._room = null; this._render(true); break;
      case "menu": this._fire("hass-toggle-menu"); break;
      case "nav":
        history.pushState(null, "", d.path);
        window.dispatchEvent(new CustomEvent("location-changed"));
        break;
      case "info": this._moreInfo(eid); break;
      case "toggle": {
        const dom = eid.split(".")[0];
        if (dom === "lock") {
          if (st.state === "locked") {
            if (confirm("Aprire la serratura?")) h.callService("lock", "unlock", { entity_id: eid });
          } else h.callService("lock", "lock", { entity_id: eid });
        } else h.callService(dom, "toggle", { entity_id: eid });
        break;
      }
      case "cover": h.callService("cover", d.svc, { entity_id: eid }); break;
      case "power": h.callService("climate", st.state === "off" ? "turn_on" : "turn_off", { entity_id: eid }); break;
      case "tup":
      case "tdown": {
        const a = st.attributes;
        if (typeof a.temperature !== "number") break;
        const unit = h.config.unit_system.temperature;
        const step = a.target_temp_step || (unit === "°C" ? 0.5 : 1);
        let t = a.temperature + (d.action === "tup" ? step : -step);
        if (typeof a.min_temp === "number") t = Math.max(a.min_temp, t);
        if (typeof a.max_temp === "number") t = Math.min(a.max_temp, t);
        h.callService("climate", "set_temperature", { entity_id: eid, temperature: Math.round(t * 10) / 10 });
        break;
      }
      case "alloff": {
        const ids = Object.keys(h.states).filter((k) => k.startsWith("light.") && h.states[k].state === "on");
        if (ids.length) h.callService("light", "turn_off", { entity_id: ids });
        break;
      }
      case "allcover": {
        const ids = Object.keys(h.states).filter((k) => k.startsWith("cover.") && h.states[k].state !== "unavailable");
        if (ids.length) h.callService("cover", d.svc, { entity_id: ids });
        break;
      }
    }
  }
}

if (!customElements.get("plancia-panel")) customElements.define("plancia-panel", PlanciaPanel);
