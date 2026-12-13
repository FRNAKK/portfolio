// Anatre decorative che martellano, in loop, sparse per il sito.
// Stesso disegno della splash (main.js usa anatra() da qui).
// Le anatre sono sfasate tra loro con "ritardo", così non si muovono all'unisono.
// Con "riduci movimento" le animazioni si fermano (vedi CSS .duck-strip).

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

// Inserisce una fila di anatre in fondo a ogni contenitore indicato
function aggiungiFila(selettore, quante) {
  document.querySelectorAll(selettore).forEach((contenitore) => {
    const fila = document.createElement("div");
    fila.className = "duck-strip";
    fila.setAttribute("aria-hidden", "true");
    let html = "";
    for (let i = 0; i < quante; i++) html += anatra((i * 0.2).toFixed(1));
    fila.innerHTML = html;
    contenitore.appendChild(fila);
  });
}

aggiungiFila(".hero", 2);
aggiungiFila(".site-footer", 3);
aggiungiFila(".test-panel", 3);
