// Etage 2 – QUREXION Capital: 30 Trader in 5 Teams + CEO, Büro im Wall-Street-Look (Holz, Glas, Sonne, Skyline).
// Wird von farm.html geladen und nutzt dessen Szene (window.QBX). Daten: firma_status.json (aus firma.py).
import * as THREE from 'three'

const Q = window.QBX
const { scene, cam, M, G, box, cyl, canvasPlane } = Q
const $ = id => document.getElementById(id)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const money = (v, sign) => (sign && v > 0 ? '+' : '') + Number(v).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' $'
const num = (v, d = 2) => Number(v).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const DAY = 86400000, HR = 3600000, MIN = 60000
const FY = 7.6, X0 = -24.6, X1 = 21, Z0 = -10, Z1 = 10, W = X1 - X0, CX = (X0 + X1) / 2, WH = 5.2, HS = 1.2
const GOLD = 0xfbbf24, ACC = Q.QX ? '#a970ff' : '#2ee6a6'
const QP = new URLSearchParams(location.search)
const FIRMA_URL = QP.get('firma') || 'firma_status.json'
// Aussehen: dunkles Terminal-Büro (graue Fliesen, Laufwege, schwarze Tische mit gebogenen Monitoren). Nur Optik.
const LOOKS = {
  a: { t1: '#3b3c40', t2: '#45474c', grout: 'rgba(0,0,0,.35)', lane: 0xe6cf1c, wall: 0x2b2d32, dark: 0x1b1c20, rug: 0x26272c, hemi: [0xe8edf5, 0x2a2b30, .95] },
  b: { t1: '#0d111d', t2: '#131a2c', grout: 'rgba(0,0,0,.5)', lane: 0x7f0df2, wall: 0x141826, dark: 0x0e111b, rug: 0x10141f, hemi: [0xd8d2ff, 0x10121c, 1.05] },
  c: { t1: '#2e3036', t2: '#373a41', grout: 'rgba(0,0,0,.35)', lane: 0x9b4dff, wall: 0x26282e, dark: 0x18191d, rug: 0x222328, hemi: [0xe6e8f2, 0x26272c, .95] } }
const LOOK = LOOKS[QP.get('look')] || LOOKS.a
const NOBUB = true   // keine Sprechblasen über den Köpfen
const bhour = t => (((t + HR) % DAY) + DAY) % DAY / HR            // Berlin ≈ UTC+1 (wie in firma.py)
const dstart = t => t - (((t % DAY) + DAY) % DAY)
const fmtT = t => { const d = new Date(t + HR); return d.toISOString().slice(8, 10) + '.' + d.toISOString().slice(5, 7) + '.' + d.toISOString().slice(0, 4) + ', ' + d.toISOString().slice(11, 16) }
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return ((h >>> 0) % 100000) / 100000 }
const first = n => String(n || '').split(' ')[0]

let OYT = 0, F = null, T2 = 0, playing2 = true, floor = 1, selP = null, screenTick = 0, CID = 'ceo'
const g2 = new THREE.Group(); g2.visible = false; scene.add(g2)
const B = (w, h, d, mat, x, y, z) => box(w, h, d, mat, x, FY + y, z, g2)
const C = (r1, r2, h, mat, x, y, z, seg) => cyl(r1, r2, h, mat, x, FY + y, z, g2, seg)
function CP(cw, ch, w, h) { const p = canvasPlane(cw, ch, w, h); g2.add(p.m); return p }
const flat = (m, cast = false) => { m.castShadow = cast; m.receiveShadow = true; return m }

// ======================================================================== Texturen + Materialien
function tex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t }
let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280
const woodT = tex(1024, 1024, (x, w, h) => {
  const pw = 128
  for (let i = 0; i < w / pw; i++) for (let j = -1; j < 9; j++) {
    const y = j * 128 + (i % 2) * 64, v = (rnd() - .5) * 34
    x.fillStyle = `rgb(${158 + v},${102 + v * .7},${58 + v * .4})`; x.fillRect(i * pw, y, pw - 1, 127)
    x.strokeStyle = 'rgba(70,35,12,.22)'; for (let k = 0; k < 6; k++) { x.beginPath(); const yy = y + 10 + k * 20 + rnd() * 6; x.moveTo(i * pw, yy); x.bezierCurveTo(i * pw + 40, yy + rnd() * 8, i * pw + 80, yy - rnd() * 8, i * pw + pw, yy); x.stroke() }
    x.fillStyle = 'rgba(40,20,8,.22)'; x.fillRect(i * pw, y + 126, pw, 1)
  }
  x.fillStyle = 'rgba(40,20,8,.2)'; for (let i = 0; i < w / pw; i++) x.fillRect(i * pw + pw - 1, 0, 1, h)
}, [W / 9, 20 / 9])
const tileT = tex(512, 512, (x, w, h) => { const n = 4, q = w / n
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? LOOK.t1 : LOOK.t2; x.fillRect(i * q, j * q, q, q)
    x.fillStyle = 'rgba(255,255,255,.025)'; x.fillRect(i * q + 4, j * q + 4, q - 8, (q - 8) / 2) }
  x.strokeStyle = LOOK.grout; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * q, 0); x.lineTo(i * q, h); x.stroke(); x.beginPath(); x.moveTo(0, i * q); x.lineTo(w, i * q); x.stroke() }
}, [W / 4.8, 20 / 4.8])
const deskT = tex(256, 256, (x, w, h) => { x.fillStyle = '#7a4a2a'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(40,20,8,.3)'; for (let k = 0; k < 30; k++) { x.beginPath(); const y = rnd() * h; x.moveTo(0, y); x.bezierCurveTo(80, y + 6, 160, y - 6, w, y + 2); x.stroke() } })
const panelT = tex(512, 512, (x, w, h) => { x.fillStyle = '#4a2a16'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#552f19' : '#4b2b17'; x.fillRect(i * 128 + 6, 6, 116, h - 12); x.strokeStyle = 'rgba(20,10,3,.35)'; for (let k = 0; k < 12; k++) { x.beginPath(); const xx = i * 128 + rnd() * 126; x.moveTo(xx, 0); x.lineTo(xx + rnd() * 10, h); x.stroke() } } }, [3, 1])
const rugT = (c1, c2, c3) => tex(512, 512, (x, w, h) => {
  x.fillStyle = c1; x.fillRect(0, 0, w, h); x.strokeStyle = c2; x.lineWidth = 18; x.strokeRect(22, 22, w - 44, h - 44); x.lineWidth = 4; x.strokeRect(46, 46, w - 92, h - 92)
  x.fillStyle = c3; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; x.beginPath(); x.ellipse(w / 2 + Math.cos(a) * 120, h / 2 + Math.sin(a) * 120, 18, 8, a, 0, 7); x.fill() }
  x.beginPath(); x.ellipse(w / 2, h / 2, 70, 70, 0, 0, 7); x.fill(); x.fillStyle = c2; x.beginPath(); x.ellipse(w / 2, h / 2, 40, 40, 0, 0, 7); x.fill()
})
const MS = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, metalness: 0, ...o })
const black = MS(0x111214, { roughness: .4, metalness: .4 }), white = MS(LOOK.wall, { roughness: .9 }), brass = MS(0x6d6f76, { roughness: .35, metalness: .8 })
const deskM = MS(0x141518, { roughness: .55, metalness: 0, envMapIntensity: .25 }), mahog = MS(LOOK.dark, { roughness: .6 }), leather = MS(0x1e1f23, { roughness: .5 }), leatherB = MS(0x151518, { roughness: .55 })
const marble = MS(0x3a3c42, { roughness: .25, metalness: .1 }), fabric = MS(0x2a2c31, { roughness: 1 })
const glassM = new THREE.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: .13, roughness: .03, metalness: .1, depthWrite: false })

// ======================================================================== Licht der Etage (nur sichtbar, wenn Etage 2/3 gezeigt wird)
const hemi2 = new THREE.HemisphereLight(LOOK.hemi[0], LOOK.hemi[1], LOOK.hemi[2]); hemi2.position.set(0, FY + 10, 0); g2.add(hemi2)
const sun2 = new THREE.DirectionalLight(0xffe2b8, 2.4); sun2.castShadow = true; sun2.shadow.mapSize.set(2048, 2048)
Object.assign(sun2.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 110 }); sun2.shadow.bias = -.0005; sun2.shadow.normalBias = .02
sun2.target.position.set(-2, FY, 2); g2.add(sun2, sun2.target)
const farmSun = scene.children.find(o => o.isDirectionalLight && o !== sun2)
const warm = []
function lampLight(x, y, z, i = 5, d = 9) { const l = new THREE.PointLight(0xfff0dc, i, d, 1.8); l.position.set(x, FY + y, z); g2.add(l); warm.push([l, i]); return l }

// ======================================================================== Gebäude
B(W + .6, .5, 20.6, MS(0x2a2622), CX, -.25, 0)                      // Decke der Bot-Farm = Boden der Firma
{ const fl = flat(new THREE.Mesh(new THREE.PlaneGeometry(W, 20), MS(0xffffff, { map: tileT, roughness: .55, metalness: .05 }))); fl.rotation.x = -Math.PI / 2; fl.position.set(CX, FY + .006, 0); g2.add(fl) }
// Fensterfront hinten (Skyline, Sonne fällt durch die Streben)
const WX1 = 11
B(WX1 - X0, .42, .32, white, (X0 + WX1) / 2, .21, Z0)
B(WX1 - X0, .5, .32, white, (X0 + WX1) / 2, WH - .25, Z0)
for (let x = X0 + .06; x <= WX1; x += 2.3) B(.11, WH - .92, .16, black, x, .42 + (WH - .92) / 2, Z0)
for (const y of [.47, 3.55, WH - .55]) B(WX1 - X0, .08, .16, black, (X0 + WX1) / 2, y, Z0)
{ const gp = new THREE.Mesh(new THREE.PlaneGeometry(WX1 - X0, WH - .92), glassM); gp.position.set((X0 + WX1) / 2, FY + .42 + (WH - .92) / 2, Z0 + .03); g2.add(gp) }
const win = CP(2800, 420, WX1 - X0 + 1, WH + .4); win.m.position.set((X0 + WX1) / 2, FY + WH / 2, Z0 - .7)
// Barwand hinten rechts (Holz, Regale)
B(X1 - WX1, WH, .3, mahog, (WX1 + X1) / 2, WH / 2, Z0)
// Weiße Wand links mit Bildern
B(.3, WH, 20, white, X0 - .15, WH / 2, 0); B(.04, .14, 20, MS(0x3a2a1e), X0 + .02, .07, 0)
// Brüstung vorn und rechts (Glas, schwarzer Handlauf)
B(W, .95, .04, glassM, CX, .48, Z1); B(.04, .95, 20, glassM, X1, .48, 0)
B(W, .06, .08, black, CX, .98, Z1); B(.08, .06, 20, black, X1, .98, 0)
for (let x = X0; x <= X1 + .01; x += 2.3) B(.06, .95, .06, black, x, .48, Z1)
for (let z = Z0; z <= Z1 + .01; z += 2.5) B(.06, .95, .06, black, X1, .48, z)
function drawWindows(h) {
  const P = win, x = P.x, cw = 2800, ch = 420, day = h > 7 && h < 18.5, dusk = (h > 6 && h <= 7.5) || (h >= 17 && h < 19.5)
  const gr = x.createLinearGradient(0, 0, 0, ch)
  if (day && !dusk) { gr.addColorStop(0, '#4a86d6'); gr.addColorStop(.65, '#a9cdf2'); gr.addColorStop(1, '#e7f1fb') }
  else if (dusk) { gr.addColorStop(0, '#3b4a8a'); gr.addColorStop(.55, '#f0a060'); gr.addColorStop(1, '#ffd9a0') }
  else { gr.addColorStop(0, '#050916'); gr.addColorStop(1, '#16204a') }
  x.fillStyle = gr; x.fillRect(0, 0, cw, ch)
  let r = 3; const rr = () => (r = (r * 9301 + 49297) % 233280) / 233280
  if (day) { x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 9; i++) { const cx = rr() * cw, cy = 20 + rr() * 90; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + k * 26, cy + rr() * 8, 40 + rr() * 30, 14 + rr() * 6, 0, 0, 7); x.fill() } } }
  for (const [layer, col, lit] of [[0, day && !dusk ? '#7d93b4' : '#0d1428', .25], [1, day && !dusk ? '#4c5d78' : '#080c18', .45]]) {
    for (let i = -20; i < cw; i += 30 + rr() * 60) {
      const bw = 50 + rr() * 120, bh = (layer ? 120 : 200) + rr() * (layer ? 220 : 160)
      x.fillStyle = col; x.fillRect(i, ch - bh, bw, bh)
      if (layer && rr() < .3) { x.fillRect(i + bw * .4, ch - bh - 30, bw * .2, 30) }
      for (let yy = ch - bh + 12; yy < ch - 8; yy += 18) for (let xx = i + 6; xx < i + bw - 6; xx += 14)
        if (rr() < (day && !dusk ? .07 : lit)) { x.fillStyle = day && !dusk ? '#b6c8e0' : ['#ffd27a', '#fff3c4', '#9fd8ff'][Math.floor(rr() * 3)]; x.fillRect(xx, yy, 7, 10); x.fillStyle = col }
    }
  }
  if (!day) { x.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 50; k++) x.fillRect(rr() * cw, rr() * ch * .35, 2, 2) }
  P.t.needsUpdate = true
  // Licht im Raum folgt der Tageszeit
  const a = Math.max(-1, Math.min(1, (h - 12.5) / 6))
  sun2.position.set(-4 + a * 22, FY + 21, -32); sun2.intensity = day && !dusk ? 1.9 : dusk ? 1.1 : 0
  sun2.color.set(dusk ? 0xffc08a : 0xf2f4ff); hemi2.intensity = LOOK.hemi[2] * (day && !dusk ? 1 : dusk ? .92 : .8)
  for (const [l, i] of warm) l.intensity = day && !dusk ? i * .45 : i
}

// ======================================================================== Möbel
const TEAMS = ['trend', 'ausbruch', 'gegen', 'struktur', 'intraday']
const TEAMC = { trend: 0x38bdf8, ausbruch: 0xff8a5c, gegen: 0xa78bfa, struktur: 0x2dd4bf, intraday: 0xf472b6 }
const TEAMN = { trend: 'Trend', ausbruch: 'Ausbruch', gegen: 'Gegenbewegung', struktur: 'Struktur & Liquidität', intraday: 'Daytrading' }
const hex = c => '#' + new THREE.Color(c).getHexString()
function rug(x, z, w, d, map, col = 0xffffff) { map = null; col = LOOK.rug; const m = flat(new THREE.Mesh(new THREE.PlaneGeometry(w, d), MS(col, { map, roughness: 1 }))); m.rotation.x = -Math.PI / 2; m.position.set(x, FY + .015, z); g2.add(m); return m }
const laneM = new THREE.MeshStandardMaterial({ color: LOOK.lane, emissive: LOOK.lane, emissiveIntensity: .35, roughness: .6 })
function lane(x0, z0, x1, z1, wd = .07) { const len = Math.hypot(x1 - x0, z1 - z0), m = new THREE.Mesh(new THREE.PlaneGeometry(len, wd), laneM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(-(z1 - z0), x1 - x0); m.position.set((x0 + x1) / 2, FY + .012, (z0 + z1) / 2); m.receiveShadow = true; g2.add(m); return m }
function laneRect(x, z, w, d) { lane(x - w / 2, z - d / 2, x + w / 2, z - d / 2); lane(x - w / 2, z + d / 2, x + w / 2, z + d / 2); lane(x - w / 2, z - d / 2, x - w / 2, z + d / 2); lane(x + w / 2, z - d / 2, x + w / 2, z + d / 2) }
lane(X0 + .4, -2.15, 3.0, -2.15, .1); lane(X0 + .4, 4.75, X1 - .4, 4.75, .1); lane(3.0, -2.15, 3.0, 4.75, .1); lane(11, -3.4, 11, 4.75, .1)
const bezelM = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: .35, metalness: .3, side: THREE.DoubleSide })
function chartTex(cw, ch, seed) { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'); let r = seed * 7919 % 233280; const rr = () => (r = (r * 9301 + 49297) % 233280) / 233280
  x.fillStyle = '#05070b'; x.fillRect(0, 0, cw, ch); const n = 3, pw = cw / n
  for (let k = 0; k < n; k++) { const ox = k * pw; x.fillStyle = '#0a0f17'; x.fillRect(ox + 4, 4, pw - 8, ch - 8); x.strokeStyle = 'rgba(120,140,170,.12)'; for (let g = 1; g < 5; g++) { x.beginPath(); x.moveTo(ox + 4, g * ch / 5); x.lineTo(ox + pw - 4, g * ch / 5); x.stroke() }
    if (k === 1 && rr() < .6) { for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) { const v = rr(); x.fillStyle = v > .5 ? `rgba(34,211,154,${.25 + v * .6})` : `rgba(255,93,108,${.25 + (1 - v) * .6})`; x.fillRect(ox + 10 + j * (pw - 20) / 6, 14 + i * (ch - 28) / 16, (pw - 20) / 6 - 3, (ch - 28) / 16 - 3) } continue }
    let c0 = ch * (.3 + rr() * .4); for (let i = 0; i < 26; i++) { const nn = Math.max(14, Math.min(ch - 14, c0 + (rr() - .5) * ch * .12)); x.fillStyle = nn < c0 ? '#22d39a' : '#ff5d6c'; x.fillRect(ox + 10 + i * (pw - 20) / 26, Math.min(c0, nn), (pw - 20) / 26 - 2, Math.abs(nn - c0) + 2); c0 = nn }
    x.strokeStyle = '#e6cf1c'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < 40; i++) { const yy = ch * (.45 + .2 * Math.sin(i * .35 + seed + k)); i ? x.lineTo(ox + 10 + i * (pw - 20) / 39, yy) : x.moveTo(ox + 10, yy) } x.stroke() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, t, x } }
