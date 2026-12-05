# Plancia

Pannello per Home Assistant che si costruisce da solo dalle tue **aree, piani e dispositivi**. Nessun YAML.

## Novità v0.3.0
- **Modifica entità**: tasto matita in alto. Tocca una tessera per cambiare nome, icona e stanza, la ✕ per toglierla, ＋ Aggiungi per recuperare quelle tolte o nascoste da Home Assistant
- **Allarme nello stile di Plancia**: modalità, tastierino per il codice e messaggi, senza popup di Home Assistant
- **Energia**: solare in alto, rete a sinistra, casa a destra, **batteria sempre visibile in basso**, anche solo con la percentuale

## Novità v0.2.2

## Novità v0.2
- Grafica in **vetro in rilievo e semitrasparente**, con trasparenza, sfocatura e rilievo regolabili
- **Sfondo personalizzabile**: sfondi pronti (anche animato), tinta unita, sfumatura, immagine da link o caricata dal dispositivo
- **Tasto ⚙️ Impostazioni**: tema, sfondo, colore principale, carte, stanze e pagine visibili, sensori energia
- **Pagina Energia** con i flussi animati tra solare, rete, batteria e casa, più i totali di oggi

## Cosa fa
- Voce nella barra laterale, adatta a telefono e tablet
- **Home**: stanze divise per piano, temperatura, umidità, luci accese, aperture, riepilogo energia
- Pagine che compaiono solo se servono: **Energia, Luci, Clima, Tapparelle, Prese, Sicurezza**
- Tocco = comando, pressione lunga = dettagli di Home Assistant

## Perché funzioni bene
Assegna ogni dispositivo a un **area** e ogni area a un **piano**.
Per l'Energia, configura la pagina Energia di Home Assistant: Plancia ne legge i sensori. Altrimenti li cerca dai nomi, oppure li scegli in ⚙️ → Energia.

## Installazione
Aggiungi il repository in HACS come repository personalizzato (categoria Integrazione), scaricalo e riavvia.
Poi *Impostazioni → Dispositivi e servizi → Aggiungi integrazione → Plancia*.
Dopo un aggiornamento fai un ricaricamento forzato del browser (Ctrl+F5).

## Prossimi passi
Acqua e gas, meteo, telecamere, musica, salvaschermo.
