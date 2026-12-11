// Sfondo glitch della sottopagina test.
// Tutto disegnato da zero con canvas: nessun codice o testo di terzi.
// Una scena di base resta ferma; ogni tanto arriva uno "scatto": alcune fasce
// orizzontali della scena vengono spostate per pochi fotogrammi, poi tutto torna fermo.
// Niente lampeggi a schermo intero, così resta leggibile e non affaticante.
// Con "riduci movimento" disegna solo la scena statica.

(function () {
  const canvas = document.querySelector(".bg-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const base = document.createElement("canvas"); // scena di base, disegnata una volta

  const FATTORE = 4; // ogni pixel del canvas copre 4x4 pixel dello schermo
  const FPS = 12;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Tavolozze: sfondo sempre quello del sito, cambiano gli accenti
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

  // Disegna la scena di base: fondo, blocchi tenui, linee e scanline
  function costruisciScena() {
    base.width = w;
    base.height = h;
    const b = base.getContext("2d");
    b.fillStyle = tavolozza.fondo;
    b.fillRect(0, 0, w, h);

    const blocchi = Math.round(casuale(10, 22));
    for (let i = 0; i < blocchi; i++) {
      b.globalAlpha = casuale(0.04, 0.12);
      b.fillStyle = accento();
      b.fillRect(
        Math.floor(casuale(0, w)),
        Math.floor(casuale(0, h)),
        Math.floor(casuale(3, w / 5)),
        Math.floor(casuale(1, h / 12))
      );
    }

    // Poche linee sottili e fisse
    const linee = Math.round(casuale(3, 6));
    for (let i = 0; i < linee; i++) {
      b.globalAlpha = casuale(0.2, 0.4);
      b.fillStyle = accento();
      b.fillRect(Math.floor(casuale(0, w)), Math.floor(casuale(0, h)), Math.floor(casuale(w / 10, w / 3)), 1);
    }

    // Scanline leggere
    b.globalAlpha = 0.06;
    b.fillStyle = "#ffffff";
    for (let y = 0; y < h; y += 2) b.fillRect(0, y, w, 1);

    b.globalAlpha = 1;
  }

  function ridimensiona() {
    w = Math.ceil(window.innerWidth / FATTORE);
    h = Math.ceil(window.innerHeight / FATTORE);
    canvas.width = w;
    canvas.height = h;
    costruisciScena();
  }

  // Un fotogramma: la scena base, più eventuali fasce spostate
  let fotogrammiScatto = 0;

  function disegna() {
    ctx.globalAlpha = 1;
    ctx.drawImage(base, 0, 0);

    if (fotogrammiScatto > 0) {
      const fasce = Math.round(casuale(3, 6));
      for (let i = 0; i < fasce; i++) {
        const altezza = Math.floor(casuale(2, 6));
        const y = Math.floor(casuale(0, h - altezza));
        const spostamento = Math.round(casuale(-w * 0.12, w * 0.12));
        // fascia della scena copiata e spostata in orizzontale
        ctx.drawImage(base, 0, y, w, altezza, spostamento, y, w, altezza);
        // bordo colorato sulla fascia spostata
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = accento();
        ctx.fillRect(spostamento < 0 ? w + spostamento : spostamento, y, 2, altezza);
        ctx.globalAlpha = 1;
      }
      fotogrammiScatto--;
    }
  }

  ridimensiona();
  disegna();

  if (prefersReducedMotion) return;

  window.addEventListener("resize", () => {
    ridimensiona();
    disegna();
  });

  // Tempo fra uno scatto e l'altro: 1.5–4 secondi, scatto di 2–4 fotogrammi
  let prossimoScatto = performance.now() + casuale(1500, 4000);
  let ultimo = 0;

  function ciclo(t) {
    requestAnimationFrame(ciclo);
    if (document.hidden || t - ultimo < 1000 / FPS) return;
    ultimo = t;

    if (fotogrammiScatto === 0 && t >= prossimoScatto) {
      fotogrammiScatto = Math.round(casuale(2, 4));
      prossimoScatto = t + casuale(1500, 4000);
    }
    disegna();
  }
  requestAnimationFrame(ciclo);
})();