function arcScreen(g, tx, r, y, h, L, cz) {   // gebogenes Bildschirmband, Betrachter sitzt bei lokal +z
  tx.t.wrapS = THREE.RepeatWrapping; tx.t.repeat.x = -1; tx.t.offset.x = 1
  const sc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true, Math.PI - L / 2, L), new THREE.MeshBasicMaterial({ map: tx.t, side: THREE.BackSide, toneMapped: false })); sc.position.set(0, y, cz); g.add(sc)
  const bz = new THREE.Mesh(new THREE.CylinderGeometry(r + .018, r + .018, h + .045, 24, 1, true, Math.PI - L / 2 - .02, L + .04), bezelM); bz.position.set(0, y, cz); bz.castShadow = true; g.add(bz)
  for (const a of [-L / 6, L / 6]) { const th = Math.PI + a, sp = box(.018, h + .03, .03, bezelM, Math.sin(th) * (r - .005), y, cz + Math.cos(th) * (r - .005), g); sp.rotation.y = th }
  return sc }
let deskSeed = 1
function deskUnit(x, z, ry, col) {
  if (true) {
    const g = new THREE.Group(); g.position.set(x, FY, z); g.rotation.y = ry; g2.add(g)
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .06, 40, 1, false, Math.PI - .78, 1.56), deskM); top.position.set(0, .9, .55); top.castShadow = true; top.receiveShadow = true; g.add(top)
    box(1.56, .06, .5, deskM, 0, .9, -.12, g)
    box(1.5, .84, .04, MS(0x0c0c0e, { roughness: .5 }), 0, .45, -.36, g)
    for (const sx of [-.74, .74]) box(.05, .86, .5, MS(0x0c0c0e, { roughness: .5 }), sx, .45, -.12, g)
    const lo = (() => { const c = document.createElement('canvas'); c.width = 600; c.height = 190; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, t, x: c.getContext('2d') } })()
    const scr = arcScreen(g, lo, .92, 1.27, .34, 1.45, .52); const hi = chartTex(600, 180, deskSeed++); arcScreen(g, hi, .92, 1.66, .33, 1.45, .52)
    box(.06, .62, .06, bezelM, 0, 1.25, -.43, g); box(.34, .02, .14, bezelM, 0, .935, -.36, g)
    box(.48, .02, .15, MS(0x1c1d21), 0, .935, .14, g); box(.07, .02, .1, MS(0x1c1d21), .34, .935, .17, g)
    cyl(.04, .035, .1, MS(0xf2f2f2, { roughness: .8 }), .55, .98, .12, g, 10); cyl(.025, .025, .006, MS(col), .55, .935, .3, g, 10)
    return { g, scr: { x: lo.x, t: lo.t, m: scr } }
  }
  const g = new THREE.Group(); g.position.set(x, FY, z); g.rotation.y = ry; g2.add(g)
  box(1.52, .05, .9, deskM, 0, .9, 0, g)
  for (const sx of [-.72, .72]) { box(.05, .88, .05, black, sx, .44, -.38, g); box(.05, .88, .05, black, sx, .44, .38, g) }
  box(1.52, .36, .03, fabric, 0, 1.1, -.44, g)
  for (const dx of [-.33, .33]) { box(.64, .4, .035, black, dx, 1.36, -.31, g); box(.05, .24, .05, black, dx, 1.04, -.34, g) }
  box(.5, .02, .2, black, 0, .935, -.34, g)
  const scr = canvasPlane(600, 190, 1.24, .39); g.add(scr.m); scr.m.position.set(0, 1.36, -.29)
  box(.45, .02, .15, MS(0x222222), 0, .935, .12, g); box(.07, .02, .1, MS(0x222222), .32, .935, .15, g)
  box(.2, .07, .17, MS(0x2a2a2a), -.58, .96, -.02, g); cyl(.045, .04, .11, MS(col), .6, .98, .05, g, 10)
  const pa = box(.24, .006, .32, white, .36, .928, -.06, g); pa.rotation.y = .3
  return { g, scr }
}
function officeChair(x, z, ry, mat = leatherB) {
  const g = new THREE.Group(); g.position.set(x, FY, z); g.rotation.y = ry; g2.add(g)
  box(.52, .08, .5, mat, 0, .52, 0, g); const bk = box(.5, .66, .07, mat, 0, .92, .25, g); bk.rotation.x = -.1
  cyl(.03, .03, .4, black, 0, .28, 0, g, 8); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, l = box(.32, .03, .04, black, Math.cos(a) * .16, .04, Math.sin(a) * .16, g); l.rotation.y = -a }
  return g
}
function sideChair(x, z, ry, mat = leather) {
  const g = new THREE.Group(); g.position.set(x, FY, z); g.rotation.y = ry; g2.add(g)
  box(.52, .09, .5, mat, 0, .5, 0, g); box(.52, .55, .07, mat, 0, .8, .23, g)
  for (const [a, b] of [[-.22, -.2], [.22, -.2], [-.22, .2], [.22, .2]]) box(.04, .48, .04, black, a, .24, b, g)
  return g
}
function stool(x, z) { C(.2, .2, .07, leather, x, .8, z, 16); C(.025, .025, .78, brass, x, .4, z, 8); C(.18, .2, .03, brass, x, .015, z, 16); const r = new THREE.Mesh(new THREE.TorusGeometry(.15, .012, 6, 16), brass); r.rotation.x = Math.PI / 2; r.position.set(x, FY + .3, z); g2.add(r) }
function sofa(x, z, ry, len = 2.8, mat = leather) {   // Chesterfield, Sitzseite = lokal −z
  const g = new THREE.Group(); g.position.set(x, FY, z); g.rotation.y = ry; g2.add(g)
  box(len, .3, .95, mat, 0, .27, 0, g); box(len, .62, .26, mat, 0, .72, .36, g)
  for (const s of [-1, 1]) { box(.24, .62, .95, mat, s * (len / 2 - .12), .5, 0, g); const r = cyl(.14, .14, .95, mat, s * (len / 2 - .12), .82, 0, g, 12); r.rotation.x = Math.PI / 2 }
  const n = Math.max(2, Math.round((len - .5) / .85)), cw = (len - .5) / n
  for (let i = 0; i < n; i++) box(cw - .04, .14, .7, mat, -len / 2 + .25 + cw * (i + .5), .48, -.08, g)
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(.06, .12, .06, black, a * (len / 2 - .1), .06, b * .4, g)
  return g
}
function armchair(x, z, ry) { return sofa(x, z, ry, 1.15) }
function recliner(x, z, ry) {   // Liegesessel, Sitzseite = lokal −z
  const g = new THREE.Group(); g.position.set(x, FY, z); g.rotation.y = ry; g2.add(g)
  box(.85, .3, 1.7, leather, 0, .3, 0, g); const b = box(.85, .85, .22, leather, 0, .78, .78, g); b.rotation.x = -.5
  for (const s of [-1, 1]) box(.14, .45, 1.1, leather, s * .44, .5, .25, g)
}
function plant(x, z, s = 1) {
  C(.26 * s, .2 * s, .55 * s, white, x, .275 * s, z, 16)
  const lm = MS(0x3e7d3a, { roughness: .7 })
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.26 * s, 8, 6), lm); l.scale.set(1, 1.7, .45); l.position.set(x + (rnd() - .5) * .5 * s, FY + (.8 + rnd() * .7) * s, z + (rnd() - .5) * .5 * s); l.rotation.set(rnd(), rnd() * 3, rnd()); l.castShadow = true; g2.add(l) }
}
function floorLamp(x, z) { C(.18, .2, .03, brass, x, .015, z, 16); C(.018, .018, 1.7, brass, x, .85, z, 8); C(.18, .26, .3, MS(0xd9c9a8, { emissive: 0xffc070, emissiveIntensity: .35 }), x, 1.75, z, 16); lampLight(x, 1.7, z, 4, 7) }
function pendant(x, z, y = 3.4) { C(.008, .008, WH - y, black, x, y + (WH - y) / 2, z, 4); const s = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc27a, emissiveIntensity: .7 })); s.position.set(x, FY + y, z); g2.add(s) }
function glassWall(x0, z0, x1, z1, h = 3.2, door) {   // gerade Glaswand mit schwarzen Profilen, Tür = Lücke [a,b] entlang der Wand
  const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, ry = Math.atan2(-uz, ux)
  const seg = (a, b) => { if (b - a < .05) return; const cx = x0 + ux * (a + b) / 2, cz = z0 + uz * (a + b) / 2
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(b - a, h), glassM); gp.position.set(cx, FY + h / 2, cz); gp.rotation.y = ry; g2.add(gp)
    for (const y of [h - .04, 2.3, .03]) { const r = B(b - a, .06, .06, black, cx, y, cz); r.rotation.y = ry }
    for (let s = a; s <= b + .01; s += Math.min(1.5, (b - a) / Math.max(1, Math.round((b - a) / 1.5)))) B(.06, h, .06, black, x0 + ux * s, h / 2, z0 + uz * s) }
  if (door) { seg(0, door[0]); seg(door[1], len); const r = B(door[1] - door[0], .08, .08, black, x0 + ux * (door[0] + door[1]) / 2, h - .04, z0 + uz * (door[0] + door[1]) / 2); r.rotation.y = ry } else seg(0, len)
}
function frame(cw, ch, w, h, x, y, z, ry, draw) { const f = B(w + .12, h + .12, .05, black, x, y, z); f.rotation.y = ry; const p = CP(cw, ch, w, h); p.m.position.set(x + Math.sin(ry) * .03, FY + y, z + Math.cos(ry) * .03); p.m.rotation.y = ry; if (draw) { draw(p.x, cw, ch); p.t.needsUpdate = true } return p }

// ----------------------------------------------------------------------- Bühne + Glocke (links, vor der weißen Wand)
B(2.4, .35, 5, mahog, -23.25, .175, -2.1); B(2.42, .05, 5.02, brass, -23.25, .36, -2.1)
B(.55, 1.1, .55, mahog, -22.45, .9, -2.1); B(.6, .04, .6, brass, -22.45, 1.47, -2.1); C(.008, .008, .4, black, -22.35, 1.67, -2.1, 4); C(.02, .02, .06, black, -22.3, 1.87, -2.1, 8)
const logo = frame(1000, 300, 4.2, 1.26, X0 + .04, 3.5, -2.1, Math.PI / 2, (x, w, h) => {
  x.fillStyle = '#0d0b09'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9a14a'; x.lineWidth = 6; x.strokeRect(14, 14, w - 28, h - 28)
  x.fillStyle = '#e8c878'; x.font = '800 118px Sora, Georgia, serif'; x.textAlign = 'center'; x.fillText('QUREXION', w / 2, 168); x.font = '600 46px Sora, Georgia, serif'; x.fillStyle = '#c9a14a'; x.fillText('C  A  P  I  T  A  L', w / 2, 238) })
const bell = new THREE.Group(); bell.position.set(X0 + .5, FY + 2.75, 1.4); g2.add(bell)
box(.5, .06, .06, brass, -.25, .12, 0, bell)
{ const b = new THREE.Mesh(new THREE.CylinderGeometry(.08, .26, .36, 20, 1, true), brass); b.position.y = -.12; b.material.side = THREE.DoubleSide; b.castShadow = true; bell.add(b); const k = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), brass); k.position.y = -.32; bell.add(k) }
let bellUntil = 0
// Bilder an der weißen Wand
const PICS = [(x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9c7a8'); g.addColorStop(1, '#8a7356'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#3d3020'; let r = 11; const q = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < w; i += 18 + q() * 30) { const bh = 60 + q() * 170; x.fillRect(i, h - bh, 14 + q() * 30, bh) } },
  (x, w, h) => { x.fillStyle = '#f4efe6'; x.fillRect(0, 0, w, h); let o = h * .6, r = 5; const q = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 26; i++) { const c = o + (q() - .55) * 36; x.fillStyle = c < o ? '#1f7a4a' : '#9a2a2a'; x.fillRect(14 + i * 13, Math.min(o, c), 8, Math.abs(c - o) + 2); x.fillRect(17 + i * 13, Math.min(o, c) - 8, 2, Math.abs(c - o) + 16); o = c } },
  (x, w, h) => { x.fillStyle = '#1b2a3a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8c878'; x.font = '700 44px Georgia, serif'; x.fillText('1 000 000 $', 40, h / 2); x.font = '400 22px Georgia, serif'; x.fillStyle = '#c7d2e3'; x.fillText('Startkapital · Papier', 42, h / 2 + 40) }]
frame(400, 300, 1.5, 1.12, X0 + .04, 2.6, 4.4, Math.PI / 2, PICS[0]); frame(400, 300, 1.5, 1.12, X0 + .04, 2.6, 6.4, Math.PI / 2, PICS[1]); frame(400, 300, 1.5, 1.12, X0 + .04, 2.6, 8.4, Math.PI / 2, PICS[2])
// Großer Bildschirm Firmenkapital (linke Wand hinten)
B(.1, 2.66, 5.6, black, X0 + .06, 3.05, -6.6)
const firmScr = CP(1200, 560, 5.4, 2.52); firmScr.m.rotation.y = Math.PI / 2; firmScr.m.position.set(X0 + .13, FY + 3.05, -6.6)

// ----------------------------------------------------------------------- Trading-Floor: 5 Team-Tische zu je 6 Plätzen
const BENCH = { trend: [-18.1, -5.6], ausbruch: [-10.7, -5.6], gegen: [-3.3, -5.6], struktur: [-18.1, 1.2], intraday: [-10.7, 1.2] }
const boards = {}
for (const k of TEAMS) {
  const [bx, bz] = BENCH[k]
  laneRect(bx, bz, 5.9, 4.6)
  B(.05, 1.5, .05, black, bx + 2.85, .75, bz - 1.05); B(.05, 1.5, .05, black, bx + 2.85, .75, bz + 1.05)
  B(.04, 1.45, 2.24, white, bx + 2.84, 1.82, bz)
  const P = CP(900, 560, 2.2, 1.37); P.m.rotation.y = Math.PI / 2; P.m.position.set(bx + 2.87, FY + 1.82, bz); boards[k] = P
}
function seatFor(team, k) {
  const [bx, bz] = BENCH[team], col = k % 3, s = (k % 6) < 3 ? -1 : 1, sx = bx + (col - 1) * 1.6
  const appZ = bz < 0 ? (s < 0 ? -8.6 : -2.1) : (s < 0 ? -2.1 : 4.0)
  return { desk: [sx, bz + s * .47, s > 0 ? 0 : Math.PI], seat: { x: sx, z: bz + s * 1.38, ry: s > 0 ? Math.PI : 0, pose: 'sit', seat: .5, app: [[sx, appZ]] } }
}
// Archiv / Bibliothek (Platz neben den Team-Tischen)
rug(-3.3, 1.5, 5.2, 4, rugT('#5a1e1e', '#c9a14a', '#2a1a10'))
for (const sx of [-4.45, -2.15]) { const sh = B(2.2, 2.5, .45, mahog, sx, 1.25, -.5); for (let j = 0; j < 4; j++) { box(2.1, .04, .4, MS(0x2a170c), 0, -1.0 + j * .6, .02, sh); for (let b = 0; b < 12; b++) box(.12, .36 + ((b * 7 + j * 3) % 4) * .04, .3, MS([0x7a1d1d, 0x1d3a6a, 0x2a4a2a, 0x8a6a2a, 0x3a2a4a, 0xd9cdb0][(b + j + Math.round(sx)) % 6]), -.95 + b * .17, -.78 + j * .6, .05, sh) } }
B(3.4, .06, 1.05, deskM, -3.3, .78, 1.7); for (const [a, b] of [[-1.55, -.4], [1.55, -.4], [-1.55, .4], [1.55, .4]]) B(.06, .76, .06, black, -3.3 + a, .38, 1.7 + b)
for (const sx of [-4.5, -3.3, -2.1]) { sideChair(sx, .98, 0); sideChair(sx, 2.42, Math.PI); C(.05, .07, .08, brass, sx, .85, 1.7, 10) }
B(.05, 1.5, .05, black, -.55, .75, .55); B(.05, 1.5, .05, black, -.55, .75, 2.85); B(.04, 1.65, 2.66, white, -.56, 1.9, 1.7)
const archBoard = CP(900, 560, 2.6, 1.62); archBoard.m.rotation.y = Math.PI / 2; archBoard.m.position.set(-.53, FY + 1.9, 1.7)

