// Sfondo glitch della sottopagina test.
// Tutto disegnato da zero con canvas: nessun codice o testo di terzi.
// Una scena di base resta ferma. Ogni 1,5–4 secondi arriva uno "scatto" di 2–4 fotogrammi,
// e ogni scatto usa uno stile diverso scelto a caso:
//   1. fasce orizzontali spostate
//   2. colonne verticali spostate
//   3. blocchi pixel copiati da un altro punto
//   4. separazione cromatica (immagine sdoppiata)
//   5. statico TV leggero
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
  const intero = (min, max) => Math.floor(casuale(min, max + 1));
  const accento = () => tavolozza.accenti[Math.floor(Math.random() * tavolozza.accenti.length)];

  let w = 0;
  let h = 0;

  // Scena di base: fondo, blocchi tenui, linee e scanline
  function costruisciScena() {
    base.width = w;
    base.height = h;
    const b = base.getContext("2d");
    b.fillStyle = tavolozza.fondo;
    b.fillRect(0, 0, w, h);

    const blocchi = intero(10, 22);
    for (let i = 0; i < blocchi; i++) {
      b.globalAlpha = casuale(0.04, 0.12);
      b.fillStyle = accento();
      b.fillRect(intero(0, w), intero(0, h), intero(3, w / 5), intero(1, h / 12));
    }

    const linee = intero(3, 6);
    for (let i = 0; i < linee; i++) {
      b.globalAlpha = casuale(0.2, 0.4);
      b.fillStyle = accento();
      b.fillRect(intero(0, w), intero(0, h), intero(w / 10, w / 3), 1);
    }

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

  // ---- Stili di scatto. Ognuno disegna sopra la scena di base già copiata sul canvas. ----

  // 1. Fasce orizzontali spostate
  function fasceOrizzontali() {
    const n = intero(3, 6);
    for (let i = 0; i < n; i++) {
      const altezza = intero(2, 6);
      const y = intero(0, h - altezza);
      const dx = Math.round(casuale(-w * 0.12, w * 0.12));
      ctx.drawImage(base, 0, y, w, altezza, dx, y, w, altezza);
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = accento();
      ctx.fillRect(dx < 0 ? w + dx : dx, y, 2, altezza);
      ctx.globalAlpha = 1;
    }
  }

  // 2. Colonne verticali spostate
  function colonneVerticali() {
    const n = intero(3, 7);
    for (let i = 0; i < n; i++) {
      const larghezza = intero(2, 6);
      const x = intero(0, w - larghezza);
      const dy = Math.round(casuale(-h * 0.08, h * 0.08));
      ctx.drawImage(base, x, 0, larghezza, h, x, dy, larghezza, h);
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = accento();
      ctx.fillRect(x, dy < 0 ? h + dy : dy, larghezza, 1);
      ctx.globalAlpha = 1;
    }
  }

  // 3. Blocchi pixel copiati da un altro punto dello schermo
  function blocchiPixel() {
    const n = intero(6, 12);
    for (let i = 0; i < n; i++) {
      const lato = intero(3, 10);
      const x = intero(0, w - lato);
      const y = intero(0, h - lato);
      const sx = intero(0, w - lato);
      const sy = intero(0, h - lato);
      ctx.drawImage(base, sx, sy, lato, lato, x, y, lato, lato);
    }
  }

  // 4. Separazione cromatica: due copie sfalsate, come un'immagine sdoppiata
  function separazioneCromatica() {
    const s = intero(1, 3);
    ctx.globalAlpha = 0.45;
    ctx.drawImage(base, s, 0);
    ctx.drawImage(base, -s, 0);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = accento();
    ctx.fillRect(0, intero(0, h), w, intero(1, 3));
    ctx.globalAlpha = 1;
  }

  // 5. Statico TV leggero: pixel sparsi su poche righe
  function statico() {
    const righe = intero(4, 10);
    for (let i = 0; i < righe; i++) {
      const y = intero(0, h - 1);
      ctx.globalAlpha = casuale(0.2, 0.5);
      ctx.fillStyle = accento();
      for (let x = 0; x < w; x += intero(2, 5)) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  const STILI = [fasceOrizzontali, colonneVerticali, blocchiPixel, separazioneCromatica, statico];
  let stileScelto = STILI[0];

  // ---- Ciclo di disegno ----

  let fotogrammiScatto = 0;

  function disegna() {
    ctx.globalAlpha = 1;
    ctx.drawImage(base, 0, 0);
    if (fotogrammiScatto > 0) {
      stileScelto();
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

  let prossimoScatto = performance.now() + casuale(1500, 4000);
  let ultimo = 0;

  function ciclo(t) {
    requestAnimationFrame(ciclo);
    if (document.hidden || t - ultimo < 1000 / FPS) return;
    ultimo = t;

    if (fotogrammiScatto === 0 && t >= prossimoScatto) {
      // ogni scatto sceglie uno stile diverso da quello precedente
      let nuovo;
      do {
        nuovo = STILI[intero(0, STILI.length - 1)];
      } while (nuovo === stileScelto && STILI.length > 1);
      stileScelto = nuovo;
      fotogrammiScatto = intero(2, 4);
      prossimoScatto = t + casuale(1500, 4000);
    }
    disegna();
  }
  requestAnimationFrame(ciclo);
})();
