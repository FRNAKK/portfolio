// Portfolio — script principale
// - carica i dati da data/*.json e li mostra nella pagina
// - menu mobile accessibile
// - comparsa allo scroll (IntersectionObserver, leggera)
// - effetti glitch: testo che si "decodifica", scossa casuale, flash a schermo
// - rispetta prefers-reduced-motion (in quel caso gli effetti JS non partono)

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.getElementById("anno").textContent = new Date().getFullYear();

/* ---------- Menu mobile ---------- */
const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("site-nav");

function impostaMenu(aperto) {
  toggle.setAttribute("aria-expanded", String(aperto));
  toggle.setAttribute("aria-label", aperto ? "Chiudi il menu" : "Apri il menu");
  toggle.textContent = aperto ? "Chiudi" : "Menu";
  nav.classList.toggle("is-open", aperto);
}

toggle.addEventListener("click", () => {
  impostaMenu(toggle.getAttribute("aria-expanded") !== "true");
});

// Chiude il menu quando si sceglie una voce o si preme Esc
nav.addEventListener("click", (e) => {
  if (e.target.tagName === "A") impostaMenu(false);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") impostaMenu(false);
});

/* ---------- Effetti glitch ---------- */

// Overlay per il flash a schermo intero
const overlay = document.createElement("div");
overlay.className = "glitch-overlay";
overlay.setAttribute("aria-hidden", "true");
document.body.appendChild(overlay);

function flashSchermo() {
  if (prefersReducedMotion) return;
  overlay.classList.remove("is-active");
  void overlay.offsetWidth; // riavvia l'animazione
  overlay.classList.add("is-active");
}

// Il testo cambia caratteri per un attimo e poi si "stabilizza"
const CARATTERI = "!<>-_\\/[]{}=+*^?#%&@";

function decodifica(el) {
  if (prefersReducedMotion || el.dataset.busy) return;
  const finale = el.textContent;
  el.dataset.busy = "1";
  let frame = 0;
  const frames = 16;

  const id = setInterval(() => {
    const risolti = Math.floor((frame / frames) * finale.length);
    el.textContent = finale
      .split("")
      .map((c, i) => {
        if (c === " " || i < risolti) return c;
        return CARATTERI[Math.floor(Math.random() * CARATTERI.length)];
      })
      .join("");
    frame++;
    if (frame > frames) {
      clearInterval(id);
      el.textContent = finale;
      delete el.dataset.busy;
    }
  }, 40);
}

// Scossa casuale del nome in home, ogni 6–14 secondi; il flash è più raro
function scossaCasuale() {
  const titolo = document.querySelector(".hero h1");
  if (!titolo) return;
  titolo.classList.add("jolt");
  setTimeout(() => titolo.classList.remove("jolt"), 350);
  if (Math.random() < 0.15) flashSchermo();
  setTimeout(scossaCasuale, 6000 + Math.random() * 8000);
}

if (!prefersReducedMotion) {
  setTimeout(scossaCasuale, 3000);
}

// Rimuove la classe jolt a fine animazione, così può ripartire al click
document.addEventListener("animationend", (e) => {
  e.target.classList.remove("jolt");
});

// Clic su una card: piccola scossa
document.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (card && !prefersReducedMotion) {
    card.classList.remove("jolt");
    void card.offsetWidth;
    card.classList.add("jolt");
  }
});

// Easter egg: digitando "glitch" ovunque, la pagina si disturba
let buffer = "";
document.addEventListener("keydown", (e) => {
  if (e.key.length !== 1) return;
  buffer = (buffer + e.key.toLowerCase()).slice(-6);
  if (buffer === "glitch") {
    flashSchermo();
    document.querySelectorAll("h2").forEach((h, i) => setTimeout(() => decodifica(h), i * 120));
    document.querySelectorAll(".card").forEach((c) => {
      c.classList.remove("jolt");
      void c.offsetWidth;
      c.classList.add("jolt");
    });
    buffer = "";
  }
});