// ----------------------------------------------------------------------- Kantine (vorn links) + Konferenzraum (vorn Mitte)
const CAFE = [[-22.0, 6.4], [-18.6, 6.4], [-15.4, 6.4], [-20.3, 8.7], [-17.0, 8.7]]
for (const [x, z] of CAFE) { C(.5, .5, .04, marble, x, .76, z, 24); C(.04, .04, .74, black, x, .38, z, 8); C(.3, .3, .03, black, x, .015, z, 16); sideChair(x - .9, z, -Math.PI / 2, leatherB); sideChair(x + .9, z, Math.PI / 2, leatherB); if (z < 7) sideChair(x, z - .88, 0, leatherB) }
rug(-18.7, 7.4, 9.6, 5, rugT('#2b2f3a', '#9a8a6a', '#3a3f4a'))
plant(-23.7, 9.3, 1.3); plant(-23.7, 4.9, 1.1); plant(-13.9, 9.4, 1.2)
glassWall(-13, 5, -4.6, 5, 3.2, [3.4, 5.4]); glassWall(-13, 5, -13, 10, 3.2); glassWall(-4.6, 5, -4.6, 10, 3.2)
B(4.2, .06, 1.6, deskM, -8.8, .78, 7.6); B(.5, .74, .5, black, -10.2, .37, 7.6); B(.5, .74, .5, black, -7.4, .37, 7.6)
for (const x of [-10.2, -8.8, -7.4]) { officeChair(x, 6.45, 0); officeChair(x, 8.75, Math.PI) } officeChair(-11.3, 7.6, -Math.PI / 2); officeChair(-6.3, 7.6, Math.PI / 2)
const meetScr = CP(800, 400, 2.6, 1.3); meetScr.m.rotation.y = Math.PI / 2; meetScr.m.position.set(-12.92, FY + 1.85, 7.6); B(.06, 1.42, 2.72, black, -12.97, 1.85, 7.6)

// ----------------------------------------------------------------------- CEO-Büro (hinten, Glas mit schwarzen Rahmen)
glassWall(3.2, Z0, 3.2, -3.8); glassWall(3.2, -3.8, 10.6, -3.8, 3.2, [2.4, 3.8])
B(.18, 3.2, 6.2, mahog, 10.6, 1.6, -6.9)
rug(6.9, -6.8, 6, 5, rugT('#6a1e1a', '#c9a14a', '#3a120e'))
B(3.0, .07, 1.2, mahog, 6.9, .9, -8.0); B(.5, .86, 1.1, mahog, 5.6, .43, -8.0); B(.5, .86, 1.1, mahog, 8.2, .43, -8.0); B(2.1, .7, .05, mahog, 6.9, .5, -7.45)
B(.9, .55, .04, black, 6.9, 1.32, -8.35); B(.06, .3, .06, black, 6.9, 1.05, -8.38)
const ceoScr = CP(600, 330, .86, .47); ceoScr.m.position.set(6.9, FY + 1.33, -8.32)
{ const g = officeChair(6.9, -9.0, Math.PI, leather); box(.52, .5, .08, leather, 0, 1.45, .28, g) }
sideChair(6.2, -6.5, 0); sideChair(7.6, -6.5, 0)
sofa(3.85, -6.9, -Math.PI / 2, 2.6)
B(2.8, .7, .5, mahog, 5.0, .35, -9.55); B(2.7, 1.32, .06, black, 5.0, 1.55, -9.58)
const ceoWall = CP(900, 420, 2.6, 1.21); ceoWall.m.position.set(5.0, FY + 1.55, -9.54)
for (let i = 0; i < 3; i++) C(.06, .09, .22 + i * .05, brass, 8.6 + i * .35, .81 + i * .025, -9.55, 12)
plant(9.9, -4.5, 1.1); plant(3.8, -9.3, .9)

// ----------------------------------------------------------------------- Prüfstand: Glasraum des Stabs (vorn Mitte, zwischen Archiv und Lounge)
glassWall(-4.3, 5, 3.4, 5, 3.2, [2.6, 4.2]); glassWall(-4.3, 5, -4.3, 10, 3.2); glassWall(3.4, 5, 3.4, 10, 3.2)
rug(-.45, 7.6, 7.2, 4.6, rugT('#1d2a3a', '#c9a14a', '#101a26'))
const STABX = [-3.3, -1.85, -.4, 1.05, 2.5], STAB_DESK = {}
for (const x of STABX) { STAB_DESK[x] = deskUnit(x, 7.53, Math.PI, 0xc9a14a); officeChair(x, 6.62, Math.PI) }
B(.06, 1.0, 3.9, black, -4.22, 1.95, 7.5)
const stabScr = CP(1400, 330, 3.8, .9); stabScr.m.position.set(-4.18, FY + 1.95, 7.5); stabScr.m.rotation.y = Math.PI / 2
B(.5, .9, .5, mahog, 3.0, .45, 9.5); C(.06, .09, .22, brass, 3.0, .99, 9.5, 12)

// ----------------------------------------------------------------------- Bar (hinten rechts)
for (const y of [1.5, 2.15, 2.8]) B(9, .05, .38, MS(0x2a170c), 16, y, Z0 + .34)
{ const BOT = [0x8a4a12, 0x2a5a2a, 0xd8e2e8, 0x6a1a1a, 0xc9a14a]; for (const y of [1.5, 2.15, 2.8]) for (let x = 11.8; x < 20.4; x += .32) { const c = BOT[Math.floor(rnd() * 5)]; C(.05, .05, .32, MS(c, { roughness: .15, metalness: .1, transparent: true, opacity: .85 }), x + rnd() * .1, y + .19, Z0 + .34, 8) } }
B(9, .04, .04, MS(0xffd59a, { emissive: 0xffb347, emissiveIntensity: 2 }), 16, 1.47, Z0 + .5)
const menu = CP(700, 420, 2.4, 1.44); menu.m.position.set(18.9, FY + 3.95, Z0 + .17)
B(8.6, .95, .55, MS(0x2a170c), 16, .475, -9.45); B(8.7, .05, .62, marble, 16, .97, -9.45)
B(1.0, .9, .55, MS(0x1a1a1a, { metalness: .6, roughness: .3 }), 12.4, 1.45, -9.5); B(.3, .1, .04, G(0x2ee6a6, 1.2), 12.4, 1.6, -9.21)
B(7.6, 1.08, .7, mahog, 15.8, .54, -6.6); B(7.8, .06, .86, marble, 15.8, 1.1, -6.6); B(7.6, .04, .04, brass, 15.8, .25, -6.12)
for (let k = 0; k < 4; k++) C(.05, .04, .13, MS([0xf4f6f8, 0xc9a14a, 0x7a1d1d, 0xf4f6f8][k]), 12.6 + k * .4, 1.2, -6.5, 10)
const STOOLX = [15.1, 16.2, 17.3, 18.4, 19.5]; for (const x of STOOLX) stool(x, -5.8)
for (const x of [13.2, 15.8, 18.4]) pendant(x, -6.6, 3.2)
lampLight(15.8, 2.9, -6.6, 6, 10)

// ----------------------------------------------------------------------- Lounge (vorn rechts): Ledersofas, TV, Tischtennis, Liegesessel
rug(7.6, 4.8, 7.6, 7, rugT('#5a1a16', '#c9a14a', '#2a0e0a'))
B(.55, .6, 3.4, mahog, 3.75, .3, 4.8); B(.08, 1.66, 2.94, black, 3.95, 1.75, 4.8)
const tv2 = CP(640, 360, 2.8, 1.575); tv2.m.rotation.y = Math.PI / 2; tv2.m.position.set(4.0, FY + 1.75, 4.8)
sofa(9.4, 4.8, Math.PI / 2, 3.4); sofa(6.6, 1.9, Math.PI, 2.6); sofa(6.6, 7.7, 0, 2.6)
B(1.6, .05, 1.0, MS(0x2a170c), 6.8, .45, 4.8); B(1.5, .4, .9, MS(0x1a0f08), 6.8, .2, 4.8)
armchair(12.6, 7.8, -Math.PI / 2); armchair(14.6, 7.8, Math.PI / 2); C(.32, .32, .04, marble, 13.6, .55, 7.8, 20); C(.04, .04, .53, brass, 13.6, .27, 7.8, 8)
floorLamp(10.6, 8.6); floorLamp(4.2, 8.9); floorLamp(20.2, 9.4)
B(2.74, .06, 1.52, MS(0x1f4f3a), 15.6, .78, 2.2); B(.03, .16, 1.62, MS(0xffffff), 15.6, .9, 2.2); B(2.74, .01, .02, MS(0xffffff), 15.6, .815, 2.2)
for (const [a, b] of [[-1.2, -.6], [1.2, -.6], [-1.2, .6], [1.2, .6]]) B(.06, .76, .06, black, 15.6 + a, .38, 2.2 + b)
const ppBall = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), G(0xffffff, 1.4)); ppBall.visible = false; g2.add(ppBall)
for (const z of [5.0, 6.8, 8.6]) recliner(19.6, z, Math.PI / 2)
plant(20.3, -3.2, 1.3); plant(11.6, 9.3, 1.1); plant(1.9, 9.3, 1.2); plant(1.9, -9.2, 1.1); plant(-23.7, -9.3, 1.2); plant(2.2, -3.4, .9)

// Aufzug + Treppe (außen rechts, verbindet beide Etagen)
const lift = new THREE.Group(); scene.add(lift)
{ const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, FY + 6.2, 2.6), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: .13, roughness: .05 })); m.position.set(23.2, (FY + 6.2) / 2, -7.6); lift.add(m)
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, FY + 6.2, 2.6)), new THREE.LineBasicMaterial({ color: 0x1a1a1a })); e.position.copy(m.position); lift.add(e) }
const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 2.2), new THREE.MeshStandardMaterial({ color: 0xc9a14a, transparent: true, opacity: .4, emissive: 0xc9a14a, emissiveIntensity: .2 })); cabin.position.set(23.2, FY + 1.3, -7.6); lift.add(cabin)
for (let k = 0; k < 14; k++) box(2, .26, 1.05, MS(0x3a2a1e), 23.2, .35 + k * (FY / 14), 7.6 - k * 1.05, lift)
box(2.6, .12, 2.4, MS(0x3a2a1e), 23.2, FY - .05, -5.6, lift)
for (let k = 0; k < 14; k += 1) box(.06, 1, .06, black, 24.2, .35 + k * (FY / 14) + .5, 7.6 - k * 1.05, lift)
lift.visible = false

// ======================================================================== Wegenetz (damit niemand durch Tische läuft)
const N = {
  b1: [-21.4, -8.6], b2: [-14.4, -8.6], b3: [-7.0, -8.6], b4: [1.4, -8.6],
  m1: [-21.4, -2.1], m2: [-14.4, -2.1], m3: [-7.0, -2.1], m4: [1.4, -2.1],
  f1: [-21.4, 4.0], f2: [-14.4, 4.0], f3: [-7.0, 4.0], f4: [1.4, 4.0],
  e1: [4.6, -2.1], ceo: [6.6, -5.0], e2: [11.6, -2.1], e3: [15.6, -2.1], e4: [20.2, -2.1],
  barA: [13.0, -4.6], barB: [17.5, -4.6], lift: [20.4, -7.6],
  s2: [11.4, 1.0], s1: [11.4, 4.8], l8: [8.4, 1.0], pp: [15.6, .2], r0: [18.6, .6], rec: [18.4, 6.8], conf: [-8.7, 6.0], sd: [-.9, 4.0]
}
const E = [['b1', 'b2'], ['b2', 'b3'], ['b3', 'b4'], ['m1', 'm2'], ['m2', 'm3'], ['m3', 'm4'], ['f1', 'f2'], ['f2', 'f3'], ['f3', 'sd'], ['sd', 'f4'],
  ['b1', 'm1'], ['m1', 'f1'], ['b2', 'm2'], ['m2', 'f2'], ['b3', 'm3'], ['m3', 'f3'], ['b4', 'm4'], ['m4', 'f4'],
  ['m4', 'e1'], ['e1', 'ceo'], ['e1', 'e2'], ['e2', 'e3'], ['e3', 'e4'], ['e2', 'barA'], ['e3', 'barB'], ['barA', 'barB'], ['e4', 'lift'],
  ['e2', 's2'], ['s2', 's1'], ['s2', 'l8'], ['e3', 'pp'], ['e4', 'r0'], ['pp', 'r0'], ['r0', 'rec'], ['f3', 'conf']]
const ADJ = {}; for (const [a, b] of E) { (ADJ[a] = ADJ[a] || []).push(b); (ADJ[b] = ADJ[b] || []).push(a) }
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
function nearestNode(x, z) { let best = null, bd = 1e9; for (const [k, p] of Object.entries(N)) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = k } } return best }
function graphPath(a, b) { const D = {}, P = {}, Qs = new Set(Object.keys(N)); for (const k of Qs) D[k] = 1e9; D[a] = 0
  while (Qs.size) { let u = null; for (const k of Qs) if (u === null || D[k] < D[u]) u = k; Qs.delete(u); if (u === b) break; for (const v of ADJ[u] || []) { const nd = D[u] + dist(N[u], N[v]); if (nd < D[v]) { D[v] = nd; P[v] = u } } }
  const out = []; let u = b; while (u) { out.unshift(N[u]); if (u === a) break; u = P[u] } return out }

// ======================================================================== Plätze
const sp = (x, z, ry, pose, extra = {}) => ({ x, z, ry, pose, ...extra })
const SPOTS = { desk: {}, kitchen: [], bar: [], sofa: [], lounge: [], pp: [], lib: [], cafe: [], conf: [] }
const DESKS = {}
SPOTS.kitchen = [12.0, 12.8, 13.6, 14.3].map(x => sp(x, -5.35, Math.PI, 'stand', { node: 'barA' }))
SPOTS.bar = STOOLX.map(x => sp(x, -5.8, Math.PI, 'stool', { seat: .72, node: 'barB' }))
SPOTS.sofa = [
  ...[3.8, 4.8, 5.8].map(z => sp(9.25, z, -Math.PI / 2, 'sit', { seat: .42, app: [[8.4, 1.0], [8.4, z]] })),
  ...[6.0, 7.2].map(x => sp(x, 2.05, 0, 'sit', { seat: .42, app: [[8.4, 1.0], [8.4, 3.0], [x, 3.0]] })),
  ...[6.0, 7.2].map(x => sp(x, 7.55, Math.PI, 'sit', { seat: .42, app: [[8.4, 1.0], [8.4, 6.7], [x, 6.7]] })),
  sp(12.75, 7.8, Math.PI / 2, 'sit', { seat: .42, app: [[13.6, 6.4]], node: 's1' }), sp(14.45, 7.8, -Math.PI / 2, 'sit', { seat: .42, app: [[13.6, 6.4]], node: 's1' })]
SPOTS.lounge = [5.0, 6.8, 8.6].map(z => sp(19.45, z, -Math.PI / 2, 'recline', { app: [[18.4, z]], node: 'rec' }))
SPOTS.pp = [sp(13.7, 2.2, Math.PI / 2, 'pp', { app: [[13.7, .4]], node: 'pp' }), sp(17.5, 2.2, -Math.PI / 2, 'pp', { app: [[17.5, .4]], node: 'pp' })]
SPOTS.lib = [-4.5, -3.3, -2.1].flatMap(x => [sp(x, 2.45, Math.PI, 'sit', { seat: .44, app: [[x, 4.0]] }), sp(x, .95, 0, 'sit', { seat: .44, app: [[-.95, 4.0], [-.95, .3], [x, .3]] })])
SPOTS.cafe = CAFE.flatMap(([x, z]) => z < 7 ? [sp(x - .9, z, Math.PI / 2, 'sit', { seat: .44, app: [[x - .9, 4.0]] }), sp(x + .9, z, -Math.PI / 2, 'sit', { seat: .44, app: [[x + .9, 4.0]] }), sp(x, z - .88, 0, 'sit', { seat: .44, app: [[x, 4.0]] })]
  : [sp(x - .9, z, Math.PI / 2, 'sit', { seat: .44, app: [[x, 4.0], [x, 7.55], [x - .9, 7.55]] }), sp(x + .9, z, -Math.PI / 2, 'sit', { seat: .44, app: [[x, 4.0], [x, 7.55], [x + .9, 7.55]] })])
