// ================ ATENEA · TEMPLO VIP · CALENDARIO DE ADVIENTO ================
// ================= CONFIGURACIÓN (cambiá estos datos para ajustarlo) =================
const ANIO = 2026;
const MES = 12;                       // diciembre
const DIA_INICIO = 15;                // primer regalo
const DIA_FIN = 31;                   // último regalo
const DIAS_ESPECIALES = [24, 25, 31]; // regalos dorados: regalan % en FICHAS REALES
// Días comunes: probabilidad de cada bono (suman 100)
const PREMIOS_COMUN = { 50: 35, 100: 40, 150: 22, 200: 3 };
// Días especiales: % en fichas reales (r30 = 30% ... r70 = 70%) · suman 100
const PREMIOS_ESPECIAL = { r30: 35, r40: 25, r50: 20, r60: 12, r70: 8 };
// =====================================================================================

const TZ = 'America/Argentina/Buenos_Aires';
const HIST_KEY = 'temploVipAdvientoHistorial';
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// ---- Día de hoy en Argentina (o el día simulado en modo prueba: ?dia=20) ----
const params = new URLSearchParams(location.search);
const diaPrueba = parseInt(params.get('dia'), 10);
const MODO_PRUEBA = !isNaN(diaPrueba) && diaPrueba >= 1 && diaPrueba <= 31;

function hoyAR() {
  if (MODO_PRUEBA) return { y: ANIO, m: MES, d: diaPrueba };
  const [y, m, d] = new Date().toLocaleDateString('en-CA', { timeZone: TZ }).split('-').map(Number);
  return { y, m, d };
}
const HOY = hoyAR();
// Posición de hoy respecto del calendario: 'antes', 'durante' o 'despues'
let fase = 'durante';
if (HOY.y < ANIO || (HOY.y === ANIO && (HOY.m < MES || (HOY.m === MES && HOY.d < DIA_INICIO)))) fase = 'antes';
else if (HOY.y > ANIO || (HOY.y === ANIO && HOY.m === MES && HOY.d > DIA_FIN)) fase = 'despues';

// ---- Historial de regalos abiertos (en modo prueba solo vive mientras está abierta la página) ----
let historialPrueba = {};
function historial() {
  if (MODO_PRUEBA) return historialPrueba;
  try { return JSON.parse(localStorage.getItem(HIST_KEY)) || {}; } catch (e) { return {}; }
}
function guardarEnHistorial(dia, bono) {
  if (MODO_PRUEBA) { historialPrueba[dia] = bono; return; }
  const h = historial(); h[dia] = bono;
  try { localStorage.setItem(HIST_KEY, JSON.stringify(h)); } catch (e) {}
}

let listo = false;   // ya puso el usuario
let abriendo = false;

// ---- Dibuja los 17 regalos ----
function render() {
  const h = historial();
  const cal = $('calendar');
  cal.innerHTML = '';
  for (let d = DIA_INICIO; d <= DIA_FIN; d++) {
    const el = document.createElement('div');
    const especial = DIAS_ESPECIALES.includes(d);
    el.className = 'gift' + (especial ? ' special' : '');
    el.dataset.dia = d;
    if (d === DIA_FIN) el.classList.add('last');
    const esHoy = fase === 'durante' && d === HOY.d;
    const pasado = fase === 'despues' || (fase === 'durante' && d < HOY.d);
    const star = especial ? '<span class="star">⭐</span>' : '';

    if (h[d]) {
      el.classList.add('won'); if (esHoy) el.classList.add('isToday');
      const lbl = String(h[d]).startsWith('r') ? `${String(h[d]).slice(1)}%<br>FICHAS REALES` : `BONO<br>${h[d]}%`;
      el.innerHTML = `${star}<span class="mes">${pad(d)}/${pad(MES)}</span><span class="ico">${especial ? '🪙' : '🎁'}</span><span class="lbl">${lbl}</span>`;
    } else if (pasado) {
      el.classList.add('missed');
      el.innerHTML = `${star}<span class="mes">${pad(d)}/${pad(MES)}</span><span class="ico">💤</span><span class="lbl">Te lo<br>perdiste</span>`;
    } else {
      el.classList.add('box');
      if (esHoy) el.classList.add('today'); else el.classList.add('locked');
      el.innerHTML = `${star}<span class="num">${esHoy ? d : '🔒 ' + d}</span>`;
      if (esHoy) el.addEventListener('click', () => abrir(el, d));
    }
    cal.appendChild(el);
  }
}

