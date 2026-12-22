// NAME: Car Radio
// AUTHOR: gergiooooo
// DESCRIPTION: A retro car radio for Spotify with a dot-matrix display, beat LEDs and sing-along lyrics.
// VERSION: 16
// LICENSE: MIT
// Lyrics are loaded from lrclib.net (title, artist, album and length are sent). Turn sing-along off to send nothing.
(function CarRadio() {
  if (!(window.Spicetify?.Player && Spicetify?.Platform && document.body)) {
    setTimeout(CarRadio, 200);
    return;
  }
  if (window.__carRadioLoaded) return;
  window.__carRadioLoaded = true;

  const log = (...a) => console.log("[CarRadio]", ...a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const KEY = "car-radio-v1";
  const MODES = ["3d", "night", "tunnel", "arc", "hex", "curve", "dolphin", "bars", "mirror", "meter", "demo"];
  const DEMO_LIST = MODES.filter((m) => m !== "demo");
  const MODE_NAME = {
    "3d": "3D SPECTRUM", night: "NIGHT DRIVE", tunnel: "TUNNEL", arc: "ARC", hex: "HEX", curve: "CURVE", dolphin: "DOLPHIN",
    bars: "BARS", mirror: "MIRROR", meter: "LEVEL", demo: "DEMO",
  };

  const RADIOS = [
    { id: "glarmy", brand: "GLARMY", model: "GX-1337MD", spec: "24-BIT DSP", mode: "3d", theme: 0,
      fine: ["20-BAND SPECTRUM ANALYZER · PEAK HOLD", "AUX · MP3 · WMA"] },
    { id: "zorblock", brand: "ZORBLOCK", model: "ZX-900 DHE", spec: "IN-DASH TUNNEL EQ", mode: "tunnel", theme: 6,
      fine: ["DIGITAL HARMONIC ENHANCER · 3D TUNNEL", "40W × 4"] },
    { id: "maggar", brand: "MAGGAR", model: "MX-C66", spec: "MULTI CONTROL AUDIO", mode: "arc", theme: 1,
      fine: ["MULTI CONTROL AUDIO MASTER · ARC DISPLAY", "MD · CD · AUX"] },
    { id: "kaegic", brand: "KÄGIC", model: "KH-P7 HEX", spec: "VISUAL EQ", mode: "hex", theme: 1,
      fine: ["VISUAL EQ · HONEYCOMB ANIMATION", "MOSFET 50W × 4"] },
    { id: "schelm", brand: "SCHELM", model: "DLF-50 DOLPHIN", spec: "MOSFET 50W × 4", mode: "dolphin", theme: 1,
      fine: ["DOT MATRIX ANIMATION · DOLPHIN", "WMA / MP3"] },
  ];
  const TEXTS = ["song", "album", "clock"];
  const TEXT_NAME = { song: "TITLE", album: "ALBUM", clock: "CLOCK" };
  const THEMES = [
    { name: "BLUE", txt: [190, 1, 0.72], lo: [195, 1, 0.58], mid: [262, 0.9, 0.64], hi: [300, 0.95, 0.72], grid: [218, 0.9, 0.55], led: [214, 1, 0.58] },
    { name: "ICE", txt: [188, 0.9, 0.86], lo: [186, 0.95, 0.56], mid: [205, 0.85, 0.72], hi: [250, 0.6, 0.9], grid: [200, 0.6, 0.5], led: [196, 1, 0.66] },
    { name: "SUNSET", txt: [36, 1, 0.74], lo: [30, 1, 0.55], mid: [345, 0.95, 0.62], hi: [275, 0.9, 0.72], grid: [320, 0.6, 0.45], led: [340, 1, 0.62] },
    { name: "VAPOR", txt: [300, 0.85, 0.82], lo: [185, 1, 0.52], mid: [255, 0.9, 0.66], hi: [315, 1, 0.72], grid: [260, 0.7, 0.52], led: [300, 1, 0.64] },
    { name: "AURORA", txt: [155, 0.9, 0.74], lo: [135, 1, 0.48], mid: [175, 1, 0.52], hi: [268, 0.85, 0.72], grid: [190, 0.7, 0.42], led: [165, 1, 0.5] },
    { name: "COVER", cover: true },
    { name: "RAINBOW", txt: [190, 0.9, 0.8], lo: [125, 1, 0.5], mid: [58, 1, 0.55], hi: [205, 1, 0.62], grid: [215, 0.85, 0.52], led: [205, 1, 0.58] },
    { name: "AMBER", txt: [40, 1, 0.62], lo: [44, 1, 0.55], mid: [32, 1, 0.55], hi: [14, 1, 0.57], grid: [34, 0.8, 0.4], led: [30, 1, 0.55] },
    { name: "RED", txt: [2, 1, 0.66], lo: [350, 1, 0.56], mid: [2, 1, 0.56], hi: [24, 1, 0.62], grid: [0, 0.7, 0.42], led: [0, 1, 0.55] },
    { name: "GREEN", txt: [160, 1, 0.64], lo: [150, 1, 0.5], mid: [165, 1, 0.56], hi: [182, 1, 0.68], grid: [165, 0.7, 0.36], led: [160, 1, 0.5] },
  ];

  const SING = ["chorus", "all", "off"];
  const SING_NAME = { chorus: "CHORUS", all: "LYRICS", off: "OFF" };
  const DEFAULTS = { mode: "3d", theme: 0, text: "song", beatLed: true, radio: 0, sing: "chorus", winter: true, q: 2 };
  let S = { ...DEFAULTS };
  try {
    S = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    if (!MODES.includes(S.mode)) S.mode = DEFAULTS.mode;
    if (!TEXTS.includes(S.text)) S.text = DEFAULTS.text;
    if (!(Number.isInteger(S.theme) && S.theme >= 0 && S.theme < THEMES.length)) S.theme = 0;
    if (!(Number.isInteger(S.radio) && S.radio >= 0 && S.radio < RADIOS.length)) S.radio = 0;
    if (!SING.includes(S.sing)) S.sing = DEFAULTS.sing;
    if (![0, 1, 2].includes(S.q)) S.q = DEFAULTS.q;
  } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };

  const css = ([h, s, l], a = 1) =>
    `hsla(${Math.round(((h % 360) + 360) % 360)}, ${Math.round(clamp(s, 0, 1) * 100)}%, ${Math.round(clamp(l, 0, 1) * 100)}%, ${a})`;
  const mixHue = (a, b, t) => a + ((((b - a + 540) % 360) - 180) * t);
  const mix = (A, B, t) => [mixHue(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function toHttp(u) {
    if (!u || typeof u !== "string") return null;
    if (u.startsWith("spotify:image:")) return "https://i.scdn.co/image/" + u.split(":")[2];
    if (u.startsWith("http")) return u;
    return null;
  }
  function coverUrl() {
    const item = Spicetify.Player.data?.item || Spicetify.Player.data?.track;
    const out = [];
    const imgs = item?.images || item?.album?.images;
    if (Array.isArray(imgs)) [...imgs].sort((a, b) => (a.width || 0) - (b.width || 0)).forEach((i) => out.push(i?.url));
    const m = item?.metadata || {};
    out.push(m.image_url, m.image_large_url, m.image_xlarge_url, m.image_small_url);
    return out.map(toHttp).find(Boolean) || null;
  }
  function imgFrom(src, cors) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (cors) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("image does not load"));
      img.src = src;
    });
  }
  async function analyzeCover(url) {
    let img;
    try { img = await imgFrom(url, true); }
    catch (_) {
      const res = await fetch(url);
      const obj = URL.createObjectURL(await res.blob());
      setTimeout(() => URL.revokeObjectURL(obj), 3000);
      img = await imgFrom(obj, false);
    }
    const N = 40;
    const cv = document.createElement("canvas");
    cv.width = cv.height = N;
    const x = cv.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, 0, 0, N, N);
    return coverHues(x.getImageData(0, 0, N, N).data);
  }

  function coverHues(d) {
    const B = 24, bins = new Float64Array(B), rs = new Float64Array(B), gs = new Float64Array(B), bs = new Float64Array(B);
    let total = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), chroma = (mx - mn) / 255, l = (mx + mn) / 510;
      if (chroma < 0.16 || l < 0.1 || l > 0.93) continue;
      const h = rgbToHsl(r, g, b)[0];
      let w = chroma * chroma * (1 - Math.abs(l - 0.5) * 0.9);
      if (h > 0.02 && h < 0.13 && chroma < 0.42) w *= 0.3;
      const k = Math.floor(h * B) % B;
      bins[k] += w; rs[k] += r * w; gs[k] += g * w; bs[k] += b * w; total += w;
    }
    if (total < 1e-3) return { grey: true };

    const sm = Array.from(bins, (v, k) => v + 0.5 * (bins[(k + B - 1) % B] + bins[(k + 1) % B]));
    const hueOf = (k) => {
      let r = 0, g = 0, b = 0, w = 0;
      for (const j of [k - 1, k, k + 1]) { const q = (j + B) % B; r += rs[q]; g += gs[q]; b += bs[q]; w += bins[q]; }
      return w ? rgbToHsl(r / w, g / w, b / w)[0] : k / B;
    };
    let k1 = 0;
    for (let k = 1; k < B; k++) if (sm[k] > sm[k1]) k1 = k;
    const h1 = hueOf(k1);
    const dist = (a, b) => { const x = Math.abs(a - b) % 1; return Math.min(x, 1 - x); };
    let k2 = -1;
    for (let k = 0; k < B; k++) {
      if (dist(k / B, k1 / B) < 50 / 360) continue;
      const warm = k / B > 0.02 && k / B < 0.13;
      if (sm[k] < sm[k1] * (warm ? 0.35 : 0.12)) continue;
      if (k2 < 0 || sm[k] > sm[k2]) k2 = k;
    }

    const h2 = k2 >= 0 ? hueOf(k2) : (h1 < 0.17 || h1 > 0.9 ? (h1 + 0.88) % 1 : (h1 + 0.13) % 1);
    return { h1, h2, grey: false };
  }

  const style = document.createElement("style");
  style.id = "cr-style";
  style.textContent = `
    #cr-root { --cr-led: hsl(214,100%,58%); --cr-txt: hsl(190,100%,72%); --cr-s: 1;
      position: fixed; inset: 0; z-index: 2147483000; display: none; overflow: hidden; user-select: none;
      background: radial-gradient(ellipse 80% 70% at 50% 45%, #1b1c21 0%, #0b0b0e 60%, #040405 100%);
      font-family: Arial, "Helvetica Neue", sans-serif; color: #fff; }
    #cr-root.open { display: block; animation: cr-fade .35s ease-out; }
    @keyframes cr-fade { from { opacity: 0 } to { opacity: 1 } }
    #cr-root * { box-sizing: border-box; }

    .cr-ambient { position: absolute; inset: 0; pointer-events: none; will-change: opacity; opacity: .1;
      background: radial-gradient(ellipse 48% 42% at 50% 47%, var(--cr-led), transparent 70%); }
    
    .cr-bl { position: absolute; pointer-events: none; will-change: opacity; opacity: .3; }

    .cr-stage { position: absolute; left: 50%; top: calc(50% - 14px); width: 1000px; height: 560px; will-change: transform;
      transform: translate(-50%, -50%) scale(var(--cr-s)); }

    
    .cr-dash { position: absolute; inset: 0; border-radius: 48px; overflow: hidden;
      background: linear-gradient(180deg, #3b3d42 0%, #2b2c30 45%, #1c1d20 100%);
      box-shadow: 0 40px 90px rgba(0,0,0,.75), inset 0 2px 0 rgba(255,255,255,.07), inset 0 -4px 10px rgba(0,0,0,.6); }
    .cr-dash::after { content: ""; position: absolute; inset: 0; background-image: var(--cr-grain); }
    .cr-trim { position: absolute; left: 40px; top: 30px; width: 920px; height: 500px; border-radius: 30px;
      background: linear-gradient(180deg, #56585e, #37383c 50%, #2a2b2f);
      box-shadow: inset 0 2px 1px rgba(255,255,255,.18), inset 0 -2px 3px rgba(0,0,0,.5), 0 6px 18px rgba(0,0,0,.55); }
    .cr-trim::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background-image: var(--cr-grain); opacity: .7; }
    .cr-hole { position: absolute; left: 60px; top: 50px; width: 880px; height: 460px; border-radius: 14px;
      background: #040405; box-shadow: inset 0 8px 16px rgba(0,0,0,.95), 0 1px 0 rgba(255,255,255,.12); }

    
    .cr-unit { position: absolute; inset: 6px; border-radius: 12px;
      background: var(--cr-brush), linear-gradient(180deg, #f7f8fa 0%, #a5a9b0 14%, #eef0f3 28%, #5f636a 50%, #d3d6db 66%, #7d8189 84%, #e9ebee 100%);
      box-shadow: 0 2px 6px rgba(0,0,0,.85), inset 0 1px 0 #fff, inset 0 -1px 0 rgba(0,0,0,.5); }
    .cr-unit::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      background: linear-gradient(100deg, rgba(255,255,255,0) 20%, rgba(255,255,255,.35) 32%, rgba(255,255,255,0) 44%,
        rgba(255,255,255,0) 64%, rgba(255,255,255,.2) 72%, rgba(255,255,255,0) 80%); }
    .cr-face { position: absolute; inset: 14px; border-radius: 8px;
      background: linear-gradient(180deg, #1e1f23 0%, #0e0e11 55%, #15151a 100%);
      box-shadow: inset 0 0 0 1px rgba(0,0,0,.9), inset 0 2px 0 rgba(255,255,255,.08), 0 0 0 1px rgba(255,255,255,.45); }
    .cr-face::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      background: linear-gradient(170deg, rgba(255,255,255,.07) 0%, rgba(255,255,255,0) 40%); }

    
    .cr-pill, .cr-strip { position: absolute; border-radius: 12px; background: linear-gradient(180deg, rgba(255,255,255,.2), rgba(0,0,0,.35)), #090b13;
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.22), 0 1px 2px rgba(0,0,0,.8); }
    .cr-pill { top: 10px; width: 200px; height: 22px; cursor: pointer; }
    .cr-pill:active { transform: translateY(1px); }
    .cr-strip { top: 390px; height: 8px; border-radius: 4px; }
    
    .cr-pill::before, .cr-strip::before { content: ""; position: absolute; inset: 6px 13px; border-radius: 8px; opacity: .34; pointer-events: none;
      background: var(--cr-led); box-shadow: 0 0 5px 3px var(--cr-led); }
    .cr-strip::before { inset: 3px 8px; box-shadow: 0 0 3px 2px var(--cr-led); }
    .cr-ledglow { inset: 6px 13px; border-radius: 8px;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,.42) 18%, rgba(255,255,255,.42) 82%, transparent), var(--cr-led);
      box-shadow: 0 0 5px 3px var(--cr-led), 0 0 20px 8px color-mix(in srgb, var(--cr-led) 55%, transparent), 0 0 54px 16px color-mix(in srgb, var(--cr-led) 26%, transparent); }
    .cr-strip .cr-ledglow { inset: 3px 8px;
      box-shadow: 0 0 3px 2px var(--cr-led), 0 0 18px 6px color-mix(in srgb, var(--cr-led) 55%, transparent), 0 0 50px 14px color-mix(in srgb, var(--cr-led) 26%, transparent); }
    
    .cr-wspill { border-radius: 8px; box-shadow: 0 0 34px 5px color-mix(in srgb, var(--cr-led) 42%, transparent); }
    .cr-pill span { position: relative; display: block; text-align: center;
      font: 700 9px/22px Arial, sans-serif; letter-spacing: .22em; color: rgba(255,255,255,.9); text-shadow: 0 0 5px var(--cr-led); }

    .cr-badge { position: absolute; left: 340px; top: 9px; width: 160px; height: 24px; border-radius: 5px; text-align: center;
      background: linear-gradient(180deg, #f5f6f8, #a2a6ad 45%, #e6e8eb 60%, #8b8f96);
      font: italic 900 13px/24px Arial, sans-serif; letter-spacing: .34em; color: #2a2c31; text-shadow: 0 1px 0 rgba(255,255,255,.6);
      box-shadow: 0 1px 2px rgba(0,0,0,.8), inset 0 1px 0 #fff; }
    .cr-model { position: absolute; left: 216px; top: 13px; font: italic 700 12px "Times New Roman", serif; color: #c9ccd3; letter-spacing: .04em; }
    .cr-spec { position: absolute; left: 512px; top: 16px; font: 700 7.5px Arial, sans-serif; letter-spacing: .14em; color: #9aa0aa; }

    
    .cr-window { position: absolute; border-radius: 6px; overflow: hidden; cursor: pointer;
      background: radial-gradient(ellipse at 50% 40%, #070a10, #010103 75%);
      box-shadow: 0 0 0 2px #000, 0 0 0 4px #8d9198, 0 0 0 5px #2a2b2f, inset 0 0 22px rgba(0,0,0,.95);
    }
    .cr-window canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .cr-mesh { position: absolute; inset: 0; pointer-events: none; opacity: .5;
      background: repeating-linear-gradient(0deg, rgba(0,0,0,.35) 0 1px, transparent 1px 3px),
                  repeating-linear-gradient(90deg, rgba(0,0,0,.22) 0 1px, transparent 1px 3px); }
    .cr-glass { position: absolute; inset: 0; pointer-events: none;
      background: linear-gradient(165deg, rgba(255,255,255,.13) 0%, rgba(255,255,255,.04) 30%, rgba(255,255,255,0) 31%),
                  linear-gradient(0deg, rgba(255,255,255,.03), transparent 40%);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.14), inset 0 0 16px rgba(0,0,0,.8); }

    
    .cr-gloss { position: absolute; inset: 0; border-radius: 12px; overflow: hidden; pointer-events: none; }
    .cr-shine { position: absolute; left: -60%; top: 0; width: 220%; height: 100%; will-change: transform;
      background: linear-gradient(105deg, transparent 36%, rgba(255,255,255,.035) 41%, rgba(255,255,255,.12) 47%, rgba(255,255,255,.05) 50%, transparent 53%, rgba(255,255,255,.055) 57%, transparent 60%); }
    #cr-root[data-radio="schelm"] .cr-shine { background: linear-gradient(105deg, transparent 38%, rgba(255,255,255,.05) 40%, rgba(255,255,255,.19) 47%, rgba(255,255,255,.05) 47.4%, transparent 51%, rgba(255,255,255,.08) 56%, transparent 56.6%); }
    #cr-root[data-q="0"] .cr-shine { display: none; }
    #cr-root[data-q="0"] .cr-bulb { animation: none; }
    
    .cr-sweep { position: absolute; left: -45%; top: 0; width: 45%; height: 100%; opacity: 0;
      background: linear-gradient(100deg, transparent 18%, color-mix(in srgb, var(--cr-led) 45%, transparent) 52%, rgba(255,255,255,.5) 70%, transparent 82%); }

    
    .cr-btn { position: absolute; height: 30px; border: 0; border-radius: 6px; cursor: pointer; padding: 0;
      font: 700 10px Arial, sans-serif; letter-spacing: .12em; color: #c3c7cf;
      background: linear-gradient(180deg, #35373c, #1a1b1f 55%, #111215);
      box-shadow: 0 0 0 1px #000, 0 0 0 2.5px #7d8189, 0 3px 4px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.18);
      transition: color .15s, text-shadow .15s; }
    .cr-btn:hover { color: #fff; }
    .cr-btn:active { transform: translateY(1px); box-shadow: 0 0 0 1px #000, 0 0 0 2.5px #6d7179, 0 1px 2px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.1); }
    .cr-btn.on { color: var(--cr-txt); text-shadow: 0 0 6px var(--cr-txt); }
    .cr-btn svg { width: 14px; height: 14px; fill: currentColor; display: block; margin: auto; }
    .cr-side { left: 744px; width: 74px; height: 34px; border-radius: 4px 14px 4px 14px; }

    .cr-rocker { position: absolute; left: 28px; top: 66px; width: 66px; height: 140px; border-radius: 33px;
      background: linear-gradient(90deg, #6f737a, #eef0f3 30%, #9a9ea5 55%, #d9dce0 75%, #6a6e75);
      box-shadow: 0 0 0 1px #000, 0 4px 6px rgba(0,0,0,.7); }
    .cr-rk { left: 6px; width: 54px; height: 62px; font-size: 13px; box-shadow: 0 0 0 1px #000, inset 0 1px 0 rgba(255,255,255,.18); }
    .cr-rk.up { top: 6px; border-radius: 27px 27px 6px 6px; }
    .cr-rk.dn { bottom: 6px; border-radius: 6px 6px 27px 27px; }
    .cr-rk:active { box-shadow: 0 0 0 1px #000, inset 0 2px 4px rgba(0,0,0,.6); }

    .cr-print { position: absolute; text-align: center; font: 700 8px Arial, sans-serif; letter-spacing: .2em; color: #8d939d; }
    .cr-pre { position: absolute; top: 322px; width: 62px; }
    .cr-pre .cr-print { position: static; font-size: 7.5px; letter-spacing: .14em; }
    .cr-preled { display: block; width: 16px; height: 3px; border-radius: 2px; margin: 3px auto 0; background: #26272c; }
    .cr-preled.on { background: var(--cr-led); box-shadow: 0 0 6px 1px var(--cr-led); }
    .cr-pre .cr-btn { left: 0; top: 18px; width: 62px; height: 32px; font-size: 13px; }

    .cr-trans { position: absolute; left: 572px; top: 336px; width: 148px; height: 42px; border-radius: 21px;
      background: linear-gradient(180deg, #f2f3f5, #9da1a8 45%, #e2e4e8 60%, #80848b);
      box-shadow: 0 0 0 1px #000, 0 4px 6px rgba(0,0,0,.7), inset 0 1px 0 #fff; }
    .cr-trans .cr-btn { top: 5px; width: 42px; height: 32px; border-radius: 16px; box-shadow: 0 0 0 1px #000, inset 0 1px 0 rgba(255,255,255,.18); }
    .cr-fine { position: absolute; top: 404px; font: 700 6.5px Arial, sans-serif; letter-spacing: .22em; color: #70767f; }

    
    .cr-top { position: absolute; top: 16px; right: 16px; display: flex; gap: 6px; z-index: 2; }
    .cr-top button { background: none; border: 0; color: #fff; cursor: pointer; padding: 6px; opacity: .75; display: grid; place-items: center; }
    .cr-top button:hover { opacity: 1; }
    .cr-top svg { width: 22px; height: 22px; fill: currentColor; }
    html.cr-open #bf-root, html.cr-open #bf-fab { display: none !important; }
    #cr-root .cr-chips, #cr-root .cr-top, #cr-root .cr-hint { transition: opacity .4s; }
    #cr-root.cine .cr-stage { top: 50%; }
    #cr-root.cine .cr-hint { display: none; }
    #cr-root.cine.idle .cr-chips, #cr-root.cine.idle .cr-top { opacity: 0; pointer-events: none; }
    #cr-root.cine.idle, #cr-root.cine.idle * { cursor: none !important; }
    .cr-top button.on { opacity: 1; color: var(--cr-led); }
    .cr-hint { position: absolute; left: 0; right: 0; bottom: 12px; text-align: center; font-size: 11px; color: rgba(255,255,255,.35); padding: 0 16px; }

    
    .cr-chips.cr-winterchips { top: 78px; }
    .cr-snow { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; display: none; }
    #cr-root.winter .cr-snow { display: block; }
    .cr-wdeco { display: none; pointer-events: none; }
    #cr-root.winter .cr-wdeco { display: block; }
    
    .cr-cap { position: absolute; height: 12px; border-radius: 8px 8px 3px 3px; z-index: 3;
      background: linear-gradient(180deg, #ffffff 0%, #eef5ff 55%, #cfdcee 100%);
      box-shadow: 0 3px 5px rgba(0,0,0,.35), inset 0 -2px 2px rgba(140,165,200,.45); }
    .cr-cap::before { content: ""; position: absolute; left: 0; right: 0; top: -9px; height: 12px;
      background:
        radial-gradient(ellipse 22px 10px at 22px 11px, #fff 60%, transparent 62%) 0 0 / 61px 12px repeat-x,
        radial-gradient(ellipse 15px 7px at 15px 11px, #f6faff 60%, transparent 62%) 33px 0 / 83px 12px repeat-x; }
    .cr-cap::after { content: ""; position: absolute; left: 0; right: 0; top: 10px; height: 10px;
      background: radial-gradient(ellipse 2.5px 7px at 50% 0, rgba(235,245,255,.95) 55%, transparent 60%) 0 0 / 47px 10px repeat-x; }
    
    .cr-lights { position: absolute; left: 70px; top: 4px; width: 860px; height: 44px; z-index: 4; overflow: visible; }
    .cr-bulb { position: absolute; width: 9px; height: 14px; margin-left: -4.5px; border-radius: 45% 45% 50% 50% / 40% 40% 60% 60%;
      background: var(--b); box-shadow: 0 0 8px 2px var(--b), 0 0 18px 4px color-mix(in srgb, var(--b) 45%, transparent);
      animation: cr-twinkle var(--t) ease-in-out infinite; animation-delay: var(--d);
    }
    .cr-bulbglow { inset: 0; }
    .cr-bulbglow i { position: absolute; width: 5px; height: 8px; margin: 3px 0 0 -2.5px; border-radius: 50%; background: rgba(255,255,255,.7);
      box-shadow: 0 0 10px 4px var(--b), 0 0 24px 8px color-mix(in srgb, var(--b) 40%, transparent); }
    .cr-bulb::before { content: ""; position: absolute; left: 1.5px; top: -4px; width: 6px; height: 5px; border-radius: 1px; background: #2e3a2c; }
    @keyframes cr-twinkle { 0%, 100% { opacity: 1 } 50% { opacity: .55 } }
    
    .cr-frost { position: absolute; inset: 0; pointer-events: none; display: none;
      background:
        radial-gradient(ellipse 22% 38% at 0 0, rgba(225,240,255,.16), transparent 70%),
        radial-gradient(ellipse 18% 32% at 100% 0, rgba(225,240,255,.12), transparent 70%),
        radial-gradient(ellipse 20% 34% at 0 100%, rgba(225,240,255,.1), transparent 70%),
        radial-gradient(ellipse 24% 40% at 100% 100%, rgba(225,240,255,.15), transparent 70%); }
    #cr-root.winter .cr-frost { display: block; }
    
    .cr-chips { position: absolute; top: 14px; left: 16px; right: 110px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; z-index: 2; }
    .cr-chips span { font: 700 10px Arial, sans-serif; letter-spacing: .2em; color: rgba(255,255,255,.4); margin-right: 2px; }
    .cr-chip { font: 700 11px Arial, sans-serif; letter-spacing: .08em; padding: 5px 11px; border-radius: 999px; cursor: pointer;
      border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.05); color: #bbb; }
    .cr-chip:hover { background: rgba(255,255,255,.1); color: #fff; }
    .cr-chips.cr-singchips { top: 46px; }
    .cr-singbtn::after { content: ""; position: absolute; left: 50%; bottom: 3px; width: 14px; height: 2px; margin-left: -7px;
      border-radius: 2px; background: rgba(255,255,255,.12); }
    #cr-root[data-sing="chorus"] .cr-singbtn::after { background: var(--cr-led); box-shadow: 0 0 6px var(--cr-led); width: 8px; margin-left: -4px; }
    #cr-root[data-sing="all"] .cr-singbtn::after { background: var(--cr-led); box-shadow: 0 0 6px var(--cr-led); }
    .cr-chip.on { background: var(--cr-led); color: #000; border-color: transparent; box-shadow: 0 0 12px var(--cr-led); }
    .cr-badge { cursor: pointer; white-space: nowrap; overflow: hidden; }

    
    .cr-small { font-size: 8.5px; letter-spacing: .1em; }
    .cr-round { border-radius: 50% !important; }
    .cr-oval { border-radius: 13px; }
    .cr-dot { position: absolute; margin: 0; width: 12px; }
    .cr-vled { position: absolute; width: 3px; height: 16px; border-radius: 2px; background: #2a2c31; }
    .cr-vled.on { background: var(--cr-led); box-shadow: 0 0 6px 1px var(--cr-led); }
    .cr-btn[data-p].on { color: var(--cr-txt); text-shadow: 0 0 6px var(--cr-txt); }
    .cr-brand { position: absolute; white-space: nowrap; cursor: pointer; }
    .cr-knob { position: absolute; border-radius: 50%;
      
      background: radial-gradient(circle at 36% 28%, rgba(255,255,255,.6), transparent 34%),
        radial-gradient(circle, transparent 60%, rgba(0,0,0,.5) 71%),
        repeating-radial-gradient(circle, rgba(0,0,0,.07) 0 1px, transparent 1px 3px),
        conic-gradient(from 25deg, #666a71, #eceef1 9%, #878b92 19%, #c3c6cb 33%, #4c5057 46%, #dde0e4 59%, #757980 69%, #b9bdc4 84%, #666a71);
      box-shadow: 0 0 0 3px #08080a, 0 5px 10px rgba(0,0,0,.8), inset 0 1px 1px rgba(255,255,255,.55); }
    .cr-knob::before { content: ""; position: absolute; inset: -8px; border-radius: 50%; pointer-events: none;
      border: 3px solid var(--cr-led); box-shadow: 0 0 14px 3px var(--cr-led), inset 0 0 8px var(--cr-led); opacity: .45; }
    .cr-ring { inset: -8px; border-radius: 50%; border: 3px solid color-mix(in srgb, var(--cr-led) 70%, #fff);
      box-shadow: 0 0 16px 4px var(--cr-led), inset 0 0 8px var(--cr-led), 0 0 46px 12px color-mix(in srgb, var(--cr-led) 32%, transparent); }
    .cr-knob.vol::after { content: ""; position: absolute; left: calc(50% - 1.5px); top: 8px; width: 3px; height: 16px; border-radius: 2px; pointer-events: none;
      background: var(--cr-led); box-shadow: 0 0 6px var(--cr-led); transform-origin: 1.5px calc(var(--ks) / 2 - 8px); transform: rotate(var(--cr-volrot, 0deg)); }
    .cr-kh { position: absolute; left: 0; width: 100%; height: 50%; border: 0; padding: 0; background: transparent; cursor: pointer;
      color: transparent; font: 700 16px Arial, sans-serif; }
    .cr-kh:hover { color: rgba(0,0,0,.55); }
    .cr-kh.up { top: 0; border-radius: 999px 999px 0 0; }
    .cr-kh.dn { bottom: 0; border-radius: 0 0 999px 999px; }
    .cr-multi { background: radial-gradient(circle, #1d1e22 0 35%, transparent 36%), radial-gradient(circle, transparent 60%, rgba(0,0,0,.5) 71%),
        conic-gradient(from 25deg, #666a71, #eceef1 9%, #878b92 19%, #c3c6cb 33%, #4c5057 46%, #dde0e4 59%, #757980 69%, #b9bdc4 84%, #666a71); }
    .cr-multi .cr-kh { top: 0; width: 50%; height: 100%; font-size: 22px; color: rgba(255,255,255,.35); }
    .cr-multi .cr-kh:hover { color: #fff; }
    .cr-multi .cr-kh.lf { left: 0; border-radius: 999px 0 0 999px; text-align: left; padding-left: 9%; }
    .cr-multi .cr-kh.rt { left: 50%; border-radius: 0 999px 999px 0; text-align: right; padding-right: 9%; }
    .cr-kc { position: absolute; left: 31%; top: 31%; width: 38%; height: 38%; border-radius: 50%; border: 0; cursor: pointer; padding: 0; z-index: 1;
      background: radial-gradient(circle at 40% 35%, #3a3c42, #0b0c0e); color: #d6dae0; box-shadow: 0 0 0 2px #000, 0 2px 4px rgba(0,0,0,.6); }
    .cr-kc:active { transform: translateY(1px); }
    .cr-kc svg { width: 46%; height: 46%; fill: currentColor; display: block; margin: auto; }
    .cr-flap { position: absolute; border-radius: 6px; background: var(--cr-brush), linear-gradient(180deg, #f1f3f5, #c2c5ca 55%, #d8dbdf);
      box-shadow: inset 0 0 0 1px rgba(0,0,0,.25), inset 0 2px 0 #fff, 0 2px 4px rgba(0,0,0,.3); }
    .cr-flap .cr-slot { position: absolute; left: 60px; right: 60px; top: 25px; height: 7px; border-radius: 4px; background: #08090b;
      box-shadow: inset 0 2px 3px #000, 0 1px 0 rgba(255,255,255,.8); }
    .cr-flap span { position: absolute; left: 0; right: 0; top: 7px; text-align: center; font: italic 700 10px Arial, sans-serif; letter-spacing: .3em; color: hsl(212, 70%, 40%); }
    .cr-flap em { position: absolute; left: 0; right: 0; bottom: 6px; text-align: center; font: 700 6.5px Arial, sans-serif; letter-spacing: .3em; color: #5a5f67; }
    .cr-hrocker .cr-rk { font-size: 9px; }
    .cr-hrocker .cr-rk:first-child { border-radius: 16px 4px 4px 16px; }
    .cr-hrocker .cr-rk:last-child { border-radius: 4px 16px 16px 4px; }

    
    #cr-root[data-radio="zorblock"] .cr-unit { background: var(--cr-brush), linear-gradient(180deg, #fbfbfc, #c9ccd1 35%, #e4e6e9 60%, #a4a8ae); }
    #cr-root[data-radio="zorblock"] .cr-face { background: var(--cr-brush), linear-gradient(180deg, #dcdfe3 0%, #b4b8be 48%, #caced3 100%);
      box-shadow: inset 0 0 0 1px rgba(0,0,0,.35), inset 0 2px 0 rgba(255,255,255,.7); }
    #cr-root[data-radio="zorblock"] .cr-btn { background: linear-gradient(180deg, #fafbfc, #c3c6cb 60%, #aeb2b8); color: #22252a; text-shadow: none;
      box-shadow: 0 0 0 1px #6b6f76, 0 2px 3px rgba(0,0,0,.35), inset 0 1px 0 #fff; }
    #cr-root[data-radio="zorblock"] .cr-btn.on { color: hsl(212, 90%, 42%); }
    #cr-root[data-radio="zorblock"] .cr-btn.cr-src { color: #fff; font-size: 9px;
      background: radial-gradient(circle at 40% 35%, #3a74c4, #0b1f3f 72%);
      box-shadow: 0 0 0 3px #d9dce0, 0 0 0 5px #6b6f76, 0 0 5px 5px var(--cr-led); }
    .cr-srcglow { border-radius: 50%; box-shadow: 0 0 0 5px color-mix(in srgb, var(--cr-led) 75%, #fff), 0 0 22px 9px var(--cr-led), 0 0 50px 16px color-mix(in srgb, var(--cr-led) 35%, transparent); }
    #cr-root[data-radio="zorblock"] .cr-print, #cr-root[data-radio="zorblock"] .cr-fine, #cr-root[data-radio="zorblock"] .cr-spec { color: #3d4148; }
    #cr-root[data-radio="zorblock"] .cr-model { color: #1f2227; font-size: 11px; }
    #cr-root[data-radio="zorblock"] .cr-brand { font: italic 900 22px Arial, sans-serif; letter-spacing: .12em; color: #1d2024; }
    #cr-root[data-radio="zorblock"] .cr-brand::before { content: ""; display: inline-block; width: 36px; height: 15px; margin-right: 8px;
      background: repeating-linear-gradient(115deg, #1d2024 0 3px, transparent 3px 7px); }
    #cr-root[data-radio="zorblock"] .cr-window { border-radius: 3px; box-shadow: 0 0 0 2px #000, 0 0 0 5px #2b2e34, 0 0 0 6px #8a8e95, inset 0 0 22px rgba(0,0,0,.95); }

    
    #cr-root[data-radio="maggar"] .cr-unit { background: var(--cr-brush), linear-gradient(180deg, #8a8e95, #3d4046 30%, #6c7077 60%, #2b2e33); }
    #cr-root[data-radio="maggar"] .cr-face { background: var(--cr-brush), linear-gradient(180deg, #26282c, #141518 60%, #1d1f23); }
    #cr-root[data-radio="maggar"] .cr-btn { background: linear-gradient(180deg, #1c1d20, #0c0d0f); color: hsl(135, 80%, 62%);
      text-shadow: 0 0 6px hsla(135, 90%, 55%, .8); box-shadow: 0 0 0 1px #000, 0 0 0 2px #50545b, 0 2px 3px rgba(0,0,0,.7); }
    #cr-root[data-radio="maggar"] .cr-btn.on { color: var(--cr-txt); text-shadow: 0 0 6px var(--cr-txt); }
    #cr-root[data-radio="maggar"] .cr-brand { font: 900 19px "Times New Roman", serif; letter-spacing: .26em; color: #eef0f3; text-shadow: 0 1px 0 #000; }
    #cr-root[data-radio="maggar"] .cr-window { border-radius: 4px; box-shadow: 0 0 0 2px #000, 0 0 0 3px var(--cr-led), 0 0 0 6px #121316, inset 0 0 22px rgba(0,0,0,.95); }
    #cr-root[data-radio="maggar"] .cr-rocker, #cr-root[data-radio="maggar"] .cr-trans { background: linear-gradient(90deg, #3a3d42, #7d8189 40%, #3a3d42); }

    
    #cr-root[data-radio="kaegic"] .cr-face { background: var(--cr-brush), linear-gradient(180deg, #eceef1, #b9bcc2 45%, #d5d8dc 70%, #a6aab0);
      box-shadow: inset 0 0 0 1px rgba(0,0,0,.35), inset 0 2px 0 rgba(255,255,255,.8); }
    #cr-root[data-radio="kaegic"] .cr-btn { background: linear-gradient(180deg, #fafbfc, #c3c6cb 60%, #aeb2b8); color: #22252a; text-shadow: none;
      box-shadow: 0 0 0 1px #6b6f76, 0 2px 3px rgba(0,0,0,.35), inset 0 1px 0 #fff; }
    #cr-root[data-radio="kaegic"] .cr-btn.on { color: hsl(198, 95%, 36%); }
    #cr-root[data-radio="kaegic"] .cr-print, #cr-root[data-radio="kaegic"] .cr-fine, #cr-root[data-radio="kaegic"] .cr-spec { color: #3d4148; }
    #cr-root[data-radio="kaegic"] .cr-model { color: #1f2227; }
    #cr-root[data-radio="kaegic"] .cr-brand { font: italic 900 26px Arial, sans-serif; letter-spacing: .06em; color: #15171a; }
    #cr-root[data-radio="kaegic"] .cr-window { border-radius: 12px;
      box-shadow: 0 0 0 2px #000, 0 0 0 4px #4b4f56, 0 2px 0 5px rgba(255,255,255,.7), inset 0 0 22px #000; }

    
    #cr-root[data-radio="schelm"] .cr-unit { background: var(--cr-brush), linear-gradient(180deg, #d9dbde, #8d9198 30%, #c3c6cb 55%, #5b5f66); }
    #cr-root[data-radio="schelm"] .cr-face { 
      background: linear-gradient(174deg, rgba(255,255,255,.17) 0%, rgba(255,255,255,.05) 24%, transparent 24.4%),
        linear-gradient(0deg, rgba(150,170,205,.09), transparent 16%), radial-gradient(ellipse 60% 80% at 50% 0%, #202126, #030304 70%); }
    #cr-root[data-radio="schelm"] .cr-btn { background: linear-gradient(180deg, #1b1c20, #08080a); color: #d6dae0;
      box-shadow: 0 0 0 1px #000, 0 0 0 2px color-mix(in srgb, var(--cr-led) 60%, transparent), 0 0 9px color-mix(in srgb, var(--cr-led) 40%, transparent); }
    #cr-root[data-radio="schelm"] .cr-badge { background: linear-gradient(180deg, #e9eaec, #9fa3aa); }
    #cr-root[data-radio="schelm"] .cr-window { border-radius: 16px 16px 6px 6px;
      box-shadow: 0 0 0 2px #000, 0 0 0 4px #1d1f24, 0 0 0 5px rgba(255,255,255,.18), inset 0 0 18px #000; }
  `;
  document.head.appendChild(style);

  const ICON = `<svg role="img" height="16" width="16" viewBox="0 0 16 16" fill="currentColor"><path fill-rule="evenodd" d="M0 3.5A1.5 1.5 0 0 1 1.5 2h13A1.5 1.5 0 0 1 16 3.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 12.5v-9zM4 4.5v4.5h8V4.5H4zm1 1.5h1v2H5zm2-1h1v3H7zm2 .5h1v2.5H9zM1.5 5h1.5v1.5H1.5zm11.5 0h1.5v1.5H13zM4 10.5v1.5h1.8v-1.5zm3.1 0v1.5h1.8v-1.5zm3.1 0v1.5H12v-1.5z"/></svg>`;
  const I = {
    prev: `<svg viewBox="0 0 24 24"><path d="M6 5h2.5v14H6zM20 5v14L9.5 12z"/></svg>`,
    play: `<svg viewBox="0 0 24 24"><path d="M3 5v14l9-7zM14 5h3v14h-3zm5 0h3v14h-3z"/></svg>`,
    next: `<svg viewBox="0 0 24 24"><path d="M15.5 5H18v14h-2.5zM4 5v14l10.5-7z"/></svg>`,
    close: `<svg viewBox="0 0 24 24"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z"/></svg>`,
    full: `<svg viewBox="0 0 24 24"><path d="M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z"/></svg>`,
  };

  const px = (x, y, w, h) => `left:${x}px;top:${y}px;${w != null ? `width:${w}px;` : ""}${h != null ? `height:${h}px;` : ""}`;
  const B = (a, label, x, y, w, h, cls = "", title = "") =>
    `<button class="cr-btn ${cls}" data-a="${a}" style="${px(x, y, w, h)}" title="${title}">${label}</button>`;
  const PRE = (i, x, y, w, h, cls = "") =>
    `<button class="cr-btn ${cls}" data-p="${i}" style="${px(x, y, w, h)}" title="Preset ${i + 1}: ${THEMES[i].name}">${i + 1}</button>`;
  const WIN = (x, y, w, h) => `<i class="cr-bl cr-wspill" style="${px(x, y, w, h)}"></i><div class="cr-window" data-a="disp" title="Change text display (D)" style="${px(x, y, w, h)}">
      <canvas class="cr-lcd"></canvas><div class="cr-mesh"></div><div class="cr-frost"></div><div class="cr-glass"></div></div>`;
  const VOLKNOB = (x, y, d) => `<div class="cr-knob vol" style="${px(x, y, d, d)}--ks:${d}px"><i class="cr-bl cr-ring"></i>
      <button class="cr-kh up" data-v="1" title="Volume up">+</button><button class="cr-kh dn" data-v="-1" title="Volume down">−</button></div>`;
  const MULTI = (x, y, d) => `<div class="cr-knob cr-multi" style="${px(x, y, d, d)}"><i class="cr-bl cr-ring"></i>
      <button class="cr-kh lf" data-a="prev" title="Back">‹</button><button class="cr-kh rt" data-a="next" title="Next">›</button>
      <button class="cr-kc" data-a="play" title="Play/Pause">${I.play}</button></div>`;
  const PR = (t, x, y, w, extra = "") => `<div class="cr-print" style="${px(x, y, w)}${extra}">${t}</div>`;
  const FINE = (t, x, y, extra = "") => `<div class="cr-fine" style="${px(x, y)}${extra}">${t}</div>`;
  const TRANS = (x, y) => `<div class="cr-trans" style="${px(x, y)}">
      <button class="cr-btn" data-a="prev" style="left:6px" title="Back">${I.prev}</button>
      <button class="cr-btn" data-a="play" style="left:53px" title="Play/Pause">${I.play}</button>
      <button class="cr-btn" data-a="next" style="left:100px" title="Next">${I.next}</button></div>`;
  const SIX = [0, 1, 2, 3, 4, 5];

  const FACES = {

    glarmy: (r) => `
      <div class="cr-pill" style="left:20px" data-a="power" title="Power off"><i class="cr-bl cr-ledglow"></i><span>PWR · OFF</span></div>
      <div class="cr-model">${r.model}</div>
      <div class="cr-badge" data-a="radio" title="Next radio (R)">${r.brand}</div>
      <div class="cr-spec">${r.spec}</div>
      <div class="cr-pill" style="left:620px" data-a="mode" title="Change display mode (M)"><i class="cr-bl cr-ledglow"></i><span>MODE</span></div>
      <div class="cr-rocker">
        <button class="cr-btn cr-rk up" data-v="1" title="Volume up">▲</button>
        <button class="cr-btn cr-rk dn" data-v="-1" title="Volume down">▼</button>
      </div>
      ${PR("VOLUME", 18, 214, 86)}
      ${B("att", "ATT", 30, 240, 62, 30, "", "Mute")}
      ${B("sing", "SING", 30, 292, 62, 30, "cr-singbtn", "Lyrics: Chorus / Lyrics / Off (L)")}
      ${WIN(120, 46, 600, 270)}
      ${B("theme", "THEME", 744, 66, 74, 34, "cr-side", "Next colour")}
      ${B("beat", "BEAT", 744, 114, 74, 34, "cr-side", "LED strips on beat")}
      ${B("rpt", "RPT", 744, 162, 74, 34, "cr-side", "Repeat")}
      ${B("shuf", "SHUF", 744, 210, 74, 34, "cr-side", "Shuffle")}
      ${SIX.map((i) => `<div class="cr-pre" style="left:${120 + i * 72}px">
        <div class="cr-print">${THEMES[i].name}</div><i class="cr-preled" data-led="${i}"></i>${PRE(i, 0, 18, 62, 32)}</div>`).join("")}
      ${B("disp", "DISP", 30, 340, 62, 30, "", "Text display (D)")}
      ${TRANS(572, 336)}
      ${B("heart", "♥", 748, 340, 62, 30, "", "Save song")}
      <div class="cr-strip" style="left:120px;width:422px"><i class="cr-bl cr-ledglow"></i></div>
      <div class="cr-strip" style="left:572px;width:148px"><i class="cr-bl cr-ledglow"></i></div>
      ${FINE(r.fine[0], 122, 404)}${FINE(r.fine[1], 574, 404)}`,

    zorblock: (r) => `
      <div class="cr-flap" style="${px(100, 6, 640, 56)}"><span>IN-DASH CD CHANGER</span><div class="cr-slot"></div><em>COMPACT DISC · MP3 · WMA</em></div>
      ${B("power", "PWR", 22, 12, 42, 42, "cr-round cr-small", "Power off")}
      ${B("radio", "OPEN", 766, 16, 56, 32, "cr-small", "Next radio (R)")}
      <i class="cr-bl cr-srcglow" style="${px(13, 78, 76, 76)}"></i>
      ${B("mode", "SOURCE", 13, 78, 76, 76, "cr-round cr-src", "Display mode (M)")}
      ${B("theme", "COLOR", 16, 168, 70, 26, "cr-small", "Next colour")}
      <button class="cr-btn cr-small" data-v="1" style="${px(22, 206, 58, 30)}" title="Volume up">▲</button>
      <button class="cr-btn cr-small" data-v="-1" style="${px(22, 240, 58, 30)}" title="Volume down">▼</button>
      ${PR("VOL", 16, 276, 70)}
      ${B("att", "ATT", 16, 292, 70, 26, "cr-small", "Mute")}
      ${B("sing", "SING", 16, 326, 70, 26, "cr-small cr-singbtn", "Lyrics: Chorus / Lyrics / Off (L)")}
      ${WIN(100, 72, 640, 246)}
      ${SIX.map((i) => `<i class="cr-vled" data-led="${i}" style="${px(752, 82 + i * 40)}"></i>${PRE(i, 760, 74 + i * 40, 62, 32, "cr-small")}`).join("")}
      ${[["disp", "DISP"], ["prev", I.prev], ["play", I.play], ["next", I.next], ["rpt", "RPT"], ["shuf", "SHUF"], ["beat", "BEAT"], ["heart", "♥"]]
        .map(([a, l], i) => B(a, l, 100 + i * 81, 332, 72, 28, "cr-small")).join("")}
      ${FINE(r.fine[0], 100, 376)}
      <div class="cr-model" style="${px(100, 390)}">${r.model}</div>
      <div class="cr-brand" data-a="radio" title="Next radio (R)" style="${px(540, 378)}">${r.brand}</div>
      ${FINE(r.fine[1], 770, 404)}`,

    maggar: (r) => `
      <div class="cr-brand" data-a="radio" title="Next radio (R)" style="${px(0, 10, 840)}text-align:center">${r.brand}</div>
      <div class="cr-model" style="${px(64, 16)}">${r.model}</div>
      <div class="cr-spec" style="${px(610, 20)}">${r.spec}</div>
      ${WIN(62, 46, 716, 254)}
      ${[["power", "PWR"], ["theme", "COLOR"], ["beat", "BEAT"], ["rpt", "RPT"], ["shuf", "SHUF"]]
        .map(([a, l], i) => B(a, l, 8, 50 + i * 50, 44, 38, "cr-small")).join("")}
      ${B("sing", "SING", 8, 300, 44, 38, "cr-small cr-singbtn", "Lyrics: Chorus / Lyrics / Off (L)")}
      ${SIX.map((i) => `<i class="cr-vled" data-led="${i}" style="${px(786, 54 + i * 42)}"></i>${PRE(i, 792, 46 + i * 42, 40, 32, "cr-small")}`).join("")}
      ${B("mode", "SOURCE", 62, 316, 78, 34, "cr-small", "Display mode (M)")}
      ${B("disp", "DISP", 148, 316, 58, 34, "cr-small", "Text display (D)")}
      <div class="cr-rocker cr-hrocker" style="${px(216, 314, 150, 38)}">
        <button class="cr-btn cr-rk" data-v="-1" style="${px(5, 5, 68, 28)}" title="Volume down">VOL −</button>
        <button class="cr-btn cr-rk" data-v="1" style="${px(77, 5, 68, 28)}" title="Volume up">VOL +</button></div>
      ${B("att", "ATT", 376, 316, 56, 34, "cr-small", "Mute")}
      ${TRANS(558, 312)}
      ${B("heart", "♥", 716, 316, 60, 34, "", "Save song")}
      ${FINE(r.fine[0], 62, 374)}${FINE(r.fine[1], 660, 374)}`,

    kaegic: (r) => `
      <div class="cr-brand" data-a="radio" title="Next radio (R)" style="${px(152, 14)}">${r.brand}</div>
      <div class="cr-model" style="${px(270, 26)}">${r.model}</div>
      <div class="cr-spec" style="${px(152, 56)}">${r.spec}</div>
      ${B("power", "OPEN · OFF", 556, 18, 100, 26, "cr-small", "Power off")}
      ${B("mode", "BAND", 664, 18, 62, 26, "cr-small", "Display mode (M)")}
      ${VOLKNOB(24, 92, 108)}
      ${PR("VOLUME", 18, 216, 120)}
      ${WIN(150, 82, 540, 160)}
      ${MULTI(708, 92, 108)}
      ${PR("MULTI-CONTROL", 702, 216, 120)}
      ${SIX.map((i) => `<i class="cr-preled cr-dot" data-led="${i}" style="${px(150 + i * 92 + 35, 258)}"></i>${PRE(i, 150 + i * 92, 266, 82, 26, "cr-small cr-oval")}`).join("")}
      ${[["disp", "DISP"], ["theme", "COLOR"], ["beat", "BEAT"], ["rpt", "RPT"], ["shuf", "SHUF"], ["att", "ATT"], ["heart", "♥"]]
        .map(([a, l], i) => B(a, l, 150 + i * 78, 306, 70, 24, "cr-small")).join("")}
      ${B("sing", "SING", 696, 306, 70, 24, "cr-small cr-singbtn", "Lyrics: Chorus / Lyrics / Off (L)")}
      <div class="cr-strip" style="${px(150, 346, 540)}"><i class="cr-bl cr-ledglow"></i></div>
      ${FINE(r.fine[0], 150, 374)}${FINE(r.fine[1], 600, 374)}`,

    schelm: (r) => `
      ${B("power", "PWR", 22, 22, 40, 40, "cr-round cr-small", "Power off")}
      ${B("mode", "SRC", 778, 22, 40, 40, "cr-round cr-small", "Display mode (M)")}
      <div class="cr-badge" data-a="radio" title="Next radio (R)" style="${px(345, 20, 150, 24)}">${r.brand}</div>
      <div class="cr-model" style="${px(200, 56)}">${r.spec}</div>
      <div class="cr-spec" style="${px(578, 60)}">${r.fine[1]}</div>
      ${VOLKNOB(22, 128, 120)}
      ${PR("VOLUME", 22, 264, 120)}
      ${MULTI(698, 128, 120)}
      ${PR("MULTI-CONTROL", 698, 264, 120)}
      ${WIN(200, 80, 440, 200)}
      ${B("disp", "DISP", 152, 100, 40, 32, "cr-small")}
      ${B("theme", "CLR", 152, 144, 40, 32, "cr-small", "Next colour")}
      ${B("att", "ATT", 152, 188, 40, 32, "cr-small", "Mute")}
      ${B("sing", "SING", 152, 232, 40, 32, "cr-small cr-singbtn", "Lyrics: Chorus / Lyrics / Off (L)")}
      ${B("beat", "BEAT", 648, 100, 40, 32, "cr-small")}
      ${B("rpt", "RPT", 648, 144, 40, 32, "cr-small")}
      ${B("shuf", "SHF", 648, 188, 40, 32, "cr-small")}
      ${SIX.map((i) => PRE(i, 200 + i * 75, 300, 65, 24, "cr-small")).join("")}
      ${B("heart", "♥", 395, 338, 50, 24, "", "Save song")}
      ${FINE(r.fine[0], 0, 388, "width:840px;text-align:center")}`,
  };

  const LIGHTS = (() => {
    const cols = ["#ff3b3b", "#ffd23f", "#33d17a", "#3fa9ff", "#ff7ad9"];
    const N = 23, W = 860;

    const pts = [];
    for (let k = 0; k <= 200; k++) {
      const x = (k / 200) * W, seg = (x / W) * 5, f = seg - Math.floor(seg);
      pts.push([x, 4 + Math.sin(f * Math.PI) * 14]);
    }
    const wire = "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");
    const yAt = (x) => { const seg = (x / W) * 5, f = seg - Math.floor(seg); return 4 + Math.sin(f * Math.PI) * 14; };
    const bulbs = [], glows = [];
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N) * W;
      glows.push(`<i style="left:${x.toFixed(1)}px;top:${(yAt(x) + 3).toFixed(1)}px;--b:${cols[i % cols.length]}"></i>`);
      bulbs.push(`<i class="cr-bulb" style="left:${x.toFixed(1)}px;top:${(yAt(x) + 3).toFixed(1)}px;--b:${cols[i % cols.length]};--t:${(2.2 + (i * 7) % 5 * 0.45).toFixed(2)}s;--d:${(-(i * 0.37) % 3).toFixed(2)}s"></i>`);
    }
    return `<div class="cr-lights cr-wdeco"><svg width="${W}" height="40" style="position:absolute;left:0;top:0;overflow:visible">
      <path d="${wire}" fill="none" stroke="#1f2a1e" stroke-width="2"/></svg>${bulbs.join("")}<div class="cr-bl cr-bulbglow">${glows.join("")}</div></div>`;
  })();

  const root = document.createElement("div");
  root.id = "cr-root";
  root.innerHTML = `
    <div class="cr-ambient"></div>
    <canvas class="cr-snow"></canvas>
    <div class="cr-chips"><span>RADIO</span>${RADIOS.map((r, i) => `<button class="cr-chip" data-r="${i}" title="${r.model}">${r.brand}</button>`).join("")}</div>
    <div class="cr-chips cr-singchips"><span>SING</span>${SING.map((m) => `<button class="cr-chip" data-sing="${m}" title="Lyrics on display (L)">${SING_NAME[m]}</button>`).join("")}</div>
    <div class="cr-chips cr-winterchips"><span>WINTER</span><button class="cr-chip" data-winter="1" title="Snow and fairy lights (W)">❄ ON</button><button class="cr-chip" data-winter="0" title="Snow and fairy lights (W)">OFF</button></div>
    <div class="cr-top">
      <button data-a="full" title="Fullscreen (F)">${I.full}</button>
      <button data-a="close" title="Close (Esc)">${I.close}</button>
    </div>
    <div class="cr-stage">
      <div class="cr-dash"></div>
      <div class="cr-trim"></div>
      ${LIGHTS}
      <div class="cr-hole"><div class="cr-unit"><div class="cr-face"></div><div class="cr-gloss"><div class="cr-sweep"></div><div class="cr-shine"></div></div></div></div>
      <div class="cr-cap cr-wdeco" style="left:66px;top:50px;width:868px;height:8px"></div>
    </div>
    <div class="cr-hint">F = Fullscreen · R = Switch radio · L = Sing mode · M = Mode · Keys 1–9, 0 = Colour · W = Winter · Mouse wheel = Volume · Click display = Text display · ←/→ Seek · Esc closes</div>
  `;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const stage = $(".cr-stage");
  const ambient = $(".cr-ambient");
  let lcd, ctx, beatEls = [];

  const glow = document.createElement("canvas"), gctx = glow.getContext("2d", { alpha: false });

  const still = document.createElement("canvas"), stillX = still.getContext("2d", { alpha: false });

  (function grain() {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const x = cv.getContext("2d");
    const img = x.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const k = ((110 + Math.random() * 40) / 127.5 - 1) * 0.5;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = k > 0 ? 255 : 0;
      img.data[i + 3] = 255 * (k > 0 ? (0.17 * k) / 0.83 : -k);
    }
    x.putImageData(img, 0, 0);
    try { root.style.setProperty("--cr-grain", `url(${cv.toDataURL()})`); } catch (_) {}
  })();

  (function brush() {
    const cv = document.createElement("canvas"), N = 512;
    cv.width = cv.height = N;
    const x = cv.getContext("2d"), img = x.createImageData(N, N);
    for (let r = 0; r < N; r++) {
      const row = Math.random() * 2 - 1, k1 = 1 + Math.floor(Math.random() * 3), k2 = 3 + Math.floor(Math.random() * 5), a = Math.random() * 6.28, b = Math.random() * 6.28;
      for (let c = 0; c < N; c++) {
        const t = (c / N) * 6.2832, v = row * 0.6 + Math.sin(t * k1 + a) * 0.25 * row + Math.sin(t * k2 + b) * 0.15, i = (r * N + c) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0 ? 255 : 0;
        img.data[i + 3] = Math.abs(v) * (v > 0 ? 34 : 24);
      }
    }
    x.putImageData(img, 0, 0);
    root.style.setProperty("--cr-brush", `url(${cv.toDataURL()}) 0 0 / 512px 512px`);
  })();

  let DW = 600, DH = 270;
  const ROWS = 7;
  const GAP = 18;
  const NB = 20;
  const FREQ = ["60", "120", "250", "500", "1k", "2k", "4k", "8k", "16k"];
  let K = 1;

  let ghostPath = new Path2D(), TXT = null, LAY = null;

  const F57 = {
    A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [28, 18, 17, 17, 17, 18, 28],
    E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
    I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
    M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
    Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
    Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
    "Ä": [10, 0, 14, 17, 31, 17, 17], "Ö": [10, 0, 14, 17, 17, 17, 14], "Ü": [10, 0, 17, 17, 17, 17, 14], "ß": [12, 18, 18, 22, 17, 17, 22],
    0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
    4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
    8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
    " ": [0, 0, 0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 0, 12, 12], ",": [0, 0, 0, 0, 12, 4, 8], ":": [0, 12, 12, 0, 12, 12, 0],
    ";": [0, 12, 12, 0, 12, 4, 8], "-": [0, 0, 0, 14, 0, 0, 0], "+": [0, 4, 4, 31, 4, 4, 0], "!": [4, 4, 4, 4, 4, 0, 4],
    "?": [14, 17, 1, 2, 4, 0, 4], "'": [4, 4, 8, 0, 0, 0, 0], "’": [4, 4, 8, 0, 0, 0, 0], '"': [10, 10, 0, 0, 0, 0, 0],
    "(": [2, 4, 8, 8, 8, 4, 2], ")": [8, 4, 2, 2, 2, 4, 8], "[": [14, 8, 8, 8, 8, 8, 14], "]": [14, 2, 2, 2, 2, 2, 14],
    "/": [0, 1, 2, 4, 8, 16, 0], "&": [12, 18, 20, 8, 21, 18, 13], "|": [4, 4, 4, 4, 4, 4, 4], "<": [2, 4, 8, 16, 8, 4, 2],
    ">": [8, 4, 2, 1, 2, 4, 8], "#": [10, 10, 31, 10, 31, 10, 10], "*": [0, 4, 21, 14, 21, 4, 0], "_": [0, 0, 0, 0, 0, 0, 31],
    "=": [0, 0, 31, 0, 31, 0, 0], "%": [24, 25, 2, 4, 8, 19, 3], "$": [4, 15, 20, 14, 5, 30, 4], "@": [14, 17, 1, 13, 21, 21, 14],
    "♥": [0, 10, 31, 31, 14, 4, 0], "♪": [6, 5, 4, 4, 12, 28, 24], "~": [0, 0, 8, 21, 2, 0, 0], "°": [12, 18, 18, 12, 0, 0, 0],
  };
  const glyphCv = document.createElement("canvas");
  const glyphX = glyphCv.getContext("2d", { willReadFrequently: true });
  const glyphCache = new Map();

  function glyph(ch) {
    let g = glyphCache.get(ch);
    if (g) return g;
    let rows = F57[ch];
    if (!rows) {
      const base = ch.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
      if (base.length === 1 && F57[base]) rows = F57[base];
    }
    if (rows) {
      const cols = [];
      for (let c = 0; c < 5; c++) {
        let m = 0;
        for (let r = 0; r < 7; r++) if (rows[r] & (16 >> c)) m |= 1 << r;
        cols.push(m);
      }
      g = { w: 5, cols };
    } else {

      const font = "bold 8px Arial, sans-serif";
      glyphX.font = font;
      const w = clamp(Math.ceil(glyphX.measureText(ch).width), 3, 9);
      glyphCv.width = w; glyphCv.height = 7;
      glyphX.font = font;
      glyphX.fillStyle = "#fff";
      glyphX.textBaseline = "alphabetic";
      glyphX.fillText(ch, 0, 7);
      const d = glyphX.getImageData(0, 0, w, 7).data;
      const cols = [];
      for (let c = 0; c < w; c++) {
        let m = 0;
        for (let r = 0; r < 7; r++) if (d[(r * w + c) * 4 + 3] > 110) m |= 1 << r;
        cols.push(m);
      }
      g = { w, cols };
    }
    glyphCache.set(ch, g);
    return g;
  }
  const bmCache = new Map();
  function bitmap(str) {
    let b = bmCache.get(str);
    if (b) return b;
    const colMasks = [];
    for (const ch of str) {
      const g = glyph(ch);
      colMasks.push(...g.cols, 0);
    }
    if (colMasks.length) colMasks.pop();
    const w = Math.max(1, colMasks.length);
    const bits = new Uint8Array(w * ROWS);
    for (let c = 0; c < colMasks.length; c++)
      for (let r = 0; r < ROWS; r++) if (colMasks[c] & (1 << r)) bits[r * w + c] = 1;
    b = { w, bits };
    if (bmCache.size > 60) bmCache.delete(bmCache.keys().next().value);
    bmCache.set(str, b);
    return b;
  }

  function dotsInto(bm, start, x0, y0, pitch, size, cols) {
    for (let col = 0; col < cols; col++) {
      const sx = col + start;
      if (sx < 0 || sx >= bm.w) continue;
      for (let r = 0; r < ROWS; r++) if (bm.bits[r * bm.w + sx]) ctx.rect(x0 + col * pitch, y0 + r * pitch, size, size);
    }
  }

  const BOOT = 0.6;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let isOpen = false, closing = 0, bootT = 9;
  let mounted = "", dropE = 0, shownMode = null, vizA = 1;
  let pal = null, cov = null;
  let token = 0, needsLoad = true;
  let A = null, segIdx = 0, sim = false;
  let events = [], evIdx = 0, lastProg = 0;
  let E = 0, kickE = 0, onsetE = 0, bright = 0.5;
  const chroma = new Float32Array(12).fill(0.5), chromaT = new Float32Array(12).fill(0.5);
  const bands = new Float32Array(NB), peaks = new Float32Array(NB), peakHold = new Float32Array(NB), peakVel = new Float32Array(NB);
  const noise = new Float32Array(NB + 2).fill(0.5);
  const lvl = new Float32Array(2), lvlPk = new Float32Array(2), lvlHold = new Float32Array(2), lvlVel = new Float32Array(2);
  let msg = null;
  let scr = { key: "", pos: 0, hold: 0 };
  let songText = "AUX MODE", albumText = "AUX MODE";
  let st = { shuf: false, rpt: 0, mute: false, heart: false, vol: 0.5 };
  let ledP = 0.4;
  let simNextBeat = 0, simNextChroma = 0;
  let lastT = performance.now();
  let barCount = 0, demoIdx = 0, demoSince = performance.now();

  const curMode = () => (S.mode === "demo" ? DEMO_LIST[demoIdx] : S.mode);
  function nextDemo() {
    demoIdx = (demoIdx + 1) % DEMO_LIST.length;
    demoSince = performance.now();
  }

  function onBeat(bar, drop) {
    kickE = Math.max(kickE, bar ? 1 : 0.7);
    if (drop && S.beatLed) onDrop();
    const m = curMode();
    if (m === "dolphin" && (bar ? Math.random() < 0.85 : Math.random() < 0.12)) startJump(bar ? E + 0.3 * Math.random() : 0.2);
    if (!bar) return;
    barCount++;
    if (S.mode === "demo" && barCount % 8 === 0) nextDemo();
  }

  function onDrop() {
    dropE = 1;
    if (curMode() === "dolphin") { startJump(1); startJump(1); startJump(1); }
    $(".cr-sweep").animate([{ opacity: 0, transform: "translateX(0)" }, { opacity: 1, offset: 0.2 }, { opacity: 0, transform: "translateX(330%)" }], { duration: 620, easing: "cubic-bezier(.2,.6,.4,1)" });
    if (calm.matches) return;
    stage.animate([{ translate: "0 0" }, { translate: "0 7px", offset: 0.1 }, { translate: "0 -4px", offset: 0.3 }, { translate: "0 2px", offset: 0.55 }, { translate: "0 0" }], { duration: 430, easing: "ease-out" });
  }

  const playing = () => { try { return Spicetify.Player.isPlaying(); } catch (_) { return false; } };
  const progress = () => { try { return Spicetify.Player.getProgress() || 0; } catch (_) { return 0; } };
  const duration = () => {
    try { return Spicetify.Player.getDuration() || Number(Spicetify.Player.data?.item?.duration?.milliseconds) || 0; }
    catch (_) { return 0; }
  };
  const fmt = (ms) => {
    const s = Math.floor(Math.max(0, ms || 0) / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  const flash = (text, ms = 1600) => { msg = { text: String(text).toUpperCase(), until: performance.now() + ms }; };

  function themeDef() {
    const t = THEMES[S.theme] || THEMES[0];
    if (!t.cover) return t;
    if (!cov || cov.grey) return { ...THEMES[1], name: "COVER" };
    const a = cov.h1 * 360, b = cov.h2 * 360;
    return { name: "COVER", txt: [mixHue(a, b, 0.25), 0.9, 0.78], lo: [a, 0.95, 0.55], mid: [mixHue(a, b, 0.5), 0.95, 0.62], hi: [b, 0.95, 0.7],
      grid: [a, 0.7, 0.45], led: [a, 1, 0.58] };
  }

  const DEFKEYS = ["txt", "lo", "mid", "hi", "grid", "led"];
  let defNow = null, defFrom = null, defTo = null, defT = 1, palN = 0;
  function applyTheme() {
    const to = themeDef();
    if (!defNow || !isOpen) { defT = 1; defTo = to; buildPal(to); ledVars(to); }
    else { defFrom = defNow; defTo = to; defT = 0; }
    syncUI();
  }
  function stepTheme(dt) {
    if (defT >= 1) return 1;
    const before = defT;
    defT = Math.min(1, defT + dt / 0.42);
    const k = defT * defT * (3 - 2 * defT), d = {};
    for (const key of DEFKEYS) d[key] = mix(defFrom[key], defTo[key], k);
    buildPal(d);
    if (before < 0.35 && defT >= 0.35) ledVars(defTo);
    return defT < 0.35 ? 1 - defT / 0.35 : (defT - 0.35) / 0.65;
  }
  function ledVars(t) {
    root.style.setProperty("--cr-led", css(t.led));
    root.style.setProperty("--cr-txt", css(t.txt));
  }
  function buildPal(t) {
    defNow = t; palN++;
    const seg = [];
    for (let i = 0; i < 32; i++) {
      const f = i / 31;
      seg.push(css(f < 0.5 ? mix(t.lo, t.mid, f * 2) : mix(t.mid, t.hi, (f - 0.5) * 2)));
    }
    pal = {
      txt: css(t.txt), dim: css(t.txt, 0.1), ghost: css(t.grid, 0.07), grid: css(t.grid, 0.5), gridDim: css(t.grid, 0.2),
      label: css(t.grid, 0.8), peak: css([t.hi[0], 0.55, 0.93]), seg,
      ghost2: css(t.grid, 0.16), hue: t.lo[0],
    };
  }
  const segColor = (f) => pal.seg[Math.round(clamp(f, 0, 1) * 31)];

  function prepAnalysis(data) {
    const segs = (data?.segments || []).filter((s) => Number.isFinite(s?.start) && Number.isFinite(s?.loudness_max));
    if (!segs.length) return null;
    const lm = segs.map((s) => s.loudness_max).sort((a, b) => a - b);
    let lo = lm[Math.floor(lm.length * 0.05)], hi = lm[Math.floor(lm.length * 0.98)];
    if (hi - lo < 6) lo = hi - 6;
    const br = segs.map((s) => s.timbre?.[1]).filter(Number.isFinite).sort((a, b) => a - b);
    const bLo = br.length ? br[Math.floor(br.length * 0.1)] : -50;
    const bHi = br.length ? br[Math.floor(br.length * 0.9)] : 50;
    return { segs, lo: lo - 4, hi, bLo, bHi: Math.max(bHi, bLo + 1) };
  }

  function findDrops(data) {
    const segs = (data?.segments || []).filter((s) => Number.isFinite(s?.start) && Number.isFinite(s?.loudness_max));
    const bars = (data?.bars || []).filter((b) => Number.isFinite(b?.start));
    if (segs.length < 50 || bars.length < 12) return [];
    const L = segs.map((s) => Math.max(-30, s.loudness_max)), sum = [0];
    L.forEach((v, i) => sum.push(sum[i] + v));
    const at = (t) => { let lo = 0, hi = segs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (segs[m].start < t) lo = m + 1; else hi = m; } return lo; };
    const mean = (a, b) => { const i = at(a), j = at(b); return j - i < 3 ? null : (sum[j] - sum[i]) / (j - i); };
    const loud = [...L].sort((a, b) => a - b)[Math.floor(L.length * 0.55)];
    const cand = [];
    for (const { start: t } of bars) {
      if (t < 8) continue;
      const before = mean(t - 4, t - 0.05), after = mean(t - 0.05, t + 4);
      if (before != null && after != null && after - before >= 3.5 && after >= loud) cand.push({ t, jump: after - before });
    }
    const out = [];
    cand.sort((a, b) => b.jump - a.jump).forEach((c) => { if (out.length < 8 && out.every((o) => Math.abs(o - c.t) > 15)) out.push(c.t); });
    return out.sort((a, b) => a - b).map((t) => t * 1000);
  }
  function buildEvents(data) {
    const beats = data?.beats || [];
    const bars = data?.bars || [];
    let bi = 0;
    const isBar = (t) => {
      while (bi < bars.length && bars[bi].start < t - 0.07) bi++;
      return bi < bars.length && Math.abs(bars[bi].start - t) <= 0.07;
    };
    const src = beats.length ? beats : bars;
    events = src.filter((b) => Number.isFinite(b?.start)).map((b) => ({ t: b.start * 1000, bar: beats.length ? isBar(b.start) : true, drop: false }));
    const drops = findDrops(data);
    for (const d of drops) { const e = events.find((x) => Math.abs(x.t - d) < 90); if (e) e.drop = true; }
    if (drops.length) log("Drops bei " + drops.map(fmt).join(", "));
    lastProg = progress();
    resyncEvents(lastProg);
  }
  function resyncEvents(t) {
    let lo = 0, hi = events.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (events[mid].t < t) lo = mid + 1; else hi = mid; }
    evIdx = lo;
  }

  function findSeg(t) {
    const segs = A.segs;
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (segs[mid].start <= t) lo = mid; else hi = mid - 1; }
    return lo;
  }
  function enterSeg(s, withOnset) {
    if (Array.isArray(s.pitches)) for (let j = 0; j < 12; j++) chromaT[j] = clamp(s.pitches[j] || 0, 0, 1);
    if (Number.isFinite(s.timbre?.[1])) bright = clamp((s.timbre[1] - A.bLo) / (A.bHi - A.bLo), 0, 1);
    if (withOnset) {
      const ls = Number.isFinite(s.loudness_start) ? s.loudness_start : s.loudness_max - 10;
      onsetE = Math.max(onsetE, clamp((s.loudness_max - ls) / 20, 0, 1));
    }
  }
  function sampleAudio(t) {
    const segs = A.segs;
    const cur = segs[segIdx];
    if (!cur || t < cur.start - 0.05 || t > cur.start + (cur.duration || 0) + 1) {
      segIdx = findSeg(t);
      enterSeg(segs[segIdx], false);
    }
    while (segIdx < segs.length - 1 && segs[segIdx + 1].start <= t) { segIdx++; enterSeg(segs[segIdx], true); }
    const s = segs[segIdx], nx = segs[segIdx + 1];
    const local = t - s.start;
    const lmt = Number.isFinite(s.loudness_max_time) ? s.loudness_max_time : 0;
    const ls = Number.isFinite(s.loudness_start) ? s.loudness_start : s.loudness_max - 10;
    const le = nx && Number.isFinite(nx.loudness_start) ? nx.loudness_start : Number.isFinite(s.loudness_end) ? s.loudness_end : ls;
    const db = local < lmt
      ? lerp(ls, s.loudness_max, lmt > 0 ? local / lmt : 1)
      : lerp(s.loudness_max, le, clamp((local - lmt) / Math.max(0.01, (s.duration || 0.2) - lmt), 0, 1));
    E = clamp((db - A.lo) / (A.hi - A.lo), 0, 1);
  }

  function sampleSim(now) {
    const t = now / 1000;
    E = clamp(0.6 + 0.18 * Math.sin(t * 1.3) + 0.1 * Math.sin(t * 3.7), 0, 1);
    if (now >= simNextBeat) {
      const bar = Math.round(simNextBeat / 500) % 4 === 0;
      onBeat(bar);
      onsetE = Math.max(onsetE, 0.6);
      simNextBeat = Math.max(simNextBeat + 500, now - 100);
    }
    if (now >= simNextChroma) {
      for (let j = 0; j < 12; j++) chromaT[j] = Math.random();
      bright = 0.3 + Math.random() * 0.5;
      simNextChroma = now + 250;
    }
  }

  async function loadTrack() {
    const tok = ++token;
    needsLoad = false;
    A = null; sim = false; events = []; evIdx = 0; segIdx = 0;
    const item = Spicetify.Player.data?.item || {};
    const m = item.metadata || {};
    const title = m.title || item.name || "";
    const artist = m.artist_name || (item.artists || []).map((a) => a.name).join(", ") || "";
    songText = (title ? `${title}${artist ? "  -  " + artist : ""}` : "AUX MODE").toUpperCase();
    albumText = (m.album_title || item.album?.name || songText).toUpperCase();

    const url = coverUrl();
    if (url) analyzeCover(url).then((c) => {
      if (tok !== token) return;
      cov = c;
      if (THEMES[S.theme].cover) applyTheme();
    }).catch((e) => log("Cover:", e?.message || e));

    let audioP;
    try { audioP = typeof Spicetify.getAudioData === "function" ? Promise.resolve(Spicetify.getAudioData()) : Promise.resolve(null); }
    catch (e) { audioP = Promise.reject(e); }
    const audioSafe = audioP.catch(() => null);
    lyArgs = [tok, item, audioSafe];
    if (S.sing !== "off") loadLyrics(...lyArgs); else { LY = null; lyState = ""; }

    if (typeof Spicetify.getAudioData !== "function") { sim = true; return; }
    try {
      const data = await audioP;
      if (tok !== token) return;
      A = prepAnalysis(data);
      buildEvents(data);
      if (!A) { sim = true; flash("NO ANALYSIS - SIM", 1800); }
    } catch (e) {
      if (tok !== token) return;
      sim = true;
      log("Analyse fehlgeschlagen:", e?.message || e);
      flash("NO ANALYSIS - SIM", 1800);
    }
  }

  const LEAD = 3000;
  let singShown = null;
  let LY = null;
  let singA = 0, singActive = false, singTop = null;
  let kLine = -1, kLineT = 0;
  let lyArgs = null;
  let lyState = "";

  const normLine = (s) => s.toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ").trim();
  const cleanTitle = (t) => t
    .replace(/\s*[-–]\s*(\d{4}\s*)?(remaster|live|radio edit|single|mono|stereo|version|edit|remix|acoustic|bonus).*$/i, "")
    .replace(/\s*[([](feat\.?|ft\.?|with)\s[^)\]]*[)\]]/gi, "")
    .trim();

  const lrcTime = (mm, ss) => (Number(mm) * 60 + parseFloat(String(ss).replace(":", "."))) * 1000;
  function parseLRC(text) {
    const out = [];
    for (const raw of String(text).split(/\r?\n/)) {
      const tags = [...raw.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
      if (!tags.length) continue;
      let body = raw.replace(/\[[^\]]*\]/g, "");

      let pieces = null;
      if (/<\d+:\d+(?:[.:]\d+)?>/.test(body)) {
        pieces = [];
        for (const m of body.matchAll(/<(\d+):(\d+(?:[.:]\d+)?)>([^<]*)/g)) if (m[3]) pieces.push({ t: lrcTime(m[1], m[2]), s: m[3] });
        body = body.replace(/<[^>]*>/g, "");
      }
      const lead = body.length - body.trimStart().length;
      const txt = body.trim();
      if (pieces && lead) {

        let cut = lead;
        for (const p of pieces) { const k = Math.min(cut, p.s.length - p.s.trimStart().length); p.s = p.s.slice(k); cut -= k; if (!cut) break; }
      }
      for (const m of tags) out.push({ t: lrcTime(m[1], m[2]), text: txt, pieces });
    }
    return out.length > 800 ? [] : out.sort((a, b) => a.t - b.t);
  }

  async function getJSON(url) {
    try {
      const r = await fetch(url, { credentials: "omit", signal: AbortSignal.timeout(8000) });
      return r.ok ? await r.json() : null;
    } catch (_) {}
    try { return await Spicetify.CosmosAsync.get(url); } catch (_) { return null; }
  }

  async function fetchLyrics(item) {
    const m = item.metadata || {};
    const id = String(item.uri || "").split(":")[2];

    if (id && Spicetify.CosmosAsync?.get) {
      try {
        const r = await Spicetify.CosmosAsync.get(
          `https://spclient.wg.spotify.com/color-lyrics/v2/track/${id}?format=json&vocalRemoval=false&market=from_token`);
        const L = r?.lyrics;
        if (L && L.syncType && L.syncType !== "UNSYNCED" && Array.isArray(L.lines)) {
          const lines = L.lines.map((l) => {
            const text = String(l.words || "").trim();
            let pieces = null;
            if (Array.isArray(l.syllables) && l.syllables.length) {
              let pos = 0;
              pieces = l.syllables.map((sy) => {
                const n = Number(sy.numChars) || 0, piece = { t: Number(sy.startTimeMs), s: text.slice(pos, pos + n) };
                pos += n;
                return piece;
              }).filter((p) => Number.isFinite(p.t) && p.s);
              if (!pieces.length) pieces = null;
            }
            return { t: Number(l.startTimeMs), text, pieces };
          }).filter((l) => Number.isFinite(l.t));
          if (lines.some((l) => l.text && l.text !== "♪")) return { lines, src: "SPOTIFY" };
        }
      } catch (_) {}
    }

    const title = cleanTitle(m.title || item.name || "");
    const artist = String(m.artist_name || (item.artists || [])[0]?.name || "").split(/,\s*/)[0];
    if (!title) return null;
    const dur = Math.round((Number(m.duration) || duration() || 0) / 1000);
    const q = new URLSearchParams({ track_name: title, artist_name: artist });
    if (m.album_title) q.set("album_name", m.album_title);
    if (dur) q.set("duration", String(dur));
    let j = await getJSON("https://lrclib.net/api/get?" + q);
    if (!j?.syncedLyrics) {
      const s = await getJSON("https://lrclib.net/api/search?" + new URLSearchParams({ track_name: title, artist_name: artist }));

      if (Array.isArray(s)) j = s.filter((x) => x?.syncedLyrics && (!dur || Math.abs((x.duration || 0) - dur) <= 3))
        .sort((a, b) => Math.abs((a.duration || 0) - dur) - Math.abs((b.duration || 0) - dur))[0];
    }
    if (j?.syncedLyrics) return { lines: parseLRC(j.syncedLyrics), src: "LRCLIB" };
    return null;
  }

  function syllables(word) {
    const w = word.toLowerCase();
    if (/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(w)) return Math.max(1, [...w].length);
    const groups = w.match(/[aeiouyäöüáéíóúàèìòùâêîôûãõåæøœ]+/g);
    let n = groups ? groups.length : 1;
    if (n > 1 && /[^l]e$/.test(w) && /[a-z]/.test(w) && !/[äöü]/.test(w)) n--;
    return Math.max(1, n);
  }

  function timeWords(l, nextT, onsets) {
    const toks = [...l.text.matchAll(/\S+/g)];
    if (!toks.length) return [];
    const words = toks.map((m) => ({ i: m.index, t0: 0, t1: 0 }));
    const lineEnd = Math.max(l.t + 300, nextT - 80);

    if (l.pieces && l.pieces.length) {

      const charT = [];
      for (const p of l.pieces) for (const _ of p.s) charT.push(p.t);
      words.forEach((w) => { w.t0 = charT[w.i] ?? l.t; });
      for (let k = 0; k < words.length; k++) {
        const nx = words[k + 1];
        const len = toks[k][0].length;
        words[k].t1 = nx ? nx.t0 : Math.min(lineEnd, words[k].t0 + 250 + len * 90);
        if (words[k].t1 <= words[k].t0) words[k].t1 = words[k].t0 + 120;
      }
      return words;
    }

    const syl = toks.map((m) => syllables(m[0]));
    const pause = toks.map((m) => (/[,;:–-]$/.test(m[0]) ? 0.6 : /[.!?…]$/.test(m[0]) ? 0.9 : 0));
    const S = syl.reduce((a, b) => a + b, 0) + pause.reduce((a, b) => a + b, 0);
    const gap = lineEnd - l.t;
    let sing = gap * 0.9;
    const per = sing / S;
    if (per > 420) sing = S * 340 + 300;
    else if (per < 120) sing = gap;
    const unit = sing / S;
    let cum = 0;
    words.forEach((w, k) => {
      w.t0 = l.t + cum * unit;
      w.t1 = w.t0 + syl[k] * unit;
      cum += syl[k] + pause[k];
    });

    if (onsets && onsets.length) {
      let oi = 0;
      for (let k = 1; k < words.length; k++) {
        const t = words[k].t0;
        while (oi < onsets.length - 1 && onsets[oi + 1] <= t) oi++;
        let best = null;
        for (const o of [onsets[oi], onsets[oi + 1]]) if (o != null && Math.abs(o - t) <= 140 && (best == null || Math.abs(o - t) < Math.abs(best - t))) best = o;
        if (best != null && best > words[k - 1].t0 + 70 && best < lineEnd - 60) {
          const d = best - t;
          for (let j = k; j < words.length; j++) { words[j].t0 += d; words[j].t1 += d; }
        }
      }
    }
    for (let k = 0; k < words.length; k++) {
      words[k].t0 = Math.min(words[k].t0, lineEnd - 80);
      const nx = words[k + 1];
      if (nx) words[k].t1 = Math.min(words[k].t1, Math.min(nx.t0, lineEnd - 80));
      words[k].t1 = Math.min(Math.max(words[k].t1, words[k].t0 + 90), lineEnd + 400);
    }
    return words;
  }

  const toks = (n) => n.split(" ").filter(Boolean);
  function lineSim(a, b) {
    if (a.n === b.n) return 1;
    const A = new Set(toks(a.n)), B = new Set(toks(b.n));
    if (!A.size || !B.size) return 0;
    let inter = 0;
    A.forEach((x) => { if (B.has(x)) inter++; });
    return (2 * inter) / (A.size + B.size);
  }
  function lineLoudness(l, segs) {
    let sum = 0, n = 0;
    for (const sg of segs) {
      const t = sg.start * 1000;
      if (t < l.t) continue;
      if (t > l.e) break;
      sum += sg.loudness_max; n++;
    }
    return n ? sum / n : null;
  }
  function detectChorus(lines, data) {
    const N = lines.length;
    if (N < 5) return [];

    const cid = [], reps = [];
    for (const l of lines) {
      let g = reps.findIndex((r) => lineSim(r, l) >= 0.7);
      if (g < 0) { g = reps.length; reps.push(l); }
      cid.push(g);
    }
    const gapOK = (k) => k === 0 || lines[k].t - lines[k - 1].e < 9000;

    const runCache = new Map();
    function run(i, j) {
      const key = i * 1000 + j;
      if (runCache.has(key)) return runCache.get(key);
      let k = 0, miss = 0;
      while (i + k < j && j + k < N) {
        if (k > 0 && (!gapOK(i + k) || !gapOK(j + k))) break;
        if (cid[i + k] === cid[j + k]) { k++; continue; }
        if (miss === 0 && k >= 2 && i + k + 1 < j && j + k + 1 < N && cid[i + k + 1] === cid[j + k + 1]) { miss++; k++; continue; }
        break;
      }
      runCache.set(key, k);
      return k;
    }

    const item = Spicetify.Player.data?.item || {};
    const titleN = normLine(cleanTitle(item.metadata?.title || item.name || ""));
    const hasTitle = (l) => titleN.length >= 3 && (` ${l.n} `).includes(` ${titleN} `);

    let best = null;
    for (let i = 0; i < N; i++) {
      let maxK = 0;
      for (let j = i + 1; j < N; j++) maxK = Math.max(maxK, run(i, j));
      for (let k = 2; k <= Math.min(maxK, 12); k++) {
        let occ = 1;
        for (let j = i + k; j < N; j++) if (run(i, j) >= Math.ceil(k * 0.75)) { occ++; j += k - 1; }
        if (occ < 2) continue;

        if (lines.slice(0, i).some((_, h) => run(h, i) >= k)) continue;
        let score = k * Math.pow(occ, 1.4);
        const block = lines.slice(i, i + k);
        if (block.some(hasTitle)) score *= 1.6;
        if (block.every((l) => toks(l.n).length <= 2)) score *= 0.5;
        if (!best || score > best.score) best = { i, k, occ, score };
      }
    }
    if (!best) return [];

    const segs = (data?.segments || []).filter((sg) => Number.isFinite(sg?.start) && Number.isFinite(sg?.loudness_max));
    let tmpl = cid.slice(best.i, best.i + best.k);
    if (segs.length && tmpl.length >= 3) {
      const starts = [best.i];
      for (let j = best.i + best.k; j < N; j++) if (run(best.i, j) >= Math.ceil(best.k * 0.75)) { starts.push(j); j += best.k - 1; }
      const loud = tmpl.map((_, k) => {
        const v = starts.map((st) => lines[st + k] && lineLoudness(lines[st + k], segs)).filter((x) => x != null);
        return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
      });
      const valid = loud.filter((x) => x != null);
      if (valid.length >= 3) {
        const top = [...valid].sort((a, b) => b - a).slice(0, Math.ceil(valid.length / 2));
        const ref = top.reduce((a, b) => a + b, 0) / top.length;
        let cut = 0;
        while (cut < tmpl.length - 2 && loud[cut] != null && loud[cut] < ref - 2.5) cut++;
        if (cut) { tmpl = tmpl.slice(cut); best.i += cut; best.k -= cut; }
      }
    }

    const minRun = Math.max(2, Math.ceil(best.k * 0.5));
    const marked = new Array(N).fill(false);
    const mark = (st, len) => { for (let k = 0; k < len && st + k < N; k++) marked[st + k] = true; };
    mark(best.i, best.k);
    for (let j = 0; j < N; j++) {
      if (j >= best.i && j < best.i + best.k) continue;

      for (let off = 0; off < best.k; off++) {
        let k = 0;
        while (off + k < best.k && j + k < N && cid[j + k] === tmpl[off + k] && (k === 0 || gapOK(j + k))) k++;
        if (k >= minRun || (off === 0 && k >= 2)) { mark(j, k); break; }
      }
    }

    const blocks = [];
    for (let k = 0; k < N; k++) {
      if (!marked[k]) continue;
      const last = blocks[blocks.length - 1];
      if (last && last.to === k - 1 && gapOK(k)) { last.to = k; last.e = lines[k].e; }
      else blocks.push({ from: k, to: k, s: lines[k].t, e: lines[k].e });
    }
    log(`Refrain: ${best.k} Zeilen, ${blocks.length}x im Song`);
    return blocks.map((b) => ({ s: b.s, e: b.e }));
  }

  function buildLyrics(raw, data) {
    const sections = data?.sections;
    const onsets = (data?.segments || [])
      .filter((sg) => Number.isFinite(sg?.start) && (sg.confidence ?? 1) > 0.25 && (sg.loudness_max - (sg.loudness_start ?? sg.loudness_max)) >= 4)
      .map((sg) => sg.start * 1000);
    const durMs = duration() || 0;
    const all = raw.lines.map((l) => ({ t: l.t, text: l.text === "♪" ? "" : l.text, pieces: l.text === "♪" ? null : l.pieces }));
    for (let i = 0; i < all.length; i++) {
      const nx = all[i + 1];
      let e = nx ? nx.t : all[i].t + 5000;
      if (all[i].text) e = Math.min(e, all[i].t + 1500 + all[i].text.length * 160);
      if (durMs) e = Math.min(e, durMs);
      all[i].e = Math.max(all[i].t + 400, e);
      all[i].up = all[i].text.toUpperCase();
      all[i].n = normLine(all[i].text);
      all[i].chorus = false;
      all[i].words = all[i].text ? timeWords(all[i], nx ? nx.t : all[i].t + 6000, onsets) : [];
      if (all[i].words.length) all[i].e = Math.max(all[i].e, all[i].words[all[i].words.length - 1].t1);
      all[i].exact = !!(all[i].pieces && all[i].pieces.length);
    }
    const lines = all.filter((l) => l.text);
    let blocks = detectChorus(lines, data);

    if (!blocks.length && Array.isArray(sections) && sections.length > 2) {
      const loud = Math.max(...sections.map((s) => s.loudness ?? -60));
      blocks = sections.filter((s) => (s.loudness ?? -60) >= loud - 1.5 && s.duration >= 8)
        .map((s) => ({ s: s.start * 1000, e: (s.start + s.duration) * 1000 }))
        .filter((b) => lines.some((l) => l.t >= b.s && l.t < b.e));
    }
    blocks.sort((a, b) => a.s - b.s);
    const merged = [];
    for (const b of blocks) {
      const last = merged[merged.length - 1];
      if (last && b.s - last.e < 2500) last.e = Math.max(last.e, b.e);
      else merged.push({ ...b });
    }
    lines.forEach((l) => { l.chorus = merged.some((b) => l.t >= b.s - 50 && l.t < b.e); });
    return { lines, blocks: merged, src: raw.src };
  }

  async function loadLyrics(tok, item, audioP) {
    LY = null; kLine = -1; lyState = "LOAD";
    let raw = null;
    try { raw = await fetchLyrics(item); } catch (e) { log("Lyrics:", e?.message || e); }
    const data = await audioP;
    if (tok !== token) return;
    if (!raw || !raw.lines.some((l) => l.text)) {
      lyState = "NONE";
      if (S.sing !== "off" && isOpen) flash("NO LYRICS", 1400);
      return;
    }
    LY = buildLyrics(raw, data);
    lyState = "OK";
    log(`Lyrics von ${LY.src}: ${LY.lines.length} Zeilen, ${LY.blocks.length} Refrain-Blöcke, Wort-Timing ${LY.lines.some((l) => l.exact) ? "echt" : "geschätzt"}`);
    if (S.sing === "chorus" && !LY.blocks.length && isOpen) flash("NO CHORUS FOUND", 1600);
  }

  function singState(prog) {
    singTop = null;
    if (!LY || S.sing === "off") return null;
    const L = LY.lines;
    const look = prog + 120;
    let ci = -1;
    for (let i = 0; i < L.length; i++) { if (L[i].t <= look) ci = i; else break; }
    if (S.sing === "chorus") {
      const b = LY.blocks.find((b) => prog >= b.s - LEAD && prog < b.e + 600);
      if (!b) return null;
      if (prog < b.s) {
        const first = L.find((l) => l.t >= b.s - 50);
        singTop = `CHORUS IN ${Math.max(1, Math.ceil((b.s - prog) / 1000))}`;
        return { lead: (b.s - prog) / LEAD, cur: null, next: first || null };
      }
      singTop = "♪ JOIN IN ♪";
      const cur = ci >= 0 && L[ci].chorus && prog < L[ci].e + 900 ? L[ci] : null;
      const nx = L.slice(ci + 1).find((l) => l.chorus && l.t < b.e) || null;
      return { lead: 0, cur, curIdx: cur ? ci : -1, next: nx };
    }

    const cur = ci >= 0 && prog < L[ci].e + 900 ? L[ci] : null;
    const nx = L[ci + 1] || null;
    if (!cur && !(nx && nx.t - prog < LEAD)) return null;
    if (!cur && nx) return { lead: (nx.t - prog) / LEAD, cur: null, next: nx };
    return { lead: 0, cur, curIdx: ci, next: nx };
  }

  const textW = (s) => { let w = 0, n = 0; for (const ch of s) { w += glyph(ch).w; n++; } return w + Math.max(0, n - 1); };
  function wrapText(s, cols) {
    const rows = [];
    let row = "";
    for (const word of s.split(/\s+/).filter(Boolean)) {
      const cand = row ? row + " " + word : word;
      if (!row || textW(cand) <= cols) row = cand;
      else { rows.push(row); row = word; }
    }
    if (row) rows.push(row);
    return rows;
  }
  const kBmCache = new Map();
  function kBitmap(str) {
    let b = kBmCache.get(str);
    if (b) return b;
    const colMasks = [];
    for (const ch of str) colMasks.push(...glyph(ch).cols, 0);
    if (colMasks.length) colMasks.pop();
    const w = Math.max(1, colMasks.length), bits = new Uint8Array(w * ROWS);
    for (let c = 0; c < colMasks.length; c++)
      for (let r = 0; r < ROWS; r++) if (colMasks[c] & (1 << r)) bits[r * w + c] = 1;
    b = { w, bits };
    if (kBmCache.size > 240) kBmCache.delete(kBmCache.keys().next().value);
    kBmCache.set(str, b);
    return b;
  }

  function rowSpans(rows) {
    let wi = 0;
    return rows.map((r) => {
      const toks = r.t.split(" ").filter(Boolean), spans = [];
      toks.forEach((tok, k) => {
        const c0 = k === 0 ? 0 : textW(toks.slice(0, k).join(" ") + " ") + 1;
        spans.push({ wi: wi++, c0, c1: c0 + textW(tok) });
      });
      return { ...r, spans };
    });
  }
  const fitCache = new Map();
  function fitText(s, w, h, maxRows = 4, maxP = 8) {
    const key = `${s}|${w}|${h}|${maxRows}|${maxP}`;
    let f = fitCache.get(key);
    if (f) return f;
    for (let r = 1; r <= maxRows; r++) {
      const p = Math.min(maxP, h / (7 * r + 2.6 * (r - 1)));
      const cols = Math.floor(w / p);
      const rows = wrapText(s, cols);
      if (rows.length <= r || r === maxRows) {
        f = { p, rows: rowSpans(rows.slice(0, maxRows).map((t) => ({ t, bm: kBitmap(t) }))) };
        break;
      }
    }
    if (fitCache.size > 200) fitCache.delete(fitCache.keys().next().value);
    fitCache.set(key, f);
    return f;
  }
  const ghostCache = new Map();
  function ghostGrid(x0, y0, cols, rows, p) {
    const key = `${x0}|${y0}|${cols}|${rows}|${p.toFixed(2)}`;
    let g = ghostCache.get(key);
    if (g) return g;
    g = new Path2D();
    const d = p * 0.84;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) g.rect(x0 + c * p, y0 + r * p, d, d);
    if (ghostCache.size > 30) ghostCache.delete(ghostCache.keys().next().value);
    ghostCache.set(key, g);
    return g;
  }

  function drawKaraokeText(F, cx, top, frac, litCol, dimCol, slide) {
    const p = F.p, d = p * 0.84, gap = 2.6 * p;
    const total = F.rows.reduce((a, r) => a + r.bm.w, 0);
    let lit = frac * total, y = top + slide;
    const lights = new Path2D(), darks = new Path2D(), heads = new Path2D();
    for (const row of F.rows) {
      const bm = row.bm, x0 = Math.round(cx - (bm.w * p) / 2);
      const litHere = clamp(lit, 0, bm.w);
      for (let c = 0; c < bm.w; c++) {
        const target = c < litHere ? (c >= litHere - 2 && frac < 1 ? heads : lights) : darks;
        for (let r = 0; r < ROWS; r++) if (bm.bits[r * bm.w + c]) target.rect(x0 + c * p, y + r * p, d, d);
      }
      lit -= bm.w;
      y += 7 * p + gap;
    }
    ctx.fillStyle = dimCol; ctx.fill(darks);
    ctx.fillStyle = litCol; ctx.fill(lights);
    ctx.fillStyle = pal.peak; ctx.fill(heads);
  }

  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  function drawKaraokeWords(F, cx, top, L, prog, slide, unsung) {
    const p = F.p, d = p * 0.84, gap = 2.6 * p, lift = p * 0.7;
    const sung = new Path2D(), active = new Path2D(), dim = new Path2D(), glowP = new Path2D();
    let y = top + slide, glowE = 0;
    for (const row of F.rows) {
      const bm = row.bm, x0 = Math.round(cx - (bm.w * p) / 2);
      for (const sp of row.spans) {
        const w = L.words[sp.wi];
        const t0 = w ? w.t0 : L.t, t1 = w ? w.t1 : L.e;
        const f = clamp((prog - t0) / Math.max(60, t1 - t0), 0, 1);
        const lit = f * (sp.c1 - sp.c0);
        let dy = 0;
        if (prog >= t0 && prog < t1) { dy = -lift * easeOut(Math.min(1, f * 2.2)); glowE = Math.max(glowE, 1 - f * 0.5); }
        else if (prog >= t1) dy = -lift * Math.max(0, 1 - (prog - t1) / 240);
        const singing = prog >= t0 && prog < t1;
        for (let c = sp.c0; c < sp.c1; c++) {
          const on = c - sp.c0 < lit;
          const target = on ? (singing ? active : sung) : dim;
          for (let r = 0; r < ROWS; r++) if (bm.bits[r * bm.w + c]) {
            target.rect(x0 + c * p, y + dy + r * p, d, d);
            if (on && singing) glowP.rect(x0 + c * p - p * 0.25, y + dy + r * p - p * 0.25, d + p * 0.5, d + p * 0.5);
          }
        }
      }
      y += 7 * p + gap;
    }
    ctx.fillStyle = unsung; ctx.fill(dim);
    ctx.fillStyle = pal.txt; ctx.fill(sung);
    if (glowE > 0) {
      ctx.save();
      ctx.globalAlpha *= 0.35 * glowE;
      ctx.fillStyle = segColor(0.85);
      ctx.fill(glowP);
      ctx.restore();
    }
    ctx.fillStyle = pal.peak; ctx.fill(active);
  }

  function drawKaraoke(v, prog, now, state, a) {
    const pad = 10, x = v.x + pad, w = v.w - pad * 2;
    const mainH = v.h * 0.68, top = v.y + v.h * 0.06;
    const cx = v.x + v.w / 2;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip();

    const unsung = css(themeDef().txt, 0.3);
    const P0 = fitText("X", w, mainH, 1, 8).p;
    const gCols = Math.floor(w / P0), gRows = Math.floor(mainH / P0);
    ctx.fillStyle = pal.ghost;
    ctx.fill(ghostGrid(Math.round(cx - (gCols * P0) / 2), top, gCols, gRows, P0));

    if (state.cur) {
      const L = state.cur;
      if (state.curIdx !== kLine) { kLine = state.curIdx; kLineT = now; }
      const F = fitText(L.up, w, mainH);
      const blockH = F.rows.length * 7 * F.p + (F.rows.length - 1) * 2.6 * F.p;
      const k = clamp((now - kLineT) / 220, 0, 1), slide = (1 - easeOut(k)) * F.p * 4;
      ctx.globalAlpha = a * (0.35 + 0.65 * k);
      drawKaraokeWords(F, cx, top + (mainH - blockH) / 2, L, prog, slide, unsung);
      ctx.globalAlpha = a;
    } else if (state.next) {

      const F = fitText(state.next.up, w, mainH * 0.72);
      const blockH = F.rows.length * 7 * F.p + (F.rows.length - 1) * 2.6 * F.p;
      const y0 = top + (mainH - blockH) / 2 + mainH * 0.1;
      drawKaraokeText(F, cx, y0, 0, pal.txt, unsung, 0);
      const n = Math.ceil(clamp(state.lead, 0, 1) * 3);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(cx + (i - 1) * 22, y0 - 16, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = i < n ? segColor(i / 2) : pal.ghost2;
        ctx.fill();
      }
    }

    const nx = state.cur ? state.next : null;
    if (nx) {
      const Fn = fitText(nx.up, w, v.h * 0.13, 1, 3);
      const yN = v.y + v.h * 0.84;
      ctx.globalAlpha = a * 0.75;
      drawKaraokeText(Fn, cx, yN, 0, unsung, unsung, 0);
    }
    ctx.restore();
  }

  function stepBand(i, target, dt, cur, pk, hold, vel) {
    const tau = target > cur[i] ? 0.014 : 0.17;
    cur[i] += (target - cur[i]) * (1 - Math.exp(-dt / tau));
    if (cur[i] >= pk[i]) { pk[i] = cur[i]; hold[i] = 0.45; vel[i] = 0; }
    else if (hold[i] > 0) hold[i] -= dt;
    else { vel[i] += 1.8 * dt; pk[i] = Math.max(cur[i], pk[i] - vel[i] * dt); }
  }

  function computeBands(dt, live) {
    for (let j = 0; j < 12; j++) chroma[j] += (chromaT[j] - chroma[j]) * (1 - Math.exp(-dt / 0.05));
    for (let i = 0; i < noise.length; i++) {
      noise[i] = clamp(noise[i] + (Math.random() - 0.5) * dt * 7 + (0.5 - noise[i]) * dt * 2, 0, 1);
    }
    const e = Math.pow(E, 1.25);
    for (let i = 0; i < NB; i++) {
      let v = 0;
      if (live) {
        const x = i / (NB - 1);
        const tilt = 1 - x * (0.62 - 0.42 * bright);
        const cw = 0.2 + 0.5 * Math.sin(Math.PI * x);
        v = e * tilt * ((1 - cw) + cw * chroma[(i * 5 + 3) % 12]);
        v += kickE * Math.max(0, 1 - x / 0.3) * 0.5;
        v += onsetE * Math.max(0, (x - 0.5) / 0.5) * 0.45 * (0.5 + bright);
        v *= (0.82 + 0.36 * noise[i]) * 1.35;
      }
      if (bootT < BOOT) v = 1;
      stepBand(i, clamp(v, 0, 1), dt, bands, peaks, peakHold, peakVel);
    }
    for (let c = 0; c < 2; c++) {
      let v = live ? clamp(Math.pow(E, 0.9) * 0.92 + kickE * 0.12 + (noise[NB + c] - 0.5) * 0.1, 0, 1) : 0;
      if (bootT < BOOT) v = 1;
      stepBand(c, v, dt, lvl, lvlPk, lvlHold, lvlVel);
    }
  }

  function currentText() {
    if (closing) return "SEE YA";
    if (msg && performance.now() < msg.until) return msg.text;
    if (singTop && singA > 0.3) return singTop;
    if (S.text === "clock") {
      const d = new Date();
      return `${String(d.getHours()).padStart(2, "0")}${d.getMilliseconds() < 500 ? ":" : " "}${String(d.getMinutes()).padStart(2, "0")}`;
    }
    return S.text === "album" ? albumText : songText;
  }

  function drawTextLine(dt, T) {
    const s = currentText();
    const bm = bitmap(s);
    const isClock = S.text === "clock" && !msg;
    const key = isClock ? "clock" : s;
    if (key !== scr.key) { scr.key = key; scr.pos = 0; scr.hold = 1.4; }
    const dots = (start) => dotsInto(bm, start, T.x, T.y, T.pitch, T.dot, T.cols);
    ctx.beginPath();
    if (bm.w <= T.cols) dots(-Math.floor((T.cols - bm.w) / 2));
    else {
      if (scr.hold > 0) scr.hold -= dt; else scr.pos += dt * 16;
      const loop = bm.w + GAP;
      if (scr.pos >= loop) { scr.pos = 0; scr.hold = 1.4; }
      const p = Math.floor(scr.pos);
      dots(p);
      dots(p - loop);
    }
    ctx.fill();
  }
  const modeLabel = () => (S.mode === "demo" ? "DEMO " + MODE_NAME[curMode()] : MODE_NAME[S.mode]);

  function drawIndicators(prog, live, boot) {
    const items = [
      ["AUX", 16, true], ["ST", 50, live], ["DSP", 72, true], ["BEAT", 102, kickE > 0.35 && live],
      ["SHUF", 140, st.shuf], ["RPT", 178, st.rpt > 0], ["LOUD", 206, E > 0.8 && live], ["ATT", 244, st.mute], ["♥", 274, st.heart],
    ];
    ctx.font = "bold 10px Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    for (const [t, x, on] of items) {
      ctx.fillStyle = boot || on ? pal.txt : pal.dim;
      ctx.fillText(t === "RPT" && st.rpt === 2 ? "RPT1" : t, x, 72);
    }
    ctx.fillStyle = pal.txt;
    ctx.fillText(`P${S.theme + 1}`, 330, 72);
    ctx.fillStyle = pal.label;
    ctx.fillText(modeLabel(), 356, 72);
    ctx.textAlign = "right";
    ctx.font = "bold 12px Arial, sans-serif";
    const blink = !live && !boot && performance.now() % 1000 > 500;
    ctx.fillStyle = blink ? pal.dim : pal.txt;
    ctx.fillText(fmt(prog), 586, 73);
    ctx.fillStyle = pal.gridDim;
    ctx.fillRect(14, 80, 572, 1);
  }

  function drawFreqLabels(x0, x1, y) {
    ctx.font = "bold 8px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = pal.label;
    FREQ.forEach((f, i) => ctx.fillText(f, x0 + ((x1 - x0) * i) / (FREQ.length - 1), y));
  }

  function draw3D(bg) {
    const x0 = 34, x1 = 566, base = 232, maxH = 132, SN = 16;
    const vx = 300, vy = -230, depth = base - vy;
    const span = (x1 - x0) / NB, w = span * 0.8, step = maxH / SN;

    const quad = (bx, h0, h1, scaleW = 1) => {
      const t0 = h0 / depth, t1 = h1 / depth;
      const xa = bx + (vx - bx) * t0, wa = w * (1 - t0) * scaleW / 2;
      const xb = bx + (vx - bx) * t1, wb = w * (1 - t1) * scaleW / 2;
      ctx.moveTo(xa - wa, base - h0); ctx.lineTo(xa + wa, base - h0);
      ctx.lineTo(xb + wb, base - h1); ctx.lineTo(xb - wb, base - h1); ctx.closePath();
    };

    if (bg) {

    ctx.strokeStyle = pal.gridDim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const y = base + 4 + k * 3 + k * k * 1.3;
      const spread = 14 + k * 10;
      ctx.moveTo(x0 - spread, y + 0.5); ctx.lineTo(x1 + spread, y + 0.5);
    }
    for (let i = 0; i <= NB; i++) {
      const bx = x0 + i * span;
      const f = 28 / depth;
      ctx.moveTo(bx, base + 4);
      ctx.lineTo(bx + (bx - vx) * f, base + 32);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < NB; i++) for (let k = 0; k < SN; k++) quad(x0 + (i + 0.5) * span, k * step, k * step + step * 0.7);
    ctx.fillStyle = pal.ghost;
    ctx.fill();
    drawFreqLabels(x0 + span / 2, x1 - span / 2, 266);
    return;
    }

    for (let k = 0; k < SN; k++) {
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < NB; i++) {
        if (Math.round(bands[i] * SN) > k) { quad(x0 + (i + 0.5) * span, k * step, k * step + step * 0.7); any = true; }
      }
      if (any) { ctx.fillStyle = segColor(k / (SN - 1)); ctx.fill(); }
    }

    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.translate(0, 2 * base + 6);
    ctx.scale(1, -1);
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < NB; i++) {
        if (Math.round(bands[i] * SN) > k) { quad(x0 + (i + 0.5) * span, k * step, k * step + step * 0.7); any = true; }
      }
      if (any) { ctx.fillStyle = segColor(k / (SN - 1)); ctx.fill(); }
    }
    ctx.restore();

    ctx.beginPath();
    for (let i = 0; i < NB; i++) {
      const k = Math.round(peaks[i] * SN);
      if (k < 1) continue;
      quad(x0 + (i + 0.5) * span, k * step + 1, k * step + 3, 1.04);
    }
    ctx.fillStyle = pal.peak;
    ctx.fill();
  }

  function drawBars(bg) {
    const x0 = 22, x1 = 578, base = 248, maxH = 156, SN = 20;
    const span = (x1 - x0) / NB, w = span * 0.72, step = maxH / SN, sh = step * 0.66;
    if (bg) {
      ctx.beginPath();
      for (let i = 0; i < NB; i++) for (let k = 0; k < SN; k++) ctx.rect(x0 + i * span + (span - w) / 2, base - k * step - sh, w, sh);
      ctx.fillStyle = pal.ghost;
      ctx.fill();
      drawFreqLabels(x0 + span / 2, x1 - span / 2, 264);
      return;
    }
    for (let k = 0; k < SN; k++) {
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < NB; i++) {
        if (Math.round(bands[i] * SN) > k) { ctx.rect(x0 + i * span + (span - w) / 2, base - k * step - sh, w, sh); any = true; }
      }
      if (any) { ctx.fillStyle = segColor(k / (SN - 1)); ctx.fill(); }
    }
    ctx.beginPath();
    for (let i = 0; i < NB; i++) {
      const k = Math.round(peaks[i] * SN);
      if (k < 1) continue;
      ctx.rect(x0 + i * span + (span - w) / 2, base - k * step - 3, w, 2.5);
    }
    ctx.fillStyle = pal.peak;
    ctx.fill();
  }

  function drawMirror(bg) {
    const x0 = 22, x1 = 578, mid = 172, half = 80, SN = 11;
    const span = (x1 - x0) / NB, w = span * 0.72, step = half / SN, sh = step * 0.62;
    if (bg) {
      ctx.fillStyle = pal.gridDim;
      ctx.fillRect(x0, mid - 0.5, x1 - x0, 1);
      ctx.beginPath();
      for (let i = 0; i < NB; i++) for (let k = 0; k < SN; k++) {
        const bx = x0 + i * span + (span - w) / 2;
        ctx.rect(bx, mid - 2 - k * step - sh, w, sh);
        ctx.rect(bx, mid + 2 + k * step, w, sh);
      }
      ctx.fillStyle = pal.ghost;
      ctx.fill();
      return;
    }

    const order = [];
    for (let i = 0; i < NB; i++) order.push(i < NB / 2 ? NB / 2 - 1 - i : i - NB / 2);
    const bandAt = (slot) => bands[Math.min(NB - 1, order[slot] * 2)];
    const peakAt = (slot) => peaks[Math.min(NB - 1, order[slot] * 2)];
    for (let k = 0; k < SN; k++) {
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < NB; i++) {
        if (Math.round(bandAt(i) * SN) > k) {
          const bx = x0 + i * span + (span - w) / 2;
          ctx.rect(bx, mid - 2 - k * step - sh, w, sh);
          ctx.rect(bx, mid + 2 + k * step, w, sh);
          any = true;
        }
      }
      if (any) { ctx.fillStyle = segColor(k / (SN - 1)); ctx.fill(); }
    }
    ctx.beginPath();
    for (let i = 0; i < NB; i++) {
      const k = Math.round(peakAt(i) * SN);
      if (k < 1) continue;
      const bx = x0 + i * span + (span - w) / 2;
      ctx.rect(bx, mid - 2 - k * step - 2.5, w, 2);
      ctx.rect(bx, mid + 2 + k * step + 0.5, w, 2);
    }
    ctx.fillStyle = pal.peak;
    ctx.fill();
  }

  function drawMeter(bg, prog) {
    const x0 = 56, x1 = 576, SN = 40, sw = (x1 - x0) / SN, rows = [98, 136], h = 22;
    if (bg) {
      ctx.font = "bold 13px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = pal.txt;
      ctx.fillText("L", 32, rows[0] + 16);
      ctx.fillText("R", 32, rows[1] + 16);
      ctx.beginPath();
      for (const y of rows) for (let k = 0; k < SN; k++) ctx.rect(x0 + k * sw, y, sw * 0.7, h);
      ctx.fillStyle = pal.ghost;
      ctx.fill();
      ctx.font = "bold 8px Arial, sans-serif";
      ctx.fillStyle = pal.label;
      [["-30", 0], ["-20", 0.3], ["-10", 0.55], ["-5", 0.72], ["0", 0.86], ["+3", 1]].forEach(([t, f]) =>
        ctx.fillText(t, x0 + (x1 - x0 - sw * 0.3) * f, 172));
      return;
    }
    for (let c = 0; c < 2; c++) {
      const n = Math.round(lvl[c] * SN), pk = Math.round(lvlPk[c] * SN), y = rows[c];
      for (let k = 0; k < n; k++) {
        ctx.fillStyle = segColor(k / (SN - 1));
        ctx.fillRect(x0 + k * sw, y, sw * 0.7, h);
      }
      if (pk > 0) { ctx.fillStyle = pal.peak; ctx.fillRect(x0 + (pk - 1) * sw, y - 2, sw * 0.7, h + 4); }
    }

    const s = fmt(prog), bm = bitmap(s), P = 8;
    ctx.beginPath();
    dotsInto(bm, 0, 300 - (bm.w * P) / 2, 188, P, P * 0.84, bm.w);
    ctx.fillStyle = pal.txt;
    ctx.fill();
  }

  const SEG = {
    0: 0x3f, 1: 0x06, 2: 0x5b, 3: 0x4f, 4: 0x66, 5: 0x6d, 6: 0x7d, 7: 0x07, 8: 0x7f, 9: 0x6f, "-": 0x40, " ": 0,
    A: 0x77, B: 0x7c, C: 0x39, D: 0x5e, E: 0x79, F: 0x71, G: 0x3d, H: 0x76, I: 0x06, L: 0x38, N: 0x54, O: 0x3f,
    P: 0x73, R: 0x50, S: 0x6d, T: 0x78, U: 0x3e, V: 0x3e, X: 0x76, Y: 0x6e,
  };
  const segW = (ch, h) => (ch === ":" || ch === "." ? h * 0.3 : h * 0.62);
  const seg7Width = (str, h) => [...str].reduce((a, ch) => a + segW(ch, h), 0);
  function seg7(str, x, y, h, on, off) {
    const w = h * 0.5, t = Math.max(1.6, h * 0.12), g = t * 0.3, ym = y + h / 2, y1 = y + h;
    const hs = (x0, cy, len) => {
      ctx.moveTo(x0, cy); ctx.lineTo(x0 + t / 2, cy - t / 2); ctx.lineTo(x0 + len - t / 2, cy - t / 2);
      ctx.lineTo(x0 + len, cy); ctx.lineTo(x0 + len - t / 2, cy + t / 2); ctx.lineTo(x0 + t / 2, cy + t / 2); ctx.closePath();
    };
    const vs = (cx, y0, len) => {
      ctx.moveTo(cx, y0); ctx.lineTo(cx + t / 2, y0 + t / 2); ctx.lineTo(cx + t / 2, y0 + len - t / 2);
      ctx.lineTo(cx, y0 + len); ctx.lineTo(cx - t / 2, y0 + len - t / 2); ctx.lineTo(cx - t / 2, y0 + t / 2); ctx.closePath();
    };
    const glyph7 = (x0, m) => {
      const x1 = x0 + w, up = ym - y - t / 2 - 2 * g, dn = y1 - t / 2 - ym - 2 * g;
      if (m & 1) hs(x0 + g, y + t / 2, w - 2 * g);
      if (m & 2) vs(x1 - t / 2, y + t / 2 + g, up);
      if (m & 4) vs(x1 - t / 2, ym + g, dn);
      if (m & 8) hs(x0 + g, y1 - t / 2, w - 2 * g);
      if (m & 16) vs(x0 + t / 2, ym + g, dn);
      if (m & 32) vs(x0 + t / 2, y + t / 2 + g, up);
      if (m & 64) hs(x0 + g, ym, w - 2 * g);
    };
    ctx.save();
    ctx.transform(1, 0, -0.1, 1, 0.1 * y1, 0);
    for (const pass of [0, 1]) {
      ctx.beginPath();
      let cx = x;
      for (const ch of str) {
        const m = SEG[ch.toUpperCase()];
        if (ch === ":") { if (pass) { ctx.rect(cx + h * 0.08, y + h * 0.25, t, t); ctx.rect(cx + h * 0.08, y + h * 0.68, t, t); } }
        else if (ch === ".") { if (pass) ctx.rect(cx + h * 0.06, y1 - t, t, t); }
        else glyph7(cx, pass ? m || 0 : 0x7f);
        cx += segW(ch, h);
      }
      ctx.fillStyle = pass ? on : off;
      ctx.fill();
    }
    ctx.restore();
  }

  let road = 0, sunL = 0;
  function drawNight(bg, dt) {
    const vx = 300, hz = 196, bot = 272, SUN = 15, r = 62, cy = 186;
    const sunRow = (j) => { const y = hz - 5 - j * 4.6; const q = r * r - (y - cy) * (y - cy); if (q > 0) { const h = Math.sqrt(q); ctx.rect(vx - h, y, h * 2, 3.1); } };
    const peaksRow = (i, s, a, b) => { const x = vx + s * (76 + i * 23.5); for (let j = a; j < b; j++) ctx.rect(s > 0 ? x : x - 20, hz - 6 - j * 6.4, 20, 4.6); };
    const N = 9, ROWS = 15, rowsOf = (v) => Math.round(clamp(v, 0, 1) * ROWS);
    if (bg) {
      ctx.fillStyle = pal.ghost; ctx.beginPath();
      for (let j = 0; j < SUN; j++) sunRow(j);
      for (let i = 0; i < N; i++) for (const s of [-1, 1]) peaksRow(i, s, 0, ROWS);
      ctx.fill();
      return;
    }
    road = (road + dt * (0.5 + 1.1 * E + 2.4 * kickE)) % 1;
    let m = 0; for (let i = 0; i < NB; i++) m += bands[i]; m = clamp(m / NB * 1.5 + 0.25 * kickE, 0, 1);
    sunL += (m - sunL) * (1 - Math.exp(-dt / (m > sunL ? 0.03 : 0.16)));
    for (let j = 0, n = Math.round(sunL * SUN); j < n; j++) { ctx.fillStyle = segColor(j / (SUN - 1)); ctx.beginPath(); sunRow(j); ctx.fill(); }
    for (let j = 0; j < ROWS; j++) {
      ctx.beginPath(); let any = false;
      for (let i = 0; i < N; i++) for (const s of [-1, 1]) if (rowsOf(bands[Math.min(NB - 1, i * 2 + (s > 0 ? 1 : 0))]) > j) { peaksRow(i, s, j, j + 1); any = true; }
      if (any) { ctx.fillStyle = segColor(j / (ROWS - 1)); ctx.fill(); }
    }

    ctx.strokeStyle = pal.txt; ctx.globalAlpha = 0.55 + 0.45 * kickE; ctx.lineWidth = 1.3; ctx.beginPath();
    ctx.moveTo(0, hz); ctx.lineTo(600, hz);
    for (let k = 0; k < 9; k++) { const y = hz + (bot - hz) * Math.pow((k + road) / 9, 2.1); ctx.moveTo(0, y); ctx.lineTo(600, y); }
    for (let k = -9; k <= 9; k++) if (k) { ctx.moveTo(vx + k * 11, hz); ctx.lineTo(vx + k * 74, bot); }
    ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = pal.peak; ctx.beginPath();
    for (let k = 0; k < 9; k += 2) { const a = Math.pow((k + road) / 9, 2.1), b = Math.pow(Math.min(1, (k + road + 0.8) / 9), 2.1), y0 = hz + (bot - hz) * a, y1 = hz + (bot - hz) * b; ctx.moveTo(vx - 0.5 - 5 * a, y0); ctx.lineTo(vx + 0.5 + 5 * a, y0); ctx.lineTo(vx + 0.5 + 5 * b, y1); ctx.lineTo(vx - 0.5 - 5 * b, y1); }
    ctx.fill();
  }

  function drawTunnel(bg, prog) {
    const vx = 300, vy = 150, half = 10, SN = 12, DZ = 0.55, TH = 0.32, zMax = 1 + half * DZ;
    const yF = (z) => vy + (256 - vy) / z, yT = (z) => vy - (vy - 90) / z, xW = (z, s) => vx + (s * 272) / z;
    const yAt = (z, h) => yF(z) - h * (yF(z) - yT(z));
    const quad = (z0, z1, s, h0, h1) => {
      ctx.moveTo(xW(z0, s), yAt(z0, h0)); ctx.lineTo(xW(z1, s), yAt(z1, h0));
      ctx.lineTo(xW(z1, s), yAt(z1, h1)); ctx.lineTo(xW(z0, s), yAt(z0, h1)); ctx.closePath();
    };
    if (bg) {
    ctx.strokeStyle = pal.gridDim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k <= half; k++) {
      const z = 1 + k * DZ;
      ctx.moveTo(xW(z, -1), yF(z)); ctx.lineTo(xW(z, 1), yF(z));
    }
    for (const f of [-1, -0.5, 0, 0.5, 1]) { ctx.moveTo(vx + f * 272, yF(1)); ctx.lineTo(vx + (f * 272) / zMax, yF(zMax)); }
    for (const s of [-1, 1]) { ctx.moveTo(xW(1, s), yT(1)); ctx.lineTo(xW(zMax, s), yT(zMax)); }
    ctx.stroke();
    ctx.beginPath();
    for (let k = 0; k < half; k++) for (const s of [-1, 1]) for (let j = 0; j < SN; j++) quad(1 + k * DZ, 1 + k * DZ + TH, s, j / SN, (j + 0.72) / SN);
    ctx.fillStyle = pal.ghost;
    ctx.fill();
    return;
    }

    const lvl = (k, s) => bands[Math.min(NB - 1, k * 2 + (s > 0 ? 1 : 0))];
    const pk = (k, s) => peaks[Math.min(NB - 1, k * 2 + (s > 0 ? 1 : 0))];
    for (let j = 0; j < SN; j++) {
      ctx.beginPath();
      let any = false;
      for (let k = 0; k < half; k++) for (const s of [-1, 1]) {
        if (Math.round(lvl(k, s) * SN) > j) { const z0 = 1 + k * DZ; quad(z0, z0 + TH, s, j / SN, (j + 0.72) / SN); any = true; }
      }
      if (any) { ctx.fillStyle = segColor(j / (SN - 1)); ctx.fill(); }
    }
    ctx.beginPath();
    for (let k = 0; k < half; k++) for (const s of [-1, 1]) {
      const n = Math.round(pk(k, s) * SN);
      if (n < 1) continue;
      const z0 = 1 + k * DZ;
      quad(z0, z0 + TH, s, n / SN + 0.01, n / SN + 0.035);
    }
    ctx.fillStyle = pal.peak;
    ctx.fill();

    const s = fmt(prog), h = 20;
    seg7(s, vx - seg7Width(s, h) / 2, vy - h / 2, h, pal.txt, pal.ghost);
  }

  function drawArc(bg) {
    const cx = 300, cy = 262, r0 = 80, r1 = 166, SN = 10, a0 = Math.PI * 1.04, a1 = Math.PI * 1.96;
    const span = (a1 - a0) / NB, gap = span * 0.2, rs = (r1 - r0) / SN;
    const sector = (i, ra, rb) => {
      const s = a0 + i * span + gap / 2, e = a0 + (i + 1) * span - gap / 2;
      ctx.moveTo(cx + Math.cos(s) * ra, cy + Math.sin(s) * ra);
      ctx.arc(cx, cy, rb, s, e);
      ctx.arc(cx, cy, ra, e, s, true);
      ctx.closePath();
    };
    if (bg) {
    ctx.strokeStyle = pal.gridDim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r1 + 7, a0, a1);
    for (let i = 0; i <= NB; i++) {
      const a = a0 + i * span;
      ctx.moveTo(cx + Math.cos(a) * (r1 + 7), cy + Math.sin(a) * (r1 + 7));
      ctx.lineTo(cx + Math.cos(a) * (r1 + (i % 5 ? 10 : 13)), cy + Math.sin(a) * (r1 + (i % 5 ? 10 : 13)));
    }
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < NB; i++) for (let k = 0; k < SN; k++) sector(i, r0 + k * rs, r0 + k * rs + rs * 0.7);
    ctx.fillStyle = pal.ghost;
    ctx.fill();

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r0 - 9, Math.PI, Math.PI * 2);
    ctx.stroke();
    return;
    }
    for (let k = 0; k < SN; k++) {
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < NB; i++) if (Math.round(bands[i] * SN) > k) { sector(i, r0 + k * rs, r0 + k * rs + rs * 0.7); any = true; }
      if (any) { ctx.fillStyle = segColor(k / (SN - 1)); ctx.fill(); }
    }
    ctx.beginPath();
    for (let i = 0; i < NB; i++) {
      const k = Math.round(peaks[i] * SN);
      if (k >= 1) sector(i, r0 + k * rs + 1, r0 + k * rs + 3);
    }
    ctx.fillStyle = pal.peak;
    ctx.fill();

    const v = String(Math.round((st.vol || 0) * 100)), h = 34;
    seg7(v, cx - seg7Width(v, h) / 2, cy - 58, h, pal.txt, pal.ghost);
    ctx.font = "bold 10px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = pal.label;
    ctx.fillText(st.mute ? "ATT" : "VOL", cx, cy - 10);
  }

  const HEX = (() => {
    const R = 12.5, w = Math.sqrt(3) * R, cx = 300, cy = 176, out = [];
    for (let row = -4; row <= 4; row++) {
      const y = cy + row * R * 1.5, off = Math.abs(row) % 2 ? w / 2 : 0;
      for (let c = -14; c <= 14; c++) {
        const x = cx + c * w + off;
        if (Math.abs(x - cx) > 284) continue;
        const p = new Path2D();
        for (let j = 0; j < 6; j++) {
          const a = Math.PI / 6 + (j * Math.PI) / 3;
          const px = x + Math.cos(a) * (R - 1.8), py = y + Math.sin(a) * (R - 1.8);
          j ? p.lineTo(px, py) : p.moveTo(px, py);
        }
        p.closePath();
        out.push({ x, y, row: Math.abs(row), band: Math.min(NB - 1, Math.floor((Math.abs(x - cx) / 286) * NB)), center: row === 0 && Math.abs(x - cx) < 1, p });
      }
    }
    return out;
  })();
  const HEXGHOST = new Path2D();
  HEX.forEach((h) => { if (!h.center) HEXGHOST.addPath(h.p); });
  function drawHex(bg) {
    if (bg) { ctx.lineWidth = 1.2; ctx.strokeStyle = pal.ghost2; ctx.stroke(HEXGHOST); return; }
    const pk = new Path2D(), groups = [0, 1, 2, 3, 4].map(() => new Path2D());
    let center = null;
    for (const h of HEX) {
      if (h.center) { center = h; continue; }
      const lit = bands[h.band] * 4.6 > h.row + 0.15;
      if (lit) groups[h.row].addPath(h.p);
      else if (h.row > 0 && Math.round(peaks[h.band] * 4.6 - 0.15) === h.row) pk.addPath(h.p);
    }
    groups.forEach((g, r) => {
      const col = segColor(r / 4);
      ctx.globalAlpha = 0.3; ctx.fillStyle = col; ctx.fill(g);
      ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 1.7; ctx.stroke(g);
    });
    ctx.strokeStyle = pal.peak;
    ctx.lineWidth = 1.4;
    ctx.stroke(pk);
    if (center) {
      ctx.globalAlpha = 0.25 + kickE * 0.6; ctx.fillStyle = pal.txt; ctx.fill(center.p);
      ctx.globalAlpha = 1; ctx.strokeStyle = pal.txt; ctx.lineWidth = 2; ctx.stroke(center.p);
      ctx.beginPath(); ctx.arc(center.x, center.y, 4 + kickE * 2.5, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawCurve(bg) {
    const x0 = 30, x1 = 570, base = 236, H = 136, top = base - H;
    if (bg) {
    ctx.strokeStyle = pal.gridDim;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) { const y = top + (i * H) / 4; ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
    for (let i = 0; i < FREQ.length; i++) { const x = x0 + ((x1 - x0) * i) / (FREQ.length - 1); ctx.moveTo(x, top); ctx.lineTo(x, base); }
    ctx.stroke();
    ctx.setLineDash([]);
    drawFreqLabels(x0, x1, 250);
    ctx.font = "bold 11px Arial, sans-serif";
    ctx.fillStyle = pal.txt;
    ctx.textAlign = "left"; ctx.fillText("BASS", x0, 266);
    ctx.textAlign = "right"; ctx.fillText("TREBLE", x1, 266);
    return;
    }
    const pts = (arr) => Array.from(arr, (v, i) => [x0 + ((x1 - x0) * i) / (NB - 1), base - clamp(v, 0, 1) * H]);
    const smooth = (p) => {
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    };
    const P = pts(bands);
    const g = ctx.createLinearGradient(0, top, 0, base);
    g.addColorStop(0, segColor(1)); g.addColorStop(0.5, segColor(0.4)); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.beginPath(); smooth(P); ctx.lineTo(x1, base); ctx.lineTo(x0, base); ctx.closePath();
    ctx.globalAlpha = 0.35; ctx.fillStyle = g; ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); smooth(pts(peaks));
    ctx.strokeStyle = pal.peak; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); smooth(P);
    ctx.strokeStyle = pal.txt; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = pal.txt;
    for (const [x, y] of P) ctx.fillRect(x - 1.6, y - 1.6, 3.2, 3.2);
  }

  function dolphinPath(c) {

    c.beginPath();
    c.moveTo(20, 0.6);
    c.quadraticCurveTo(18, -1.6, 13, -2.6);
    c.bezierCurveTo(7, -6.2, -4, -6.4, -11, -3.2);
    c.quadraticCurveTo(-15.5, -1.2, -18, -0.4);
    c.lineTo(-23, -5.2);
    c.quadraticCurveTo(-21.2, -0.2, -23.2, 4.8);
    c.lineTo(-18, 0.6);
    c.quadraticCurveTo(-10, 3.4, 0, 4.2);
    c.quadraticCurveTo(10, 4.6, 16, 1.8);
    c.closePath();
    c.fill();
    c.beginPath(); c.moveTo(-2, -5.2); c.quadraticCurveTo(-4.5, -11.5, -9, -11.2); c.quadraticCurveTo(-6.5, -8.2, -7.2, -4.2); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(6, 3.4); c.quadraticCurveTo(4, 8.4, 0.6, 9.2); c.quadraticCurveTo(2, 6.2, 1.8, 3.9); c.closePath(); c.fill();
  }

  const DOL = { cols: 114, rows: 36, x0: 15, y0: 86, P: 5, D: 4.1, wy: 24 };
  const dolCv = document.createElement("canvas");
  dolCv.width = DOL.cols; dolCv.height = DOL.rows;
  const dolX = dolCv.getContext("2d", { willReadFrequently: true });
  const dolGhost = new Path2D();
  for (let r = 0; r < DOL.rows; r++) for (let c = 0; c < DOL.cols; c++) dolGhost.rect(DOL.x0 + c * DOL.P, DOL.y0 + r * DOL.P, DOL.D, DOL.D);
  const dols = [0, 1, 2].map(() => ({ on: false }));
  const splash = [];
  const surfY = (c, t) => DOL.wy + Math.sin(c * 0.23 + t * 2.2) * (0.6 + E * 1.4 + kickE) + Math.sin(c * 0.09 - t * 1.3) * 0.8;
  function addSplash(cx, cy, n) {
    for (let i = 0; i < n; i++)
      splash.push({ x: cx + (Math.random() - 0.5) * 4, y: cy - 1, vx: (Math.random() - 0.5) * 16, vy: -8 - Math.random() * 14, life: 0.5 + Math.random() * 0.4 });
    if (splash.length > 90) splash.splice(0, splash.length - 90);
  }
  function startJump(str) {
    const d = dols.find((x) => !x.on);
    if (!d) return;
    const x = 12 + Math.random() * 90, dir = x < DOL.cols / 2 ? 1 : -1;
    const H = 11 + 9 * clamp(str, 0, 1) + Math.random() * 3;
    Object.assign(d, { on: true, x, y: DOL.wy + 5, vx: dir * (13 + Math.random() * 7), vy: -Math.sqrt(2 * 60 * (H + 5)), above: false });
  }
  function drawDolphin(bg, dt, now) {
    if (bg) { ctx.fillStyle = pal.ghost; ctx.fill(dolGhost); return; }
    const t = now / 1000, W = DOL.cols, Hh = DOL.rows, x = dolX;
    x.clearRect(0, 0, W, Hh);
    for (const d of dols) {
      if (!d.on) continue;
      d.x += d.vx * dt; d.vy += 60 * dt; d.y += d.vy * dt;
      const s = surfY(d.x, t);
      if (!d.above && d.y < s - 2) { d.above = true; addSplash(d.x, s, 5); }
      if (d.above && d.vy > 0 && d.y > s) { d.above = false; addSplash(d.x, s, 9); }
      if (d.vy > 0 && d.y > DOL.wy + 9) d.on = false;
    }
    x.fillStyle = "#fff";
    for (const d of dols) {
      if (!d.on) continue;
      x.save();
      x.translate(d.x, d.y);
      if (d.vx < 0) { x.scale(-1, 1); x.rotate(Math.atan2(d.vy, -d.vx)); } else x.rotate(Math.atan2(d.vy, d.vx));
      x.scale(0.55, 0.55);
      dolphinPath(x);
      x.restore();
    }

    x.save();
    x.globalCompositeOperation = "destination-out";
    x.beginPath(); x.moveTo(0, Hh);
    for (let c = 0; c <= W; c++) x.lineTo(c, surfY(c, t) + 0.6);
    x.lineTo(W, Hh); x.closePath(); x.fill();
    x.restore();
    x.strokeStyle = "#fff";
    x.lineWidth = 1.2;
    x.beginPath();
    for (let c = 0; c <= W; c++) { const y = surfY(c, t); c ? x.lineTo(c, y) : x.moveTo(c, y); }
    x.stroke();
    x.setLineDash([5, 9]);
    for (const [dy, sp] of [[6, 5], [12, -3]]) {
      x.lineDashOffset = t * sp;
      x.beginPath();
      for (let c = 0; c <= W; c++) { const y = surfY(c, t * 0.7 + dy) + dy; c ? x.lineTo(c, y) : x.moveTo(c, y); }
      x.stroke();
    }
    x.setLineDash([]);
    for (let i = splash.length - 1; i >= 0; i--) {
      const s = splash[i];
      s.vy += 40 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0) { splash.splice(i, 1); continue; }
      x.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
    }
    const d = x.getImageData(0, 0, W, Hh).data;
    ctx.beginPath();
    for (let r = 0; r < Hh; r++) for (let c = 0; c < W; c++)
      if (d[(r * W + c) * 4 + 3] > 90) ctx.rect(DOL.x0 + c * DOL.P, DOL.y0 + r * DOL.P, DOL.D, DOL.D);
    ctx.fillStyle = pal.txt;
    ctx.fill();
  }

  const AMBER = "hsl(36, 100%, 58%)", AMBER_DIM = "hsla(36, 100%, 58%, .18)";
  function lbl(t, x, y, on, size = 9, align = "left", col = null) {
    ctx.font = `bold ${size}px Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = on ? col || pal.txt : pal.dim;
    ctx.fillText(t, x, y);
  }

  function infoBox(t, x, y, w, h, on, col = AMBER) {
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = on ? col : AMBER_DIM;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    if (on) { ctx.globalAlpha = 0.18; ctx.fillStyle = col; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
    ctx.font = "bold 9px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = on ? col : AMBER_DIM;
    ctx.fillText(t, x + w / 2, y + h / 2 + 3.5, w - 6);
  }
  const vline = (x, y0, y1) => { ctx.fillStyle = pal.gridDim; ctx.fillRect(x, y0, 1, y1 - y0); };
  const hline = (x0, x1, y) => { ctx.fillStyle = pal.gridDim; ctx.fillRect(x0, y, x1 - x0, 1); };
  const clock = () => { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
  const avgBands = (a, b) => { let v = 0; for (let i = a; i < b; i++) v += bands[i]; return v / (b - a); };

  function dial(cx, cy, r, val, label) {
    const N = 14, a0 = Math.PI * 0.75, span = (Math.PI * 1.5) / N, n = Math.round(clamp(val, 0, 1) * N);
    ctx.lineWidth = 6;
    for (let k = 0; k < N; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0 + k * span + 0.04, a0 + (k + 1) * span - 0.04);
      ctx.strokeStyle = k < n ? segColor(k / (N - 1)) : pal.ghost2;
      ctx.stroke();
    }
    const v = String(Math.round(clamp(val, 0, 1) * 99)).padStart(2, "0"), h = 16;
    seg7(v, cx - seg7Width(v, h) / 2, cy - 10, h, pal.txt, pal.ghost);
    lbl(label, cx, cy + r - 2, true, 8, "center", pal.label);
  }

  function hudGlarmy(dt, prog, live, boot) {
    drawIndicators(prog, live, boot);
  }

  const BIGTXT = { x: 10, y: 9, pitch: 5.2, dot: 4.5, cols: 73 };
  function hudZorblock(dt, prog, live, boot) {
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillRect(4, 4, 392, 46);
    ctx.fillStyle = pal.txt;
    if (!boot) drawTextLine(dt, BIGTXT);
    vline(563, 6, 240);
    const items = [["SHUF", st.shuf], [st.rpt === 2 ? "RPT1" : "RPT", st.rpt > 0], ["ATT", st.mute], ["BEAT", kickE > 0.35 && live], ["LOUD", E > 0.8 && live], ["♥", st.heart]];
    items.forEach(([t, on], k) => {
      const y = 10 + k * 32, sel = S.theme === k;
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = sel ? pal.txt : pal.ghost2;
      ctx.strokeRect(570.5, y + 0.5, 16, 16);
      if (sel) { ctx.fillStyle = pal.txt; ctx.fillRect(571, y + 1, 15, 15); }
      lbl(String(k + 1), 578.5, y + 12.5, true, 10, "center", sel ? "#000" : pal.label);
      lbl(t, 594, y + 12.5, boot || on, 9);
    });
    hline(0, 560, 203);
    seg7(`P${(S.theme + 1) % 10}`, 8, 212, 24, pal.txt, pal.ghost);
    const t = fmt(prog);
    seg7(t, 62, 210, 28, !live && !boot && performance.now() % 1000 > 500 ? pal.ghost2 : pal.txt, pal.ghost);
    lbl("ST", 146, 224, boot || live, 10);
    seg7(clock(), 172, 216, 18, pal.label, pal.ghost);
    infoBox("DHE", 300, 214, 54, 22, boot || (E > 0.75 && live));
    infoBox("EQ", 362, 214, 54, 22, boot || S.beatLed);
    infoBox("SUR", 424, 214, 54, 22, boot || (kickE > 0.35 && live));

    const cx = 526, cy = 242, n = boot ? 10 : Math.round((live ? E : 0) * 10);
    for (let k = 0; k < 10; k++) {
      const a = Math.PI + (k / 10) * Math.PI, b = Math.PI + ((k + 0.75) / 10) * Math.PI;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, a, b);
      ctx.arc(cx, cy, 16, b, a, true);
      ctx.closePath();
      ctx.fillStyle = k < n ? segColor(k / 9) : pal.ghost2;
      ctx.fill();
    }
  }

  function hudMaggar(dt, prog, live, boot) {
    vline(132, 6, 248);
    vline(598, 6, 248);
    const boxes = [
      ["AUX", true], [`P${S.theme + 1} ${THEMES[S.theme].name}`, true], [modeLabel(), true],
      [st.rpt === 2 ? "REPEAT 1" : "REPEAT", st.rpt > 0], ["SHUFFLE", st.shuf], ["BEAT", kickE > 0.35 && live],
    ];
    boxes.forEach(([t, on], k) => infoBox(t, 6, 8 + k * 40, 120, 30, boot || on));
    seg7("AUX", 144, 36, 30, pal.txt, pal.ghost);
    lbl("ST", 232, 52, boot || live, 10);
    lbl(st.mute ? "ATT" : `VOL ${Math.round((st.vol || 0) * 100)}`, 232, 66, true, 9, "left", pal.label);
    const t = fmt(prog), h = 30;
    seg7(t, 590 - seg7Width(t, h), 36, h, !live && !boot && performance.now() % 1000 > 500 ? pal.ghost2 : pal.txt, pal.ghost);
    hline(138, 594, 74);
    const live1 = boot ? 1 : 0;
    dial(656, 48, 30, Math.max(live1, avgBands(0, 6) * 1.1), "BASS");
    dial(656, 128, 30, Math.max(live1, avgBands(6, 13) * 1.2), "MID");
    dial(656, 208, 30, Math.max(live1, avgBands(13, 20) * 1.3), "HIGH");
  }

  function hudKaegic(dt, prog, live, boot) {
    vline(404, 4, 156);
    const cx = 472, cy = 76, r = 44, t = performance.now() / 1000;
    lbl("POSI", 412, 16, true, 8, "left", AMBER);
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = pal.ghost2;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r - 4, cy); ctx.lineTo(cx + r + 4, cy); ctx.moveTo(cx, cy - r - 4); ctx.lineTo(cx, cy + r + 4); ctx.stroke();
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = cx + dx * r * 0.72, y = cy + dy * r * 0.72;
      ctx.strokeStyle = boot || kickE > 0.35 ? pal.txt : pal.grid;
      ctx.strokeRect(x - 5, y - 4, 10, 8);
    }
    const rad = live ? 6 + E * 22 : 0, ang = t * 1.4;
    ctx.fillStyle = pal.txt;
    ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.8, 3.5 + kickE * 3, 0, Math.PI * 2); ctx.fill();
    lbl("L", cx - r - 10, cy + 3, true, 8, "center", pal.label);
    lbl("R", cx + r + 10, cy + 3, true, 8, "center", pal.label);
    const tt = fmt(prog), h = 18;
    seg7(tt, 534 - seg7Width(tt, h), 134, h, pal.txt, pal.ghost);
    lbl("ST", 414, 150, boot || live, 9);
  }

  const LAYOUTS = {
    glarmy: { W: 600, H: 270, text: { x: 14, y: 15, pitch: 5, dot: 4.1, cols: 114 }, viz: { x: 0, y: 84, w: 600, h: 186 }, hud: hudGlarmy },
    zorblock: { W: 640, H: 246, text: null, viz: { x: 0, y: 0, w: 560, h: 202 }, sing: { x: 0, y: 54, w: 560, h: 146 }, hud: hudZorblock },
    maggar: { W: 716, H: 254, text: { x: 140, y: 8, pitch: 3.4, dot: 2.9, cols: 132 }, viz: { x: 136, y: 78, w: 458, h: 172 }, hud: hudMaggar },
    kaegic: { W: 540, H: 160, text: { x: 8, y: 6, pitch: 3, dot: 2.5, cols: 130 }, viz: { x: 0, y: 28, w: 402, h: 132 }, hud: hudKaegic },
    schelm: { W: 440, H: 200, text: { x: 8, y: 6, pitch: 3.2, dot: 2.7, cols: 132 }, viz: { x: 0, y: 30, w: 440, h: 170 }, hud: null },
  };
  function applyLayout(id) {
    LAY = LAYOUTS[id] || LAYOUTS.glarmy;
    DW = LAY.W; DH = LAY.H; TXT = LAY.text;
    ghostPath = new Path2D();
    if (TXT) for (let r = 0; r < ROWS; r++) for (let c = 0; c < TXT.cols; c++) ghostPath.rect(TXT.x + c * TXT.pitch, TXT.y + r * TXT.pitch, TXT.dot, TXT.dot);
  }

  function drawBeatFx() {
    if (singA > 0.3) return;
    const dark = clamp((1 - ledP) * 0.34, 0, 0.3);
    if (dark < 0.01) return;
    const v = LAY.viz;
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = dark;
    ctx.fillStyle = "#000";
    ctx.fillRect(v.x, v.y, v.w, v.h);
    ctx.restore();
  }

  function drawMode(m, bg, dt, prog, now) {

    const v = LAY.viz, sc = Math.min(v.w / 600, v.h / 186);
    ctx.save();
    ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip();
    ctx.translate(v.x + (v.w - 600 * sc) / 2, v.y + (v.h - 186 * sc) / 2);
    ctx.scale(sc, sc);
    ctx.translate(0, -84);
    if (m === "3d") draw3D(bg);
    else if (m === "night") drawNight(bg, dt);
    else if (m === "tunnel") drawTunnel(bg, prog);
    else if (m === "arc") drawArc(bg);
    else if (m === "hex") drawHex(bg);
    else if (m === "curve") drawCurve(bg);
    else if (m === "dolphin") drawDolphin(bg, dt, now);
    else if (m === "bars") drawBars(bg);
    else if (m === "mirror") drawMirror(bg);
    else drawMeter(bg, prog);
    ctx.restore();
  }

  let stillKey = "";
  function paintStill(m) {
    const w = lcd.width, h = lcd.height, key = `${mounted}|${m}|${palN}|${w}x${h}`;
    if (key === stillKey) return;
    stillKey = key;
    if (still.width !== w || still.height !== h) { still.width = w; still.height = h; }
    const keep = ctx;
    ctx = stillX;

    ctx.setTransform(w * 0.707, 0, 0, h * 0.85, w / 2, h * 0.4);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "#070a10"); g.addColorStop(0.75, "#010103");
    ctx.fillStyle = g;
    ctx.fillRect(-2, -2, 4, 4);
    ctx.setTransform(K, 0, 0, K, 0, 0);

    ctx.fillStyle = "rgba(255, 200, 165, .055)";
    for (const f of [0.22, 0.5, 0.78]) ctx.fillRect(0, DH * f, DW, 0.7);
    if (TXT) { ctx.fillStyle = pal.ghost; ctx.fill(ghostPath); }
    drawMode(m, true);
    ctx = keep;
  }

  function tube(t) {
    if (t >= 0.5) return 1;
    if (t < 0.12) return 0.5 * (t / 0.12);
    if (t < 0.2) return 0.5 - 0.22 * ((t - 0.12) / 0.08);
    return 0.28 + 0.72 * Math.pow((t - 0.2) / 0.3, 1.6);
  }

  let glowDt = 0, glowSkip = false;
  function drawGlow(dt) {
    glowDt += dt;
    glowSkip = S.q === 1 && !glowSkip;
    if (!glowSkip) {
      gctx.globalAlpha = 1 - Math.exp(-glowDt / 0.075);
      gctx.globalCompositeOperation = "source-over";
      gctx.fillStyle = "#000";
      gctx.fillRect(0, 0, glow.width, glow.height);
      gctx.globalAlpha = 1;
      gctx.globalCompositeOperation = "lighten";
      gctx.filter = S.q ? `blur(${(1.5 * K).toFixed(2)}px) saturate(1.3)` : "none";
      gctx.drawImage(lcd, 0, 0, glow.width, glow.height);
      gctx.filter = "none";
      glowDt = 0;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.9;
    ctx.drawImage(glow, 0, 0, lcd.width, lcd.height);
    if (dropE > 0.02) { ctx.globalAlpha = 0.8 * dropE; ctx.drawImage(glow, 0, 0, lcd.width, lcd.height); }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function drawDisplay(dt, prog, live, now) {
    const boot = bootT < BOOT, v = LAY.viz;

    if (!shownMode) shownMode = curMode();
    const switching = !swapping && shownMode !== curMode();
    vizA = clamp(vizA + (switching ? -dt / 0.11 : dt / 0.24), 0, 1);
    if (switching && vizA === 0) shownMode = curMode();

    paintStill(shownMode);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(still, 0, 0);
    ctx.setTransform(K, 0, 0, K, 0, 0);

    if (TXT) {
      ctx.fillStyle = pal.txt;
      if (boot) ctx.fill(ghostPath);
      else drawTextLine(dt, TXT);
    }
    if (S.winter && !boot) drawDisplaySnow(v, dt, now / 1000);
    drawMode(shownMode, false, dt, prog, now);

    if (S.beatLed && live && !boot) drawBeatFx();
    if (vizA < 1) { ctx.fillStyle = `rgba(1, 1, 3, ${(1 - vizA).toFixed(3)})`; ctx.fillRect(v.x, v.y, v.w, v.h); }

    if (singA > 0.01 && singShown && !boot) {
      ctx.fillStyle = `rgba(1, 2, 6, ${(0.86 * singA).toFixed(3)})`;
      ctx.fillRect(v.x, v.y, v.w, v.h);
      drawKaraoke(LAY.sing || v, prog, now, singShown, singA);
    }

    if (LAY.hud) LAY.hud(dt, prog, live, boot);
    const lum = tube(bootT);
    if (lum < 1) { ctx.fillStyle = `rgba(1, 1, 3, ${(1 - lum).toFixed(3)})`; ctx.fillRect(0, 0, DW, DH); }
    drawGlow(dt);
  }

  const KMAX = [1.25, 2, 3], FLAKES = [0.35, 0.65, 1];
  let qAvg = 16, qSlow = 0, qFast = 0, qWait = 10, qUpAt = -1e9, qHold = 0, probe = null;
  function setQ(q) {
    S.q = q; save();
    root.dataset.q = q;
    qAvg = 16; qSlow = qFast = 0;
    layout();
    if (S.winter) resizeSnow();
    log("Qualität:", ["niedrig", "mittel", "hoch"][q]);
  }
  function judge(ms, now) {
    if (bootT < 1.2 || swapping || ms > 250) return;
    qAvg += (ms - qAvg) * 0.05;
    if (probe && now > probe.t + 2500) {

      const p = probe;
      probe = null;
      if (qAvg > p.avg * 0.88) {
        if (S.q > 0) { const avg = p.avg; setQ(0); probe = { q: p.q, avg, t: now }; }
        else { setQ(p.q); qHold = now + 60000; }
        return;
      }
    }
    if (probe || now < qHold) return;
    const s = ms / 1000;
    if (qAvg > 24) { qSlow += s; qFast = 0; } else { qSlow = 0; qFast = Math.max(0, qFast + (qAvg < 19.5 ? s : -s)); }
    if (qSlow > 1.5 && S.q > 0) {
      if (now - qUpAt < 8000) qWait = Math.min(qWait * 2, 300);
      probe = { q: S.q, avg: qAvg, t: now };
      setQ(S.q - 1);
    } else if (qFast > qWait && S.q < 2) { qUpAt = now; setQ(S.q + 1); }
  }

  let lightP = -1;
  function setLight(p) {
    const a = lerp(0.05 + p * 0.17, 0.14 + p * 0.3, singA) + dropE * 0.12, key = p + a;
    if (Math.abs(key - lightP) < 0.006) return;
    lightP = key;
    const o = p.toFixed(3);
    for (const el of beatEls) el.style.opacity = o;
    ambient.style.opacity = a.toFixed(3);
  }

  let shineT = 0.5, shineX = 0.5, shineW = -1;
  root.addEventListener("pointermove", (e) => { shineT = e.clientX / innerWidth; });
  function moveShine(dt) {
    shineX += (shineT - shineX) * (1 - Math.exp(-dt / 0.14));
    if (S.q === 0 || Math.abs(shineX - shineW) < 0.0008) return;
    shineW = shineX;
    $(".cr-shine").style.transform = `translateX(${((shineX - 0.5) * 50).toFixed(2)}%)`;
  }

  let raf = 0;
  function startLoop() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    if (!isOpen) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden) { lastT = now; return; }
    const slow = !document.hasFocus();
    if (slow && now - lastT < 31) return;
    const ms = Math.max(0, now - lastT), dt = Math.min(0.1, ms / 1000);
    lastT = now;
    bootT += dt;
    if (!slow) judge(ms, now);
    const ledDip = stepTheme(dt);

    const live = playing() && !closing;
    const prog = progress();

    if (live && events.length) {
      if (prog < lastProg - 50 || prog - lastProg > 1500) resyncEvents(prog);
      while (evIdx < events.length && events[evIdx].t <= prog) {
        if (prog - events[evIdx].t < 150) onBeat(events[evIdx].bar, events[evIdx].drop);
        evIdx++;
      }
    }
    lastProg = prog;

    if (live) {
      if (A) sampleAudio(prog / 1000);
      else if (sim || !A) sampleSim(now);
    } else E *= Math.exp(-dt / 0.15);

    kickE *= Math.exp(-dt / 0.12);
    onsetE *= Math.exp(-dt / 0.07);
    dropE *= Math.exp(-dt / 0.28);

    computeBands(dt, live);
    if (S.mode === "demo" && now - demoSince > 18000) nextDemo();
    if (S.winter) drawSnow(dt, now / 1000);

    const ss = closing ? null : singState(prog);
    singActive = !!ss;
    if (ss) singShown = ss;
    singA += ((singActive ? 1 : 0) - singA) * (1 - Math.exp(-dt / 0.22));
    if (!singActive && singA < 0.01) singShown = null;
    drawDisplay(dt, prog, live, now);

    let p = live ? (S.beatLed ? clamp(0.22 + kickE * 0.85 + E * 0.1, 0, 1) : 0.5) : 0.18;
    if (live && singActive) p = clamp(0.45 + kickE * 0.8 + E * 0.15, 0, 1);
    p = Math.max(p, dropE);
    if (bootT < BOOT) p = tube(bootT);
    if (closing) p = 0;

    ledP += (p - ledP) * (1 - Math.exp(-dt / (p > ledP ? 0.01 : ledP > 0.55 ? 0.085 : 0.19)));
    setLight(ledP * ledDip);
    moveShine(dt);
  }

  function pollState() {
    try {
      st.shuf = !!Spicetify.Player.getShuffle();
      st.rpt = Number(Spicetify.Player.getRepeat()) || 0;
      st.mute = !!Spicetify.Player.getMute();
      st.heart = !!Spicetify.Player.getHeart();
      st.vol = Spicetify.Player.getVolume();
    } catch (_) {}
  }

  function mountRadio() {
    const r = RADIOS[S.radio];
    root.dataset.radio = mounted = r.id;
    $(".cr-face").innerHTML = (FACES[r.id] || FACES.glarmy)(r);
    lcd = $(".cr-lcd");
    ctx = lcd.getContext("2d", { alpha: false });
    beatEls = root.querySelectorAll(".cr-bl");
    lightP = -1;
    applyLayout(r.id);
    if (isOpen) { layout(); syncUI(); }
    scr.key = "";
  }

  function lightButtons() {
    if (calm.matches) return;
    root.querySelectorAll(".cr-face .cr-btn").forEach((b, i) =>
      b.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 170, delay: 60 + i * 24, fill: "backwards", easing: "ease-out" }));
  }
  let swapping = null;
  function applyRadio(i, fromUser) {
    S.radio = clamp(i, 0, RADIOS.length - 1);
    const r = RADIOS[S.radio];
    root.querySelectorAll("[data-r]").forEach((el) => el.classList.toggle("on", Number(el.dataset.r) === S.radio));
    if (fromUser) { S.mode = r.mode; S.theme = r.theme; }
    save();
    if (!fromUser) { mountRadio(); return; }
    const arrive = () => {
      mountRadio();
      shownMode = null; vizA = 1;
      applyTheme();
      bootT = 0;
      flash(`${RADIOS[S.radio].brand} ${RADIOS[S.radio].model}`, 1800);
    };
    if (!isOpen || calm.matches) { arrive(); return; }
    if (swapping) return;

    const unit = $(".cr-unit");
    swapping = unit.animate([{ transform: "none", opacity: 1 }, { transform: "perspective(1200px) translate3d(0,-6px,70px)", opacity: 1, offset: 0.55 }, { transform: "perspective(1200px) translate3d(0,150px,190px) rotateX(-9deg)", opacity: 0 }],
      { duration: 250, easing: "cubic-bezier(.5,0,.9,.5)", fill: "forwards" });
    swapping.onfinish = () => {
      const out = swapping;
      swapping = null;
      arrive();
      unit.animate([{ transform: "perspective(1200px) translate3d(0,-34px,150px) rotateX(5deg)", opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: "perspective(1200px) translate3d(0,0,-16px)", offset: 0.78, easing: "ease-out" }, { transform: "none", opacity: 1 }],
        { duration: 380, easing: "cubic-bezier(.3,.1,.4,1)" });
      out.cancel();
      lightButtons();
    };
  }

  function syncUI() {
    pollState();
    volKnob(st.vol || 0);
    root.querySelectorAll("[data-led]").forEach((el) => el.classList.toggle("on", Number(el.dataset.led) === S.theme));
    root.querySelectorAll("[data-p]").forEach((el) => el.classList.toggle("on", Number(el.dataset.p) === S.theme));
    const tg = (a, on) => root.querySelectorAll(`[data-a="${a}"]`).forEach((el) => el.classList.toggle("on", !!on));
    root.querySelectorAll("[data-sing]").forEach((el) => el.classList.toggle("on", el.dataset.sing === S.sing));
    tg("sing", S.sing !== "off");
    root.dataset.sing = S.sing;
    tg("beat", S.beatLed); tg("att", st.mute); tg("shuf", st.shuf); tg("rpt", st.rpt > 0); tg("heart", st.heart);
  }

  let volDeg = null;
  function volKnob(v) {
    const d = Math.round(-135 + v * 270);
    if (d !== volDeg) root.style.setProperty("--cr-volrot", `${volDeg = d}deg`);
  }
  function changeVol(dir) {
    let v = NaN;
    try { v = Number(Spicetify.Player.getVolume()); } catch (_) {}
    if (!Number.isFinite(v)) return;
    v = clamp(Math.round((v + dir * 0.02) * 100) / 100, 0, 1);
    try { Spicetify.Player.setVolume(v); } catch (_) {}
    st.vol = v;
    volKnob(v);
    flash(`VOLUME ${Math.round(v * 100)}`, 1400);
  }

  function setMode(m) {
    S.mode = m; save();
    flash(MODE_NAME[m], 1300);
  }
  function setTheme(i) {
    S.theme = clamp(i, 0, THEMES.length - 1); save();
    applyTheme();
    flash(`P${S.theme + 1} ${THEMES[S.theme].name}`, 1300);
  }

  const snowCv = root.querySelector(".cr-snow"), snowX = snowCv.getContext("2d");
  const flakes = [], dflakes = [];
  let SW = 1, SH = 1, snowDt = 0, snowSkip = false;

  const flakeCv = document.createElement("canvas");
  flakeCv.width = flakeCv.height = 24;
  { const x = flakeCv.getContext("2d"); x.fillStyle = "#fff"; x.beginPath(); x.arc(12, 12, 11, 0, 6.2832); x.fill(); }
  function resizeSnow() {
    SW = Math.round(innerWidth); SH = Math.round(innerHeight);
    const f = S.q === 0 ? 0.5 : 1, w = Math.round(SW * f), h = Math.round(SH * f);
    if (snowCv.width !== w || snowCv.height !== h) { snowCv.width = w; snowCv.height = h; }
    const want = Math.round(((SW * SH) / 9000) * FLAKES[S.q]);
    while (flakes.length < want) flakes.push(newFlake(true));
    flakes.length = Math.min(flakes.length, want);
  }
  function newFlake(anywhere) {
    const r = 0.8 + Math.pow(Math.random(), 2) * 2.6;
    return { x: Math.random() * SW, y: anywhere ? Math.random() * SH : -8, r,
      vy: 14 + r * 14 + Math.random() * 10, ph: Math.random() * 6.28, sw: 8 + Math.random() * 18, a: 0.35 + Math.random() * 0.5 };
  }
  function drawSnow(dt, t) {
    snowDt += dt;
    snowSkip = S.q < 2 && !snowSkip;
    if (snowSkip) return;
    dt = snowDt; snowDt = 0;
    snowX.setTransform(snowCv.width / SW, 0, 0, snowCv.height / SH, 0, 0);
    snowX.clearRect(0, 0, SW, SH);
    for (const f of flakes) {
      f.y += f.vy * dt;
      if (f.y > SH + 8) Object.assign(f, newFlake(false));
      const x = f.x + Math.sin(t * 0.6 + f.ph) * f.sw;
      snowX.globalAlpha = f.a;
      snowX.drawImage(flakeCv, x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    snowX.globalAlpha = 1;
  }

  function drawDisplaySnow(v, dt, t) {
    if (dflakes.length !== 26) { dflakes.length = 0; for (let i = 0; i < 26; i++) dflakes.push({ x: Math.random(), y: Math.random(), vy: 0.05 + Math.random() * 0.07, ph: Math.random() * 6.28 }); }
    ctx.fillStyle = pal.label;
    ctx.globalAlpha = 0.35;
    const P = 3;
    for (const f of dflakes) {
      f.y += f.vy * dt;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      const x = v.x + ((f.x + Math.sin(t * 0.8 + f.ph) * 0.01) * v.w), y = v.y + f.y * v.h;
      ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, P - 0.6, P - 0.6);
    }
    ctx.globalAlpha = 1;
  }
  function setWinter(on, announce = true) {
    S.winter = !!on; save();
    root.classList.toggle("winter", S.winter);
    root.querySelectorAll("[data-winter]").forEach((el) => el.classList.toggle("on", (el.dataset.winter === "1") === S.winter));
    if (S.winter) resizeSnow();
    if (announce) flash(S.winter ? "WINTER ON - MERRY CHRISTMAS" : "WINTER OFF", 1600);
  }

  function setSing(m) {
    S.sing = SING.includes(m) ? m : "chorus"; save();
    if (S.sing !== "off" && !LY && lyState === "" && lyArgs) loadLyrics(...lyArgs);
    syncUI();
    let note = "";
    if (S.sing !== "off") {
      if (lyState === "LOAD") note = " - LOADING";
      else if (lyState === "NONE" || !LY) note = " - NO LYRICS";
      else if (S.sing === "chorus" && !LY.blocks.length) note = " - NO CHORUS";
    }
    flash(`SING ${SING_NAME[S.sing]}${note}`, 1500);
  }
  function cycleText() {
    S.text = TEXTS[(TEXTS.indexOf(S.text) + 1) % TEXTS.length]; save();
    flash(`DISP ${TEXT_NAME[S.text]}`, 1100);
  }
  function seekBy(ms) {
    const to = clamp(progress() + ms, 0, Math.max(0, duration() - 500));
    try { Spicetify.Player.seek(Math.round(to)); } catch (_) {}
    resyncEvents(to);
    flash(`${ms > 0 ? ">>" : "<<"} ${fmt(to)}`, 900);
  }

  let volTimer = null;
  const stopVol = () => { clearTimeout(volTimer); clearInterval(volTimer); volTimer = null; };
  root.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest("[data-v]");
    if (!btn || e.button !== 0) return;
    e.preventDefault();
    stopVol();
    const dir = Number(btn.dataset.v);
    changeVol(dir);
    volTimer = setTimeout(() => { volTimer = setInterval(() => (isOpen && document.hasFocus() ? changeVol(dir) : stopVol()), 90); }, 380);
  });
  addEventListener("blur", stopVol);
  ["pointerup", "pointercancel"].forEach((ev) => root.addEventListener(ev, stopVol));
  root.addEventListener("pointerout", (e) => { if (e.target.closest?.("[data-v]")) stopVol(); });

  let wheelAt = -1e9;
  root.addEventListener("wheel", (e) => {
    if (!isOpen) return;
    e.preventDefault();
    if (e.timeStamp - wheelAt < 40) return;
    wheelAt = e.timeStamp;
    changeVol(e.deltaY < 0 ? 1 : -1);
  }, { passive: false });

  root.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    const p = e.target.closest("[data-p]")?.dataset.p;
    const r = e.target.closest("[data-r]")?.dataset.r;
    const sg = e.target.closest("[data-sing]")?.dataset.sing;
    if (sg) setSing(sg);
    const wt = e.target.closest("[data-winter]")?.dataset.winter;
    if (wt !== undefined) setWinter(wt === "1");
    if (p !== undefined) setTheme(Number(p));
    if (r !== undefined) applyRadio(Number(r), true);
    if (!a) return;
    try {
      if (a === "play") Spicetify.Player.togglePlay();
      else if (a === "next") { Spicetify.Player.next(); flash(">>|", 700); }
      else if (a === "prev") { Spicetify.Player.back(); flash("|<<", 700); }
      else if (a === "att") { Spicetify.Player.toggleMute(); setTimeout(() => flash(Spicetify.Player.getMute() ? "ATT ON" : "ATT OFF", 1100), 60); }
      else if (a === "shuf") { Spicetify.Player.toggleShuffle(); setTimeout(() => flash(Spicetify.Player.getShuffle() ? "SHUFFLE ON" : "SHUFFLE OFF", 1100), 60); }
      else if (a === "rpt") {
        Spicetify.Player.toggleRepeat();
        setTimeout(() => { const r = Number(Spicetify.Player.getRepeat()) || 0; flash(r === 2 ? "REPEAT 1" : r ? "REPEAT ALL" : "REPEAT OFF", 1100); }, 60);
      }
      else if (a === "heart") { Spicetify.Player.toggleHeart(); setTimeout(() => flash(Spicetify.Player.getHeart() ? "♥ SAVED" : "♥ REMOVED", 1200), 120); }
      else if (a === "radio") applyRadio((S.radio + 1) % RADIOS.length, true);
      else if (a === "sing") setSing(SING[(SING.indexOf(S.sing) + 1) % SING.length]);
      else if (a === "mode") setMode(MODES[(MODES.indexOf(S.mode) + 1) % MODES.length]);
      else if (a === "theme") setTheme((S.theme + 1) % THEMES.length);
      else if (a === "beat") { S.beatLed = !S.beatLed; save(); flash(S.beatLed ? "BEAT LED ON" : "BEAT LED OFF", 1100); }
      else if (a === "disp") cycleText();
      else if (a === "power") powerOff();
      else if (a === "close") close();
      else if (a === "full") toggleFull();
    } catch (err) { log("Taste", a, err); }
    setTimeout(syncUI, 150);
  });

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.altKey && e.code === "KeyR") { e.preventDefault(); toggle(); return; }
    if (!isOpen || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable || e.isComposing) return;
    let used = true;
    if (e.key === "Escape") { if (root.classList.contains("cine")) exitFull(); else powerOff(); }
    else if (e.key === "f" || e.key === "F") toggleFull();
    else if (e.code === "Space") { Spicetify.Player.togglePlay(); }
    else if (e.key === "ArrowUp") changeVol(1);
    else if (e.key === "ArrowDown") changeVol(-1);
    else if (e.key === "ArrowRight") seekBy(5000);
    else if (e.key === "ArrowLeft") seekBy(-5000);
    else if (e.key === "m" || e.key === "M") setMode(MODES[(MODES.indexOf(S.mode) + 1) % MODES.length]);
    else if (e.key === "d" || e.key === "D") cycleText();
    else if (/^[0-9]$/.test(e.key)) setTheme(e.key === "0" ? 9 : Number(e.key) - 1);
    else if (e.key === "r" || e.key === "R") applyRadio((S.radio + 1) % RADIOS.length, true);
    else if (e.key === "w" || e.key === "W") setWinter(!S.winter);
    else if (e.key === "l" || e.key === "L") setSing(SING[(SING.indexOf(S.sing) + 1) % SING.length]);
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); setTimeout(syncUI, 120); }
  }, true);

  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  async function tryFull(el) {
    const fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!fn) return false;
    try { await fn.call(el, { navigationUI: "hide" }); } catch (_) { return false; }
    await new Promise((r) => setTimeout(r, 120));
    return !!fsEl();
  }
  let idleTimer = null;
  function poke() {
    root.classList.remove("idle");
    clearTimeout(idleTimer);
    if (root.classList.contains("cine")) idleTimer = setTimeout(() => root.classList.add("idle"), 2500);
  }
  function setCine(on) {
    root.classList.toggle("cine", on);
    root.querySelectorAll('[data-a="full"]').forEach((b) => b.classList.toggle("on", on));
    poke();
    layout();
  }
  async function enterFull() {
    setCine(true);
    const ok = (await tryFull(root)) || (await tryFull(document.documentElement));
    if (!ok) flash("WINDOW FULLSCREEN", 1800);
    layout();
  }
  function exitFull() {
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    setCine(false);
  }
  const toggleFull = () => (root.classList.contains("cine") ? exitFull() : enterFull());
  const onFsChange = () => {
    if (!fsEl() && root.classList.contains("cine") && fullViaApi) setCine(false);
    fullViaApi = !!fsEl();
    if (isOpen) layout();
  };
  let fullViaApi = false;
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);
  root.addEventListener("pointermove", () => { if (root.classList.contains("cine")) poke(); });
  root.addEventListener("dblclick", (e) => {
    if (e.target.closest(".cr-face, .cr-chips, .cr-top")) return;
    toggleFull();
  });

  function layout() {
    const cine = root.classList.contains("cine");
    const s = cine ? Math.min((innerWidth * 0.985) / 1000, (innerHeight * 0.985) / 560) : Math.min((innerWidth * 0.94) / 1000, (innerHeight - 70) / 560);
    root.style.setProperty("--cr-s", s.toFixed(4));
    K = clamp(s * (window.devicePixelRatio || 1), 1, KMAX[S.q]);
    const w = Math.round(DW * K), h = Math.round(DH * K), gw = Math.ceil(w / 4), gh = Math.ceil(h / 4);
    if (lcd.width !== w || lcd.height !== h) { lcd.width = w; lcd.height = h; }
    if (glow.width !== gw || glow.height !== gh) { glow.width = gw; glow.height = gh; gctx.imageSmoothingQuality = "medium"; }

    if (s !== stageS) {
      stageS = s;
      stage.style.willChange = "auto";
      requestAnimationFrame(() => requestAnimationFrame(() => { stage.style.willChange = ""; }));
    }
  }
  let stageS = 0;
  window.addEventListener("resize", () => { if (isOpen) { layout(); if (S.winter) resizeSnow(); } });

  let pollTimer = null;
  function open() {
    if (isOpen) return;
    isOpen = true;
    closing = 0;
    root.classList.add("open");
    document.documentElement.classList.add("cr-open");
    lcd.getAnimations().forEach((a) => a.cancel());
    layout();
    if (S.winter) resizeSnow();
    bootT = 0; ledP = 0; shownMode = null; vizA = 1;
    bands.fill(0); peaks.fill(0); lvl.fill(0); lvlPk.fill(0);
    scr.key = "";
    flash(S.winter ? "MERRY CHRISTMAS" : "HI THERE", 1900);
    if (needsLoad) loadTrack();
    syncUI();
    clearInterval(pollTimer);
    pollTimer = setInterval(() => { if (!document.hidden) syncUI(); }, 600);
    lightButtons();
    startLoop();
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    closing = 0;
    offTimers.forEach(clearTimeout);
    root.classList.remove("open");
    document.documentElement.classList.remove("cr-open");
    clearInterval(pollTimer);
    stopVol();
    exitFull();
  }
  let offTimers = [];
  function powerOff() {
    if (!isOpen || closing) return;
    closing = 1;
    scr.key = "";
    offTimers = [

      setTimeout(() => lcd.animate([{ transform: "none", filter: "brightness(1)" }, { transform: "scale(1, .012)", filter: "brightness(2.6)", offset: 0.55 }, { transform: "scale(0, .012)", filter: "brightness(3)" }],
        { duration: 300, easing: "cubic-bezier(.3,0,.3,1)", fill: "forwards" }), 720),
      setTimeout(close, 1200),
    ];
  }
  const toggle = () => (isOpen ? powerOff() : open());

  Spicetify.Player.addEventListener("songchange", () => {
    if (isOpen) loadTrack();
    else { token++; needsLoad = true; }
  });
  Spicetify.Player.addEventListener("onplaypause", () => { resyncEvents(progress()); syncUI(); });

  function addLauncher(tries = 0) {
    try {
      if (Spicetify.Playbar?.Button) {
        new Spicetify.Playbar.Button("Car Radio", ICON, toggle, false, false, true);
        return;
      }
      if (Spicetify.Topbar?.Button) {
        new Spicetify.Topbar.Button("Car Radio", ICON, toggle);
        return;
      }
    } catch (e) { log("Knopf:", e); }
    if (tries < 20) setTimeout(() => addLauncher(tries + 1), 250);
  }

  root.dataset.q = S.q;
  applyRadio(S.radio, false);
  setWinter(S.winter, false);
  applyTheme();
  addLauncher();
  log("v15 geladen – Strg+Alt+R schaltet das Autoradio ein, L = Sing-Modus");
})();
