# Torneo a coppie

Tabellone da 4 a 16 giocatori e da 1 a 3 campi: le coppie ruotano a ogni turno, si segnano i game e la classifica individuale si aggiorna da sola. I nomi si cambiano dalla pagina, nella sezione Nomi.

## Pubblicare la pagina

Su GitHub: **Settings → Pages → Deploy from a branch → main, / (root) → Save**. Dopo un minuto o due la pagina è su <https://padelleague.github.io/torneo/>.

## Salvare i risultati

Nomi e punteggi stanno nel file `risultati.json` del ramo `dati`. Chi segna i punti collega il proprio telefono una volta sola:

1. Crea un [fine-grained token](https://github.com/settings/personal-access-tokens/new) valido solo per questa repository, con permesso **Contents: Read and write** e scadenza breve.
2. Apri la pagina, sezione **Nomi → Chi segna i punti**, incolla la chiave e premi **Collega**.

La chiave resta nel browser di quel telefono. Non va scritta nei file della repository né condivisa.

Chi apre il link senza chiave vede i risultati in sola lettura, anche con qualche minuto di ritardo. Nomi e punteggi sono pubblici e restano nella cronologia: meglio usare soprannomi.

## File

- `index.html`: pagina, calendari e classifica
- `dati.js`: lettura e salvataggio su GitHub
- `config.js`: repository, ramo e nome del file
