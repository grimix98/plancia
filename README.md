# Plancia

Pannello per Home Assistant che si costruisce da solo dalle tue **aree, piani e dispositivi**. Nessun YAML.

## Cosa fa (v0.1)
- Voce nella barra laterale, adatta a telefono e tablet, tema chiaro/scuro automatico
- **Home**: stanze divise per piano, temperatura, umidità, luci accese, aperture
- Pagine che compaiono solo se servono: **Luci, Clima, Tapparelle, Prese, Sicurezza**
- Tocco = comando, pressione lunga = dettagli di Home Assistant
- Luci: luminosità e colore; Clima: +/- e on/off; Tapparelle: su/stop/giù

## Perché funzioni bene
Assegna ogni dispositivo a un'**area** e ogni area a un **piano** (Impostazioni → Aree, zone ed etichette).
Le entità nascoste o di diagnostica vengono ignorate.

## Installazione
**Manuale:** copia la cartella `custom_components/plancia` in `/config/custom_components/`, riavvia Home Assistant,
poi *Impostazioni → Dispositivi e servizi → Aggiungi integrazione → Plancia*.

**Da GitHub (HACS / Marketplace):** pubblica questa cartella su un tuo repository e aggiungilo come repository personalizzato
(HACS) oppure con "Aggiungi da link" nel Marketplace della 2026.11. Poi aggiungi l'integrazione come sopra.

Dopo un aggiornamento fai un ricaricamento forzato del browser (Ctrl+F5).

## Prossimi passi
Pagine Energia e Meteo, stanze nascoste/riordinate dall'interfaccia, telecamere, musica.
