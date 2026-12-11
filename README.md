# Portfolio — Gabriele Franchino

Landing page personale che raccoglie lavori e pubblicazioni.

## Struttura

```
portfolio/
├── index.html            # Landing page (home)
├── lavori/
│   └── index.html        # Pagina di dettaglio dei lavori
├── pubblicazioni/
│   └── index.html        # Elenco delle pubblicazioni
├── data/
│   ├── lavori.json       # Contenuto dei lavori (modificabile senza toccare l'HTML)
│   └── pubblicazioni.json# Contenuto delle pubblicazioni
├── assets/
│   ├── css/style.css     # Stili (da definire)
│   ├── js/main.js        # Carica i dati JSON e li mostra nella pagina
│   └── img/              # Immagini
└── README.md
```

## Come aggiornare i contenuti

- Lavori: modifica `data/lavori.json`
- Pubblicazioni: modifica `data/pubblicazioni.json`

## Anteprima locale

Il caricamento dei JSON richiede un piccolo server locale (non basta aprire il file):

```
npx serve .
```

## Stato

- [x] Struttura del progetto
- [ ] Stile grafico
- [ ] Contenuti reali
- [ ] Pubblicazione su GitHub Pages
