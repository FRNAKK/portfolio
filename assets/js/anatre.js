// Anatre decorative che martellano, in loop, in posizioni casuali della pagina.
// Stesso disegno della splash (main.js usa anatra() da qui).
//
// Regole:
// - le anatre stanno in un livello dietro al contenuto (z-index negativo, pointer-events none):
//   il contenuto le copre, mai il contrario;
// - la posizione viene scelta a caso evitando testo, immagini, media e controlli;
// - il layout si ricalcola quando cambia la dimensione della pagina (resize, caricamento
//   di lavori/pubblicazioni, immagini future), così il contenuto nuovo non viene coperto.

function anatra(ritardo) {
  return `
    <svg class="duck" viewBox="0 0 70 50" style="--d:${ritardo}s" aria-hidden="true">
      <g class="duck-body">
        <path class="ln" d="M8 30 L2 24 L4 34 Z"/>
        <ellipse class="ln" cx="28" cy="32" rx="17" ry="10"/>
        <circle class="ln" cx="45" cy="18" r="8"/>
        <path class="beak" d="M52 17 L62 20 L52 23 Z"/>
        <circle class="eye" cx="47" cy="16" r="1.6"/>
        <line class="ln" x1="20" y1="41" x2="20" y2="47"/>
        <line class="ln" x1="34" y1="41" x2="34" y2="47"/>
        <g class="arm">
          <line class="ln" x1="34" y1="28" x2="22" y2="12"/>
          <rect class="hammer" x="16" y="6" width="12" height="7"/>
        </g>
      </g>
      <circle class="spark" cx="11" cy="9" r="2.2"/>
    </svg>`;
}

const LIVELLO_ANATRE = document.createElement("div");
LIVELLO_ANATRE.className = "anatre-layer";
LIVELLO_ANATRE.setAttribute("aria-hidden", "true");
document.body.appendChild(LIVELLO_ANATRE);

// Elementi che contengono testo, immagini o controlli: le anatre non ci devono finire sopra
const SELETTORE_CONTENUTO = "img, video, iframe, picture, canvas, button, input, textarea, select, a, h1, h2, h3, h4, h5, h6, p, li, label, td, th, figcaption, blockquote, code, pre, span, strong, em, time, summary";

function rettangoliContenuto() {
  const rett = [];
  document.querySelectorAll(SELETTORE_CONTENUTO).forEach((el) => {
    if (LIVELLO_ANATRE.contains(el) || el.closest(".splash")) return;
    // Un elemento conta solo se ha testo proprio o è un media/controllo
    const haTesto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() !== "");
    const èMedia = /^(IMG|VIDEO|IFRAME|PICTURE|CANVAS|BUTTON|INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    if (!haTesto && !èMedia) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    rett.push({
      x: r.left + window.scrollX,
      y: r.top + window.scrollY,
      w: r.width,
      h: r.height,
    });
  });
  return rett;
}

function sovrapposti(a, b, margine) {
  return (
    a.x < b.x + b.w + margine &&
    a.x + a.w + margine > b.x &&
    a.y < b.y + b.h + margine &&
    a.y + a.h + margine > b.y
  );
}

function disponeAnatre() {
  const larghezzaPagina = document.documentElement.clientWidth;
  const altezzaPagina = Math.max(document.documentElement.scrollHeight, window.innerHeight);
  LIVELLO_ANATRE.style.height = altezzaPagina + "px";
  LIVELLO_ANATRE.innerHTML = "";

  // Una anatra ogni ~700px di pagina, tra 3 e 10
  const quante = Math.min(10, Math.max(3, Math.round(altezzaPagina / 700)));
  const dimensione = Math.min(72, Math.max(44, larghezzaPagina * 0.07));
  const altezza = dimensione * (50 / 70);
  const occupati = rettangoliContenuto();
  const piazzate = [];

  for (let i = 0; i < quante; i++) {
    for (let tentativo = 0; tentativo < 120; tentativo++) {
      const candidato = {
        x: Math.random() * Math.max(0, larghezzaPagina - dimensione),
        y: Math.random() * Math.max(0, altezzaPagina - altezza),
        w: dimensione,
        h: altezza,
      };
      const libero =
        !occupati.some((r) => sovrapposti(candidato, r, 12)) &&
        !piazzate.some((p) => sovrapposti(candidato, p, 24));
      if (libero) {
        piazzate.push(candidato);
        const d = document.createElement("div");
        d.className = "anatra-pos";
        d.style.left = Math.round(candidato.x) + "px";
        d.style.top = Math.round(candidato.y) + "px";
        d.style.width = Math.round(dimensione) + "px";
        d.innerHTML = anatra((Math.random() * 0.6).toFixed(2));
        LIVELLO_ANATRE.appendChild(d);
        break;
      }
    }
  }
}

// Ricalcolo con un piccolo ritardo, così non gira a ogni micro-cambiamento
let timerAnatre;
function ricalcolaAnatre() {
  clearTimeout(timerAnatre);
  timerAnatre = setTimeout(disponeAnatre, 150);
}

window.addEventListener("load", ricalcolaAnatre);
window.addEventListener("resize", ricalcolaAnatre);
if ("ResizeObserver" in window) {
  new ResizeObserver(ricalcolaAnatre).observe(document.body);
}
ricalcolaAnatre();
