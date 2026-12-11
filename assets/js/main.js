// Portfolio — script principale
// - carica i dati da data/*.json e li mostra nella pagina
// - menu mobile accessibile
// - comparsa allo scroll (IntersectionObserver, leggera)
// - rispetta prefers-reduced-motion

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

/* ---------- Comparsa allo scroll ---------- */
const osservatore = new IntersectionObserver(
  (voci) => {
    voci.forEach((voce) => {
      if (voce.isIntersecting) {
        voce.target.classList.add("is-visible", "glitch-in");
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

mostraLavori();
mostraPubblicazioni();