SPOTS.conf = [...[-10.2, -8.8, -7.4].map(x => sp(x, 6.45, 0, 'sit', { seat: .5, node: 'conf' })), sp(-11.3, 7.6, Math.PI / 2, 'sit', { seat: .5, app: [[-11.3, 6.0]], node: 'conf' }), sp(-6.3, 7.6, -Math.PI / 2, 'sit', { seat: .5, app: [[-6.3, 6.0]], node: 'conf' }),
  ...[-10.2, -8.8, -7.4].map(x => sp(x, 8.75, Math.PI, 'sit', { seat: .5, app: [[-11.9, 6.0], [-11.9, 9.4], [x, 9.4]], node: 'conf' }))]
const MEET = []   // Montag 9:30: alle stehen vor der Bühne
for (let r = 0; r < 3; r++) for (let k = 0; k < 11; k++) MEET.push(sp(-21.0 + k * .78 + (r % 2) * .35, -3.2 + r * 1.1, -Math.PI / 2, 'stand'))
const CEO_DESK = sp(6.9, -9.0, 0, 'sit', { seat: .5, app: [[8.9, -5.4], [8.9, -9.0]], node: 'ceo' })
const STAB_SEAT = STABX.map(x => sp(x, 6.62, Math.PI, 'sit', { seat: .5, app: [[-.9, 5.8], [x, 5.8]], node: 'sd' }))
// Freitag 16:00–17:00: der Stab sitzt beim CEO und bespricht die Einreichungen
const STAB_CEO = [sp(6.2, -6.5, Math.PI, 'sit', { seat: .44, node: 'ceo' }), sp(7.6, -6.5, Math.PI, 'sit', { seat: .44, node: 'ceo' }),
  sp(5.1, -6.2, Math.PI * .75, 'stand', { node: 'ceo' }), sp(8.7, -6.2, -Math.PI * .75, 'stand', { node: 'ceo' }), sp(6.9, -5.4, Math.PI, 'stand', { node: 'ceo' })]
const CEO_STAGE = sp(-23.15, -2.1, Math.PI / 2, 'stand', { y: .37, app: [[-21.4, -2.1]], node: 'm1' })
const LIFT_SPOT = sp(21.6, -7.6, -Math.PI / 2, 'stand', { node: 'lift' })
const ALLSEAT = () => [...SPOTS.cafe, ...SPOTS.conf, ...SPOTS.sofa, ...SPOTS.bar, ...SPOTS.kitchen]

