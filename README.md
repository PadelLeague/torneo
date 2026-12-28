# Torneo a coppie

Tabellone per 9 o 10 giocatori su due campi: le coppie ruotano a ogni turno, si segnano i game e la classifica individuale si aggiorna da sola. I nomi si cambiano dalla pagina, nella sezione Nomi.

## Pubblicare la pagina

Su GitHub: **Settings → Pages → Deploy from a branch → main, / (root) → Save**. Dopo un minuto o due la pagina è su <https://padelleague.github.io/torneo/>.

## Condividere i risultati dal vivo

Senza questo passaggio i risultati restano sul telefono di chi li inserisce.

1. Su <https://console.firebase.google.com> crea un progetto (Analytics non serve).
2. Apri **Realtime Database**, crea il database in Europa, in modalità bloccata.
3. Nella scheda **Regole** incolla il contenuto di `regole-firebase.json` e pubblica.
4. Copia l'indirizzo del database in `config.js`.

Con queste regole chiunque abbia il link può vedere e modificare nomi e risultati. Usa solo nomi o soprannomi.

## File

- `index.html`: pagina, calendari e classifica
- `dati.js`: salvataggio e aggiornamento dal vivo
- `config.js`: indirizzo del database
- `regole-firebase.json`: regole di accesso
