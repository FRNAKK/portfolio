// Portfolio — script principale
// Carica i dati da data/*.json e li mostra nella pagina.
// Il rendering è volutamente minimale: lo stile arriverà in una fase successiva.

document.getElementById("anno").textContent = new Date().getFullYear();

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
        (l) => `
        <article class="card">
          <h3>${l.titolo}</h3>
          <p>${l.descrizione}</p>
          ${l.link ? `<a href="${l.link}" target="_blank" rel="noopener">Apri</a>` : ""}
        </article>`
      )
      .join("");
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
        (p) => `
        <li>
          <strong>${p.titolo}</strong> — ${p.autori} (${p.anno})
          ${p.link ? `<a href="${p.link}" target="_blank" rel="noopener">link</a>` : ""}
        </li>`
      )
      .join("");
  } catch (e) {
    console.error(e);
  }
}

mostraLavori();
mostraPubblicazioni();
