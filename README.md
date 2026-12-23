# ShyneMC

Proposta di restyling per il sito del server Minecraft [ShyneMC](https://playshynemc.github.io/shynemc/).
Pixel art 2D disegnata via codice, un file HTML per pagina, nessuna dipendenza a runtime.

- `index.html`: il sito pronto
- `admin/index.html`: pannello staff, con la Centrale (ticket e candidature ricevuti) e i Moduli (domande)
- `src/`: sorgenti. Testi in `page.html`, moduli predefiniti e dati in `store.js`, regole delle risposte in `check.js`, questionario in `form.js`, bacheca e ticket in `portal.js`, Centrale in `inbox.js`, stato del server in `status.js`, icone in `icons.js`, una scena per file in `scenes/`
- `server/`: API su Cloudflare Pages con database D1

## Rigenerare le pagine

```
npm install
npm run build
```

`API_URL` sceglie il server. Con `API_URL=` vuoto le pagine funzionano in modalità demo: i dati restano nel browser e l'accesso è `admin` / `admin`.

## Server

Password del pannello, almeno 12 caratteri. Vale dalla pubblicazione successiva:

```
cd server
npx wrangler pages secret put ADMIN_PASSWORD --project-name shynemc-api
npx wrangler pages deploy --branch main
```

Dopo una modifica a `worker.js`, prima di pubblicare: `node server/build.mjs`.

Prove in locale: crea `server/.dev.vars` con `ADMIN_PASSWORD` e `ORIGINS`, applica `schema.sql` con `wrangler d1 execute shynemc --local`, avvia `npx wrangler pages dev --port 8787`, poi `node server/test.mjs`.

## Dati

- Il server conserva le risposte ai moduli e i messaggi finché lo staff non li elimina. Gli indirizzi IP servono solo a limitare gli abusi: sono salvati come impronta e cancellati entro un giorno dall'ultima attività successiva.
- Chi invia una richiesta la rilegge dallo stesso browser, tramite una chiave segreta salvata lì.
- Lo stato del server di gioco arriva da api.mcstatus.io, con api.mcsrvstat.us come riserva.

Non affiliato a Mojang o Microsoft.
