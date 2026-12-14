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
  // Tema vaporwave: fondo viola scuro, accenti rosa, ciano, viola e menta (niente bianco)
  const TAVOLOZZE = [
    { fondo: "14,6,26", accenti: ["#ff71ce", "#b967ff", "#01cdfe"] },
    { fondo: "14,6,26", accenti: ["#05ffa1", "#01cdfe", "#b967ff"] },
    { fondo: "14,6,26", accenti: ["#ff71ce", "#01cdfe", "#05ffa1"] },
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
  // dopo 5 secondi, se nessuno ha toccato l'anatra, compare un suggerimento che la segue
  // il suggerimento compare dopo 5 secondi sulla stessa pagina, oppure dopo 5 pressioni del pulsante
  const SUGGERIMENTO_DOPO_MS = 5000;
  const PRESSIONI_PER_SUGGERIMENTO = 5;
  const inizioPagina = performance.now();
  let pressioniRefresh = 0;
  try {
    pressioniRefresh = Number(sessionStorage.getItem("testRefresh") || 0);
  } catch (err) {
    pressioniRefresh = 0; // archiviazione non disponibile: le pressioni non si ricordano
  }
  let suggerimento = pressioniRefresh >= PRESSIONI_PER_SUGGERIMENTO;

  // ---- Puntatore: cursore o dito che trascina. Le particelle vicine ne sono attratte ----
  const puntatore = { x: 0, y: 0, vx: 0, vy: 0, attivo: false, premuto: false, tocco: false };
  const RAGGIO_CAMPO = 60; // in unità del canvas (circa 180 px a schermo)
  const FORZA_CAMPO = 0.06;

  function aggiornaPuntatore(clientX, clientY, tipo) {
    const x = clientX / FATTORE;
    const y = clientY / FATTORE;
    if (tipo === "down") {
      puntatore.premuto = true;
      puntatore.attivo = true;
    } else if (tipo === "up") {
      puntatore.premuto = false;
      if (puntatore.tocco) puntatore.attivo = false; // sul tocco il campo c'è solo mentre si trascina
    } else if (tipo === "leave") {
      puntatore.attivo = false;
    } else {
      // "move": il campo segue il movimento; il tocco conta solo mentre è premuto
      if (puntatore.tocco && !puntatore.premuto) return;
      puntatore.attivo = true;
      puntatore.vx = puntatore.vx * 0.6 + (x - puntatore.x) * 0.4;
      puntatore.vy = puntatore.vy * 0.6 + (y - puntatore.y) * 0.4;
    }
    puntatore.x = x;
    puntatore.y = y;
  }

  if (window.PointerEvent) {
    window.addEventListener("pointermove", (e) => {
      puntatore.tocco = e.pointerType === "touch";
      aggiornaPuntatore(e.clientX, e.clientY, "move");
    }, { passive: true });
    window.addEventListener("pointerdown", (e) => {
      puntatore.tocco = e.pointerType === "touch";
      aggiornaPuntatore(e.clientX, e.clientY, "down");
    }, { passive: true });
    window.addEventListener("pointerup", (e) => {
      aggiornaPuntatore(e.clientX, e.clientY, "up");
    }, { passive: true });
    window.addEventListener("pointercancel", () => aggiornaPuntatore(0, 0, "up"), { passive: true });
    document.addEventListener("pointerleave", () => aggiornaPuntatore(0, 0, "leave"));
  } else {
    // Browser senza eventi pointer: mouse e tocco separati
    window.addEventListener("mousemove", (e) => {
      puntatore.tocco = false;
      aggiornaPuntatore(e.clientX, e.clientY, "move");
    }, { passive: true });
    window.addEventListener("mousedown", (e) => {
      puntatore.tocco = false;
      aggiornaPuntatore(e.clientX, e.clientY, "down");
    }, { passive: true });
    window.addEventListener("mouseup", (e) => aggiornaPuntatore(e.clientX, e.clientY, "up"), { passive: true });
    window.addEventListener("touchstart", (e) => {
      const t = e.touches[0];
      puntatore.tocco = true;
      aggiornaPuntatore(t.clientX, t.clientY, "down");
    }, { passive: true });
    window.addEventListener("touchmove", (e) => {
      const t = e.touches[0];
      puntatore.tocco = true;
      aggiornaPuntatore(t.clientX, t.clientY, "move");
    }, { passive: true });
    window.addEventListener("touchend", () => aggiornaPuntatore(0, 0, "up"), { passive: true });
    window.addEventListener("touchcancel", () => aggiornaPuntatore(0, 0, "up"), { passive: true });
  }

  function creaParticelle() {
    const n = Math.min(260, Math.max(60, Math.round((w * h) / 350)));
    particelle = [];
    for (let i = 0; i < n; i++) {
      const vx = casuale(-0.4, 0.4);
      const vy = casuale(-1.4, -0.5); // salgono come pulviscolo, si vedono bene
      particelle.push({
        x: casuale(0, w),
        y: casuale(0, h),
        vx,
        vy,
        bvx: vx, // velocità di base: il campo le sposta, poi tornano lentamente
        bvy: vy,
        dim: intero(1, 2),
        colore: accento(),
        alfa: casuale(0.3, 0.9),
        anatra: false,
      });
    }
    // Una sola anatra per volta: stessa velocità e stessa scia delle particelle
    const p = particelle[Math.floor(Math.random() * particelle.length)];
    p.anatra = true;
    p.fase = casuale(0, Math.PI * 2);
  }

  // ---- Anatra disegnata sul canvas (stesso disegno della splash) ----
  // Il disegno è in unità di 70x50 (come il viewBox SVG), scalato a pochi pixel del canvas.
  const ANATRA_SCALA = 0.26; // 70 unità = 18 pixel del canvas (circa 55 px a schermo)

  function disegnaAnatra(p) {
    const dir = p.vx < 0 ? -1 : 1;
    const oscilla = Math.sin(tempo * 9 + p.fase); // martello su e giù a scatti, come la splash
    const angoloBraccio = (oscilla > 0 ? 25 : -35) * (Math.PI / 180);
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.scale(dir * ANATRA_SCALA, ANATRA_SCALA);
    ctx.translate(-35, -25);
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = p.colore;
    ctx.fillStyle = `rgb(${tavolozza.fondo})`;

    ctx.beginPath(); // coda
    ctx.moveTo(8, 30); ctx.lineTo(2, 24); ctx.lineTo(4, 34); ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.beginPath(); // corpo
    ctx.ellipse(28, 32, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.beginPath(); // testa
    ctx.arc(45, 18, 8, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ff2bd6"; // becco
    ctx.beginPath(); ctx.moveTo(52, 17); ctx.lineTo(62, 20); ctx.lineTo(52, 23); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#00f0ff"; // occhio
    ctx.beginPath(); ctx.arc(47, 16, 1.6, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = p.colore; // zampe
    ctx.beginPath(); ctx.moveTo(20, 41); ctx.lineTo(20, 47); ctx.moveTo(34, 41); ctx.lineTo(34, 47); ctx.stroke();

    ctx.save(); // braccio con martello
    ctx.translate(34, 28);
    ctx.rotate(angoloBraccio);
    ctx.translate(-34, -28);
    ctx.beginPath(); ctx.moveTo(34, 28); ctx.lineTo(22, 12); ctx.stroke();
    ctx.fillStyle = "#ff2bd6";
    ctx.fillRect(16, 6, 12, 7);
    ctx.restore();

    if (oscilla > 0) { // scintilla all'impatto
      ctx.fillStyle = "#ff2bd6";
      ctx.beginPath(); ctx.arc(11, 9, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Testo "FRNAKK HERE!" sopra l'anatra: segue la sua posizione, come le particelle
  function disegnaSuggerimento(p) {
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.font = "600 7px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = p.colore;
    ctx.fillText("FRNAKK HERE!", 0, -7);
    ctx.restore();
  }

  function creaAloni() {
    aloni = [0, 1, 2].map(() => ({
      x: casuale(0.2, 0.8) * w,
      y: casuale(0.2, 0.8) * h,
      raggio: casuale(w * 0.7, w * 1.1), // aloni grandi: una luce ampia, non una pallina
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
    // sovrapposizione normale (non "lighter"): i colori non si sommano fino al bianco
    ctx.globalCompositeOperation = "source-over";
    for (const a of aloni) {
      const x = a.x + Math.sin(tempo * a.velocita + a.fase) * w * 0.12;
      const y = a.y + Math.cos(tempo * a.velocita * 0.8 + a.fase) * h * 0.12;
      const g = ctx.createRadialGradient(x, y, 0, x, y, a.raggio);
      // sfumatura graduale su più punti, senza un bordo netto che faccia "palla"
      // più leggero: il centro resta colorato, non si schiarisce
      g.addColorStop(0, a.colore + "0a");
      g.addColorStop(0.35, a.colore + "06");
      g.addColorStop(0.7, a.colore + "03");
      g.addColorStop(1, a.colore + "00");
      ctx.fillStyle = g;
      ctx.fillRect(x - a.raggio, y - a.raggio, a.raggio * 2, a.raggio * 2);
    }

    // particelle
    // il movimento del puntatore si smorza ad ogni fotogramma
    puntatore.vx *= 0.85;
    puntatore.vy *= 0.85;

    for (const p of particelle) {
      // campo gravitazionale leggero: attrazione verso il puntatore e trascinamento nel movimento
      if (puntatore.attivo) {
        const dx = puntatore.x - p.x;
        const dy = puntatore.y - p.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        // le anatre hanno un campo più ampio e molto più forte: il cursore non le raggiunge
        const raggio = p.anatra ? RAGGIO_CAMPO * 2.2 : RAGGIO_CAMPO;
        // con mouse o trackpad l'anatra si allontana poco: il respingimento è ridotto a un quinto
        const intensita = p.anatra ? FORZA_CAMPO * 10 * (puntatore.tocco ? 1 : 0.2) : FORZA_CAMPO * 2;
        if (d < raggio && d > 0.5) {
          const forza = (1 - d / raggio) * intensita;
          // segno negativo: le particelle vicine al puntatore vengono respinte
          // sul tocco l'anatra segue la direzione dello strisciare del dito, non solo il singolo punto
          const trascina = p.anatra ? (puntatore.tocco ? 0.3 : 0.01) : 0.05;
          p.vx += -(dx / d) * forza + puntatore.vx * trascina * (1 - d / raggio);
          p.vy += -(dy / d) * forza + puntatore.vy * trascina * (1 - d / raggio);
        }
      }
      // velocità limitata (più alta per le anatre), poi ritorno lento alla deriva di base
      const velocitaMax = p.anatra ? 5 : 3;
      p.vx = Math.max(-velocitaMax, Math.min(velocitaMax, p.vx));
      p.vy = Math.max(-velocitaMax, Math.min(velocitaMax, p.vy));
      p.vx += (p.bvx - p.vx) * 0.015;
      p.vy += (p.bvy - p.vy) * 0.015;

      p.x += p.vx;
      p.y += p.vy;
      // a volte un salto di colpo, tipico del glitch
      if (Math.random() < 0.003) p.x += intero(-5, 5);
      if (p.anatra) {
        // l'anatra rimbalza sui bordi, senza uscire dallo schermo; la velocità resta la stessa
        const mezzaLarghezza = (70 * ANATRA_SCALA) / 2;
        const mezzaAltezza = (50 * ANATRA_SCALA) / 2;
        if (p.x < mezzaLarghezza) { p.x = mezzaLarghezza; p.vx = Math.abs(p.vx); p.bvx = Math.abs(p.bvx); }
        if (p.x > w - mezzaLarghezza) { p.x = w - mezzaLarghezza; p.vx = -Math.abs(p.vx); p.bvx = -Math.abs(p.bvx); }
        if (p.y < mezzaAltezza) { p.y = mezzaAltezza; p.vy = Math.abs(p.vy); p.bvy = Math.abs(p.bvy); }
        if (p.y > h - mezzaAltezza) { p.y = h - mezzaAltezza; p.vy = -Math.abs(p.vy); p.bvy = -Math.abs(p.bvy); }
      } else {
        if (p.y < -2) {
          p.y = h + 2;
          p.x = casuale(0, w);
        }
        if (p.x < -2) p.x = w + 2;
        if (p.x > w + 2) p.x = -2;
      }
      if (p.anatra) {
        ctx.globalAlpha = 0.95;
        disegnaAnatra(p);
        if (suggerimento) disegnaSuggerimento(p);
        continue;
      }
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

    // scanline leggere sopra a tutto: scure, non bianche, così non abbagliano su mobile
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = `rgb(${tavolozza.fondo})`;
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
    if (!suggerimento && performance.now() - inizioPagina > SUGGERIMENTO_DOPO_MS) suggerimento = true;

    if (fotogrammiStrappo === 0 && t >= prossimoStrappo) {
      tipoStrappo = intero(0, 2);
      fotogrammiStrappo = intero(3, 6);
      prossimoStrappo = t + casuale(800, 2500);
    }
    disegna();
  }
  requestAnimationFrame(ciclo);

// Tocco o clic solo sull'anatra: si torna alla home. Il resto della pagina non reagisce.
// Si usa pointerup/touchend (non "click"): su iOS e su alcuni browser mobili il click
// non arriva per elementi non cliccabili. Uno strisciare del dito non conta come tocco.
function anatraColpita(clientX, clientY) {
  const anatra = particelle.find((p) => p.anatra);
  if (!anatra) return false;
  // l'anatra è circa 18 px del canvas; si allarga un po' l'area per il dito
  const cx = clientX / FATTORE;
  const cy = clientY / FATTORE;
  return Math.hypot(cx - anatra.x, cy - anatra.y) <= 14;
}

let inizioTocco = null;
// La mira si decide al momento del tocco: appena il dito tocca, l'anatra viene respinta
// e al rilascio non sarebbe più sotto il dito.
function inizia(clientX, clientY) {
  inizioTocco = { x: clientX, y: clientY, colpita: anatraColpita(clientX, clientY) };
}
function termina(clientX, clientY, target) {
  if (!inizioTocco) return;
  const { x, y, colpita } = inizioTocco;
  inizioTocco = null;
  if (Math.hypot(clientX - x, clientY - y) > 12) return; // è uno strisciare, non un tocco
  if (target && target.closest && target.closest(".test-refresh")) return;
  if (colpita) {
    // segna l'ingresso: la home non rimanda più qui nella stessa sessione
    try {
      sessionStorage.setItem("ingresso", "1");
    } catch (err) {
      // senza archiviazione la home potrebbe rimandare qui: si accetta
    }
    location.href = "../index.html";
  }
}

if (window.PointerEvent) {
  window.addEventListener("pointerdown", (e) => inizia(e.clientX, e.clientY), { passive: true });
  window.addEventListener("pointerup", (e) => termina(e.clientX, e.clientY, e.target), { passive: true });
  window.addEventListener("pointercancel", () => (inizioTocco = null), { passive: true });
} else {
  window.addEventListener("touchstart", (e) => {
    const t = e.changedTouches[0];
    inizia(t.clientX, t.clientY);
  }, { passive: true });
  window.addEventListener("touchend", (e) => {
    const t = e.changedTouches[0];
    termina(t.clientX, t.clientY, e.target);
  }, { passive: true });
  window.addEventListener("mousedown", (e) => inizia(e.clientX, e.clientY), { passive: true });
  window.addEventListener("mouseup", (e) => termina(e.clientX, e.clientY, e.target), { passive: true });
}

})();

// Il pulsante aggiorna la pagina: lo sfondo viene ricostruito con colori e forme nuovi
document.querySelector(".test-refresh")?.addEventListener("click", (e) => {
  e.stopPropagation(); // il pulsante non porta alla home
  // ogni pressione si ricorda nella sessione: dopo 5 il suggerimento compare subito
  try {
    const n = Number(sessionStorage.getItem("testRefresh") || 0) + 1;
    sessionStorage.setItem("testRefresh", String(n));
  } catch (err) {
    // senza archiviazione il conteggio non regge: si ricarica lo stesso
  }
  location.reload();
});

