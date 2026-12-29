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

## Sva izdanja

[Proširena izdanja](expanded.mjs) dodaju 13 samostalnih igara i priča. [Katun 3D](../katun3d/) ostaje na zasebnoj adresi kako bi igrači zadržali sačuvane pozicije. Domen kolekcije služi 19 HTML igara. Putanja `/katun-3d` vodi na zasebnu adresu.

Koristi Node.js 24 ili noviji, npm i `zip`. Iz korijena projekta pokreni

```sh
npm ci
npm --prefix pc ci --ignore-scripts
npm --prefix diorama ci --ignore-scripts
npm --prefix katun3d ci --ignore-scripts
npm run play:check-all
npm run play:complete
```

U direktorijumu `play/offline/dist/complete/` naći ćeš zbirku svih 20 izdanja i arhivu `1876-browser-games.zip`. Na udaljenom računaru uz Chrome i `unzip` pokreni `npm run play:test-complete` za provjeru sadržaja i pokretanje svih izdanja bez mreže. Za provjeru objavljenih igara pokreni `npm run play:test-complete -- --live`.

## Priprema

Sve naredbe se pokreću iz korijena repozitorijuma. Poslije `npm ci` koristi `npm run play:build` za izradu ili `npm run play:verify` za provjeru i izradu. [Skripta](build.mjs) u `play/dist/` upisuje samostalne igre i odgovarajuće slike za dijeljenje. Mijenjaju se samo adrese u zaglavlju. Izdvojena izdanja ostaju na svojim adresama.

Poslije instalacije zavisnosti za sva izdanja, za provjeru paketa uz Cloudflare CLI koristi `npm run play:deploy -- --dry-run`. Skripta provjerava ime Workera, domen i sadržaj fajlova prije objave. `npm run play:deploy` objavljuje samo zbirku na domenu iz [konfiguracije](cloudflare.config.ts).

## Analitika veb izdanja

Svih 20 izdanja u pregledaču koriste Umami. [Skripta za objavu](web-assets.mjs) dodaje analitiku samo u kopiju za Cloudflare. ZIP za igranje bez interneta, instalacije za računar i aplikacije za Android i iOS ostaju bez Umami skripte.

Umami bilježi otvaranje stranice i prvi početak ili nastavak igre po učitavanju (`game_start`). Oznaka odgovara putanji izdanja, npr. `odbrana-pc` i `odbrana-pc-demo`. Prvobitne adrese zadržavaju oznake izvornih igara. Rezultati i sačuvane pozicije ostaju u pregledaču. Do Not Track i Global Privacy Control isključuju mjerenje.

Sva izdanja koriste [skriptu sa sajta](https://stevan.bogosavljevic.me/site-analytics.js). Za 13 proširenih izdanja oznaka `data-field` određuje polje za igru. Izbor prikaza, pregled misija i uređivanje mape ne računaju se kao početak.

Događaj `game_time` bilježi ukupne aktivne sekunde od prvog početka ili nastavka na toj stranici. Za svaki privremeni ključ `play` uzima se najveća prijavljena vrijednost. Pauza, skrivena kartica, gubitak fokusa i mirovanje duže od 30 sekundi zaustavljaju mjerenje. Bez prijavljenog vremena trajanje ostaje nepoznato.

Na udaljenom računaru sa Chromiumom za Playwright poslije `npm run play:check-all` pokreni `node play/analytics.browser.mjs`. Za provjeru objavljenih stranica dodaj `--live`. Obje provjere presrijeću događaje prije slanja u Umami.

[Katun 3D](https://katun.bogosavljevic.me/) ima zaseban projekat. U njegovom direktorijumu poslije `npm run verify` pokreni `node ../play/katun-3d.mjs`, pa `node publish.mjs --dry-run` i `npm run deploy`.

## Zbirka za igranje bez interneta

Pokreni `npm run play:offline` uz instaliranu naredbu `zip`. Otvori `play/offline/dist/index.html` ili prenesi i raspakuj `play/offline/dist/1876-igre.zip` na drugom uređaju. Pregledač učitava svih šest igara i ilustracije s diska. Za povratak iz igre na spisak upotrijebi strelicu za povratak u pregledaču.

Za telefon na istoj privatnoj Wi-Fi mreži pokreni `npm run play:phone`. Skeniraj QR kod pa, kad završiš, zaustavi server pomoću `Ctrl+C`.

Na udaljenom Linux računaru ili u CI okruženju uz Playwright i `unzip` pokreni `npm run play:browser` poslije izrade arhive. Provjera otvara svaku igru iz raspakovane zbirke sa isključenom mrežom. Promjenljiva `ENGINE` bira `chromium`, `webkit` ili `firefox`. Naredbe `npm run v4:browser`, `npm run v5:browser` i `npm run v6:browser` provjeravaju igranje pojedinačnih izdanja.

## Ilustracije za sajt

Poslije izrade igara pokreni `npm ci --prefix play` pa `npm --prefix play run art`. [Skripta za ilustracije](render-art.mjs) koristi crteže iz igara i pravi panorame za računar i telefon, sliku za dijeljenje i šest naslovnih slika. Prekopiraj sadržaj direktorijuma `.artifacts/portfolio-art/` u `public/games/` na sajtu. Snimci iz same igre za prikaz pri prelasku mišem čuvaju se zasebno na sajtu.
