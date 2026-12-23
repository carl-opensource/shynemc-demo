# ShyneMC, demo

Proposta di restyling per il sito del server Minecraft [ShyneMC](https://playshynemc.github.io/shynemc/).
Pixel art 2D disegnata via codice, un file HTML per pagina, nessuna dipendenza a runtime.

- `index.html`: il sito pronto
- `admin/index.html`: pannello staff per candidature e ticket
- `src/`: sorgenti. Testi in `page.html`, moduli predefiniti in `store.js`, questionario in `form.js`, bacheca e ticket in `portal.js`, stato del server in `status.js`, effetti in `fx.js`, icone in `icons.js`, una scena per file in `scenes/`

## Limiti della demo

- Non c'è un server: moduli, risposte e impostazioni restano nel `localStorage` del browser che li crea. Chi compila da un altro dispositivo non compare nel pannello.
- L'accesso ad `/admin` è controllato nella pagina, quindi non protegge nulla. Prima dell'uso reale servono un database e un login lato server.
- Lo stato del server arriva da api.mcstatus.io, con api.mcsrvstat.us come riserva.

Per rigenerare le pagine:

```
npm install
npm run build
```

Non affiliato a Mojang o Microsoft.