// ======================================================================== Menschen (Anzug, Hemd, Krawatte – Etage-2-Personal)
const GC = {}, MC = {}
const geo = (k, f) => GC[k] || (GC[k] = f())
const matC = (c, r = .6, o = {}) => MC[c + '|' + r] || (MC[c + '|' + r] = MS(c, { roughness: r, ...o }))
const mesh = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; return x }
const lathe = (k, pts, m) => mesh(geo('L' + k, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 18)), m)
const caps = (r, l, m) => mesh(geo(`c${r}_${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 10)), m)
const sph = (r, m, a = 12, b = 9, cast = false) => mesh(geo(`s${r}_${a}`, () => new THREE.SphereGeometry(r, a, b)), m, cast)
const bxm = (w, h, d, m, cast = false) => mesh(geo(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), m, cast)
const SKIN = [0xe8b896, 0xd29a72, 0xa96f4a, 0x6e4a33, 0xf3cfb3, 0xc48a62]
const HAIR = [0x1a1410, 0x3a2616, 0x6b4226, 0xc8a26a, 0x8a8a8a, 0x2a1a10]
const SUITS = [0x1f2937, 0x2b3a55, 0x3a3f4b, 0x26324a, 0x4a3b2e, 0x1c1c1c, 0x333a44, 0x2f2a26]
const FSUITS = [0x1f2937, 0x7a2a2a, 0xe6ddcc, 0x26324a, 0x3a3f4b, 0x5a4a6a]
const TIES = [0x8b1d1d, 0x1d3a8a, 0x5b2a86, 0x1f5f4a, 0x8a5a1a, 0x7a1d4a]
const FEM = new Set(['Lena', 'Aylin', 'Sofia', 'Mia', 'Clara', 'Hannah', 'Julia', 'Emily', 'Lea', 'Sara', 'Nina', 'Laura', 'Chiara', 'Sophie', 'Anna', 'Marie', 'Lisa', 'Eva', 'Katrin', 'Isabel', 'Mara'])
const T_M = [[0, 0], [.155, 0], [.15, .2], [.18, .38], [.2, .47], [.17, .54], [.07, .58], [0, .58]]
const T_F = [[0, 0], [.15, 0], [.135, .18], [.16, .34], [.17, .44], [.15, .52], [.06, .56], [0, .56]]
function outfit(p, i) {
  const h = k => hash(p.id + k), fem = FEM.has(first(p.name))
  if (fem) return { fem, skirt: h('s') < .55, skin: Math.floor(h('k') * 6), hair: Math.floor(h('h') * 6), jacket: FSUITS[Math.floor(h('j') * 6)], shirt: [0xe2e2e0, 0xe6dccb, 0x1b1b1b][Math.floor(h('t') * 3)], glasses: h('g') < .2, team: TEAMC[p.team] }
  const nj = h('n') < .3
  return { fem, skin: Math.floor(h('k') * 6), hair: Math.floor(h('h') * 6), jacket: SUITS[Math.floor(h('j') * 8)], shirt: [0xe2e2e0, 0xc9d8e8, 0xe6dccb][Math.floor(h('t') * 3)], tie: TIES[Math.floor(h('c') * 6)], noJacket: nj, suspenders: nj, glasses: h('g') < .2, slick: h('l') < .45, bald: h('b') < .05, team: TEAMC[p.team] }
}
function makeHuman(o) {
  const g = new THREE.Group(); g2.add(g); g.scale.setScalar(HS)
  const skin = matC(SKIN[o.skin ?? 0], .55), jk = matC(o.jacket ?? 0x1f2937, .7), shirt = matC(o.shirt ?? 0xf4f6f8, .8), pants = matC(o.pants ?? o.jacket ?? 0x1f2937, .75), hair = matC(HAIR[o.hair ?? 0], .7), shoe = matC(0x0e0e0e, .3)
  const fem = !!o.fem, top = o.noJacket ? shirt : jk
  const hip = new THREE.Group(); hip.position.y = .95; g.add(hip)
  const pel = lathe('pel', [[0, -.08], [.13, -.07], [.145, .02], [.15, .1], [0, .1]], o.skirt ? jk : pants); pel.scale.z = .68; hip.add(pel)
  const legs = [], knees = []
  for (const sx of [-.09, .09]) {
    const L = new THREE.Group(); L.position.set(sx, -.02, 0); hip.add(L)
    const th = caps(.075, .36, o.skirt ? skin : pants); th.position.y = -.22; L.add(th)
    const K = new THREE.Group(); K.position.y = -.45; L.add(K)
    const sh = caps(.06, .36, o.skirt ? skin : pants); sh.position.y = -.21; K.add(sh)
    const f = caps(.05, .14, shoe); f.rotation.x = Math.PI / 2; f.position.set(0, -.43, .06); K.add(f)
    legs.push(L); knees.push(K)
  }
  let sk = null; if (o.skirt) { sk = lathe('sk', [[0, 0], [.17, 0], [.2, -.3], [0, -.3]], jk); sk.scale.z = .8; hip.add(sk) }
  const t = new THREE.Group(); t.position.y = .08; hip.add(t)
  if (!o.noJacket) { const hem = lathe('hem', [[0, -.12], [.158, -.12], [.152, .05], [0, .05]], jk); hem.scale.z = .7; t.add(hem) }
  const torso = lathe(fem ? 'tf' : 'tm', fem ? T_F : T_M, top); torso.scale.z = .68; t.add(torso)
  const v = mesh(geo('vneck', () => new THREE.ConeGeometry(.07, .24, 3)), shirt, false); v.rotation.x = Math.PI; v.position.set(0, .45, .115); v.scale.z = .3; t.add(v)
  if (o.tie) { const ti = bxm(.045, .3, .015, matC(o.tie, .4)); ti.position.set(0, .36, .122); t.add(ti) }
  if (!o.noJacket) for (const sx of [-1, 1]) { const lap = bxm(.05, .22, .02, jk); lap.position.set(sx * .06, .42, .118); lap.rotation.z = sx * .35; t.add(lap) }
  if (o.suspenders) for (const sx of [-1, 1]) { const s = bxm(.022, .5, .012, matC(0x3a1a1a, .5)); s.position.set(sx * .075, .3, .118); t.add(s); const b = bxm(.022, .5, .012, matC(0x3a1a1a, .5)); b.position.set(sx * .07, .3, -.118); t.add(b) }
  if (o.pocket) { const ps = bxm(.05, .03, .02, matC(o.pocket, .5)); ps.position.set(.1, .44, .12); t.add(ps) }
  if (o.team) { const b = bxm(.05, .03, .02, new THREE.MeshStandardMaterial({ color: o.team, emissive: o.team, emissiveIntensity: .8 })); b.position.set(-.1, .43, .122); t.add(b) }
  const neck = mesh(geo('neck', () => new THREE.CylinderGeometry(.045, .05, .09, 10)), skin, false); neck.position.y = .6; t.add(neck)
  const arms = [], elbows = []
  for (const sx of [-1, 1]) {
    const A = new THREE.Group(); A.position.set(sx * .19, .5, 0); t.add(A)
    const up = caps(.055, .24, top); up.position.y = -.15; A.add(up)
    const El = new THREE.Group(); El.position.y = -.3; A.add(El)
    const lo = caps(.047, .22, o.noJacket ? skin : top); lo.position.y = -.13; El.add(lo)
    if (!o.noJacket) { const cuff = mesh(geo('cuff', () => new THREE.CylinderGeometry(.05, .05, .03, 10)), shirt, false); cuff.position.y = -.26; El.add(cuff) }
    const hd = sph(.05, skin, 10, 8); hd.scale.set(.8, 1.1, .6); hd.position.y = -.31; El.add(hd)
    arms.push(A); elbows.push(El)
  }
  const head = new THREE.Group(); head.position.y = .76; t.add(head)
  const hm = sph(.105, skin, 22, 16, true); hm.scale.set(.86, 1.1, .95); head.add(hm)
  const jaw = sph(.075, skin, 14, 10); jaw.scale.set(.95, .7, .85); jaw.position.y = -.05; head.add(jaw)
  const nose = mesh(geo('nose', () => new THREE.ConeGeometry(.012, .035, 8)), skin, false); nose.rotation.x = Math.PI / 2 - .4; nose.position.set(0, -.008, .096); head.add(nose)
  for (const sx of [-1, 1]) {
    const e = sph(.016, matC(0xffffff, .2), 8, 6); e.position.set(sx * .036, .022, .085); head.add(e)
    const ir = sph(.009, matC(0x2b1d12, .1), 6, 5); ir.position.set(sx * .036, .022, .099); head.add(ir)
    const br = bxm(.038, .008, .01, hair); br.position.set(sx * .037, .05, .094); br.rotation.z = -sx * .12; head.add(br)
    const ear = sph(.022, skin, 8, 6); ear.scale.set(.5, 1, .8); ear.position.set(sx * .092, 0, 0); head.add(ear)
  }
  const mo = bxm(.04, .007, .01, matC(0x9a5a4a, .6)); mo.position.set(0, -.05, .093); head.add(mo)
  if (o.glasses) { for (const sx of [-1, 1]) { const gl = mesh(geo('gl', () => new THREE.TorusGeometry(.022, .004, 6, 16)), black, false); gl.position.set(sx * .037, .022, .104); head.add(gl) } const br = bxm(.03, .004, .004, black); br.position.set(0, .024, .106); head.add(br) }
  if (!o.bald) {
    const cap = mesh(geo('cap' + (fem ? 'f' : 'm'), () => new THREE.SphereGeometry(.113, 22, 14, 0, Math.PI * 2, 0, Math.PI * (fem ? .55 : .47))), hair); cap.scale.set(.9, 1.08, 1); cap.rotation.x = -.25; cap.position.set(0, .012, -.006); head.add(cap)
    if (fem) { const back = lathe('hb', [[0, .05], [.1, .04], [.105, -.08], [.095, -.2], [0, -.22]], hair); back.scale.set(.95, 1, .8); back.position.set(0, 0, -.03); head.add(back) }
    else if (o.slick) { const s = mesh(geo('slick', () => new THREE.SphereGeometry(.115, 18, 12, 0, Math.PI * 2, 0, Math.PI * .42)), hair); s.scale.set(.92, 1.05, 1.05); s.rotation.x = -.45; s.position.y = .02; head.add(s) }
  }
  return { g, hip, t, head, legs, knees, arms, elbows, sk, pick: [torso, hm] }
}
const AR = { idle: [.05, .08, -.1], type: [-.55, .12, -.95], lap: [-.35, .12, -.9], hang: [.08, .05, -.05], talkL: [-.35, .15, -.9] }
function pose(o, kind, t, dt) {
  const P = o.m, s = Math.sin(t * 7 + o.ph), seat = (o.spot && o.spot.seat) || .46
  let hipY = .95, L = [0, 0], K = [0, 0], A = [AR.idle, AR.idle], tx = 0, hx = 0, hy = 0, skr = 0
  if (kind === 'walk') { L = [s * .5, -s * .5]; K = [Math.max(0, -s) * .6, Math.max(0, s) * .6]; A = [[-s * .35, .08, -.25], [s * .35, .08, -.25]]; hipY = .95 + Math.abs(s) * .015 }
  else if (kind === 'work' || kind === 'sit' || kind === 'sitTalk') {
    hipY = seat; L = [-1.45, -1.45]; K = [1.45, 1.45]; skr = -1.25
    if (kind === 'work') { A = [[-.55, .12, -.95 + Math.sin(t * 14 + o.ph) * .06], [-.55, .12, -.95 + Math.sin(t * 13 + o.ph) * .06]]; tx = .14; hy = Math.sin(t * .4 + o.ph) * .15 }
    else if (kind === 'sitTalk') { A = [AR.lap, [-.6 + Math.sin(t * 3.1 + o.ph) * .3, .2, -1.3 + Math.sin(t * 2.3 + o.ph) * .3]]; hy = Math.sin(t * .9 + o.ph) * .3 }
    else A = [AR.lap, AR.lap]
  }
  else if (kind === 'stool') { hipY = .72; L = [-1.1, -1.2]; K = [1.35, 1.25]; skr = -1; A = [[-.5, .15, -1.2], [-.6 + Math.sin(t * 3.1 + o.ph) * .3, .2, -1.4]]; hy = Math.sin(t * .8 + o.ph) * .3 }
  else if (kind === 'recline') { hipY = .42; L = [-1.2, -1.2]; K = [.35, .35]; tx = -.65; skr = -1.1; A = [[-.1, .25, -.3], [-.1, .25, -.3]] }
  else if (kind === 'talk') { A = [AR.talkL, [-.5 + Math.sin(t * 3.1 + o.ph) * .3, .2, -1.2 + Math.sin(t * 2.3 + o.ph) * .3]]; hy = Math.sin(t * .9 + o.ph) * .25 }
  else if (kind === 'speech') { A = [[-.4 + Math.sin(t * 2.1) * .2, .2, -1.0], [-1.45 + Math.sin(t * 3.3) * .3, .15, -.15]]; hy = Math.sin(t * .7) * .45; tx = .05 }
  else if (kind === 'listen') { A = [[.05, .1, -.6], [.05, .1, -.6]] }
  else if (kind === 'cheer') { A = [[-2.9 + Math.sin(t * 9) * .15, .35, -.3], [-2.9 + Math.cos(t * 9) * .15, .35, -.3]]; hipY = .95 + Math.abs(Math.sin(t * 6)) * .06 }
  else if (kind === 'pp') { hipY = .9; L = [-.25, .2]; K = [.35, .3]; tx = .15; A = [[-.3, .1, -.6], [-.9 + Math.sin(t * 5 + o.ph) * .6, .4, -.9]] }
  else if (kind === 'sad') { tx = .2; hx = .35; A = [AR.hang, AR.hang]; if (o.spot && o.spot.pose === 'sit') { hipY = seat; L = [-1.45, -1.45]; K = [1.45, 1.45]; skr = -1.25 } }
  const k = Math.min(1, dt * 9), lp = (obj, key, v) => { obj[key] += (v - obj[key]) * k }
  lp(P.hip.position, 'y', hipY)
  for (let i = 0; i < 2; i++) { lp(P.legs[i].rotation, 'x', L[i]); lp(P.knees[i].rotation, 'x', K[i]); lp(P.arms[i].rotation, 'x', A[i][0]); lp(P.arms[i].rotation, 'z', (i ? 1 : -1) * A[i][1]); lp(P.elbows[i].rotation, 'x', A[i][2]) }
  lp(P.t.rotation, 'x', tx); lp(P.head.rotation, 'x', hx); lp(P.head.rotation, 'y', hy)
  if (P.sk) lp(P.sk.rotation, 'x', skr)
}

// ======================================================================== Etiketten + Sprechblasen
const LBL = document.createElement('div'); LBL.id = 'labels2'; LBL.style.cssText = 'position:absolute;inset:0;pointer-events:none;display:none'; $('stage').appendChild(LBL)
const ppl = new Map()   // id -> o
const fl1 = document.createElement('div'); fl1.className = 'tchip'; fl1.style.cssText = '--c:' + ACC + ';display:none'; fl1.textContent = 'ETAGE 1 · BOT-FARM'; fl1._p = new THREE.Vector3(-21, 1.2, 10.6); fl1._abs = true
const pickables2 = []
LBL.appendChild(fl1)
function mkLabel(cls) { const d = document.createElement('div'); d.className = cls; LBL.appendChild(d); return d }

// ======================================================================== UI (Etagen, Panels, Kopf, Fuß)
const css = document.createElement('style'); css.textContent = `
html.f2 #list,html.f2 #detail,html.f2 #labels,html.f2 #views,html.f2 header>.kpi,html.f2 #acct,html.f2 #rstyle,html.f2 footer>*:not(.f2ui),html.f2 .hint{display:none!important}
html:not(.f2) #flist,html:not(.f2) #fdetail,html:not(.f2) .f2ui{display:none!important}
.floors{position:absolute;top:12px;left:12px;display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:rgba(13,20,34,.92);z-index:3}
.floors button{background:none;border:0;color:var(--mute);font:inherit;font-size:12.5px;padding:0 13px;min-height:34px;cursor:pointer;white-space:nowrap}
.floors button.on{background:${ACC};color:#05070d;font-weight:600}
html.f2 .views2{display:flex}.views2{position:absolute;top:12px;right:12px;display:none;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:64%}
.views2 button{min-height:32px;padding:0 11px;border-radius:8px;border:1px solid var(--line);background:rgba(13,20,34,.9);color:var(--ink);font:inherit;font-size:12px;cursor:pointer}.views2 button.on{border-color:${ACC};color:${ACC}}
.pn{position:absolute;transform:translate(-50%,-100%);background:rgba(12,10,8,.8);border:1px solid rgba(255,255,255,.12);border-radius:7px;padding:2px 7px;font-size:10.5px;white-space:nowrap;line-height:1.25;display:flex;align-items:center;gap:5px;pointer-events:auto;cursor:pointer}
.pn i{width:7px;height:7px;border-radius:50%;display:inline-block}.pn.sel{border-color:${ACC};color:#fff}.pn.ceo{border-color:#c9a14a;color:#f3dca0}.pn.stab{border-color:#8a7a4a}
.pb{position:absolute;transform:translate(-50%,-100%);background:#f6f1e7;color:#1a1410;border-radius:10px;padding:5px 10px;font-size:11.5px;font-weight:600;max-width:280px;white-space:normal;line-height:1.3;opacity:0;transition:opacity .25s;box-shadow:0 6px 18px rgba(0,0,0,.4)}
.pb.on{opacity:1}${NOBUB ? '.pb{display:none!important}' : ''}.pb.gold{background:#e8c878}.pb.mint{background:#bff5e2}
.pb:after{content:'';position:absolute;left:50%;bottom:-5px;margin-left:-5px;border:5px solid transparent;border-bottom:0;border-top-color:inherit}
.tchip{position:absolute;transform:translate(-50%,-50%);padding:3px 10px;border-radius:999px;border:1.5px solid var(--c);background:rgba(12,10,8,.82);font-size:11px;font-weight:700;letter-spacing:.04em;white-space:nowrap}
.prow{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border-radius:8px;border:0;background:none;color:var(--ink);font:inherit;cursor:pointer;text-align:left}
.prow:hover,.prow.sel{background:var(--panel2)}.prow .av{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;color:#05070d;flex:none}
.prow .tx{flex:1;min-width:0}.prow .tx div{font-size:13px;line-height:1.2}.prow .tx small{color:var(--mute);font-size:11px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prow b{font-size:12px;white-space:nowrap}
.bar{height:6px;border-radius:4px;background:#1d2940;overflow:hidden}.bar i{display:block;height:100%;border-radius:4px}
.feed{display:flex;flex-direction:column;gap:8px}.feed div{font-size:12.5px;line-height:1.4;border-left:2px solid var(--line);padding-left:8px}.feed div small{color:var(--mute);display:block;font-size:11px}
.tag{display:inline-block;font-size:11px;padding:2px 7px;border-radius:999px;border:1px solid var(--line);color:var(--mute);margin:0 4px 4px 0}
.kpi2{display:flex;gap:18px;align-items:center}
.f2btn{min-height:34px;padding:0 12px;border-radius:8px;border:1px solid ${ACC};background:none;color:${ACC};font:inherit;font-size:12.5px;cursor:pointer;margin-top:6px}
.f2ui.note{color:var(--mute);font-size:11.5px}
`; document.head.appendChild(css)
const stageEl = $('stage')
const fl = document.createElement('div'); fl.className = 'floors'; fl.innerHTML = '<button data-f="1">Etage 1 · Bot-Farm</button><button data-f="2">Etage 2 · Trading-Firma</button><button data-f="3">Gebäude</button>'; stageEl.appendChild(fl)
const v2 = document.createElement('div'); v2.className = 'views2'; stageEl.appendChild(v2)
const VIEWS2 = [['Übersicht', [-2, FY, 0], 1], ...TEAMS.map(k => ['Team ' + TEAMN[k].split(' ')[0], [BENCH[k][0], FY, BENCH[k][1]], 2.6]), ['Bühne', [-21.5, FY, -2.1], 2.4], ['CEO-Büro', [6.9, FY, -6.8], 2.4], ['Bar', [16, FY, -6.6], 2.4], ['Lounge', [11, FY, 4.5], 1.9], ['Archiv', [-3.3, FY, 1.6], 2.6], ['Kantine', [-18.7, FY, 7.2], 2.2], ['Prüfstand', [-.45, FY, 7.4], 2.6]]
v2.innerHTML = VIEWS2.map((v, i) => `<button data-v="${i}" class="${i ? '' : 'on'}">${v[0]}</button>`).join('')
v2.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = VIEWS2[+b.dataset.v]; for (const x of v2.children) x.classList.toggle('on', x === b); Q.goal(new THREE.Vector3(...v[1]), v[2]) })
const list = $('list'), detail = $('detail')
const flist = document.createElement('aside'); flist.id = 'flist'; list.after(flist)
const fdetail = document.createElement('section'); fdetail.className = 'detail'; fdetail.id = 'fdetail'; detail.after(fdetail)
const hdr = document.querySelector('header')
const kp = document.createElement('div'); kp.className = 'kpi2 f2ui'
kp.innerHTML = `<div class="kpi big"><span>Firmenkapital (Papier)</span><b id="fk1">–</b></div><div class="kpi"><span>Seit Gründung</span><b id="fk2">–</b></div><div class="kpi"><span>Strategien im Handel</span><b id="fk3">–</b></div><div class="kpi"><span>Getestete Ideen</span><b id="fk4">–</b></div><div class="kpi"><span>Im Büro</span><b id="fk5">–</b></div>`
hdr.querySelector('.grow').before(kp)
const ft = document.querySelector('footer')
const fc = document.createElement('div'); fc.className = 'ctrl f2ui'
fc.innerHTML = `<button id="fplay">❚❚ Pause</button><select id="fspeed" aria-label="Tempo"><option value="1">1 Min. / Sek.</option><option value="5" selected>5 Min. / Sek.</option><option value="60">1 Std. / Sek.</option><option value="1440">1 Tag / Sek.</option></select>`
const ftl = document.createElement('input'); ftl.type = 'range'; ftl.id = 'ftl'; ftl.min = 0; ftl.max = 1000; ftl.className = 'f2ui'; ftl.style.cssText = 'flex:1;min-width:160px;accent-color:' + ACC
const fdate = document.createElement('span'); fdate.className = 'f2ui'; fdate.style.cssText = 'min-width:170px;font-weight:600'
const fnote = document.createElement('span'); fnote.className = 'f2ui note'
ft.append(fc, ftl, fdate, fnote)
$('fplay').onclick = () => { playing2 = !playing2; $('fplay').textContent = playing2 ? '❚❚ Pause' : '▶ Abspielen' }
ftl.addEventListener('input', () => { T2 = TL0 + (TL1 - TL0) * ftl.value / 1000; playing2 = false; $('fplay').textContent = '▶ Abspielen'; for (const o of ppl.values()) { o.teleport = true; o.lastT = T2 } })

function setFloor(f) {
  const ty = f === 1 ? 0 : f === 2 ? FY : 7.5; Q.cam.position.y += ty - Q.controls.target.y; Q.controls.target.y = ty
  floor = f; window.QBX_floor = f
  document.documentElement.classList.toggle('f2', f !== 1)
  for (const b of fl.children) b.classList.toggle('on', +b.dataset.f === f)
  g2.visible = f !== 1; lift.visible = f !== 1; LBL.style.display = f === 1 ? 'none' : ''; OYT = f === 3 ? 8 : 0
  if (farmSun) { farmSun.castShadow = f !== 2; farmSun.intensity = f === 2 ? .25 : 1 }
  if (Q.bloom) { Q.bloom.strength = f === 2 ? .22 : .6; Q.bloom.threshold = f === 2 ? 1.1 : .96 }
  for (const c of scene.children) if (c !== g2 && c !== lift && !c.isLight && !c.isCamera && !c.userData.keep) { if (c.userData.v0 === undefined) c.userData.v0 = c.visible; c.visible = f === 2 ? false : c.userData.v0 }
  if (f === 1) Q.goal(new THREE.Vector3(-1.8, 0, 0), 1)
  else if (f === 2) Q.goal(new THREE.Vector3(-2, FY, 0), 1.15)
  else Q.goal(new THREE.Vector3(-1, 7.5, 0), .62)
  fl1.style.display = f === 3 ? '' : 'none'
  if (f !== 1 && F) renderF(true)
  try { parent.QF_floor && parent.QF_floor(f) } catch (e) { }
}
fl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setFloor(+b.dataset.f) })

// ======================================================================== Daten laden + Welt aufbauen
let TL0 = 0, TL1 = 0, EVD = {}, EVS = [], HIST = [], PEOPLE = [], CEO = null, STAB = []
const FAMN = { ema_cross: 'EMA-Kreuzung', ema_pullback: 'Rücksetzer an die EMA', macd: 'MACD-Wende', donchian: 'Kanal-Ausbruch', momentum: 'Schwung-Ausbruch', squeeze: 'Ausbruch nach Enge', rsi_rev: 'RSI-Umkehr', bb_rev: 'Rückkehr ins Band', zscore: 'Übertreibung (Z-Wert)', echt_sbs: 'Side by Side (Bot)', echt_lsob: 'LSOB (Bot)', echt_ema: 'EMA 200 (Bot)', echt_day: 'Day Trade (Bot)' }
const BLK = (k) => { const [a, b] = k.split('=')
  return a === 'fam' ? FAMN[b] || b : a === 'tf' ? `Zeiteinheit ${b}` : a === 'side' ? { beide: 'Long + Short', long: 'nur Long', short: 'nur Short' }[b] : a === 'trend' ? (b === 'aus' ? 'ohne Trendfilter' : b === 'mit' ? 'mit dem Trend' : 'gegen den Trend') : a === 'regime' ? (b === 'aus' ? 'jede Marktphase' : b === 'trend' ? 'nur Trendphasen' : 'nur Seitwärtsphasen') : a === 'sl' ? `Stop ${String(b).replace('.', ',')} ATR` : a === 'tp' ? (+b ? `Ziel ${String(b).replace('.', ',')} R` : 'ohne festes Ziel') : a === 'hold' ? `max. ${b} Kerzen halten` : a === 'coins' ? (b === 'alle' ? 'alle Coins' : b === 'top5' ? 'nur 5 große Coins' : 'Coins ' + b.split(',').join(', ')) : a === 'v' ? 'Variante ' + b.split(':').slice(1).join(':').replace(/=/g, ' ').replace(/,/g, ', ') : k }
const pname = id => id === CID ? first(CEO.name) : first((PEOPLE.find(p => p.id === id) || STAB.find(p => p.id === id) || {}).name)
async function loadF() {
  try { const r = await fetch(FIRMA_URL, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); F = await r.json() } catch (e) { fl.querySelector('[data-f="2"]').title = 'Firmendaten fehlen'; return }
  PEOPLE = F.people; CEO = F.firma.ceo; CID = CEO.id || 'viktor'; HIST = F.hist
  EVS = F.events.slice().sort((a, b) => a.t - b.t)
  for (const e of EVS) { const d = dstart(e.t); (EVD[d] = EVD[d] || []).push(e) }
  TL0 = HIST[0][0]; TL1 = F.day + DAY
  T2 = F.live ? F.now : Math.max(TL0, dstart(F.day) + 8.5 * HR - HR)        // letzter Tag, 08:30
  const cnt = {}
  PEOPLE.forEach((p, i) => {
    const team = BENCH[p.team] ? p.team : TEAMS[i % 5], k = cnt[team] = (cnt[team] ?? -1) + 1
    const st = seatFor(team, k); DESKS[p.id] = deskUnit(st.desk[0], st.desk[1], st.desk[2], TEAMC[team])
    officeChair(st.seat.x, st.seat.z, st.seat.ry + Math.PI)
    SPOTS.desk[p.id] = st.seat
    const m = makeHuman(outfit(p, i))
    const o = { id: p.id, i, p, m, pos: new THREE.Vector3(LIFT_SPOT.x, 0, LIFT_SPOT.z), ry: 0, path: [], ph: i * 1.7, seg: null, spot: null, teleport: true, lastT: T2, visible: true }
    m.g.position.set(o.pos.x, FY, o.pos.z)
    o.lbl = mkLabel('pn'); o.lbl.onclick = () => selectP(o.id)
    o.bub = mkLabel('pb'); o.bubUntil = 0
    for (const x of m.pick) { x.userData.pid = p.id; pickables2.push(x) }
    ppl.set(p.id, o)
  })
  { const m = makeHuman({ jacket: 0x111318, tie: 0x9a7420, shirt: 0xe8e8e6, skin: 4, hair: 1, slick: true, pocket: 0xf4f6f8, team: 0xc9a14a })
    const o = { id: CID, i: PEOPLE.length, p: { name: CEO.name, id: CID, start: 8 }, m, pos: new THREE.Vector3(CEO_DESK.x, 0, CEO_DESK.z), ry: 0, path: [], ph: 3, teleport: true, lastT: T2, visible: true, ceo: true }
    o.lbl = mkLabel('pn ceo'); o.lbl.onclick = () => selectP(CID); o.bub = mkLabel('pb gold'); o.bubUntil = 0
    for (const x of m.pick) { x.userData.pid = CID; pickables2.push(x) }
    ppl.set(CID, o) }
  STAB = (F.firma.stab || []).slice(0, 5)
  STAB.forEach((s, k) => {
    const of = outfit({ id: s.id, name: s.name, team: 'trend' }, 40 + k); of.team = new THREE.Color(s.color).getHex()
    const m = makeHuman(of)
    const o = { id: s.id, i: 1000 + k, p: { name: s.name, id: s.id, start: 8.3 + k * .15 }, m, pos: new THREE.Vector3(LIFT_SPOT.x, 0, LIFT_SPOT.z), ry: 0, path: [], ph: 5 + k, teleport: true, lastT: T2, visible: true, stab: s, sk: k }
    o.lbl = mkLabel('pn stab'); o.lbl.onclick = () => selectP(s.id); o.bub = mkLabel('pb'); o.bubUntil = 0
    for (const x of m.pick) { x.userData.pid = s.id; pickables2.push(x) }
    ppl.set(s.id, o)
  })
  for (const k of TEAMS) { const d = mkLabel('tchip'); d.style.setProperty('--c', hex(TEAMC[k])); d.textContent = 'TEAM ' + TEAMN[k].toUpperCase(); d._p = new THREE.Vector3(BENCH[k][0], FY + .1, BENCH[k][1] + (BENCH[k][1] < 0 ? -2.55 : 2.45)) }
  for (const [nm, x, z] of [['CEO-BÜRO', 6.9, -3.4], ['BAR', 16, -4.4], ['LOUNGE', 7.6, 9.4], ['ARCHIV', -3.3, 3.75], ['BÜHNE', -23.2, .9], ['KONFERENZ', -8.8, 9.6], ['KANTINE', -18.7, 9.7], ...(STAB.length ? [['PRÜFSTAND · STAB', -.45, 4.75]] : [])]) { const d = mkLabel('tchip'); d.style.setProperty('--c', '#c9a14a'); d.style.fontSize = '10px'; d.textContent = nm; d._p = new THREE.Vector3(x, FY + .1, z) }
  fnote.textContent = F.live ? 'Live vom Server · Papiergeld · neue Arbeitstage jeweils um 00:05 Uhr' : `Zeitraffer ${fmtT(TL0).slice(0, 10)} – ${fmtT(TL1 - DAY).slice(0, 10)} · Papiergeld · jede Entscheidung nur mit Kursen bis zu diesem Tag`
  ACT.ceo = 'Gespräch mit ' + first(CEO.name)
  buildFList(); drawStatic(); renderF(true)
  if (QP.get('floor')) setFloor(+QP.get('floor'))
  if (QP.get('view')) { const v = VIEWS2[+QP.get('view')]; Q.controls.target.set(...v[1]); Q.cam.position.set(v[1][0] + 8.3, v[1][1] + 24, v[1][2] + 30); Q.cam.zoom = +QP.get('z') || v[2]; Q.cam.updateProjectionMatrix(); Q.goal(new THREE.Vector3(...v[1]), +QP.get('z') || v[2]) }
  if (QP.get('t')) { T2 = Math.max(TL0, dstart(F.day) - (+QP.get('d') || 0) * DAY + (+QP.get('t')) * HR - HR); for (const o of ppl.values()) o.teleport = true }
}

// ======================================================================== Tagesablauf
const evFor = (d, pid) => (EVD[d] || []).filter(e => e.w === pid || e.o === pid)
function histAt(t) { let lo = 0, hi = HIST.length - 1, r = HIST[0]; while (lo <= hi) { const m = (lo + hi) >> 1; if (HIST[m][0] <= t) { r = HIST[m]; lo = m + 1 } else hi = m - 1 } return r }
function freeSpot(lst, o, T) {
  const used = new Set([...ppl.values()].filter(x => x !== o && x.spot).map(x => x.spot)), k = Math.floor(hash(o.id + dstart(T)) * lst.length)
  for (let j = 0; j < lst.length; j++) { const s = lst[(k + j) % lst.length]; if (!used.has(s)) return s }
  const all = ALLSEAT(); for (let j = 0; j < all.length; j++) { const s = all[(k + j) % all.length]; if (!used.has(s)) return s } return lst[k]
}
function plan(o, T) {
  const d = dstart(T), h = bhour(T), wd = new Date(T + HR).getUTCDay(), evs = evFor(d, o.id)
  if (o.ceo) {
    if (wd === 0 || wd === 6) return { k: 'away', key: 'away' }
    if (h < 7.9 || h >= 19.2) return { k: 'away', key: 'away' }
    if (wd === 1 && h >= 9.4 && h < 10.1) return { k: 'meet', key: 'meet', spot: CEO_STAGE, act: 'speech' }
    for (const e of evs) if (e.k === 'ceo' && e.o && SPOTS.desk[e.o] && T >= e.t - 2 * MIN && T < e.t + 9 * MIN) { const ds = SPOTS.desk[e.o], dz = ds.app[0][1] - ds.z; e._sp = e._sp || sp(ds.x + .55, ds.z + Math.sign(dz) * 1.05, Math.atan2(-.55, -Math.sign(dz) * 1.05), 'stand', { app: ds.app }); return { k: 'visit', key: 'v' + e.t, spot: e._sp, act: 'talk' } }
      else if ((e.k === 'ceo' || e.k === 'meeting') && !e.o && T >= e.t - 2 * MIN && T < e.t + 10 * MIN) return { k: 'announce', key: 'a' + e.t, spot: CEO_STAGE, act: 'speech' }
    if (h >= 12.4 && h < 13) return { k: 'lunch', key: 'lunch', spot: SPOTS.bar[0], act: 'talk' }
    return { k: 'office', key: 'office', spot: CEO_DESK, act: 'work' }
  }
  if (o.stab) {
    if (wd === 0 || wd === 6) return { k: 'away', key: 'away' }
    const arrive = o.p.start + hash(o.id + d) * .5, leave = arrive + 9.4 + hash(d + o.id) * .6
    if (h < arrive || h >= leave) return { k: 'away', key: 'away' }
    if (wd === 1 && h >= 9.4 && h < 10.1) return { k: 'meet', key: 'meet', spot: MEET[(30 + o.sk) % MEET.length], act: 'listen' }
    for (const e of evs) if (e.k === 'stab' && e.w === o.id && e.o && SPOTS.desk[e.o] && T >= e.t - 2 * MIN && T < e.t + 8 * MIN) { const ds = SPOTS.desk[e.o], dz = ds.app[0][1] - ds.z; e._sp = e._sp || sp(ds.x - .55, ds.z + Math.sign(dz) * 1.05, Math.atan2(.55, -Math.sign(dz) * 1.05), 'stand', { app: ds.app }); return { k: 'pruef', key: 'p' + e.t, spot: e._sp, act: 'talk' } }
    if (wd === 5 && h >= 16 && h < 17) return { k: 'stabceo', key: 'stabceo', spot: STAB_CEO[o.sk], act: 'talk' }
    if (h >= 12.5 && h < 13.1) return { k: 'lunch', key: 'lunch', spot: freeSpot(o.sk % 2 ? SPOTS.cafe : SPOTS.bar.concat(SPOTS.kitchen), o, T), act: 'talk' }
    return { k: 'stab', key: 'stab', spot: STAB_SEAT[o.sk], act: 'work' }
  }
  const p = o.p, weekend = wd === 0 || wd === 6
  if (weekend && !evs.some(e => e.k === 'fund' || e.k === 'fehl')) return { k: 'away', key: 'away' }
  const arrive = p.start + hash(o.id + d) * .8 + (weekend ? 1.5 : 0), leave = arrive + (weekend ? 5 : 10) + hash(d + o.id) * .8
  if (h < arrive || h >= leave) return { k: 'away', key: 'away' }
  if (wd === 1 && h >= 9.4 && h < 10.1 && arrive < 9.4) return { k: 'meet', key: 'meet', spot: MEET[o.i % MEET.length], act: 'listen' }
  for (const e of evs) {
    if ((e.k === 'kaffee' || e.k === 'mittag' || e.k === 'pause') && T >= e.t - 3 * MIN && T < e.t + 14 * MIN) {
      const pair = [e.w, e.o].sort().join('|'), seed = hash(pair + e.t)
      const lst = e.k === 'kaffee' ? SPOTS.kitchen : e.k === 'mittag' ? (seed < .3 ? SPOTS.cafe : seed < .55 ? SPOTS.bar : seed < .75 ? SPOTS.conf : SPOTS.sofa) : (seed < .35 ? SPOTS.pp : seed < .7 ? SPOTS.sofa : SPOTS.bar)
      return { k: e.k, key: e.k + e.t, spot: freeSpot(lst, o, T), act: lst === SPOTS.pp ? 'pp' : 'talk', pair }
    }
    if (e.k === 'ceo' && e.o === o.id && T >= e.t - 2 * MIN && T < e.t + 9 * MIN) return { k: 'ceo', key: 'c' + e.t, spot: SPOTS.desk[o.id], act: e.x.includes('nicht bestanden') || e.x.includes('vom Markt') ? 'sad' : 'listen' }
    if (e.k === 'fund' && e.w === o.id && T >= e.t && T < e.t + 4 * MIN) return { k: 'fund', key: 'f' + e.t, spot: SPOTS.desk[o.id], act: 'cheer' }
  }
  if (h >= 12.5 && h < 13.1 && hash(o.id + d + 'l') < .7) { const r = hash(o.id + d); return { k: 'lunch', key: 'lunch', spot: freeSpot(r < .4 ? SPOTS.cafe : r < .6 ? SPOTS.bar.concat(SPOTS.kitchen) : r < .8 ? SPOTS.conf : SPOTS.sofa, o, T), act: 'talk' } }
  const H = histAt(T), en = H && H[2][o.i] ? H[2][o.i][1] : .5
  if (h >= 15.2 && h < 15.6 && (en < .3 || hash(o.id + d + 'r') < .2)) return { k: 'rest', key: 'rest', spot: freeSpot(SPOTS.lounge, o, T), act: 'recline' }
  if (h >= 10.6 && h < 11 && hash(o.id + d + 'a') < .22) return { k: 'archiv', key: 'archiv', spot: freeSpot(SPOTS.lib, o, T), act: 'sit' }
  return { k: 'desk', key: 'desk', spot: SPOTS.desk[o.id], act: 'work' }
}
const ACT = { away: 'nicht im Büro', desk: 'forscht am Platz', kaffee: 'holt Kaffee und redet', mittag: 'Mittagspause', pause: 'Pause', lunch: 'Mittagspause', rest: 'ruht sich in der Lounge aus', meet: 'Montags-Ansprache an der Bühne', ceo: 'Gespräch mit dem CEO', fund: 'hat eine Idee gefunden!', archiv: 'liest im Firmenarchiv', office: 'im Büro', visit: 'bei einem Trader', announce: 'spricht zum Team', stab: 'prüft Einreichungen', pruef: 'erklärt eine Ablehnung', stabceo: 'Freitagsrunde beim CEO' }

function routeTo(o, spot) {
  const pre = o.atSpot && o.atSpot.app ? [...o.atSpot.app].reverse() : []
  const s0 = pre.length ? pre[pre.length - 1] : [o.pos.x, o.pos.z]
  const app = spot.app || []
  const e0 = app.length ? app[0] : [spot.x, spot.z]
  const a = nearestNode(s0[0], s0[1]), b = spot.node || nearestNode(e0[0], e0[1])
  const pts = [...pre, ...graphPath(a, b), ...app, [spot.x, spot.z]]
  o.path = pts.map(p => new THREE.Vector3(p[0], 0, p[1])); o.atSpot = null
}

// ======================================================================== Zeichnen der Bildschirme
function drawStatic() { drawWindows(bhour(T2)); o_menu() }
function o_menu() { const x = menu.x; x.fillStyle = '#120c08'; x.fillRect(0, 0, 700, 420); x.strokeStyle = '#c9a14a'; x.lineWidth = 5; x.strokeRect(14, 14, 672, 392); x.fillStyle = '#e8c878'; x.font = '800 54px Georgia, serif'; x.fillText('The Bar', 40, 86); x.fillStyle = '#efe6d6'; x.font = '500 27px Sora, sans-serif'
  ;['Espresso · Cappuccino · Flat White', 'Wasser, Säfte, Club-Mate', '„Erst der Prüfstand, dann die Freude.“', '— ' + (CEO ? CEO.name : '')].forEach((t, i) => x.fillText(t, 40, 160 + i * 56)); menu.t.needsUpdate = true }
function curve(x, pts, X, Y, Wd, Hd, col, base) { if (pts.length < 2) return; let mn = Math.min(...pts.map(p => p[1])), mx = Math.max(...pts.map(p => p[1])); if (base != null) { mn = Math.min(mn, base); mx = Math.max(mx, base) } const t0 = pts[0][0], t1 = pts[pts.length - 1][0]
  const XX = t => X + (t - t0) / ((t1 - t0) || 1) * Wd, YY = v => Y + Hd - (v - mn) / ((mx - mn) || 1) * Hd
  if (base != null) { x.strokeStyle = 'rgba(255,255,255,.18)'; x.setLineDash([8, 8]); x.beginPath(); x.moveTo(X, YY(base)); x.lineTo(X + Wd, YY(base)); x.stroke(); x.setLineDash([]) }
  x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(XX(p[0]), YY(p[1])) : x.moveTo(XX(p[0]), YY(p[1]))); x.strokeStyle = col; x.lineWidth = 5; x.stroke() }
const activeAt = T => F.firma.approved.filter(a => a.since <= T && (a.status === 'aktiv' || (a.until || 0) > T))
function drawFirmScreens(T) {
  const H = histAt(T), eq = H[1], st = F.firma.start, pts = HIST.filter(h => h[0] <= T).map(h => [h[0], h[1]]), cf = first(CEO.name)
  let x = firmScr.x; const w = 1200, h = 560; x.fillStyle = '#050912'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9a14a'; x.fillRect(0, 0, w, 8)
  x.fillStyle = '#8492a8'; x.font = '600 28px Sora, sans-serif'; x.fillText('QUREXION CAPITAL · FIRMENKAPITAL (PAPIER)', 36, 58)
  x.fillStyle = eq >= st ? '#22d39a' : '#ff5d6c'; x.font = '800 72px Sora, sans-serif'; x.fillText(money(eq), 36, 140)
  x.fillStyle = '#8492a8'; x.font = '600 30px Sora, sans-serif'; x.fillText(`${eq >= st ? '+' : ''}${num((eq / st - 1) * 100, 1)} % seit Gründung`, 40, 186)
  curve(x, pts, 40, 220, w - 80, h - 260, eq >= st ? '#22d39a' : '#ff5d6c', st); firmScr.t.needsUpdate = true
  // CEO-Büro: aktive Strategien
  x = ceoWall.x; x.fillStyle = '#0a0f1a'; x.fillRect(0, 0, 900, 420); x.fillStyle = '#e8c878'; x.font = '800 36px Sora, sans-serif'; x.fillText('Im Handel', 30, 56)
  const act = activeAt(T)
  x.font = '600 24px Sora, sans-serif'
  act.slice(0, 6).forEach((a, i) => { const y = 110 + i * 50; x.fillStyle = '#e8eef8'; x.fillText(`${a.name}`, 30, y); x.fillStyle = '#8492a8'; x.fillText(pname(a.owner) || '', 520, y); x.fillStyle = a.live && a.live.R >= 0 ? '#22d39a' : '#ff9c8a'; if (a.live) x.fillText(`${a.live.R >= 0 ? '+' : ''}${num(a.live.R, 1)} R`, 720, y) })
  if (!act.length) { x.fillStyle = '#8492a8'; x.fillText('Noch keine Strategie hat den Prüfstand bestanden.', 30, 120) }
  ceoWall.t.needsUpdate = true
  // Konferenzraum: Regeln des Prüfstands
  x = meetScr.x; x.fillStyle = '#0a0f1a'; x.fillRect(0, 0, 800, 400); x.fillStyle = '#e8eef8'; x.font = '800 34px Sora, sans-serif'; x.fillText('Unser Prüfstand', 30, 56); x.font = '500 23px Sora, sans-serif'; x.fillStyle = '#c7d2e3'
  ;[`Wir forschen nur mit Kursen bis vor ${F.regeln.holdout} Tagen.`, `Die letzten ${F.regeln.holdout} Tage prüft nur ${cf}.`, 'Nur die 4 Strategien unseres Bots.', 'Nachbarwerte müssen auch tragen.', 'Erst Probelauf ohne Geld, dann Handel.'].forEach((t, i) => x.fillText('• ' + t, 30, 116 + i * 52)); meetScr.t.needsUpdate = true
  // Archiv-Tafel
  x = archBoard.x; x.fillStyle = '#0b0f17'; x.fillRect(0, 0, 900, 560); x.fillStyle = '#7a1d1d'; x.fillRect(0, 0, 900, 12); x.fillStyle = '#e8eef8'; x.font = '800 40px Georgia, serif'; x.fillText('Firmenarchiv – was trägt?', 30, 70)
  const tests = H[2].reduce((s, v) => s + v[2], 0); x.fillStyle = '#8492a8'; x.font = '500 22px Sora, sans-serif'; x.fillText(`${tests.toLocaleString('de-DE')} getestete Ideen · Ø R je Trade in der eigenen Prüfung`, 30, 108)
  const fam = Object.values(F.firma.fam).filter(f => f.tests > 0).sort((a, b) => b.avg - a.avg).slice(0, 8)
  fam.forEach((f, i) => { const y = 150 + i * 48; x.fillStyle = '#e8eef8'; x.font = '600 24px Sora, sans-serif'; x.fillText(f.name, 30, y + 20); const v = f.avg, bw = Math.min(250, Math.abs(v) * 2500); x.fillStyle = v >= 0 ? '#22a37a' : '#c0392b'; x.fillRect(v >= 0 ? 600 : 600 - bw, y + 2, bw, 24); x.fillStyle = '#8492a8'; x.font = '500 19px Sora, sans-serif'; x.fillText(`${v >= 0 ? '+' : ''}${num(v, 3)} R · ${f.tests.toLocaleString('de-DE')} Tests`, 330, y + 20) })
  archBoard.t.needsUpdate = true
  // Team-Tafeln
  for (const [k, P] of Object.entries(boards)) { x = P.x; x.fillStyle = '#0b0f17'; x.fillRect(0, 0, 900, 560); x.fillStyle = hex(TEAMC[k]); x.fillRect(0, 0, 900, 16)
    x.fillStyle = '#e8eef8'; x.font = '800 44px Georgia, serif'; x.fillText('Team ' + TEAMN[k], 30, 76)
    const mem = PEOPLE.filter(p => p.team === k); let y = 128
    for (const p of mem.slice(0, 6)) { const b = (p.best || [])[0], hv = H[2][PEOPLE.indexOf(p)] || [0]; x.fillStyle = '#e8eef8'; x.font = '700 26px Sora, sans-serif'; x.fillText(first(p.name), 30, y); x.fillStyle = hv[0] >= 0 ? '#22d39a' : '#ff5d6c'; x.fillText(money(hv[0]), 200, y); x.fillStyle = '#8492a8'; x.font = '500 20px Sora, sans-serif'
      const t = b ? `${b.desc.split(' · ').slice(0, 2).join(' · ')}  (${b.val.avg >= 0 ? '+' : ''}${num(b.val.avg, 2)} R)` : 'sucht noch …'; x.fillText(t.slice(0, 40), 420, y); y += 70 }
    P.t.needsUpdate = true }
  // Lounge-TV: Stimmung je Team
  x = tv2.x; x.fillStyle = '#060a14'; x.fillRect(0, 0, 640, 360); x.fillStyle = '#e8eef8'; x.font = '800 30px Sora, sans-serif'; x.fillText('Stimmung im Team', 24, 48)
  TEAMS.forEach((k, i) => { const ids = PEOPLE.map((p, j) => [p, j]).filter(([p]) => p.team === k), m = ids.reduce((s, [, j]) => s + ((H[2][j] || [0, .5])[1]), 0) / (ids.length || 1), y = 86 + i * 52
    x.fillStyle = '#8492a8'; x.font = '600 20px Sora, sans-serif'; x.fillText(TEAMN[k].split(' ')[0], 24, y + 18); x.fillStyle = '#1d2940'; x.fillRect(200, y + 2, 400, 22); x.fillStyle = m > .5 ? '#22d39a' : m > .25 ? '#fbbf24' : '#ff5d6c'; x.fillRect(200, y + 2, 400 * m, 22) })
  tv2.t.needsUpdate = true
}
function drawDesk(o, T, plan_) {
  const dk = DESKS[o.id]; if (!dk) return; const x = dk.scr.x, w = 600, h = 190, p = o.p
  const last = [...evFor(dstart(T), o.id), ...evFor(dstart(T) - DAY, o.id)].filter(e => (e.k === 'fund' || e.k === 'fehl') && e.w === o.id && e.t <= T).sort((a, b) => b.t - a.t)[0]
  x.fillStyle = '#05070c'; x.fillRect(0, 0, w, h); x.fillStyle = '#0b1220'; x.fillRect(4, 4, 288, h - 8); x.fillRect(308, 4, 288, h - 8)
  x.fillStyle = hex(TEAMC[p.team] || 0x38bdf8); x.fillRect(4, 4, 288, 5); x.fillRect(308, 4, 288, 5)
  if (plan_.k === 'away') { x.fillStyle = '#26324a'; x.font = '700 24px Sora, sans-serif'; x.fillText('QUREXION', 70, 104); x.fillText('Capital', 400, 104); dk.scr.t.needsUpdate = true; return }
  let r = Math.floor(hash(o.id + Math.floor(T / (20 * MIN))) * 1e5); const rr = () => (r = (r * 9301 + 49297) % 233280) / 233280
  let c = 90; for (let i = 0; i < 28; i++) { const n = c + (rr() - .48) * 16, hi = Math.min(c, n) - rr() * 6, lo = Math.max(c, n) + rr() * 6; x.fillStyle = x.strokeStyle = n < c ? '#22d39a' : '#ff5d6c'; x.fillRect(14 + i * 10, Math.min(c, n) + 20, 6, Math.abs(n - c) + 2); x.fillRect(16 + i * 10, hi + 20, 2, lo - hi); c = Math.max(20, Math.min(150, n)) }
  x.fillStyle = '#8492a8'; x.font = '600 15px Sora, sans-serif'; x.fillText(first(p.name).toUpperCase(), 318, 32)
  if (last) { const ok = last.k === 'fund'; x.fillStyle = ok ? '#22d39a' : '#ff5d6c'; x.font = '700 19px Sora, sans-serif'; x.fillText(ok ? 'HÄLT IN MEINER PRÜFUNG' : 'NUR ZUFALL', 318, 62); x.fillStyle = '#c7d2e3'; x.font = '500 15px Sora, sans-serif'
    const parts = ((last.f && last.f.desc) || '').split(' · '); x.fillText((parts[0] || '').slice(0, 30), 318, 90); x.fillText((parts.slice(1, 3).join(' · ')).slice(0, 32), 318, 112)
    if (last.f && last.f.val) x.fillText(`Prüfung ${last.f.val.avg >= 0 ? '+' : ''}${num(last.f.val.avg, 2)} R/Trade`, 318, 134) }
  x.fillStyle = '#5b6b88'; x.font = '500 14px Sora, sans-serif'; x.fillText(ACT[plan_.k] || '', 318, h - 18)
  dk.scr.t.needsUpdate = true
}
function drawCeoScr(T) { const x = ceoScr.x; x.fillStyle = '#071020'; x.fillRect(0, 0, 600, 330); x.fillStyle = '#c9a14a'; x.fillRect(0, 0, 600, 6); x.fillStyle = '#8492a8'; x.font = '600 20px Sora, sans-serif'; x.fillText('PRÜFSTAND · LETZTE ENTSCHEIDUNGEN', 20, 38)
  const rv = F.firma.reviews.filter(r => r.day <= T).slice(-6).reverse(); rv.forEach((r, i) => { const y = 78 + i * 42; x.fillStyle = r.ok ? '#22d39a' : '#ff5d6c'; x.font = '700 20px Sora, sans-serif'; x.fillText(r.ok ? '✓' : '✗', 20, y); x.fillStyle = '#e8eef8'; x.fillText(pname(r.owner) || '', 50, y); x.fillStyle = '#8492a8'; x.font = '500 16px Sora, sans-serif'; x.fillText(r.desc.split(' · ').slice(0, 2).join(' · ').slice(0, 36), 170, y) })
  if (!rv.length) { x.fillStyle = '#8492a8'; x.font = '500 18px Sora, sans-serif'; x.fillText('Noch keine Einreichungen.', 20, 90) } ceoScr.t.needsUpdate = true }

function drawStabScr(T) { const x = stabScr.x, W = 1400, H = 330; x.fillStyle = '#071020'; x.fillRect(0, 0, W, H); x.fillStyle = '#c9a14a'; x.fillRect(0, 0, W, 6)
  x.fillStyle = '#8492a8'; x.font = '600 24px Sora, sans-serif'; x.fillText('PRÜFSTAND · ABLEHNUNGEN JE PRÜFER (letzte 300 Einreichungen)', 26, 44)
  if (!STAB.length) { x.fillStyle = '#5b6b88'; x.fillText('Kein Stab in diesen Daten.', 26, 110); stabScr.t.needsUpdate = true; return }
  const rv = F.firma.reviews.filter(r => r.day <= T), mx = Math.max(1, ...STAB.map(s => rv.filter(r => !r.ok && r.von === s.id).length))
  STAB.forEach((s, i) => { const n = rv.filter(r => !r.ok && r.von === s.id).length, cx = 26 + i * 274
    x.fillStyle = s.color; x.fillRect(cx, 70, 8, 220); x.fillStyle = '#e8eef8'; x.font = '700 26px Sora, sans-serif'; x.fillText(first(s.name), cx + 22, 100)
    x.fillStyle = '#8492a8'; x.font = '500 19px Sora, sans-serif'; x.fillText(s.rolle, cx + 22, 128)
    x.fillStyle = '#e8eef8'; x.font = '800 64px JetBrains Mono, monospace'; x.fillText(String(n), cx + 22, 210)
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(cx + 22, 240, 220, 14); x.fillStyle = s.color; x.fillRect(cx + 22, 240, 220 * n / mx, 14)
    x.fillStyle = '#5b6b88'; x.font = '500 17px Sora, sans-serif'; x.fillText(n ? 'abgelehnt' : 'nichts beanstandet', cx + 22, 282) })
  stabScr.t.needsUpdate = true }

// ======================================================================== Panels
function buildFList() {
  let h = `<h3 style="margin:6px 6px 8px">QUREXION Capital</h3>`
  h += `<button class="prow" data-id="${CID}"><span class="av" style="background:#c9a14a">${esc(CEO.name.split(' ').map(s => s[0]).join(''))}</span><span class="tx"><div>${esc(CEO.name)}</div><small id="fa-${CID}">CEO</small></span></button>`
  if (STAB.length) { h += `<h3><i style="background:#c9a14a"></i>Stab · Prüfstand</h3>`
    for (const s of STAB) h += `<button class="prow" data-id="${s.id}"><span class="av" style="background:${s.color}">${esc(s.name.split(' ').map(x => x[0]).join(''))}</span><span class="tx"><div>${esc(s.name)}</div><small id="fa-${s.id}">${esc(s.rolle)}</small></span></button>` }
  for (const k of TEAMS) { const mem = PEOPLE.filter(x => x.team === k); if (!mem.length) continue; const c = hex(TEAMC[k]); h += `<h3><i style="background:${c}"></i>Team ${esc(mem[0].teamName || TEAMN[k])}</h3>`
    for (const p of mem) h += `<button class="prow" data-id="${p.id}"><span class="av" style="background:${c}">${esc(p.name.split(' ').map(s => s[0]).join(''))}</span><span class="tx"><div>${esc(p.name)}</div><small id="fa-${p.id}">–</small></span><b id="fm-${p.id}">–</b></button>` }
  flist.innerHTML = h
  flist.addEventListener('click', e => { const b = e.target.closest('.prow'); if (b) selectP(b.dataset.id) })
}
function selectP(id) {
  selP = selP === id ? null : id
  for (const b of flist.querySelectorAll('.prow')) b.classList.toggle('sel', b.dataset.id === selP)
  const o = selP && ppl.get(selP); if (o && o.visible) Q.goal(new THREE.Vector3(o.pos.x, FY + 1, o.pos.z), 2.8)
  try { selP && parent.QF_onSelect && parent.QF_onSelect(selP) } catch (e) { }
  renderF(true)
}
let lastRender = 0
function renderF(force) {
  if (!F || floor === 1) return
  const now = performance.now(); if (!force && now - lastRender < 700) return; lastRender = now
  const H = histAt(T2)
  const st_ = STAB.find(s => s.id === selP); if (st_) { fdetail.innerHTML = stabHTML(st_); return }
  if (selP && selP !== CID) { fdetail.innerHTML = personHTML(PEOPLE.find(p => p.id === selP), H); return }
  if (selP === CID) { fdetail.innerHTML = ceoHTML(H); return }
  fdetail.innerHTML = firmHTML(H)
}
const moodTxt = v => v > .65 ? 'zuversichtlich' : v > .45 ? 'ausgeglichen' : v > .25 ? 'angespannt' : 'niedergeschlagen'
function feedHTML(evs) { return `<div class="feed">${evs.map(e => { const w = pname(e.w), o = e.o ? pname(e.o) : ''
  return `<div style="border-color:${e.k === 'ceo' || e.k === 'meeting' || e.k === 'stab' ? '#c9a14a' : e.k === 'fund' ? '#22d39a' : e.k === 'fehl' ? '#ff5d6c' : 'var(--line)'}"><small>${fmtT(e.t).slice(0, 17)} · ${esc(w || '')}${o && e.k !== 'ceo' ? ' → ' + esc(o) : ''}</small>${esc(e.x)}</div>` }).join('')}</div>` }
function firmHTML(H) {
  const eq = H[1], st = F.firma.start, act = F.firma.approved.filter(a => a.since <= T2 && !(a.status !== 'aktiv' && (a.until || 0) <= T2))
  const rv = F.firma.reviews.filter(r => r.day <= T2), ok = rv.filter(r => r.ok).length
  const evs = EVS.filter(e => e.t <= T2).slice(-14).reverse()
  return `<h2>QUREXION Capital</h2><div class="sub">${PEOPLE.length} Trader in ${new Set(PEOPLE.map(p => p.team)).size} Teams und CEO ${esc(CEO.name)} · Papiergeld · ${esc(fmtT(T2))}</div>
  <div class="card"><div class="grid2"><div><span>Firmenkapital</span><b class="${eq >= st ? 'pos' : 'neg'}">${money(eq)}</b></div><div><span>Seit Gründung</span><b class="${eq >= st ? 'pos' : 'neg'}">${eq >= st ? '+' : ''}${num((eq / st - 1) * 100, 1)} %</b></div>
  <div><span>Beim CEO eingereicht</span><b>${rv.length}</b></div><div><span>Bestanden</span><b>${ok}</b></div></div></div>
  <div class="card"><h4>Strategien seit Freigabe (nur Kurse nach der Freigabe)</h4>${act.length ? `<table><tr><th>Strategie</th><th>von</th><th class="n">Stand</th></tr>${act.map(a => `<tr><td>${esc(a.name)}</td><td>${esc(pname(a.owner))}</td><td class="n ${a.status === 'aktiv' ? ((a.live || a.fwd).R >= 0 ? 'pos' : 'neg') : 'neg'}">${a.status === 'aktiv' ? (a.live ? `im Handel · ${a.live.R >= 0 ? '+' : ''}${num(a.live.R, 1)} R` : `Probelauf · ${a.fwd.n} Tr.`) : 'beendet'}</td></tr>`).join('')}</table>` : '<div class="note">Noch keine Freigabe.</div>'}</div>
  <div class="card"><h4>Was gerade passiert</h4>${feedHTML(evs)}</div>
  <p class="note">Ehrlichkeitsregel: Die Trader sehen nur Kurse bis ${F.regeln.holdout} Tage vor dem jeweiligen Tag. Die letzten ${F.regeln.holdout} Tage prüft nur der CEO. Geld verdient die Firma nur mit Kursen, die bei der Freigabe noch Zukunft waren. Strategien kommen aus dem echten Code der 4 Bot-Strategien und aus Ideen aus dem Netz (nur auf Kursen nach der Veröffentlichung getestet). Vor dem CEO prüft der Stab.</p>`
}
function personHTML(p, H) {
  const o = ppl.get(p.id), hv = H[2][o.i] || [p.geld, p.mood, p.tests], pl = o.seg || { k: 'away' }
  const mine = F.firma.approved.filter(a => a.owner === p.id && a.since <= T2)
  const notes = (p.notizen || []).filter(n => n[0] <= T2).slice(-6).reverse()
  const evs = EVS.filter(e => (e.w === p.id || e.o === p.id) && e.t <= T2).slice(-8).reverse()
  const c = hex(TEAMC[p.team] || 0x38bdf8)
  return `<h2>${esc(p.name)}</h2><div class="sub">${p.alter} Jahre · Team ${esc(p.teamName)} · ${esc(ACT[pl.k] || '')}</div>
  <div class="card"><div style="font-size:13px;line-height:1.5">${esc(p.herkunft)}.<br><span class="note">${esc(p.charakter)}</span></div></div>
  <div class="card"><div class="grid2"><div><span>Kontostand</span><b class="${hv[0] >= 0 ? 'pos' : 'neg'}">${money(hv[0])}</b></div><div><span>Ideen getestet</span><b>${hv[2].toLocaleString('de-DE')}</b></div>
  <div><span>Stimmung</span><b style="font-size:14px">${moodTxt(hv[1])}</b><div class="bar"><i style="width:${Math.round(hv[1] * 100)}%;background:${hv[1] > .5 ? '#22d39a' : hv[1] > .25 ? '#fbbf24' : '#ff5d6c'}"></i></div></div><div><span>Freigaben</span><b>${mine.length}</b></div></div>
  ${hv[0] < 0 ? '<div class="note" style="margin-top:8px">Lebt gerade vom Vorschuss des CEO.</div>' : ''}</div>
  <div class="card"><h4>Gehirn – glaubt an (letzter Stand)</h4>${(p.glaubt || []).map(b => `<span class="tag" style="border-color:${c};color:var(--ink)">${esc(BLK(b[0]))}</span>`).join('') || '<span class="note">noch keine feste Meinung</span>'}
  <h4 style="margin-top:8px">zweifelt an</h4>${(p.zweifelt || []).map(b => `<span class="tag">${esc(BLK(b[0]))}</span>`).join('')}</div>
  <div class="card"><h4>Beste eigene Ideen (letzter Stand)</h4>${(p.best || []).map(b => `<div style="font-size:12.5px;margin-bottom:8px">${esc(b.desc)}<div class="note">Training ${b.train.avg >= 0 ? '+' : ''}${num(b.train.avg, 2)} R/Trade (${b.train.n}) · eigene Prüfung ${b.val.avg >= 0 ? '+' : ''}${num(b.val.avg, 2)} R/Trade (${b.val.n})</div></div>`).join('') || '<span class="note">noch keine Idee, die hält</span>'}</div>
  ${mine.length ? `<div class="card"><h4>Freigegebene Strategien</h4><table>${mine.map(a => `<tr><td>${esc(a.name)}</td><td class="n">${a.status === 'aktiv' ? (a.live ? 'im Handel' : 'Probelauf') : 'beendet'}</td><td class="n">${a.live ? `${a.live.R >= 0 ? '+' : ''}${num(a.live.R, 1)} R` : a.fwd.n + ' Tr.'}</td></tr>`).join('')}</table></div>` : ''}
  <div class="card"><h4>Notizbuch</h4>${notes.map(n => `<div style="font-size:12.5px;margin-bottom:6px"><span class="note">${fmtT(n[0]).slice(0, 10)}</span> ${esc(n[1])}</div>`).join('') || '<span class="note">leer</span>'}</div>
  <div class="card"><h4>Gespräche & Ereignisse</h4>${feedHTML(evs)}<button class="f2btn" onclick="try{parent.QF_talk&&parent.QF_talk('${p.id}')}catch(e){}">Mit ${esc(first(p.name))} sprechen</button></div>`
}
function stabHTML(s) {
  const rv = F.firma.reviews.filter(r => r.day <= T2 && !r.ok && r.von === s.id).slice(-8).reverse(), o = ppl.get(s.id), pl = (o && o.seg) || { k: 'away' }
  const evs = EVS.filter(e => e.w === s.id && e.t <= T2).slice(-8).reverse()
  return `<h2>${esc(s.name)}</h2><div class="sub">${esc(s.rolle)} · ${s.alter} Jahre · ${esc(ACT[pl.k] || '')}</div>
  <div class="card" style="font-size:13px;line-height:1.5">${esc(s.herkunft)}.<br><span class="note">${esc(s.charakter)}</span></div>
  <div class="card"><h4>Aufgabe</h4><div style="font-size:13px">${esc(s.aufgabe)}</div></div>
  <div class="card"><h4>Zuletzt abgelehnt</h4>${rv.length ? `<table>${rv.map(r => `<tr><td>${esc(pname(r.owner))}</td><td style="white-space:normal">${esc(r.reason)}</td></tr>`).join('')}</table>` : '<span class="note">bisher nichts beanstandet</span>'}</div>
  <div class="card"><h4>Gesagt</h4>${feedHTML(evs)}</div>`
}
function ceoHTML(H) {
  const rv = F.firma.reviews.filter(r => r.day <= T2).slice(-10).reverse()
  const evs = EVS.filter(e => e.w === CID && e.t <= T2).slice(-8).reverse()
  return `<h2>${esc(CEO.name)}</h2><div class="sub">CEO · ${CEO.alter} Jahre</div><div class="card" style="font-size:13px">${esc(CEO.herkunft)}.<br><span class="note">${esc(CEO.charakter)}</span></div>
  <div class="card"><h4>Prüfstand – letzte Entscheidungen</h4><table>${rv.map(r => `<tr><td>${r.ok ? '<span class="pos">✓</span>' : '<span class="neg">✗</span>'} ${esc(pname(r.owner))}</td><td style="white-space:normal">${esc(r.ok ? 'bestanden' : r.reason)}</td></tr>`).join('')}</table></div>
  <div class="card"><h4>Was ${esc(first(CEO.name))} zuletzt gesagt hat</h4>${feedHTML(evs)}</div>
  <button class="f2btn" onclick="try{parent.QF_talk&&parent.QF_talk('${CID}')}catch(e){}">Mit ${esc(first(CEO.name))} sprechen</button>`
}

// ======================================================================== Klick auf Personen
const ray2 = new THREE.Raycaster(), mv2 = new THREE.Vector2(); let down2 = null
const cv = document.getElementById('c')
cv.addEventListener('pointerdown', e => down2 = [e.clientX, e.clientY])
cv.addEventListener('pointerup', e => { if (floor === 1 || !down2 || Math.hypot(e.clientX - down2[0], e.clientY - down2[1]) > 5) return; const r = cv.getBoundingClientRect(); mv2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray2.setFromCamera(mv2, cam); const hit = ray2.intersectObjects(pickables2.filter(m => { let x = m; while (x) { if (!x.visible) return false; x = x.parent } return true }), false)[0]; if (hit) selectP(hit.object.userData.pid) })

// ======================================================================== Ablauf je Bild
const v3 = new THREE.Vector3()
let lastHour = -1, lastDay = -1
Q.hooks.push(dt => {
  if (!F) return
  const speed = +$('fspeed').value
  if (playing2 && !F.live) { T2 += dt * speed * MIN; if (T2 >= TL1) { T2 = TL0 + 8 * HR; for (const o of ppl.values()) o.teleport = true } }
  if (F.live) T2 = Date.now()
  ftl.value = Math.round((T2 - TL0) / (TL1 - TL0) * 1000)
  if (floor === 1) return
  g2.position.y += (OYT - g2.position.y) * Math.min(1, dt * 3); const OY = g2.position.y
  lift.scale.y = (FY + OY) / FY; cabin.scale.y = FY / (FY + OY)
  const t = performance.now() / 1000, w = stageEl.clientWidth, h = stageEl.clientHeight
  const hh = Math.floor(bhour(T2) * 2); if (hh !== lastHour) { lastHour = hh; drawWindows(bhour(T2)) }
  const dd = dstart(T2); if (dd !== lastDay || screenTick % 240 === 0) { lastDay = dd; drawFirmScreens(T2); drawCeoScr(T2); drawStabScr(T2) }
  const Hh = histAt(T2)
  let present = 0
  for (const o of ppl.values()) {
    const pl = plan(o, T2); const prev = o.seg; if (prev && prev.key === pl.key && prev.spot) pl.spot = prev.spot; o.seg = pl
    const away = pl.k === 'away'
    const target = away ? LIFT_SPOT : pl.spot
    if (!prev || prev.spot !== pl.spot || prev.key !== pl.key) { o.spot = away ? null : pl.spot; if (o.teleport || speed >= 60) { o.path = []; o.pos.set(target.x, 0, target.z); o.atSpot = target } else routeTo(o, target) }
    o.teleport = false
    // gehen
    let walking = false
    if (o.path.length) { const nx = o.path[0], d = Math.hypot(nx.x - o.pos.x, nx.z - o.pos.z), step = Math.max(2.4, 3 * speed / 5 * 2.2) * dt
      if (d <= step) { o.pos.set(nx.x, 0, nx.z); o.path.shift(); if (!o.path.length) o.atSpot = target } else { o.pos.x += (nx.x - o.pos.x) / d * step; o.pos.z += (nx.z - o.pos.z) / d * step; o.ry = Math.atan2(nx.x - o.pos.x, nx.z - o.pos.z); walking = true } }
    if (!walking && target) o.ry += (((target.ry - o.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 6)
    const atLift = away && !o.path.length
    o.visible = !atLift; o.m.g.visible = o.visible
    if (o.visible && !o.ceo && !o.stab) present++
    const sp_ = o.spot || {}, lift_ = !walking && o.atSpot ? (o.atSpot.y || 0) : 0
    o.m.g.position.set(o.pos.x, FY + lift_, o.pos.z); o.m.g.rotation.y = o.ry
    let kind = walking ? 'walk' : pl.act === 'work' ? (sp_.pose === 'sit' ? 'work' : 'talk') : pl.act || 'talk'
    if (!walking) {
      if (sp_.pose === 'sit' && (kind === 'talk' || kind === 'listen')) kind = 'sitTalk'
      if (sp_.pose === 'sit' && kind === 'cheer') kind = 'cheer'
      if (sp_.pose === 'stool') kind = 'stool'
      if (sp_.pose === 'recline') kind = 'recline'
      if (pl.k === 'archiv') kind = 'work'
      if (pl.k === 'ceo' && pl.act === 'listen') kind = 'sitTalk'
    }
    pose(o, kind, t, dt)
    // Bildschirm am Platz
    if (!o.ceo && !o.stab && (o.dk !== pl.k || screenTick % 300 === (o.i * 7) % 300)) { o.dk = pl.k; drawDesk(o, T2, pl) }
    // Etikett
    const seated = !walking && ['work', 'sitTalk', 'sit', 'stool', 'recline'].includes(kind)
    v3.set(o.pos.x, OY + FY + lift_ + (seated ? 1.95 : 2.55), o.pos.z).project(cam)
    const sx = (v3.x + 1) / 2 * w, sy = (-v3.y + 1) / 2 * h
    const showL = o.visible && (cam.zoom >= 1.8 || o.ceo || (o.stab && cam.zoom >= 1.2) || selP === o.id || o.bubUntil > performance.now())
    o.lbl.style.display = showL ? '' : 'none'
    if (o.visible) { o.lbl.style.left = sx + 'px'; o.lbl.style.top = sy + 'px'
      const mood = o.ceo || o.stab ? 1 : (Hh[2][o.i] || [0, .5])[1], key = (selP === o.id) + '|' + Math.round(mood * 10)
      if (o.lk !== key) { o.lk = key; o.lbl.classList.toggle('sel', selP === o.id); o.lbl.innerHTML = `<i style="background:${o.ceo ? '#c9a14a' : o.stab ? o.stab.color : mood > .5 ? '#22d39a' : mood > .25 ? '#fbbf24' : '#ff5d6c'}"></i>${esc(first(o.p.name))}` } }
    // Sprechblasen: Ereignisse, deren Zeitpunkt gerade überschritten wurde
    if (speed <= 60) for (const e of (EVD[dd] || [])) if (e.w === o.id && e.t > o.lastT && e.t <= T2 && (speed <= 5 || e.k === 'ceo' || e.k === 'meeting' || e.k === 'fund' || e.k === 'stab')) {
      o.bub.textContent = e.x.length > 150 ? e.x.slice(0, 147) + '…' : e.x; o.bubUntil = NOBUB ? 0 : performance.now() + 4500 + e.x.length * 35; o.bub.className = 'pb ' + (e.k === 'ceo' || e.k === 'meeting' || e.k === 'stab' ? 'gold' : e.k === 'fund' ? 'mint' : '')
      if (e.k === 'ceo' && (e.x.includes('Prüfstand bestanden') || e.x.includes('hält auf neuen Kurs'))) bellUntil = performance.now() + 5000 }
    o.lastT = T2
    const bon = o.bubUntil > performance.now() && o.visible; o.bub.classList.toggle('on', bon); if (bon) { o.bub.style.left = sx + 'px'; o.bub.style.top = (sy - 26) + 'px' }
    // Liste links
    if (screenTick % 20 === 0) { const a = $('fa-' + o.id); if (a) a.textContent = ACT[pl.k] || ''; const m = $('fm-' + o.id); if (m && !o.ceo && !o.stab) { const g = (Hh[2][o.i] || [0])[0]; m.textContent = money(g); m.className = g >= 0 ? 'pos' : 'neg' } }
  }
  // Glocke bei einer Freigabe, Tischtennis-Ball
  bell.rotation.z = bellUntil > performance.now() ? Math.sin(t * 14) * .45 * (bellUntil - performance.now()) / 5000 : 0
  const players = [...ppl.values()].filter(o => o.seg && o.seg.act === 'pp' && !o.path.length && o.visible)
  ppBall.visible = players.length >= 2
  if (ppBall.visible) { const ph = (t * .9) % 2, u = ph < 1 ? ph : 2 - ph; ppBall.position.set(14.0 + u * 3.2, FY + .85 + Math.sin(u * Math.PI) * .45, 2.2) }
  // Etiketten der Bereiche
  for (const d of LBL.querySelectorAll('.tchip')) { v3.copy(d._p); if (!d._abs) v3.y += OY; v3.project(cam); d.style.left = ((v3.x + 1) / 2 * w) + 'px'; d.style.top = ((-v3.y + 1) / 2 * h) + 'px' }
  cabin.position.y = (FY + 1.3 - (Math.sin(t * .25) * .5 + .5) * FY * (floor === 3 ? 1 : 0)) / lift.scale.y
  // Kopfzeile + Fuß
  if (screenTick % 15 === 0) { const eq = Hh[1], st = F.firma.start
    $('fk1').textContent = money(eq); $('fk1').className = eq >= st ? 'pos' : 'neg'; $('fk2').textContent = (eq >= st ? '+' : '') + num((eq / st - 1) * 100, 1) + ' %'; $('fk2').className = eq >= st ? 'pos' : 'neg'
    $('fk3').textContent = String(activeAt(T2).length)
    $('fk4').textContent = Hh[2].reduce((s, v) => s + v[2], 0).toLocaleString('de-DE'); $('fk5').textContent = `${present} / ${PEOPLE.length}`
    fdate.textContent = WD[new Date(T2 + HR).getUTCDay()] + ', ' + fmtT(T2) }
  screenTick++
  renderF(false)
})

// Schnittstelle für den Chat in index.html
window.QF = {
  setT: t => { T2 = t; for (const o of ppl.values()) { o.teleport = true; o.lastT = t } },
  view: i => v2.children[i] && v2.children[i].click(),
  active: () => floor !== 1 && !!F,
  list: () => F ? [{ id: CID, name: CEO.name, team: 'CEO', color: '#c9a14a' }, ...PEOPLE.map(p => ({ id: p.id, name: p.name, team: 'Team ' + p.teamName, color: p.color }))] : [],
  select: id => { if (selP !== id) selectP(id) },
  ctx: id => { if (!F) return null; const H = histAt(T2)
    if (id === CID) return { person: true, ceo: true, name: CEO.name, alter: CEO.alter, herkunft: CEO.herkunft, charakter: CEO.charakter, zeitpunkt: fmtT(T2), firma: { name: F.firma.name, kapital_usd: H[1], start_usd: F.firma.start, im_handel: F.firma.approved.filter(a => a.since <= T2 && a.status === 'aktiv').map(a => ({ name: a.name, von: (PEOPLE.find(p => p.id === a.owner) || {}).name, trades_seit_freigabe: a.fwd.n, r_seit_freigabe: a.fwd.R, r_im_handel: a.live ? a.live.R : null })) },
      pruefstand: F.firma.reviews.filter(r => r.day <= T2).slice(-12).map(r => ({ von: (PEOPLE.find(p => p.id === r.owner) || {}).name, idee: r.desc, bestanden: r.ok, grund: r.reason })), regeln: F.regeln, team: PEOPLE.map(p => ({ name: p.name, team: p.teamName, kontostand_usd: (H[2][PEOPLE.indexOf(p)] || [])[0], stimmung: moodTxt((H[2][PEOPLE.indexOf(p)] || [0, .5])[1]) })) }
    const p = PEOPLE.find(x => x.id === id); if (!p) return null; const i = PEOPLE.indexOf(p), hv = H[2][i] || []
    return { person: true, name: p.name, alter: p.alter, team: p.teamName, herkunft: p.herkunft, charakter: p.charakter, zeitpunkt: fmtT(T2), gerade: ACT[(ppl.get(id).seg || {}).k] || '',
      kontostand_usd: hv[0], stimmung: moodTxt(hv[1] ?? .5), ideen_getestet: hv[2], lebenskosten_pro_tag_usd: F.regeln.lebenskosten, gewinnanteil: F.regeln.anteil,
      glaubt_an: (p.glaubt || []).map(b => BLK(b[0])), zweifelt_an: (p.zweifelt || []).map(b => BLK(b[0])),
      beste_ideen: (p.best || []).map(b => ({ idee: b.desc, training_r_pro_trade: b.train.avg, training_trades: b.train.n, eigene_pruefung_r_pro_trade: b.val.avg, eigene_pruefung_trades: b.val.n })),
      freigaben: F.firma.approved.filter(a => a.owner === id && a.since <= T2).map(a => ({ name: a.name, status: a.status, trades_seit_freigabe: a.fwd.n, r_seit_freigabe: a.fwd.R, r_im_handel: a.live ? a.live.R : null })),
      notizen: (p.notizen || []).filter(n => n[0] <= T2).slice(-8).map(n => n[1]),
      letzte_gespraeche: EVS.filter(e => (e.w === id || e.o === id) && e.t <= T2).slice(-10).map(e => ({ zeit: fmtT(e.t), von: e.w === CID ? CEO.name : (PEOPLE.find(q => q.id === e.w) || {}).name, an: e.o ? (e.o === CID ? CEO.name : (PEOPLE.find(q => q.id === e.o) || {}).name) : null, text: e.x })),
      kollegen: PEOPLE.filter(q => q.id !== id).map(q => ({ name: q.name, team: q.teamName })), chef: CEO.name, firma_kapital_usd: H[1] } }
}
loadF()
