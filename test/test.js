// Sfondo glitch della sottopagina test.
// Tutto disegnato da zero con canvas: nessun codice o testo di terzi.
// Ogni caricamento della pagina sceglie una tavolozza diversa.
// Con "riduci movimento" disegna un solo fotogramma statico.

(function () {
  const canvas = document.querySelector(".bg-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const FATTORE = 4; // ogni pixel del canvas copre 4x4 pixel dello schermo
  const FPS = 12;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Tavolozze: il colore di fondo è sempre quello del sito, cambiano gli accenti
  const TAVOLOZZE = [
    { fondo: "#07080c", accenti: ["#00f0ff", "#ff2bd6"] },
    { fondo: "#07080c", accenti: ["#00f0ff", "#e6e8ef"] },
    { fondo: "#07080c", accenti: ["#ff2bd6", "#8a90a2"] },
  ];
  const tavolozza = TAVOLOZZE[Math.floor(Math.random() * TAVOLOZZE.length)];

  const casuale = (min, max) => min + Math.random() * (max - min);
  const accento = () => tavolozza.accenti[Math.floor(Math.random() * tavolozza.accenti.length)];

  let w = 0;
  let h = 0;

  function ridimensiona() {
    w = Math.ceil(window.innerWidth / FATTORE);
    h = Math.ceil(window.innerHeight / FATTORE);
    canvas.width = w;
    canvas.height = h;
  }

  function disegna() {
    ctx.globalAlpha = 1;
    ctx.fillStyle = tavolozza.fondo;
    ctx.fillRect(0, 0, w, h);

    // Blocchi di colore sparsi
    const blocchi = Math.round(casuale(15, 35));
    for (let i = 0; i < blocchi; i++) {
      ctx.globalAlpha = casuale(0.05, 0.25);
      ctx.fillStyle = accento();
      ctx.fillRect(
        Math.floor(casuale(0, w)),
        Math.floor(casuale(0, h)),
        Math.floor(casuale(2, w / 4)),
        Math.floor(casuale(1, h / 10))
      );
    }

    // Fasce orizzontali "spostate", tipiche del glitch
    const fasce = Math.round(casuale(2, 6));
    for (let i = 0; i < fasce; i++) {
      const y = Math.floor(casuale(0, h));
      const altezza = Math.floor(casuale(1, 4));
      const inizio = Math.floor(casuale(-w / 6, w));
      ctx.globalAlpha = casuale(0.4, 0.8);
      ctx.fillStyle = accento();
      ctx.fillRect(inizio, y, Math.floor(casuale(w / 8, w / 2)), altezza);
    }

    // Rumore: pixel singoli
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = tavolozza.accenti[0];
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(Math.floor(casuale(0, w)), Math.floor(casuale(0, h)), 1, 1);
    }

    ctx.globalAlpha = 1;
  }

  ridimensiona();
  disegna();

  if (prefersReducedMotion) return;

  window.addEventListener("resize", () => {
    ridimensiona();
    disegna();
  });

  // Animazione a scatti, ferma quando la scheda non è visibile
  let ultimo = 0;
  function ciclo(t) {
    requestAnimationFrame(ciclo);
    if (document.hidden || t - ultimo < 1000 / FPS) return;
    ultimo = t;
    disegna();
  }
  requestAnimationFrame(ciclo);
})();