/* ---------- Comparsa allo scroll ---------- */
const osservatore = new IntersectionObserver(
  (voci) => {
    voci.forEach((voce) => {
      if (voce.isIntersecting) {
        voce.target.classList.add("is-visible", "glitch-in");
        const titolo = voce.target.querySelector("h2");
        if (titolo) decodifica(titolo);
        osservatore.unobserve(voce.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
);

function osserva(elementi) {
  elementi.forEach((el) => {
    if (prefersReducedMotion) {
      el.classList.add("is-visible");
    } else {
      osservatore.observe(el);
    }
  });
}

document.querySelectorAll(".reveal").forEach((el) => {
  if (prefersReducedMotion) el.classList.add("is-visible");
  else osservatore.observe(el);
});

/* ---------- Dati ---------- */
async function caricaJson(percorso) {
  const risposta = await fetch(percorso);
  if (!risposta.ok) throw new Error(`Errore nel caricamento di ${percorso}`);
  return risposta.json();
}

async function mostraLavori() {
  const contenitore = document.getElementById("lista-lavori");
  try {
    const lavori = await caricaJson("data/lavori.json");
    contenitore.innerHTML = lavori
      .map(
        (l, i) => `
        <article class="card reveal" style="transition-delay:${Math.min(i * 80, 320)}ms">
          <h3>${l.titolo}</h3>
          <p>${l.descrizione}</p>
          ${l.link ? `<a href="${l.link}" target="_blank" rel="noopener">Apri →</a>` : ""}
        </article>`
      )
      .join("");
    osserva(contenitore.querySelectorAll(".reveal"));
  } catch (e) {
    console.error(e);
  }
}

async function mostraPubblicazioni() {
  const contenitore = document.getElementById("lista-pubblicazioni");
  try {
    const pubblicazioni = await caricaJson("data/pubblicazioni.json");
    contenitore.innerHTML = pubblicazioni
      .map(
        (p, i) => `
        <li class="reveal" style="transition-delay:${Math.min(i * 80, 320)}ms">
          <strong>${p.titolo}</strong> — ${p.autori} (${p.anno})
          ${p.link ? `<a href="${p.link}" target="_blank" rel="noopener">link →</a>` : ""}
        </li>`
      )
      .join("");
    osserva(contenitore.querySelectorAll(".reveal"));
  } catch (e) {
    console.error(e);
  }
}

/* ---------- Splash screen ---------- */
// Schermata iniziale: nome glitch + caricamento, poi si entra nel sito.
// Si salta solo con Invio, Spazio o Esc. Non parte con "riduci movimento".
// Un'anatra minimal (SVG) che martella. "ritardo" sfasa le anatre tra loro.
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

function avviaSplash() {
  if (prefersReducedMotion) return;

  const splash = document.createElement("div");
  splash.className = "splash";
  splash.innerHTML = `
    <div class="splash-inner">
      <h1 class="splash-name glitch" data-text="FRNAKKING YOUR PAGE">FRNAKKING YOUR PAGE</h1>
      <div class="splash-build" aria-hidden="true">
        <span style="height:24px"></span><span style="height:44px"></span><span style="height:34px"></span><span style="height:58px"></span><span style="height:40px"></span>
      </div>
      <div class="splash-ducks" aria-hidden="true">${anatra(0)}${anatra(0.2)}${anatra(0.4)}</div>
      <div class="splash-ground" aria-hidden="true"></div>
      <p class="splash-status"><span>CARICAMENTO </span><span class="splash-bar"></span> <span class="splash-pct">0%</span></p>
    </div>`;
  document.body.prepend(splash);
  document.body.classList.add("splash-open");

  const nome = splash.querySelector(".splash-name");
  const barra = splash.querySelector(".splash-bar");
  const percentuale = splash.querySelector(".splash-pct");
  const LARGHEZZA_BARRA = 20;

  const blocchi = splash.querySelectorAll(".splash-build span");

  function aggiorna(p) {
    // ogni blocco del sito compare quando la barra supera la sua soglia
    blocchi.forEach((b, i) => b.classList.toggle("is-built", p >= (i + 1) / (blocchi.length + 1)));
    const piene = Math.round(p * LARGHEZZA_BARRA);
    barra.textContent = "█".repeat(piene) + "░".repeat(LARGHEZZA_BARRA - piene);
    percentuale.textContent = Math.round(p * 100) + "%";
  }

  let chiuso = false;
  let timer;

  function chiudi() {
    if (chiuso) return;
    chiuso = true;
    clearInterval(timer);
    aggiorna(1);
    splash.classList.add("is-exit");
    setTimeout(() => {
      splash.remove();
      document.body.classList.remove("splash-open");
    }, 500);
    document.removeEventListener("keydown", tasto);
  }

  function tasto(e) {
    if (["Enter", " ", "Escape"].includes(e.key)) chiudi();
  }

  const RITARDO = 600; // tempo in cui il nome si "decodifica"
  const DURATA = 1400; // tempo della barra di caricamento
  const inizio = performance.now();

  decodifica(nome);
  aggiorna(0);
  timer = setInterval(() => {
    const t = performance.now() - inizio - RITARDO;
    aggiorna(Math.min(Math.max(t / DURATA, 0), 1));
    if (t >= DURATA) chiudi();
  }, 30);

  document.addEventListener("keydown", tasto);
}

avviaSplash();

mostraLavori();
mostraPubblicazioni();
