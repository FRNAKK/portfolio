// Sfondo della sottopagina test.
// Tutto disegnato da zero con canvas: nessun codice o testo di terzi.
// Un campo di particelle che scorre in continuo, con scie e aloni fluidi che si muovono lenti.
// Ogni tanto le particelle "saltano" di colpo e arriva uno strappo glitch
// (fascia spostata, colonna spostata o immagine sdoppiata) per pochi fotogrammi.
// Niente lampeggi a schermo intero: i cambi di luminosità sono graduali.
// Con "riduci movimento" disegna un solo fotogramma statico.

(function () {
  const canvas = document.querySelector(".bg-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const snap = document.createElement("canvas"); // copia per gli strappi glitch

  const FATTORE = 3; // ogni pixel del canvas copre 3x3 pixel dello schermo
  const FPS = 30;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Tavolozze: sfondo sempre quello del sito, cambiano gli accenti
  const TAVOLOZZE = [
    { fondo: "7,8,12", accenti: ["#00f0ff", "#ff2bd6", "#e6e8ef"] },
    { fondo: "7,8,12", accenti: ["#00f0ff", "#8a90a2"] },
    { fondo: "7,8,12", accenti: ["#ff2bd6", "#e6e8ef", "#8a90a2"] },
  ];
  const tavolozza = TAVOLOZZE[Math.floor(Math.random() * TAVOLOZZE.length)];

  const casuale = (min, max) => min + Math.random() * (max - min);
  const intero = (min, max) => Math.floor(casuale(min, max + 1));
  const accento = () => tavolozza.accenti[Math.floor(Math.random() * tavolozza.accenti.length)];

  let w = 0;
  let h = 0;
  let particelle = [];
  let aloni = [];
  let tempo = 0;

  function creaParticelle() {
    const n = Math.min(260, Math.max(60, Math.round((w * h) / 350)));
    particelle = [];
    for (let i = 0; i < n; i++) {
      particelle.push({
        x: casuale(0, w),
        y: casuale(0, h),
        vx: casuale(-0.4, 0.4),
        vy: casuale(-1.4, -0.5), // salgono come pulviscolo, si vedono bene
        dim: intero(1, 2),
        colore: accento(),
        alfa: casuale(0.3, 0.9),
      });
    }
  }

  function creaAloni() {
    aloni = [0, 1, 2].map(() => ({
      x: casuale(0.2, 0.8) * w,
      y: casuale(0.2, 0.8) * h,
      raggio: casuale(w * 0.25, w * 0.5),
      fase: casuale(0, Math.PI * 2),
      velocita: casuale(0.3, 0.6),
      colore: accento(),
    }));
  }

  function ridimensiona() {
    w = Math.ceil(window.innerWidth / FATTORE);
    h = Math.ceil(window.innerHeight / FATTORE);
    canvas.width = w;
    canvas.height = h;
    snap.width = w;
    snap.height = h;
    creaParticelle();
    creaAloni();
  }

  // ---- Strappi glitch: brevi, poi il campo torna normale ----
  let fotogrammiStrappo = 0;
  let tipoStrappo = 0;
  let prossimoStrappo = 0;

  function strappo() {
    snap.getContext("2d").drawImage(canvas, 0, 0);
    const sn = snap.getContext("2d");
    if (tipoStrappo === 0) {
      // fasce orizzontali spostate
      const n = intero(3, 6);
      for (let i = 0; i < n; i++) {
        const altezza = intero(2, 5);
        const y = intero(0, Math.max(0, h - altezza));
        const dx = Math.round(casuale(-w * 0.1, w * 0.1));
        ctx.drawImage(snap, 0, y, w, altezza, dx, y, w, altezza);
      }
    } else if (tipoStrappo === 1) {
      // colonne verticali spostate
      const n = intero(3, 6);
      for (let i = 0; i < n; i++) {
        const larghezza = intero(2, 5);
        const x = intero(0, Math.max(0, w - larghezza));
        const dy = Math.round(casuale(-h * 0.07, h * 0.07));
        ctx.drawImage(snap, x, 0, larghezza, h, x, dy, larghezza, h);
      }
    } else {
      // immagine sdoppiata con una riga colorata
      ctx.globalAlpha = 0.5;
      ctx.drawImage(snap, 2, 0);
      ctx.drawImage(snap, -2, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = accento();
      ctx.fillRect(0, intero(0, h - 1), w, 1);
    }
    void sn;
  }

  // ---- Un fotogramma ----
  function disegna() {
    // scie: si copre il fotogramma precedente con un velo quasi trasparente
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `rgba(${tavolozza.fondo},0.22)`;
    ctx.fillRect(0, 0, w, h);

    // aloni fluidi che si muovono lenti
    ctx.globalCompositeOperation = "lighter";
    for (const a of aloni) {
      const x = a.x + Math.sin(tempo * a.velocita + a.fase) * w * 0.12;
      const y = a.y + Math.cos(tempo * a.velocita * 0.8 + a.fase) * h * 0.12;
      const g = ctx.createRadialGradient(x, y, 0, x, y, a.raggio);
      g.addColorStop(0, a.colore + "22");
      g.addColorStop(1, a.colore + "00");
      ctx.fillStyle = g;
      ctx.fillRect(x - a.raggio, y - a.raggio, a.raggio * 2, a.raggio * 2);
    }

    // particelle
    for (const p of particelle) {
      p.x += p.vx;
      p.y += p.vy;
      // a volte un salto di colpo, tipico del glitch
      if (Math.random() < 0.003) p.x += intero(-5, 5);
      if (p.y < -2) {
        p.y = h + 2;
        p.x = casuale(0, w);
      }
      if (p.x < -2) p.x = w + 2;
      if (p.x > w + 2) p.x = -2;
      ctx.globalAlpha = p.alfa;
      ctx.fillStyle = p.colore;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.dim, p.dim);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    // strappo glitch, se in corso
    if (fotogrammiStrappo > 0) {
      strappo();
      fotogrammiStrappo--;
    }

    // scanline leggere sopra a tutto
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = "#ffffff";
    for (let y = 0; y < h; y += 2) ctx.fillRect(0, y, w, 1);
    ctx.globalAlpha = 1;
  }

  ridimensiona();
  // primo fotogramma pieno, così lo sfondo non parte vuoto
  ctx.fillStyle = `rgb(${tavolozza.fondo})`;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) disegna();

  if (prefersReducedMotion) return;

  window.addEventListener("resize", () => {
    ridimensiona();
  });

  prossimoStrappo = performance.now() + casuale(800, 2500);
  let ultimo = 0;

  function ciclo(t) {
    requestAnimationFrame(ciclo);
    if (document.hidden || t - ultimo < 1000 / FPS) return;
    ultimo = t;
    tempo += 0.02;

    if (fotogrammiStrappo === 0 && t >= prossimoStrappo) {
      tipoStrappo = intero(0, 2);
      fotogrammiStrappo = intero(3, 6);
      prossimoStrappo = t + casuale(800, 2500);
    }
    disegna();
  }
  requestAnimationFrame(ciclo);
})();
