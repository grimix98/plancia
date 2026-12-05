/* Plancia v0.3.0 — pannello auto-configurante per Home Assistant.
 * Legge piani, aree, dispositivi ed entità da `hass` e costruisce le pagine da solo.
 * Una pagina compare solo se in casa c'è qualcosa che la usa. */

const VERSION = "0.3.0";

const PAGES = [
  { id: "home", label: "Home", icon: "mdi:home-variant" },
  { id: "energy", label: "Energia", icon: "mdi:lightning-bolt", special: "energy" },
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
const DOMAIN_ICON = {
  light: "mdi:lightbulb-outline", switch: "mdi:power-socket-eu", climate: "mdi:thermostat", cover: "mdi:window-shutter",
  fan: "mdi:fan", lock: "mdi:lock", alarm_control_panel: "mdi:shield-home",
};
const ICON_CHOICES = {
  light: ["mdi:lightbulb", "mdi:ceiling-light", "mdi:floor-lamp", "mdi:lamp", "mdi:led-strip-variant", "mdi:wall-sconce", "mdi:string-lights", "mdi:desk-lamp"],
  switch: ["mdi:power-socket-eu", "mdi:power-plug", "mdi:television", "mdi:washing-machine", "mdi:coffee-maker", "mdi:fridge", "mdi:fan", "mdi:water-pump"],
  climate: ["mdi:thermostat", "mdi:air-conditioner", "mdi:radiator", "mdi:fire", "mdi:snowflake", "mdi:heat-pump"],
  cover: ["mdi:window-shutter", "mdi:blinds", "mdi:curtains", "mdi:garage", "mdi:gate", "mdi:window-closed-variant"],
  fan: ["mdi:fan", "mdi:ceiling-fan", "mdi:air-purifier", "mdi:hvac"],
  lock: ["mdi:lock", "mdi:door", "mdi:key", "mdi:gate", "mdi:garage"],
  alarm_control_panel: ["mdi:shield-home", "mdi:shield-lock", "mdi:alarm-light", "mdi:bell-ring"],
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

/* ---------- impostazioni ---------- */
const DEFAULTS = {
  theme: "auto", // auto | light | dark
  accent: "#ff6a3d",
  bg: { type: "preset", preset: "classic", color: "#1b2030", c1: "#1b2a49", c2: "#6a2c5a", angle: 160, url: "", blur: 0, veil: 15 },
  card: { alpha: 42, blur: 18, relief: 60 },
  hiddenRooms: [],
  hiddenPages: [],
  ent: { over: {}, hidden: [], added: [] },
  energy: {
    grid: { entity: "", invert: false },
    solar: { entity: "", invert: false },
    battery: { entity: "", invert: false },
    home: { entity: "", invert: false },
    soc: "",
  },
};

const PRESETS = {
  classic: {
    name: "Classico",
    dark: "radial-gradient(1100px 650px at 12% -10%,rgba(255,90,54,.30),transparent 60%),radial-gradient(900px 600px at 100% 5%,rgba(94,92,230,.32),transparent 55%),linear-gradient(160deg,#0f121b,#1c1420)",
    light: "radial-gradient(1100px 650px at 12% -10%,rgba(255,140,90,.40),transparent 60%),radial-gradient(900px 600px at 100% 5%,rgba(120,140,255,.32),transparent 55%),linear-gradient(160deg,#eef1f7,#f6ece6)",
  },
  ocean: {
    name: "Oceano",
    dark: "radial-gradient(900px 600px at 80% -10%,rgba(34,184,207,.35),transparent 60%),linear-gradient(170deg,#06141f,#0b2a3d)",
    light: "radial-gradient(900px 600px at 80% -10%,rgba(34,184,207,.45),transparent 60%),linear-gradient(170deg,#e4f4fb,#c9e6f2)",
  },
  sunset: {
    name: "Tramonto",
    dark: "radial-gradient(1000px 600px at 50% 110%,rgba(255,120,60,.45),transparent 60%),linear-gradient(180deg,#1a1033,#3a1a3f)",
    light: "radial-gradient(1000px 600px at 50% 110%,rgba(255,150,90,.55),transparent 60%),linear-gradient(180deg,#f7d9e6,#ffe9d6)",
  },
  forest: {
    name: "Foresta",
    dark: "radial-gradient(900px 600px at 10% 0%,rgba(47,209,139,.25),transparent 60%),linear-gradient(165deg,#07140e,#12261c)",
    light: "radial-gradient(900px 600px at 10% 0%,rgba(47,209,139,.35),transparent 60%),linear-gradient(165deg,#e6f3ea,#d3e8da)",
  },
  graphite: {
    name: "Grafite",
    dark: "linear-gradient(160deg,#14161a,#23262d)",
    light: "linear-gradient(160deg,#f2f3f5,#dfe2e7)",
  },
  aurora: {
    name: "Aurora (animato)",
    anim: true,
    dark: "linear-gradient(170deg,#070b18,#0c1330)",
    light: "linear-gradient(170deg,#e9eefc,#f3e9fa)",
  },
};

const ACCENTS = ["#ff6a3d", "#ff3b6b", "#a855f7", "#4f7cff", "#22b8cf", "#2fd18b", "#f5b301", "#9aa4b5"];

/* ---------- utilità ---------- */
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const getPath = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
function setPath(o, p, v) {
  const ks = p.split(".");
  let a = o;
  for (let i = 0; i < ks.length - 1; i++) a = a[ks[i]] = a[ks[i]] || {};
  a[ks[ks.length - 1]] = v;
}
function merge(base, over) {
  if (over === undefined || over === null) return base;
  if (typeof base !== "object" || base === null || Array.isArray(base)) return over;
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = k in base ? merge(base[k], over[k]) : over[k];
  return out;
}
const clone = (o) => JSON.parse(JSON.stringify(o));
const num = (v, d = 2) => Number(v).toLocaleString("it-IT", { maximumFractionDigits: d });
const fmtW = (w) => (Math.abs(w) >= 1000 ? `${num(w / 1000, 2)} kW` : `${Math.round(w)} W`);
const fmtKwh = (v) => `${num(v, v >= 100 ? 0 : 1)} kWh`;

/* ---------- stile ---------- */
const CSS = `
:host{position:relative;display:block;height:100%;overflow:auto;
  --accent:#ff6a3d;--card-a:.42;--blur:18px;--relief:.6;
  --fg:#1b2130;--muted:#586377;--card-rgb:255,255,255;--hl:255,255,255;--sh:40,50,90;
  --veil-rgb:255,255,255;--veil:.15;--chip:rgba(255,255,255,.55);
  --solar:#f5a300;--gridc:#3b94ff;--batc:#1fbf7f}
:host([dark]){--fg:#eef1f8;--muted:#a5aec0;--card-rgb:38,44,64;--hl:255,255,255;--sh:0,0,0;
  --veil-rgb:0,0,0;--chip:rgba(255,255,255,.12);--solar:#ffc233;--gridc:#5aa9ff;--batc:#3ddc97}
*{box-sizing:border-box}
.bgwrap{position:sticky;top:0;height:100vh;margin-bottom:-100vh;overflow:hidden;z-index:0;pointer-events:none}
.bg{position:absolute;inset:0;background-size:cover;background-position:center}
.bg.img{transform:scale(1.06)}
.veil{position:absolute;inset:0;background:rgba(var(--veil-rgb),var(--veil));pointer-events:none}
.bg.aurora::before,.bg.aurora::after{content:"";position:absolute;width:70vmax;height:70vmax;border-radius:50%;filter:blur(60px);opacity:.55}
.bg.aurora::before{left:-15vmax;top:-20vmax;background:radial-gradient(circle,#4f7cff,transparent 65%);animation:drift1 22s ease-in-out infinite alternate}
.bg.aurora::after{right:-20vmax;bottom:-25vmax;background:radial-gradient(circle,#a855f7,transparent 65%);animation:drift2 28s ease-in-out infinite alternate}
@keyframes drift1{to{transform:translate(25vmax,18vmax) scale(1.2)}}
@keyframes drift2{to{transform:translate(-22vmax,-16vmax) scale(1.15)}}
.wrap{position:relative;z-index:1;min-height:100vh;padding:16px 16px 48px;max-width:1280px;margin:0 auto;color:var(--fg);
  font-family:var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif)}
.foot{margin-top:34px;text-align:center;font-size:11px;color:var(--muted);opacity:.75}

/* vetro in rilievo */
.glass{
  background:linear-gradient(145deg,rgba(var(--card-rgb),calc(var(--card-a) + .16)),rgba(var(--card-rgb),calc(var(--card-a) - .08)));
  border:1px solid rgba(var(--hl),calc(.16 + var(--relief)*.34));
  border-radius:20px;
  -webkit-backdrop-filter:blur(var(--blur)) saturate(1.5);backdrop-filter:blur(var(--blur)) saturate(1.5);
  box-shadow:
    0 calc(6px + var(--relief)*14px) calc(14px + var(--relief)*30px) rgba(var(--sh),calc(.10 + var(--relief)*.18)),
    0 2px 4px rgba(var(--sh),.10),
    inset 0 1px 0 rgba(var(--hl),calc(.18 + var(--relief)*.5)),
    inset 0 -3px 8px rgba(var(--sh),calc(var(--relief)*.14));
  transition:transform .15s ease,box-shadow .15s ease,background .2s}
button.glass:hover,.tile.glass:hover{transform:translateY(-2px)}
button.glass:active,.tile.glass:active{transform:translateY(1px) scale(.99)}

.top{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.top h1{font-size:20px;margin:0;font-weight:600;flex:1}
.nav{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 14px;scrollbar-width:none}
.nav::-webkit-scrollbar{display:none}
button{font:inherit;color:inherit;cursor:pointer;border:none;background:none;padding:0}
button:disabled{cursor:default}
.pill{display:flex;align-items:center;gap:6px;white-space:nowrap;padding:9px 15px;border-radius:999px;font-size:14px}
.pill.active{background:var(--accent);color:#fff;border-color:transparent;
  box-shadow:0 6px 18px color-mix(in srgb,var(--accent) 55%,transparent),inset 0 1px 0 rgba(255,255,255,.45)}
.icon-btn{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;flex:none}
.hello{margin:4px 0 18px}
.hello h2{margin:0;font-size:27px;font-weight:600}
.hello p{margin:4px 0 0;color:var(--muted);font-size:14px}
.section{margin:24px 0 10px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.section h3{margin:0;font-size:13px;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px}
.room{padding:14px;text-align:left;display:flex;flex-direction:column;gap:6px;min-height:120px}
.room ha-icon{--mdc-icon-size:26px;color:var(--accent)}
.room .rname{font-weight:600;font-size:16px}
.room .rmeta{color:var(--muted);font-size:13px}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto}
.chip{display:flex;align-items:center;gap:3px;font-size:12px;padding:3px 9px;border-radius:999px;background:var(--chip);
  box-shadow:inset 0 1px 0 rgba(var(--hl),.35)}
.chip ha-icon{--mdc-icon-size:14px;color:var(--accent)}
.tile{padding:12px;display:flex;flex-direction:column;gap:10px;--tint:var(--accent)}
.tile.on{background:linear-gradient(145deg,color-mix(in srgb,var(--tint) 42%,rgba(var(--card-rgb),.5)),color-mix(in srgb,var(--tint) 18%,rgba(var(--card-rgb),.3)))}
.tile.unav{opacity:.5}
.tile .main{display:flex;align-items:center;gap:10px;text-align:left;width:100%}
.tile .main ha-icon{--mdc-icon-size:28px;flex:none}
.tile.on .main ha-icon{color:var(--tint)}
.tile .txt{display:flex;flex-direction:column;min-width:0}
.tile .txt b{font-weight:600;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tile .txt small{color:var(--muted);font-size:12px}
.row{display:flex;align-items:center;justify-content:space-between;gap:6px}
.row .val{font-weight:600;font-size:16px}
.sbtn{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--chip);
  box-shadow:inset 0 1px 0 rgba(var(--hl),.4),0 2px 5px rgba(var(--sh),.15)}
.sbtn:active{background:var(--accent);color:#fff}
input[type=range]{width:100%;accent-color:var(--accent);height:28px;margin:0}
.bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.bar .pill{font-size:13px;padding:8px 13px}
.hint{margin-top:22px;padding:14px;font-size:14px;color:var(--muted)}
.hint button{color:var(--accent);font-weight:600;margin-top:6px}
.empty{padding:40px 16px;text-align:center;color:var(--muted)}
.mini{display:flex;gap:18px;flex-wrap:wrap;align-items:center;padding:14px 16px;margin-bottom:6px;width:100%;text-align:left}
.mini .mi{display:flex;align-items:center;gap:8px}
.mini ha-icon{--mdc-icon-size:22px}
.mini b{font-size:16px}
.mini small{display:block;color:var(--muted);font-size:11px}

/* energia */
.ediagram{position:relative;width:100%;max-width:680px;margin:0 auto;aspect-ratio:600/420}
.ediagram svg{position:absolute;inset:0;width:100%;height:100%}
.eline{fill:none;stroke:rgba(var(--hl),.14);stroke-width:3;stroke-linecap:round}
:host(:not([dark])) .eline{stroke:rgba(var(--sh),.12)}
.flow{fill:none;stroke-linecap:round;stroke-dasharray:1 12;animation:dash var(--d,1.2s) linear infinite}
@keyframes dash{to{stroke-dashoffset:-13}}
.enode{position:absolute;width:19%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;text-align:center;padding:4px;overflow:hidden}
.enode ha-icon{--mdc-icon-size:clamp(18px,4.4vw,30px)}
.enode b{font-size:clamp(10px,2.5vw,15px);line-height:1.1}
.enode small{font-size:clamp(8px,1.8vw,11px);color:var(--muted);line-height:1.1}
.enode.solar ha-icon{color:var(--solar)}.enode.grid ha-icon{color:var(--gridc)}
.enode.battery ha-icon{color:var(--batc)}.enode.home ha-icon{color:var(--accent)}
.esum{text-align:center;color:var(--muted);font-size:14px;margin:10px auto 4px;max-width:640px}
.stat{padding:14px}
.stat small{display:block;color:var(--muted);font-size:12px;margin-bottom:4px}
.stat b{font-size:22px;font-weight:600}
.stat .sub{margin-top:2px;font-size:12px;color:var(--muted)}
.bat-bar{height:6px;border-radius:6px;background:rgba(var(--sh),.18);margin-top:8px;overflow:hidden}
.bat-bar i{display:block;height:100%;background:var(--batc);border-radius:6px}

/* impostazioni */
.sheet-wrap{position:fixed;inset:0;z-index:30;background:rgba(0,0,0,.38);display:flex;justify-content:flex-end}
.sheet-wrap[hidden]{display:none}
.sheet{width:min(460px,100%);height:100%;overflow:auto;padding:16px 16px 40px;color:var(--fg);
  background:rgba(var(--card-rgb),.88);-webkit-backdrop-filter:blur(26px);backdrop-filter:blur(26px);
  border-left:1px solid rgba(var(--hl),.25);box-shadow:-12px 0 40px rgba(0,0,0,.3)}
.sheet h2{margin:0;font-size:20px;flex:1}
.sheet h4{margin:20px 0 8px;font-size:12px;letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
.tabs{display:flex;gap:6px;margin:14px 0 4px;flex-wrap:wrap}
.tabs .pill{padding:7px 13px;font-size:13px}
.seg{display:flex;gap:6px;flex-wrap:wrap}
.seg .pill{padding:8px 14px;font-size:13px}
.swatches{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:10px}
.sw{height:64px;border-radius:14px;border:2px solid transparent;position:relative;overflow:hidden;
  box-shadow:0 4px 10px rgba(0,0,0,.2),inset 0 1px 0 rgba(255,255,255,.4)}
.sw span{position:absolute;left:6px;bottom:4px;font-size:11px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7)}
.sw.sel{border-color:var(--accent);outline:2px solid var(--accent)}
.dots{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.dot{width:32px;height:32px;border-radius:50%;border:2px solid rgba(255,255,255,.6);box-shadow:0 2px 6px rgba(0,0,0,.3)}
.dot.sel{outline:3px solid var(--fg);outline-offset:2px}
.field{display:flex;align-items:center;gap:10px;margin:10px 0}
.field label{flex:1;font-size:14px}
.field .v{width:42px;text-align:right;color:var(--muted);font-size:13px}
.field input[type=range]{flex:1.4}
.field input[type=text],.field select{flex:1.6;min-width:0;padding:9px 10px;border-radius:10px;font:inherit;font-size:13px;
  color:var(--fg);background:rgba(var(--hl),.14);border:1px solid rgba(var(--hl),.3)}
.field select option{color:#111}
.field input[type=color]{width:46px;height:34px;border:none;background:none;padding:0}
.check{display:flex;align-items:center;gap:10px;padding:9px 4px;font-size:14px}
.check input{width:20px;height:20px;accent-color:var(--accent)}
.note{font-size:12px;color:var(--muted);margin:6px 0}
.btn{padding:9px 14px;border-radius:12px;font-size:13px;display:inline-flex;align-items:center;gap:6px}
.erole{margin:12px 0;padding:12px;border-radius:16px;background:rgba(var(--hl),.08);border:1px solid rgba(var(--hl),.18)}
.erole h5{margin:0 0 6px;font-size:14px}

/* modifica entità */
.tile{position:relative}
.editing .tile .main,.editing .tile .row,.editing .tile input{pointer-events:none}
.eover{position:absolute;inset:0;border-radius:20px;z-index:2;border:2px dashed rgba(var(--hl),.55);background:transparent}
.exbtn{position:absolute;top:6px;right:6px;z-index:3;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;
  background:var(--accent);color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.35)}
.exbtn ha-icon{--mdc-icon-size:16px}
.ebanner{display:flex;align-items:center;gap:10px;padding:10px 14px;margin-bottom:12px;font-size:13px;color:var(--muted)}
.ebanner ha-icon{color:var(--accent);flex:none}

/* finestre di Plancia */
.dlg-wrap{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px}
.dlg-wrap[hidden]{display:none}
.dlg{width:min(420px,100%);max-height:92%;overflow:auto;padding:18px;color:var(--fg);background:rgba(var(--card-rgb),.94)}
.dlg h4{margin:16px 0 6px;font-size:12px;letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
.dlgtitle{display:flex;align-items:center;gap:12px}
.dlgtitle>ha-icon{--mdc-icon-size:34px;color:var(--accent);flex:none}
.dlgin{width:100%;flex:1;min-width:0;padding:10px 12px;border-radius:12px;font:inherit;font-size:14px;color:var(--fg);
  background:rgba(var(--hl),.14);border:1px solid rgba(var(--hl),.3)}
.dlgin option{color:#111}
.dlgerr{color:#ff6b6b;font-size:13px;min-height:18px;text-align:center;margin-top:6px}
.modes{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0 4px}
.modes .pill{justify-content:center;padding:14px 10px}
.pad{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px 0}
.pad button{height:58px;border-radius:18px;font-size:22px;font-weight:600;display:grid;place-items:center}
.pad button.okk{background:var(--accent);color:#fff}
.codeview{text-align:center;font-size:28px;letter-spacing:.3em;min-height:44px;margin:8px 0 2px}
.cand{display:flex;align-items:center;gap:10px;padding:9px 2px;border-bottom:1px solid rgba(var(--hl),.14)}
.cand .ct{flex:1;min-width:0}
.cand b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cand small{color:var(--muted);font-size:11px}
.iconrow{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 8px}
.iconrow button{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:var(--chip);
  box-shadow:inset 0 1px 0 rgba(var(--hl),.4)}

@media (prefers-reduced-motion:reduce){
  .flow,.bg.aurora::before,.bg.aurora::after{animation:none}
  .glass{transition:none}
}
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
    this._sheet = false;
    this._edit = false;
    this._dlg = null;
    this._tab = "look";
    this._s = clone(DEFAULTS);
    this._saveTimer = 0;
    this._synced = false;
    this._prefs = null;
    this._prefsReq = false;
    this._estats = null;
    this._estatsAt = 0;

    try {
      const raw = localStorage.getItem("plancia_settings");
      if (raw) this._s = merge(clone(DEFAULTS), JSON.parse(raw));
    } catch (e) { /* impostazioni di fabbrica */ }

    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML =
      `<style>${CSS}</style><div class="bgwrap"><div class="bg" id="bg"></div><div class="veil"></div></div>` +
      `<div class="wrap" id="root"></div>` +
      `<div class="sheet-wrap" id="sheetwrap" hidden><div class="sheet glass" id="sheet"></div></div>` +
      `<div class="dlg-wrap" id="dlgwrap" hidden><div class="dlg glass" id="dlg"></div></div>`;
    this._root = this.shadowRoot.getElementById("root");
    this._bgEl = this.shadowRoot.getElementById("bg");
    this._sheetWrap = this.shadowRoot.getElementById("sheetwrap");
    this._sheetEl = this.shadowRoot.getElementById("sheet");
    this._dlgWrap = this.shadowRoot.getElementById("dlgwrap");
    this._dlgEl = this.shadowRoot.getElementById("dlg");

    const sr = this.shadowRoot;
    sr.addEventListener("click", (e) => this._onClick(e));
    sr.addEventListener("pointerdown", (e) => this._onDown(e));
    sr.addEventListener("pointerup", () => this._cancelLong());
    sr.addEventListener("pointercancel", () => { this._cancelLong(); this._endDrag(); });
    sr.addEventListener("pointermove", (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) this._cancelLong(); });
    sr.addEventListener("change", (e) => this._onChange(e));
    sr.addEventListener("input", (e) => this._onInput(e));
    sr.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target && e.target.id === "codetext") this._alarmCall(this._dlg && this._dlg.pend, e.target.value);
      if (e.key === "Escape" && this._dlg) this._closeDlg();
    });
  }

  connectedCallback() {
    // Attributi e stili si impostano qui, non nel costruttore (i browser lo vietano).
    this._apply();
    this._schedule();
  }

  set hass(h) {
    const first = !this._hass;
    this._hass = h;
    if (first) this._syncSettings();
    this._apply();
    this._schedule();
    this._refreshDlg();
  }
  set narrow(v) { this._narrow = v; this._sig = ""; this._schedule(); }

  /* ---------- aspetto e impostazioni ---------- */
  _isDark() {
    const t = this._s.theme;
    if (t === "dark") return true;
    if (t === "light") return false;
    if (this._hass && this._hass.themes) return !!this._hass.themes.darkMode;
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  _apply() {
    const s = this._s, dark = this._isDark();
    this.toggleAttribute("dark", dark);
    const st = this.style;
    st.setProperty("--accent", s.accent);
    st.setProperty("--card-a", String(s.card.alpha / 100));
    st.setProperty("--blur", `${s.card.blur}px`);
    st.setProperty("--relief", String(s.card.relief / 100));
    st.setProperty("--veil", String(s.bg.veil / 100));

    const b = s.bg, el = this._bgEl;
    let css = "", img = false, anim = false;
    if (b.type === "preset") {
      const p = PRESETS[b.preset] || PRESETS.classic;
      css = dark ? p.dark : p.light;
      anim = !!p.anim;
    } else if (b.type === "color") {
      css = `linear-gradient(${b.color},${b.color})`;
    } else if (b.type === "gradient") {
      css = `linear-gradient(${Number(b.angle)}deg,${b.c1},${b.c2})`;
    } else if (b.type === "image" && b.url) {
      css = `url("${String(b.url).replace(/"/g, "%22")}")`; img = true;
    } else if (b.type === "upload") {
      let d = "";
      try { d = localStorage.getItem("plancia_bg_img") || ""; } catch (e) { /* niente */ }
      if (d) { css = `url("${d}")`; img = true; } else css = dark ? PRESETS.classic.dark : PRESETS.classic.light;
    } else css = dark ? PRESETS.classic.dark : PRESETS.classic.light;
    el.style.background = css;
    el.style.backgroundSize = "cover";
    el.style.backgroundPosition = "center";
    el.style.filter = img && b.blur ? `blur(${Number(b.blur)}px)` : "";
    el.classList.toggle("img", img);
    el.classList.toggle("aurora", anim);
  }

  async _syncSettings() {
    if (this._synced) return;
    this._synced = true;
    try {
      const r = await this._hass.callWS({ type: "frontend/get_user_data", key: "plancia" });
      if (r && r.value) {
        this._s = merge(clone(DEFAULTS), r.value);
        try { localStorage.setItem("plancia_settings", JSON.stringify(this._s)); } catch (e) { /* niente */ }
        this._apply();
        this._sig = "";
        this._schedule();
      }
    } catch (e) { /* si usa la copia locale */ }
  }

  _save() {
    try { localStorage.setItem("plancia_settings", JSON.stringify(this._s)); } catch (e) { /* niente */ }
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      if (!this._hass) return;
      this._hass.callWS({ type: "frontend/set_user_data", key: "plancia", value: this._s }).catch(() => {});
    }, 600);
  }

  _set(path, val, rerenderSheet) {
    setPath(this._s, path, val);
    this._apply();
    this._save();
    this._sig = "";
    this._schedule();
    if (rerenderSheet) this._renderSheet();
  }

  /* ---------- rendering ---------- */
  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = 0; this._render(); });
  }

  _render(force) {
    if (!this._hass) return;
    if (this._dragging && !force) { this._pending = true; return; }
    try {
      const m = this._model();
      if (m.sig === this._sig && !force) return;
      this._sig = m.sig;
      this._m = m;
      const top = this.scrollTop;
      this._root.innerHTML = this._html(m);
      this._root.classList.toggle("editing", !!this._edit);
      this.scrollTop = top;
      if (this._page === "energy") this._maybeLoadStats();
    } catch (err) {
      console.error("Plancia", err);
      this._root.innerHTML = `<div class="empty glass"><b>Plancia ${VERSION}: si è verificato un errore</b><br><br>${esc(err && err.message ? err.message : err)}<br><br><small>Mandami questo testo.</small></div>`;
    }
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
    const entCfg = this._s.ent, hiddenSet = new Set(entCfg.hidden), addedSet = new Set(entCfg.added);
    const sig = [this._page, this._room, this._narrow ? "n" : "w", this._isDark() ? "d" : "l", Object.keys(areas).length,
      this._s.hiddenRooms.join(","), this._s.hiddenPages.join(","), JSON.stringify(this._s.energy),
      this._edit ? "e" : "v", JSON.stringify(entCfg)];

    for (const [eid, st] of Object.entries(h.states)) {
      const dom = eid.split(".")[0];
      const reg = regs[eid];
      if (hiddenSet.has(eid)) continue;
      if (reg && (reg.hidden || reg.entity_category) && !addedSet.has(eid)) continue;
      let areaId = reg ? (reg.area_id || (reg.device_id && devices[reg.device_id] && devices[reg.device_id].area_id)) || null : null;
      const ov = entCfg.over[eid];
      if (ov && ov.room) areaId = ov.room === "none" ? null : ov.room;
      const room = areaId ? rooms[areaId] : null;
      const a = st.attributes;

      if (CONTROL_DOMAINS.includes(dom)) {
        const item = { id: eid, dom, st, name: (ov && ov.name) || this._name(st, room), icon: (ov && ov.icon) || "" };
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
        if (c) r.temp = { v: c.st.attributes.current_temperature, unit: (h.config && h.config.unit_system && h.config.unit_system.temperature) || "°C" };
      }
    }
    sig.push(unassigned.length);

    const hidden = new Set(this._s.hiddenRooms);
    const allRooms = Object.values(rooms)
      .filter((r) => r.items.length || r.temp || r.hum || r.open)
      .sort((x, y) => this._level(floors, x) - this._level(floors, y) || x.name.localeCompare(y.name, "it"));
    const ordered = allRooms.filter((r) => !hidden.has(r.id));

    if (!this._prefsReq) this._loadPrefs();
    const energy = this._energyData();
    if (energy) sig.push(energy.sigPart);

    return { rooms, ordered, allRooms, floors, unassigned, all, energy, sig: sig.join("|") };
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

  /* ---------- energia: scoperta e calcolo dei flussi ---------- */
  async _loadPrefs() {
    this._prefsReq = true;
    try {
      const p = await this._hass.callWS({ type: "energy/get_prefs" });
      const out = { rates: {}, stats: {} };
      const push = (k, v) => { if (v) (out.stats[k] = out.stats[k] || []).push(v); };
      for (const s of (p && p.energy_sources) || []) {
        if (s.type === "grid") {
          const r = s.stat_rate || (s.power && s.power[0] && s.power[0].stat_rate);
          if (r) out.rates.grid = r;
          (s.flow_from || []).forEach((f) => push("gridIn", f.stat_energy_from));
          (s.flow_to || []).forEach((f) => push("gridOut", f.stat_energy_to));
        } else if (s.type === "solar") {
          if (s.stat_rate) out.rates.solar = s.stat_rate;
          push("solar", s.stat_energy_from);
        } else if (s.type === "battery") {
          if (s.stat_rate) out.rates.battery = s.stat_rate;
          push("batOut", s.stat_energy_from);
          push("batIn", s.stat_energy_to);
        }
      }
      this._prefs = out;
    } catch (e) {
      this._prefs = { rates: {}, stats: {} };
    }
    this._sig = "";
    this._schedule();
  }

  _detectEnergy() {
    const h = this._hass, keys = Object.keys(h.states);
    if (this._det && this._detN === keys.length) return this._det;
    const re = {
      solar: /fotovolt|solar|\bpv\b|pv_|inverter|pannell|produzione/i,
      battery: /batter|accumul|storage|powerwall/i,
      home: /consumo.?(casa|totale)|home.?(consumption|power|load)|house.?(consumption|power|load)|\bload\b|carico|total.?power|potenza.?casa/i,
      grid: /rete|grid|contatore|meter|import|prelievo|immission|scambio/i,
    };
    const regs = h.entities || {};
    const det = {};
    for (const eid of keys) {
      if (!eid.startsWith("sensor.")) continue;
      const a = h.states[eid].attributes, reg = regs[eid];
      if (reg && reg.entity_category) continue;
      const name = `${a.friendly_name || ""} ${eid}`;
      if (a.device_class === "power") {
        for (const r of ["solar", "battery", "home", "grid"]) {
          if (!det[r] && re[r].test(name)) { det[r] = eid; break; }
        }
      } else if (a.device_class === "battery" && !det.soc && /(home|house|casa|solar|storage|accumul|powerwall|inverter|soc)/i.test(name)) {
        det.soc = eid;
      }
    }
    this._det = det;
    this._detN = keys.length;
    return det;
  }

  _powerSensors() {
    const h = this._hass, out = [];
    for (const [eid, st] of Object.entries(h.states)) {
      if (eid.startsWith("sensor.") && st.attributes.device_class === "power") out.push({ id: eid, name: st.attributes.friendly_name || eid });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name, "it"));
  }

  _batterySensors() {
    const h = this._hass, out = [];
    for (const [eid, st] of Object.entries(h.states)) {
      if (eid.startsWith("sensor.") && st.attributes.device_class === "battery") out.push({ id: eid, name: st.attributes.friendly_name || eid });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name, "it"));
  }

  _energyRoles() {
    const h = this._hass, es = this._s.energy, det = this._detectEnergy();
    const rates = (this._prefs && this._prefs.rates) || {};
    const roles = {};
    for (const r of ["grid", "solar", "battery", "home"]) {
      const c = es[r] || {};
      let id = c.entity;
      if (id === "none") id = null;
      else if (!id) id = rates[r] || det[r] || null;
      if (id && !h.states[id]) id = null;
      roles[r] = { id, invert: !!c.invert };
    }
    let soc = es.soc;
    if (soc === "none") soc = null; else if (!soc) soc = det.soc || null;
    if (soc && !h.states[soc]) soc = null;
    roles.soc = soc;
    return roles;
  }

  _watts(id, invert) {
    const st = id && this._hass.states[id];
    if (!st) return null;
    let v = parseFloat(st.state);
    if (isNaN(v)) return null;
    const u = String(st.attributes.unit_of_measurement || "").toLowerCase();
    if (u === "kw") v *= 1000; else if (u === "mw") v *= 1e6;
    return invert ? -v : v;
  }

  _energyData() {
    const R = this._energyRoles();
    if (!R.grid.id && !R.solar.id && !R.battery.id && !R.home.id && !R.soc) return null;
    const W = (r) => this._watts(R[r].id, R[r].invert);
    const solar = W("solar"), grid = W("grid"), bat = W("battery"), homeRead = W("home");
    const S = Math.max(0, solar || 0);
    const G = grid || 0;
    const B = bat || 0; // positivo = scarica, negativo = carica
    let H = homeRead;
    if (H === null) H = S + G + B;
    H = Math.max(0, H);

    const s2h = Math.min(S, H);
    let sr = S - s2h;
    const chg = B < 0 ? -B : 0;
    const s2b = Math.min(sr, chg);
    sr -= s2b;
    const exp = G < 0 ? -G : 0;
    const s2g = Math.min(sr, exp);
    const g2b = Math.max(0, chg - s2b);
    const b2h = B > 0 ? B : 0;
    const g2h = G > 0 ? Math.max(0, G - g2b) : 0;

    const socRaw = R.soc ? parseFloat(this._hass.states[R.soc].state) : null;
    const soc = socRaw === null || isNaN(socRaw) ? null : socRaw;
    const sigPart = [R.grid.id, grid, R.solar.id, solar, R.battery.id, bat, R.home.id, homeRead, R.soc, soc].join(":");
    return {
      roles: R, has: { grid: !!R.grid.id, solar: !!R.solar.id, battery: !!R.battery.id || soc !== null },
      S, G, B, H, soc,
      edges: { s2h, s2b, s2g, g2b, b2h, g2h }, sigPart,
    };
  }

  async _maybeLoadStats() {
    const now = Date.now();
    if (!this._prefs || !this._prefs.stats || now - this._estatsAt < 300000) return;
    const st = this._prefs.stats;
    const ids = [].concat(st.gridIn || [], st.gridOut || [], st.solar || [], st.batIn || [], st.batOut || []);
    if (!ids.length) return;
    this._estatsAt = now;
    try {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const res = await this._hass.callWS({
        type: "recorder/statistics_during_period",
        start_time: start.toISOString(), statistic_ids: ids, period: "hour", types: ["change"],
      });
      const sum = (list) => (list || []).reduce((t, id) => t + (res[id] || []).reduce((a, p) => a + (p.change || 0), 0), 0);
      this._estats = {
        solar: st.solar ? sum(st.solar) : null, gridIn: st.gridIn ? sum(st.gridIn) : null,
        gridOut: st.gridOut ? sum(st.gridOut) : null, batIn: st.batIn ? sum(st.batIn) : null,
        batOut: st.batOut ? sum(st.batOut) : null,
      };
      this._sig = "";
      this._schedule();
    } catch (e) { this._estats = null; }
  }

  /* ---------- viste ---------- */
  _visiblePages(m) {
    const hid = new Set(this._s.hiddenPages);
    return PAGES.filter((p) => {
      if (p.id === "home") return true;
      if (hid.has(p.id)) return false;
      if (p.special === "energy") return !!m.energy;
      return m.all.some((i) => p.domains.includes(i.dom));
    });
  }

  _html(m) {
    const pages = this._visiblePages(m);
    if (!pages.some((p) => p.id === this._page)) { this._page = "home"; this._room = null; }
    const nav = pages.map((p) =>
      `<button class="pill glass ${p.id === this._page && !this._room ? "active" : ""}" data-action="page" data-page="${p.id}">
         <ha-icon icon="${p.icon}"></ha-icon>${p.label}</button>`).join("");
    const burger = this._narrow
      ? `<button class="icon-btn glass" data-action="menu" aria-label="Menu"><ha-icon icon="mdi:menu"></ha-icon></button>` : "";
    const themeIcon = this._s.theme === "auto" ? "mdi:theme-light-dark" : this._s.theme === "dark" ? "mdi:weather-night" : "mdi:white-balance-sunny";

    let body;
    if (this._room && m.rooms[this._room]) body = this._roomView(m, m.rooms[this._room]);
    else if (this._page === "home") body = this._home(m);
    else if (this._page === "energy") body = this._energyPage(m);
    else body = this._domainPage(m, PAGES.find((p) => p.id === this._page));

    const editable = this._edit && (this._room || !["home", "energy"].includes(this._page));
    const banner = editable
      ? `<div class="ebanner glass"><ha-icon icon="mdi:pencil"></ha-icon><span>Modifica: tocca una tessera per cambiare nome, icona o stanza, la ✕ per toglierla. Con Aggiungi recuperi quelle tolte.</span></div>` : "";
    return `<div class="top">${burger}<h1>Plancia</h1>
      <button class="icon-btn glass" data-action="edit" aria-label="Modifica" style="${this._edit ? "background:var(--accent);color:#fff" : ""}"><ha-icon icon="${this._edit ? "mdi:check" : "mdi:pencil"}"></ha-icon></button>
      <button class="icon-btn glass" data-action="theme" aria-label="Tema"><ha-icon icon="${themeIcon}"></ha-icon></button>
      <button class="icon-btn glass" data-action="settings" aria-label="Impostazioni"><ha-icon icon="mdi:cog"></ha-icon></button>
      </div><div class="nav">${nav}</div>${banner}${body}<div class="foot">Plancia v${VERSION}</div>`;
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

    const e = m.energy;
    if (e && !this._s.hiddenPages.includes("energy")) {
      const cells = [];
      cells.push(`<span class="mi"><ha-icon icon="mdi:home-lightning-bolt" style="color:var(--accent)"></ha-icon><span><b>${fmtW(e.H)}</b><small>Consumo casa</small></span></span>`);
      if (e.has.solar) cells.push(`<span class="mi"><ha-icon icon="mdi:solar-power-variant" style="color:var(--solar)"></ha-icon><span><b>${fmtW(e.S)}</b><small>Produzione</small></span></span>`);
      if (e.has.grid) cells.push(`<span class="mi"><ha-icon icon="mdi:transmission-tower" style="color:var(--gridc)"></ha-icon><span><b>${fmtW(Math.abs(e.G))}</b><small>${e.G < 0 ? "Immessi in rete" : "Dalla rete"}</small></span></span>`);
      out += `<button class="mini glass" data-action="page" data-page="energy">${cells.join("")}</button>`;
    }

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
    let out = `<div class="bar"><button class="pill glass" data-action="back"><ha-icon icon="mdi:arrow-left"></ha-icon>Indietro</button>${this._edit ? `<button class="pill glass" data-action="add-open" data-doms="${CONTROL_DOMAINS.join(",")}"><ha-icon icon="mdi:plus"></ha-icon>Aggiungi</button>` : ""}</div>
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
      bar.push(`<button class="pill glass" data-action="alloff"><ha-icon icon="mdi:lightbulb-off-outline"></ha-icon>Spegni tutte</button>`);
    }
    if (doms.includes("cover")) {
      bar.push(`<button class="pill glass" data-action="allcover" data-svc="open_cover"><ha-icon icon="mdi:arrow-up"></ha-icon>Apri tutte</button>`,
        `<button class="pill glass" data-action="allcover" data-svc="close_cover"><ha-icon icon="mdi:arrow-down"></ha-icon>Chiudi tutte</button>`);
    }
    if (this._edit) bar.push(`<button class="pill glass" data-action="add-open" data-doms="${doms.join(",")}"><ha-icon icon="mdi:plus"></ha-icon>Aggiungi</button>`);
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

  /* ---------- pagina energia ---------- */
  _energyPage(m) {
    const e = m.energy;
    if (!e) return `<div class="empty glass">Nessun sensore di energia trovato.<br>Scegli i sensori in ⚙️ → Energia.</div>`;
    const { s2h, s2b, s2g, g2b, b2h, g2h } = e.edges;

    // disegno 600 x 420: solare in alto, rete a sinistra, casa a destra, batteria in basso
    const N = { solar: [300, 75], grid: [90, 215], home: [510, 215], battery: [300, 350] };
    const pos = (k) => `left:${(N[k][0] / 6).toFixed(2)}%;top:${(N[k][1] / 4.2).toFixed(2)}%`;
    const P = {
      s2h: "M348 100 C440 108 510 112 510 156",
      s2g: "M252 100 C160 108 90 112 90 156",
      g2h: "M147 215 L453 215",
      s2b: "M300 132 L300 293",
      b2h: "M357 350 C440 350 510 330 510 273",
      g2b: "M90 273 C90 330 160 350 243 350",
    };
    const hasS = e.has.solar, hasG = e.has.grid, hasB = e.has.battery;
    const edgeDefs = [
      ["s2h", s2h, "solar", hasS], ["s2g", s2g, "solar", hasS && hasG], ["g2h", g2h, "gridc", hasG],
      ["s2b", s2b, "solar", hasS && hasB], ["b2h", b2h, "batc", hasB], ["g2b", g2b, "gridc", hasG && hasB],
    ];
    let svg = "";
    for (const [k, w, col, ok] of edgeDefs) {
      if (!ok) continue;
      svg += `<path class="eline" d="${P[k]}"/>`;
      if (w > 5) {
        const dur = Math.max(0.45, 2.4 - Math.log10(1 + w / 80) * 0.9).toFixed(2);
        const width = Math.min(6, 3 + Math.log10(1 + w / 200) * 2).toFixed(1);
        svg += `<path class="flow" d="${P[k]}" style="stroke:var(--${col});stroke-width:${width};--d:${dur}s"/>`;
      }
    }

    const node = (k, cls, icon, name, value) =>
      `<div class="enode glass ${cls}" style="${pos(k)}"><ha-icon icon="${icon}"></ha-icon><b>${value}</b><small>${name}</small></div>`;
    let nodes = node("home", "home", "mdi:home-lightning-bolt", "Casa", fmtW(e.H));
    if (hasS) nodes += node("solar", "solar", "mdi:solar-power-variant", "Solare", fmtW(e.S));
    if (hasG) nodes += node("grid", "grid", "mdi:transmission-tower", e.G < -5 ? "Immissione" : "Rete", fmtW(Math.abs(e.G)));
    if (hasB) {
      const lab = e.B > 5 ? "Scarica" : e.B < -5 ? "In carica" : "Batteria";
      const bicon = e.B < -5 ? "mdi:battery-charging" : e.soc !== null && e.soc < 15 ? "mdi:battery-alert" : "mdi:battery";
      nodes += node("battery", "battery", bicon, lab, e.soc !== null ? `${Math.round(e.soc)}%` : fmtW(Math.abs(e.B)));
    }

    // frase riassuntiva
    const bits = [];
    if (e.has.solar) {
      if (e.S > 20) {
        let t = `Il solare produce ${fmtW(e.S)}`;
        const to = [];
        if (s2h > 5) to.push(`${fmtW(s2h)} alimentano la casa`);
        if (s2b > 5) to.push(`${fmtW(s2b)} caricano la batteria`);
        if (s2g > 5) to.push(`${fmtW(s2g)} vanno in rete`);
        if (to.length) t += `: ${to.join(", ")}`;
        bits.push(t + ".");
      } else bits.push("Il solare non sta producendo.");
    }
    if (g2h > 20) bits.push(`Dalla rete arrivano ${fmtW(g2h)}.`);
    if (b2h > 20) bits.push(`La batteria sta fornendo ${fmtW(b2h)}.`);
    if (g2b > 20) bits.push(`${fmtW(g2b)} dalla rete caricano la batteria.`);
    if (!bits.length) bits.push(`La casa consuma ${fmtW(e.H)}.`);

    // statistiche di oggi
    let today = "";
    const t = this._estats;
    if (t) {
      const cards = [];
      const stat = (label, v, sub) => `<div class="stat glass"><small>${label}</small><b>${fmtKwh(v)}</b>${sub ? `<div class="sub">${sub}</div>` : ""}</div>`;
      if (t.solar !== null) cards.push(stat("Prodotto oggi", t.solar));
      if (t.gridIn !== null) cards.push(stat("Prelevato dalla rete", t.gridIn));
      if (t.gridOut !== null) cards.push(stat("Immesso in rete", t.gridOut));
      if (t.solar !== null && t.solar > 0.05 && t.gridOut !== null) {
        const self = Math.max(0, Math.min(100, ((t.solar - t.gridOut) / t.solar) * 100));
        cards.push(stat("Autoconsumo", t.solar - t.gridOut, `${Math.round(self)}% di ciò che produci`));
      }
      if (t.gridIn !== null || t.solar !== null) {
        const cons = (t.solar || 0) + (t.gridIn || 0) - (t.gridOut || 0) - (t.batIn || 0) + (t.batOut || 0);
        if (cons > 0) cards.push(stat("Consumo casa oggi", cons));
      }
      if (cards.length) today = `<div class="section"><h3>Oggi</h3></div><div class="grid">${cards.join("")}</div>`;
    }

    // adesso
    const now = [];
    const stw = (label, val, sub) => `<div class="stat glass"><small>${label}</small><b>${val}</b>${sub || ""}</div>`;
    now.push(stw("Consumo casa", fmtW(e.H)));
    if (e.has.solar) now.push(stw("Produzione", fmtW(e.S)));
    if (e.has.grid) now.push(stw(e.G < -5 ? "Immissione in rete" : "Prelievo dalla rete", fmtW(Math.abs(e.G))));
    if (e.has.battery || e.soc !== null) {
      const sub = e.soc !== null ? `<div class="bat-bar"><i style="width:${Math.max(0, Math.min(100, e.soc))}%"></i></div>` : "";
      now.push(stw(e.B < -5 ? "Batteria in carica" : e.B > 5 ? "Batteria in scarica" : "Batteria", e.soc !== null ? `${Math.round(e.soc)}%` : fmtW(Math.abs(e.B)), sub));
    }

    return `<div class="hello"><h2>Energia</h2><p>Flussi in tempo reale</p></div>
      <div class="ediagram"><svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid meet">${svg}</svg>${nodes}</div>
      <div class="esum">${bits.join(" ")}</div>
      <div class="section"><h3>Adesso</h3></div><div class="grid">${now.join("")}</div>${today}`;
  }

  /* ---------- tessere ---------- */
  _tile(it) {
    const { id, dom, st, name } = it;
    const a = st.attributes;
    const unav = st.state === "unavailable";
    const stateTxt = this._fmt(st);
    const dis = unav ? "disabled" : "";
    let on = st.state === "on" || st.state === "unlocked" || st.state === "open" || st.state === "opening";
    let icon = it.icon || a.icon, tint = "", main = "toggle", extra = "";

    if (dom === "light") {
      icon = icon || (on ? "mdi:lightbulb-on" : "mdi:lightbulb-outline");
      if (on && Array.isArray(a.rgb_color)) tint = `--tint:rgb(${a.rgb_color.join(",")});`;
      else if (on) tint = "--tint:#ffb703;";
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
      main = "alarm";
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

    const edit = this._edit
      ? `<button class="eover" data-action="edit-ent" data-eid="${esc(id)}" aria-label="Modifica"></button>
         <button class="exbtn" data-action="hide-ent" data-eid="${esc(id)}" aria-label="Togli"><ha-icon icon="mdi:close"></ha-icon></button>` : "";
    return `<div class="tile glass ${on ? "on" : ""} ${unav ? "unav" : ""}" data-eid="${esc(id)}" style="${tint}">
      <button class="main" data-action="${main}" data-eid="${esc(id)}" ${main === "toggle" ? dis : ""}>
        <ha-icon icon="${esc(icon)}"></ha-icon>
        <span class="txt"><b>${esc(name)}</b><small>${esc(sub)}</small></span></button>${extra}${edit}</div>`;
  }

  /* ---------- schermata impostazioni ---------- */
  _openSheet() {
    this._sheet = true;
    this._renderSheet();
  }

  _closeSheet() {
    this._sheet = false;
    this._sheetWrap.hidden = true;
    this._sheetEl.innerHTML = "";
  }

  _renderSheet() {
    if (!this._sheet) return;
    const m = this._m || this._model();
    const tabs = [["look", "Aspetto"], ["rooms", "Stanze"], ["pages", "Pagine"], ["energy", "Energia"]];
    const tabBar = tabs.map(([id, l]) =>
      `<button class="pill glass ${this._tab === id ? "active" : ""}" data-action="tab" data-tab="${id}">${l}</button>`).join("");
    let body = "";
    if (this._tab === "look") body = this._tabLook();
    else if (this._tab === "rooms") body = this._tabRooms(m);
    else if (this._tab === "pages") body = this._tabPages();
    else body = this._tabEnergy();
    const keep = this._sheetEl.scrollTop;
    this._sheetEl.innerHTML =
      `<div class="row"><h2>Impostazioni</h2><button class="icon-btn glass" data-action="closesheet" aria-label="Chiudi"><ha-icon icon="mdi:close"></ha-icon></button></div>
       <div class="tabs">${tabBar}</div>${body}`;
    this._sheetEl.scrollTop = keep;
    this._sheetWrap.hidden = false;
  }

  _slider(label, path, min, max, unit) {
    const v = getPath(this._s, path);
    return `<div class="field"><label>${label}</label>
      <input type="range" min="${min}" max="${max}" value="${v}" data-bind="${path}" data-type="number">
      <span class="v" data-out="${path}">${v}${unit || ""}</span></div>`;
  }

  _seg(path, options) {
    const cur = getPath(this._s, path);
    return `<div class="seg">${options.map(([v, l]) =>
      `<button class="pill glass ${cur === v ? "active" : ""}" data-action="set" data-path="${path}" data-val="${v}">${l}</button>`).join("")}</div>`;
  }

  _tabLook() {
    const s = this._s, b = s.bg, dark = this._isDark();
    const sw = Object.entries(PRESETS).map(([id, p]) =>
      `<button class="sw ${b.type === "preset" && b.preset === id ? "sel" : ""}" style="background:${dark ? p.dark : p.light}"
        data-action="preset" data-val="${id}"><span>${p.name}</span></button>`).join("");
    const custom = [["color", "Tinta unita"], ["gradient", "Sfumatura"], ["image", "Immagine (link)"], ["upload", "Immagine (carica)"]]
      .map(([id, l]) => `<button class="pill glass ${b.type === id ? "active" : ""}" data-action="bgtype" data-val="${id}">${l}</button>`).join("");

    let custom2 = "";
    if (b.type === "color") {
      custom2 = `<div class="field"><label>Colore</label><input type="color" value="${esc(b.color)}" data-bind="bg.color" data-type="text"></div>`;
    } else if (b.type === "gradient") {
      custom2 = `<div class="field"><label>Colore 1</label><input type="color" value="${esc(b.c1)}" data-bind="bg.c1" data-type="text"></div>
        <div class="field"><label>Colore 2</label><input type="color" value="${esc(b.c2)}" data-bind="bg.c2" data-type="text"></div>
        ${this._slider("Angolo", "bg.angle", 0, 360, "°")}`;
    } else if (b.type === "image") {
      custom2 = `<div class="field"><label>Indirizzo</label><input type="text" placeholder="/local/sfondo.jpg oppure https://…" value="${esc(b.url)}" data-bind="bg.url" data-type="text"></div>
        <div class="note">Per usare una tua foto: mettila nella cartella <b>www</b> di Home Assistant e scrivi <b>/local/nomefile.jpg</b>.</div>`;
    } else if (b.type === "upload") {
      custom2 = `<div class="field"><button class="btn glass" data-action="pickfile"><ha-icon icon="mdi:upload"></ha-icon>Scegli una foto…</button>
        <input type="file" accept="image/*" id="bgfile" hidden></div>
        <div class="note">La foto viene ridimensionata e salvata solo su questo dispositivo.</div>`;
    }
    const imgy = b.type === "image" || b.type === "upload";

    const dots = ACCENTS.map((c) =>
      `<button class="dot ${s.accent.toLowerCase() === c ? "sel" : ""}" style="background:${c}" data-action="accent" data-val="${c}" aria-label="${c}"></button>`).join("");

    return `<h4>Tema</h4>${this._seg("theme", [["auto", "Automatico"], ["light", "Chiaro"], ["dark", "Scuro"]])}
      <h4>Sfondo</h4><div class="swatches">${sw}</div>
      <div class="seg" style="margin-top:12px">${custom}</div>${custom2}
      ${imgy ? this._slider("Sfocatura sfondo", "bg.blur", 0, 24, "px") : ""}
      ${this._slider("Velo sullo sfondo", "bg.veil", 0, 80, "%")}
      <h4>Colore principale</h4>
      <div class="dots">${dots}<input type="color" value="${esc(s.accent)}" data-bind="accent" data-type="text" aria-label="Colore personalizzato"></div>
      <h4>Carte</h4>
      ${this._slider("Trasparenza (più alto = più coprente)", "card.alpha", 8, 90, "%")}
      ${this._slider("Sfocatura del vetro", "card.blur", 0, 40, "px")}
      ${this._slider("Rilievo", "card.relief", 0, 100, "%")}
      <div style="margin-top:18px"><button class="btn glass" data-action="resetlook"><ha-icon icon="mdi:restore"></ha-icon>Ripristina aspetto</button></div>
      <div class="note">Le scelte si salvano nel tuo profilo di Home Assistant e le ritrovi su tutti i tuoi dispositivi (la foto caricata resta solo su questo).</div>`;
  }

  _tabRooms(m) {
    const hid = new Set(this._s.hiddenRooms);
    const list = (m.allRooms || []).map((r) =>
      `<label class="check"><input type="checkbox" data-act="room-vis" data-room="${esc(r.id)}" ${hid.has(r.id) ? "" : "checked"}>
        <ha-icon icon="${esc(this._roomIcon(r))}"></ha-icon>${esc(r.name)}</label>`).join("");
    return `<h4>Stanze visibili in Home</h4>${list || `<div class="note">Nessuna stanza trovata.</div>`}`;
  }

  _tabPages() {
    const hid = new Set(this._s.hiddenPages);
    const list = PAGES.filter((p) => p.id !== "home").map((p) =>
      `<label class="check"><input type="checkbox" data-act="page-vis" data-page="${p.id}" ${hid.has(p.id) ? "" : "checked"}>
        <ha-icon icon="${p.icon}"></ha-icon>${p.label}</label>`).join("");
    return `<h4>Pagine nel menu</h4>${list}
      <div class="note">Una pagina compare solo se in casa c'è qualcosa che la usa, anche se è spuntata.</div>`;
  }

  _tabEnergy() {
    if (!this._hass) return "";
    const R = this._energyRoles(), det = this._detectEnergy(), es = this._s.energy;
    const rates = (this._prefs && this._prefs.rates) || {};
    const pw = this._powerSensors();
    const opt = (list, cur) =>
      `<option value="" ${!cur ? "selected" : ""}>Automatico</option><option value="none" ${cur === "none" ? "selected" : ""}>Nessuno</option>` +
      list.map((x) => `<option value="${esc(x.id)}" ${cur === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("");
    const role = (key, title, hint, invHint) => {
      const auto = R[key].id;
      return `<div class="erole"><h5>${title}</h5>
        <div class="field"><label>Sensore</label><select data-bind="energy.${key}.entity" data-type="text">${opt(pw, es[key].entity)}</select></div>
        <div class="note">${es[key].entity ? "" : auto ? `Automatico: <b>${esc(this._hass.states[auto].attributes.friendly_name || auto)}</b>` : "Non trovato."} ${hint}</div>
        <label class="check"><input type="checkbox" data-bind="energy.${key}.invert" data-type="bool" ${es[key].invert ? "checked" : ""}>${invHint}</label></div>`;
    };
    const bs = this._batterySensors();
    return `<h4>Sensori di potenza</h4>
      <div class="note">Plancia li cerca da sola (prima nella configurazione Energia di Home Assistant, poi dai nomi). Se sbaglia, scegli tu il sensore.
        ${Object.keys(rates).length ? "Trovati nella configurazione Energia." : ""}</div>
      ${role("grid", "Rete", "Valore positivo = prelievo dalla rete.", "Inverti il segno (positivo = immissione)")}
      ${role("solar", "Fotovoltaico", "Valore positivo = produzione.", "Inverti il segno")}
      ${role("battery", "Batteria", "Valore positivo = scarica.", "Inverti il segno (positivo = carica)")}
      ${role("home", "Consumo della casa", "Se manca, lo calcolo da rete, solare e batteria.", "Inverti il segno")}
      <div class="erole"><h5>Carica della batteria (%)</h5>
        <div class="field"><label>Sensore</label><select data-bind="energy.soc" data-type="text">${opt(bs, es.soc)}</select></div>
        <div class="note">${es.soc ? "" : R.soc ? `Automatico: <b>${esc(this._hass.states[R.soc].attributes.friendly_name || R.soc)}</b>` : "Non trovato."}</div></div>
      <div class="note">${det.solar || det.grid || det.battery ? "" : "Se la pagina Energia non compare, scegli almeno un sensore qui sopra."}</div>`;
  }

  /* ---------- finestre nello stile di Plancia: modifica, aggiunta, allarme ---------- */
  _openInfo(eid) {
    if (eid.split(".")[0] === "alarm_control_panel") this._openDlg({ type: "alarm", eid, code: "", pend: null, err: "" });
    else this._moreInfo(eid);
  }

  _openDlg(d) {
    this._dlg = d;
    this._renderDlg();
  }

  _closeDlg() {
    this._dlg = null;
    this._dlgWrap.hidden = true;
    this._dlgEl.innerHTML = "";
  }

  _renderDlg() {
    const d = this._dlg;
    if (!d || !this._hass) return;
    let html = "";
    if (d.type === "alarm") html = this._dlgAlarm(d);
    else if (d.type === "edit") html = this._dlgEdit(d);
    else if (d.type === "add") html = this._dlgAdd(d);
    if (!html) { this._closeDlg(); return; }
    this._dlgEl.innerHTML = html;
    this._dlgWrap.hidden = false;
  }

  _refreshDlg() {
    const d = this._dlg;
    if (!d || d.type !== "alarm" || !this._hass) return;
    const st = this._hass.states[d.eid];
    const el = this.shadowRoot.getElementById("dlg-state");
    if (st && el) el.textContent = this._fmt(st);
  }

  _dlgAlarm(d) {
    const st = this._hass.states[d.eid];
    if (!st) return "";
    const a = st.attributes, f = a.supported_features || 0;
    const ov = this._s.ent.over[d.eid] || {};
    const name = ov.name || a.friendly_name || d.eid;
    const head = `<div class="dlgtitle"><ha-icon icon="${esc(ov.icon || a.icon || "mdi:shield-home")}"></ha-icon>
      <div><b>${esc(name)}</b><div class="note" id="dlg-state">${esc(this._fmt(st))}</div></div>
      <button class="icon-btn glass" data-action="dlg-close" style="margin-left:auto" aria-label="Chiudi"><ha-icon icon="mdi:close"></ha-icon></button></div>`;

    if (d.pend) {
      const labels = { alarm_disarm: "Disattiva", alarm_arm_home: "Inserisci in casa", alarm_arm_away: "Inserisci fuori casa",
        alarm_arm_night: "Inserisci notte", alarm_arm_vacation: "Inserisci vacanza", alarm_arm_custom_bypass: "Inserisci personalizzato" };
      let entry;
      if (a.code_format === "text") {
        entry = `<div class="field"><input type="password" id="codetext" class="dlgin" placeholder="Codice" autocomplete="off"></div>
          <div class="row"><button class="btn glass" data-action="alarm-confirm"><ha-icon icon="mdi:check"></ha-icon>Conferma</button></div>`;
      } else {
        const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"];
        const icon = { del: "mdi:backspace-outline", ok: "mdi:check" };
        entry = `<div class="codeview" id="codeview">${"●".repeat(d.code.length) || "&nbsp;"}</div>
          <div class="pad">${keys.map((k) =>
            `<button class="glass ${k === "ok" ? "okk" : ""}" data-action="pad" data-k="${k}">${icon[k] ? `<ha-icon icon="${icon[k]}"></ha-icon>` : k}</button>`).join("")}</div>`;
      }
      return `${head}<div class="note" style="text-align:center;margin-top:12px">${labels[d.pend] || "Inserisci il codice"}</div>${entry}
        <div class="dlgerr" id="dlgerr">${esc(d.err)}</div>
        <div class="row" style="justify-content:center"><button class="btn glass" data-action="alarm-cancel">Annulla</button></div>`;
    }

    const disarmed = st.state === "disarmed";
    let modes = "";
    if (disarmed) {
      const defs = [[1, "alarm_arm_home", "Casa", "mdi:shield-home"], [2, "alarm_arm_away", "Fuori casa", "mdi:shield-lock"],
        [4, "alarm_arm_night", "Notte", "mdi:weather-night"], [32, "alarm_arm_vacation", "Vacanza", "mdi:airplane"],
        [16, "alarm_arm_custom_bypass", "Personalizzato", "mdi:shield-star"]];
      const list = f ? defs.filter(([bit]) => f & bit) : defs.slice(0, 2);
      modes = `<div class="modes">${list.map(([, svc, l, ic]) =>
        `<button class="pill glass" data-action="alarm-go" data-svc="${svc}"><ha-icon icon="${ic}"></ha-icon>${l}</button>`).join("")}</div>`;
    } else {
      modes = `<div class="modes"><button class="pill glass active" data-action="alarm-go" data-svc="alarm_disarm" style="grid-column:1/-1">
        <ha-icon icon="mdi:shield-off"></ha-icon>Disattiva</button></div>`;
    }
    return `${head}${modes}<div class="dlgerr" id="dlgerr">${esc(d.err)}</div>`;
  }

  async _alarmCall(svc, code) {
    const d = this._dlg;
    if (!d || !svc) return;
    try {
      const data = { entity_id: d.eid };
      if (code) data.code = code;
      await this._hass.callService("alarm_control_panel", svc, data);
      this._closeDlg();
    } catch (err) {
      d.code = "";
      d.err = "Codice errato o comando non riuscito.";
      this._renderDlg();
    }
  }

  _dlgEdit(d) {
    const st = this._hass.states[d.eid];
    if (!st) return "";
    const dom = d.eid.split(".")[0];
    const ov = this._s.ent.over[d.eid] || {};
    const a = st.attributes;
    const areas = Object.values(this._hass.areas || {}).sort((x, y) => x.name.localeCompare(y.name, "it"));
    const rooms = `<option value="" ${!ov.room ? "selected" : ""}>Automatica (come in Home Assistant)</option>
      <option value="none" ${ov.room === "none" ? "selected" : ""}>Nessuna stanza</option>` +
      areas.map((x) => `<option value="${esc(x.area_id)}" ${ov.room === x.area_id ? "selected" : ""}>${esc(x.name)}</option>`).join("");
    const icons = (ICON_CHOICES[dom] || []).map((i) =>
      `<button data-action="pick-icon" data-val="${i}" aria-label="${i}"><ha-icon icon="${i}"></ha-icon></button>`).join("");
    return `<div class="dlgtitle"><ha-icon icon="${esc(ov.icon || a.icon || DOMAIN_ICON[dom] || "mdi:help-circle")}"></ha-icon>
        <div><b>Modifica</b><div class="note">${esc(d.eid)}</div></div>
        <button class="icon-btn glass" data-action="dlg-close" style="margin-left:auto" aria-label="Chiudi"><ha-icon icon="mdi:close"></ha-icon></button></div>
      <h4>Nome</h4>
      <div class="field"><input type="text" id="ed-name" class="dlgin" value="${esc(ov.name || "")}" placeholder="${esc(a.friendly_name || d.eid)}"></div>
      <h4>Icona</h4>
      <div class="iconrow">${icons}</div>
      <div class="field"><input type="text" id="ed-icon" class="dlgin" value="${esc(ov.icon || "")}" placeholder="${esc(a.icon || "es. mdi:lightbulb")}"></div>
      <h4>Stanza</h4>
      <div class="field"><select id="ed-room" class="dlgin">${rooms}</select></div>
      <div class="row" style="margin-top:18px;flex-wrap:wrap;gap:8px">
        <button class="btn glass" data-action="ent-save"><ha-icon icon="mdi:check"></ha-icon>Salva</button>
        <button class="btn glass" data-action="ent-reset"><ha-icon icon="mdi:restore"></ha-icon>Originale</button>
        <button class="btn glass" data-action="hide-ent" data-eid="${esc(d.eid)}"><ha-icon icon="mdi:eye-off-outline"></ha-icon>Togli</button></div>`;
  }

  _dlgAdd(d) {
    const h = this._hass;
    const shown = new Set(((this._m && this._m.all) || []).map((i) => i.id));
    const q = (d.q || "").toLowerCase();
    const regs = h.entities || {};
    const rows = [];
    for (const [eid, st] of Object.entries(h.states)) {
      const dom = eid.split(".")[0];
      if (!d.doms.includes(dom) || shown.has(eid)) continue;
      const reg = regs[eid];
      const name = st.attributes.friendly_name || eid;
      if (q && !(`${name} ${eid}`).toLowerCase().includes(q)) continue;
      const why = this._s.ent.hidden.includes(eid) ? "tolta da te"
        : reg && reg.hidden ? "nascosta in Home Assistant"
          : reg && reg.entity_category ? "configurazione o diagnostica" : "";
      rows.push({ eid, name, why, icon: st.attributes.icon || DOMAIN_ICON[dom] || "mdi:help-circle" });
    }
    rows.sort((x, y) => x.name.localeCompare(y.name, "it"));
    const list = rows.slice(0, 120).map((r) =>
      `<div class="cand"><ha-icon icon="${esc(r.icon)}"></ha-icon>
        <div class="ct"><b>${esc(r.name)}</b><small>${esc(r.eid)}${r.why ? " · " + r.why : ""}</small></div>
        <button class="btn glass" data-action="add-ent" data-eid="${esc(r.eid)}"><ha-icon icon="mdi:plus"></ha-icon>Aggiungi</button></div>`).join("");
    return `<div class="dlgtitle"><b style="font-size:18px">Aggiungi dispositivi</b>
        <button class="icon-btn glass" data-action="dlg-close" style="margin-left:auto" aria-label="Chiudi"><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="field"><input type="text" id="addq" class="dlgin" placeholder="Cerca…" value="${esc(d.q || "")}"></div>
      ${list || `<div class="note">Non c'è altro da aggiungere in questa sezione.</div>`}
      ${rows.length > 120 ? `<div class="note">Mostro i primi 120: usa la ricerca per restringere.</div>` : ""}`;
  }

  _hideEntity(eid) {
    const hidden = this._s.ent.hidden.includes(eid) ? this._s.ent.hidden : [...this._s.ent.hidden, eid];
    this._set("ent.hidden", hidden);
    this._set("ent.added", this._s.ent.added.filter((x) => x !== eid));
    this._render(true);
  }

  _addEntity(eid) {
    this._set("ent.hidden", this._s.ent.hidden.filter((x) => x !== eid));
    const reg = (this._hass.entities || {})[eid];
    const needsForce = !!(reg && (reg.hidden || reg.entity_category));
    if (needsForce && !this._s.ent.added.includes(eid)) this._set("ent.added", [...this._s.ent.added, eid]);
    this._render(true);
  }

  /* ---------- interazione ---------- */
  _fire(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  _moreInfo(entityId) { this._fire("hass-more-info", { entityId }); }

  _onDown(e) {
    this._longFired = false;
    if (this._edit || e.target.closest("#sheetwrap") || e.target.closest("#dlgwrap")) return;
    const input = e.target.closest("input[type=range]");
    if (input) { this._dragging = true; return; }
    if (e.target.closest("button.sbtn")) return;
    const tile = e.target.closest(".tile[data-eid]");
    if (!tile) return;
    clearTimeout(this._timer);
    this._timer = setTimeout(() => { this._longFired = true; this._openInfo(tile.dataset.eid); }, 550);
  }

  _cancelLong() { clearTimeout(this._timer); }

  _onInput(e) {
    const el = e.target;
    if (el.id === "addq" && this._dlg && this._dlg.type === "add") {
      this._dlg.q = el.value;
      const pos = el.selectionStart;
      this._renderDlg();
      const again = this.shadowRoot.getElementById("addq");
      if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) { /* niente */ } }
      return;
    }
    const bind = el.dataset && el.dataset.bind;
    if (!bind || !(el.type === "range" || el.type === "color")) return;
    const val = el.type === "range" ? Number(el.value) : el.value;
    setPath(this._s, bind, val);
    this._apply();
    this._save();
    const out = this.shadowRoot.querySelector(`[data-out="${bind}"]`);
    if (out) out.textContent = `${val}${bind === "bg.angle" ? "°" : bind.endsWith("veil") || bind.startsWith("card.alpha") || bind === "card.relief" ? "%" : bind === "card.blur" || bind === "bg.blur" ? "px" : ""}`;
  }

  _onChange(e) {
    const el = e.target;
    if (el.id === "bgfile" && el.files && el.files[0]) { this._loadImageFile(el.files[0]); return; }
    if (el.dataset && el.dataset.action === "bright") {
      this._hass.callService("light", "turn_on", { entity_id: el.dataset.eid, brightness_pct: Number(el.value) });
      this._endDrag();
      return;
    }
    if (el.dataset && el.dataset.act === "room-vis") {
      const set = new Set(this._s.hiddenRooms);
      if (el.checked) set.delete(el.dataset.room); else set.add(el.dataset.room);
      this._set("hiddenRooms", [...set]);
      return;
    }
    if (el.dataset && el.dataset.act === "page-vis") {
      const set = new Set(this._s.hiddenPages);
      if (el.checked) set.delete(el.dataset.page); else set.add(el.dataset.page);
      this._set("hiddenPages", [...set]);
      return;
    }
    const bind = el.dataset && el.dataset.bind;
    if (!bind) return;
    let val = el.value;
    if (el.dataset.type === "bool") val = el.checked;
    else if (el.dataset.type === "number") val = Number(val);
    this._set(bind, val, bind === "bg.url");
  }

  _loadImageFile(file) {
    const rd = new FileReader();
    rd.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1920, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        try {
          localStorage.setItem("plancia_bg_img", c.toDataURL("image/jpeg", 0.82));
          this._set("bg.type", "upload", true);
        } catch (err) {
          alert("Immagine troppo grande per questo dispositivo: provane una più piccola.");
        }
      };
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  }

  _onClick(e) {
    const dw = e.target.closest("#dlgwrap");
    if (dw && e.target === dw) { this._closeDlg(); return; }
    const wrap = e.target.closest("#sheetwrap");
    if (wrap && e.target === wrap) { this._closeSheet(); return; }
    const el = e.target.closest("[data-action]");
    if (!el || el.tagName === "INPUT") return;
    if (this._longFired) { this._longFired = false; return; }
    const h = this._hass, d = el.dataset, eid = d.eid, st = eid ? h.states[eid] : null;

    switch (d.action) {
      case "page": this._page = d.page; this._room = null; this._render(true); break;
      case "room": this._room = d.room; this._render(true); break;
      case "back": this._room = null; this._render(true); break;
      case "menu": this._fire("hass-toggle-menu"); break;
      case "settings": this._openSheet(); break;
      case "closesheet": this._closeSheet(); break;
      case "tab": this._tab = d.tab; this._renderSheet(); break;
      case "theme": {
        const next = { auto: "light", light: "dark", dark: "auto" }[this._s.theme] || "auto";
        this._set("theme", next);
        break;
      }
      case "set": this._set(d.path, d.val, true); break;
      case "preset": setPath(this._s, "bg.type", "preset"); this._set("bg.preset", d.val, true); break;
      case "bgtype": this._set("bg.type", d.val, true); break;
      case "accent": this._set("accent", d.val, true); break;
      case "pickfile": { const f = this.shadowRoot.getElementById("bgfile"); if (f) f.click(); break; }
      case "resetlook": {
        const keep = { hiddenRooms: this._s.hiddenRooms, hiddenPages: this._s.hiddenPages, energy: this._s.energy };
        this._s = merge(clone(DEFAULTS), keep);
        this._apply(); this._save(); this._sig = ""; this._schedule(); this._renderSheet();
        break;
      }
      case "nav":
        history.pushState(null, "", d.path);
        window.dispatchEvent(new CustomEvent("location-changed"));
        break;
      case "info": this._openInfo(eid); break;
      case "alarm": this._openDlg({ type: "alarm", eid, code: "", pend: null, err: "" }); break;
      case "edit": this._edit = !this._edit; this._sig = ""; this._render(true); break;
      case "edit-ent": this._openDlg({ type: "edit", eid }); break;
      case "hide-ent": this._hideEntity(eid); this._closeDlg(); break;
      case "add-open": this._openDlg({ type: "add", doms: d.doms.split(","), q: "" }); break;
      case "add-ent": this._addEntity(eid); this._renderDlg(); break;
      case "dlg-close": this._closeDlg(); break;
      case "pick-icon": { const i = this.shadowRoot.getElementById("ed-icon"); if (i) i.value = d.val; break; }
      case "ent-save": {
        const get = (id) => { const x = this.shadowRoot.getElementById(id); return x ? x.value.trim() : ""; };
        const name = get("ed-name"), icon = get("ed-icon"), room = get("ed-room");
        const over = { ...this._s.ent.over };
        if (name || icon || room) over[this._dlg.eid] = { name, icon, room }; else delete over[this._dlg.eid];
        this._set("ent.over", over);
        this._closeDlg();
        this._render(true);
        break;
      }
      case "ent-reset": {
        const over = { ...this._s.ent.over };
        delete over[this._dlg.eid];
        this._set("ent.over", over);
        this._closeDlg();
        this._render(true);
        break;
      }
      case "alarm-go": {
        const dd = this._dlg, a = h.states[dd.eid].attributes, svc = d.svc;
        const need = !!a.code_format && (svc === "alarm_disarm" || a.code_arm_required !== false);
        if (need) { dd.pend = svc; dd.code = ""; dd.err = ""; this._renderDlg(); } else this._alarmCall(svc, "");
        break;
      }
      case "pad": {
        const dd = this._dlg;
        if (d.k === "ok") { this._alarmCall(dd.pend, dd.code); break; }
        if (d.k === "del") dd.code = dd.code.slice(0, -1); else if (dd.code.length < 12) dd.code += d.k;
        const cv = this.shadowRoot.getElementById("codeview");
        if (cv) cv.textContent = "●".repeat(dd.code.length) || "\u00a0";
        break;
      }
      case "alarm-confirm": { const inp = this.shadowRoot.getElementById("codetext"); this._alarmCall(this._dlg.pend, inp ? inp.value : ""); break; }
      case "alarm-cancel": this._dlg.pend = null; this._dlg.code = ""; this._dlg.err = ""; this._renderDlg(); break;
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
        const unit = h.config && h.config.unit_system && h.config.unit_system.temperature;
        const step = a.target_temp_step || (unit === "°F" ? 1 : 0.5);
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
