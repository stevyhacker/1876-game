# Objava zbirke

[Stranica sa igrama](https://stevan.bogosavljevic.me/games/) je dio [ličnog sajta](https://github.com/stevyhacker/stevyhacker.github.io/tree/master/public/games). Kratka adresa [play.bogosavljevic.me](https://play.bogosavljevic.me/) vodi na tu stranicu. Prva tri izdanja dostupna su i na svojim prvobitnim adresama.

| Igra | Kratka adresa | Prvobitna adresa |
| --- | --- | --- |
| Vučji do | [/vucji-do](https://play.bogosavljevic.me/vucji-do) | [Vučji do · 1876](https://vucji-do-1876.stevyhacker.workers.dev/) |
| Odbrana | [/odbrana](https://play.bogosavljevic.me/odbrana) | [Odbrana · 1876](https://odbrana-1876.stevyhacker.workers.dev/) |
| Galop | [/galop](https://play.bogosavljevic.me/galop) | [Galop · 1876](https://galop-1876.stevyhacker.workers.dev/) |
| [Vojvoda](../v4/README.md) | [/vojvoda](https://play.bogosavljevic.me/vojvoda) | — |
| [Posljednji junak](../v5/README.md) | [/posljednji-junak](https://play.bogosavljevic.me/posljednji-junak) | — |
| [Katun](../v6/README.md) | [/katun](https://play.bogosavljevic.me/katun) | — |

Imena fajlova i putanje svih šest igara nalaze se u [spisku izdanja](editions.mjs). Izrada paketa ne mijenja lični sajt niti išta objavljuje.

Rezultati se čuvaju u pregledaču za adresu na kojoj je igra pokrenuta. Ako želiš da nastaviš ranije započetu igru, otvori prvobitnu adresu u istom pregledaču.

## Priprema

Sve naredbe se pokreću iz korijena repozitorijuma. Poslije `npm ci` koristi `npm run play:build` za izradu ili `npm run play:verify` za provjeru i izradu. [Skripta](build.mjs) u `play/dist/` upisuje samostalne igre i odgovarajuće slike za dijeljenje. Mijenjaju se samo adrese u zaglavlju. Izdvojena izdanja ostaju na svojim adresama.

Za provjeru paketa uz Cloudflare CLI koristi `npm run play:deploy -- --dry-run`. Skripta provjerava ime Workera, domen i sadržaj fajlova prije objave. `npm run play:deploy` objavljuje samo zbirku na domenu iz [konfiguracije](cloudflare.config.ts).

## Analitika veb izdanja

Skripte za objavu zbirke i prva tri zasebna izdanja dodaju [Umami](https://stevan.bogosavljevic.me/site-analytics.js) samo u kopiju za Cloudflare. Fajlovi u `dist/` i ZIP za igranje bez interneta ostaju bez analitike.

Umami bilježi otvaranje stranice i prvi ulazak u igru po učitavanju (`game_start`). Oznaka igre je ista na obje adrese. Rezultati i sačuvane pozicije ostaju u pregledaču.

[Katun 3D](https://katun.bogosavljevic.me/) ima zaseban projekat. U njegovom direktorijumu poslije `npm run verify` pokreni `node /putanja/do/1876-game/play/katun-3d.mjs`, pa `node publish.mjs --dry-run` i `npm run deploy`.

## Zbirka za igranje bez interneta

Pokreni `npm run play:offline` uz instaliranu naredbu `zip`. Otvori `play/offline/dist/index.html` ili prenesi i raspakuj `play/offline/dist/1876-igre.zip` na drugom uređaju. Pregledač učitava svih šest igara i ilustracije s diska. Za povratak iz igre na spisak upotrijebi strelicu za povratak u pregledaču.

Za telefon na istoj privatnoj Wi-Fi mreži pokreni `npm run play:phone`. Skeniraj QR kod pa, kad završiš, zaustavi server pomoću `Ctrl+C`.

Na udaljenom Linux računaru ili u CI okruženju uz Playwright i `unzip` pokreni `npm run play:browser` poslije izrade arhive. Provjera otvara svaku igru iz raspakovane zbirke sa isključenom mrežom. Promjenljiva `ENGINE` bira `chromium`, `webkit` ili `firefox`. Naredbe `npm run v4:browser`, `npm run v5:browser` i `npm run v6:browser` provjeravaju igranje pojedinačnih izdanja.

## Ilustracije za sajt

Poslije izrade igara pokreni `npm ci --prefix play` pa `npm --prefix play run art`. [Skripta za ilustracije](render-art.mjs) koristi crteže iz igara i pravi panorame za računar i telefon, sliku za dijeljenje i šest naslovnih slika. Prekopiraj sadržaj direktorijuma `.artifacts/portfolio-art/` u `public/games/` na sajtu. Snimci iz same igre za prikaz pri prelasku mišem čuvaju se zasebno na sajtu.
