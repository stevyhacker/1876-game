# Objava zbirke

[Stranica sa igrama](https://stevan.bogosavljevic.me/games/) je dio [ličnog sajta](https://github.com/stevyhacker/stevyhacker.github.io/tree/master/public/games). Kratka adresa [play.bogosavljevic.me](https://play.bogosavljevic.me/) vodi na tu stranicu. Svaka igra se otvara direktno na svom linku.

| Igra | Nova adresa | Prvobitna adresa |
| --- | --- | --- |
| Vučji do | [/vucji-do](https://play.bogosavljevic.me/vucji-do) | [Vučji do · 1876](https://vucji-do-1876.stevyhacker.workers.dev/) |
| Odbrana | [/odbrana](https://play.bogosavljevic.me/odbrana) | [Odbrana · 1876](https://odbrana-1876.stevyhacker.workers.dev/) |
| Galop | [/galop](https://play.bogosavljevic.me/galop) | [Galop · 1876](https://galop-1876.stevyhacker.workers.dev/) |

Rezultati se čuvaju u pregledaču za adresu na kojoj je igra pokrenuta. Ako želiš da nastaviš ranije započetu igru, otvori prvobitnu adresu u istom pregledaču.

## Priprema

Sve naredbe se pokreću iz korijena repozitorijuma. Poslije `npm ci` koristi `npm run play:build` za izradu ili `npm run play:verify` za provjeru i izradu. [Skripta](build.mjs) u `play/dist/` upisuje samostalne igre i odgovarajuće slike za dijeljenje. Mijenjaju se samo adrese u zaglavlju. Izdvojena izdanja ostaju na svojim adresama.

Za provjeru paketa uz Cloudflare CLI koristi `npm run play:deploy -- --dry-run`. Skripta provjerava ime Workera, domen i sadržaj fajlova prije objave. `npm run play:deploy` objavljuje samo zbirku na domenu iz [konfiguracije](cloudflare.config.ts).

## Ilustracije za sajt

Poslije izrade igara pokreni `npm ci --prefix play` pa `npm --prefix play run art`. [Skripta za ilustracije](render-art.mjs) koristi crteže iz igara i pravi panorame za računar i telefon, sliku za dijeljenje i tri naslovne slike. Prekopiraj sadržaj direktorijuma `.artifacts/portfolio-art/` u `public/games/` na sajtu. Snimci iz same igre za prikaz pri prelasku mišem čuvaju se zasebno na sajtu.