// ---- Cartel de estado de arriba ----
function renderStatus() {
  const st = $('status');
  if (fase === 'antes') {
    const inicio = new Date(Date.UTC(ANIO, MES - 1, DIA_INICIO));
    const hoy = new Date(Date.UTC(HOY.y, HOY.m - 1, HOY.d));
    const faltan = Math.round((inicio - hoy) / 86400000);
    const dia = DIAS_SEMANA[inicio.getUTCDay()];
    st.innerHTML = `El calendario arranca el <b>${dia} ${DIA_INICIO} de diciembre</b> · Faltan <b>${faltan} ${faltan === 1 ? 'día' : 'días'}</b> ⏳`;
  } else if (fase === 'despues') {
    st.innerHTML = '¡Terminó el calendario! 🎆 Gracias por jugar y <b>¡feliz año nuevo!</b> 🥂🔱';
  } else {
    const h = historial();
    if (h[HOY.d]) st.innerHTML = `Ya abriste el regalo de hoy 🎁 · <b>Volvé mañana</b> por otro`;
    else if (!listo) st.innerHTML = 'Poné tu usuario para abrir el regalo de hoy 🎁';
    else st.innerHTML = `Tocá el regalo del <b>${HOY.d} de diciembre</b> para abrirlo 👇`;
  }
}

// ---- Abrir el regalo de hoy ----
function abrir(el, dia) {
  if (!listo) { G.toast('Primero poné tu usuario 👆'); return; }
  if (abriendo || historial()[dia]) return;
  abriendo = true;
  const bono = G.pick(DIAS_ESPECIALES.includes(dia) ? PREMIOS_ESPECIAL : PREMIOS_COMUN);
  guardarEnHistorial(dia, bono);          // se guarda apenas se abre
  el.classList.remove('today');
  el.classList.add('opening');
  setTimeout(() => {
    render(); renderStatus();
    G.finish({ bonus: bono, score: `${pad(dia)}/${pad(MES)}`, delay: 200,
      extra: { title: DIAS_ESPECIALES.includes(dia) ? '¡Regalo especial!' : undefined } });
    G.confetti();
    abriendo = false;
  }, 1000);
}

// ---- Nieve ----
function nieve() {
  const box = $('snow');
  const n = window.innerWidth < 600 ? 28 : 50;
  for (let i = 0; i < n; i++) {
    const f = document.createElement('i');
    f.textContent = Math.random() < .5 ? '❄' : '•';
    f.style.left = Math.random() * 100 + 'vw';
    f.style.fontSize = (8 + Math.random() * 12) + 'px';
    f.style.opacity = (.35 + Math.random() * .55).toFixed(2);
    f.style.setProperty('--drift', (Math.random() * 60 - 30) + 'px');
    f.style.animationDuration = (7 + Math.random() * 9) + 's';
    f.style.animationDelay = (-Math.random() * 15) + 's';
    box.appendChild(f);
  }
}

// ---- Inicio ----
(function init() {
  if (MODO_PRUEBA) {
    document.body.classList.add('test');
    const b = document.createElement('div');
    b.className = 'test-banner';
    b.textContent = `MODO PRUEBA · simulando el ${diaPrueba}/${MES} · no cuenta como jugada real`;
    document.body.appendChild(b);
    try { localStorage.removeItem('temploVipAdvientoPrueba'); } catch (e) {}
  }
  nieve();
  render();
  renderStatus();
  if (fase !== 'durante') return;          // antes del 15 o después del 31: solo se mira

  // Usuario, regalo de hoy y cartel final (mismas reglas que los otros juegos)
  G.setup({
    key: MODO_PRUEBA ? 'temploVipAdvientoPrueba' : 'temploVipAdvientoHoy',
    title: 'Adviento Templo VIP',
    howTo: 'Todos los días, del 15 al 31 de diciembre, abrí el regalo del día y llevate tu bono. El 24, el 25 y el 31 el regalo es de 30% a 70% en fichas reales. 👑🎄',
    note: 'Un regalo por día · solo se abre el de hoy',
    scoreLabel: 'Regalo',
    closeText: 'Ver calendario 🎄',
    finalNote: 'Volvé mañana por otro regalo 🎁🔱',
    onReady: () => { listo = true; renderStatus(); },
    onLocked: () => { listo = true; renderStatus(); }
  });
})();
