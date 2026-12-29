# Crna Gora · 1876

[**Igraj svih šest igara**](https://play.bogosavljevic.me/) · [Preuzmi video i titlove](docs/trailer/) · [English guide](docs/english.md) · [Istorijski izvori](docs/istorija.md) · [MIT](LICENSE)

https://github.com/user-attachments/assets/d403ed88-11bd-4e05-bbee-67a9343c031b

Šest besplatnih igara u 21 izdanju za telefon i računar. Igraj direktno u pregledaču. Izvorne igre su na crnogorskom, a proširene verzije podržavaju i engleski. Crteži i predjeli nastaju iz koda. Galop 3D koristi i [model konja autora Grab3D](galop3d/assets/horse.txt). Svaka igra ima svoju [instrumentalnu temu](assets/music/) nadahnutu crnogorskom muzičkom tradicijom. Muzika i dio [zvučnih efekata](assets/foley/) nastali su uz pomoć modela Google Lyria 4. Igre su napravljene uz pomoć OpenAI Codexa.

## Proširena izdanja

[![Odbrana 3D](play/cards/odbrana-3d.jpg)](https://play.bogosavljevic.me/odbrana-3d) | [![Posljednji junak 3D](play/cards/posljednji-junak-3d.jpg)](https://play.bogosavljevic.me/posljednji-junak-3d) | [![Katun 3D](katun3d/katun-3d.jpg)](https://katun.bogosavljevic.me/)
:---: | :---: | :---:
48 mapa i Kartograf | 24 zadatka, samostalno ili u dvoje | Jagnjad, pastrmke i porodična večera

| Igra | 3D | PC 2D | Na dodir | Posebni zadaci |
| --- | --- | --- | --- | --- |
| Odbrana | [Igraj](https://play.bogosavljevic.me/odbrana-3d) | [Igraj](https://play.bogosavljevic.me/odbrana-pc) | [Igraj](https://play.bogosavljevic.me/odbrana-mobile) | Tri straže · [2D](https://play.bogosavljevic.me/odbrana-pc-demo) / [3D](https://play.bogosavljevic.me/odbrana-3d-demo) |
| Posljednji junak | [Igraj](https://play.bogosavljevic.me/posljednji-junak-3d) | [Igraj](https://play.bogosavljevic.me/posljednji-junak-pc) | [Igraj](https://play.bogosavljevic.me/posljednji-junak-mobile) | Glasnik · [2D](https://play.bogosavljevic.me/posljednji-junak-pc-demo) / [3D](https://play.bogosavljevic.me/posljednji-junak-3d-demo) |
| Katun | [Igraj](https://katun.bogosavljevic.me/) | [Igraj](https://play.bogosavljevic.me/katun-pc) | [Igraj](https://play.bogosavljevic.me/katun-mobile) | Prvo ljeto · [2D](https://play.bogosavljevic.me/katun-pc-demo) |
| Galop | [Igraj](https://play.bogosavljevic.me/galop-3d) | [Igraj](https://play.bogosavljevic.me/galop) | [Igraj 3D](https://play.bogosavljevic.me/galop-3d) | Kup Crne Gore |

[**Preuzmi zbirku (21 izdanje)**](https://github.com/stevyhacker/1876-game/releases/latest/download/1876-browser-games.zip) · [Windows i Linux x64](https://github.com/stevyhacker/1876-game/releases/latest) · [Android i iOS](mobile/) · [PC](pc/) · [Komande za 3D](diorama/) · [Katun 3D](katun3d/)

Za igranje bez interneta raspakuj ZIP i otvori `index.html`. Svaka igra čuva napredak na uređaju. Preuzimanja za Windows i Linux su nepotpisana. Sve igre rade bez naloga i kupovine.

## Izvorne igre

| [![Vojvoda](v4/public/vojvoda.png)](https://play.bogosavljevic.me/vojvoda) | [![Posljednji junak](v5/public/posljednji-junak.png)](https://play.bogosavljevic.me/posljednji-junak) | [![Katun](v6/public/katun.png)](https://play.bogosavljevic.me/katun) |
| :---: | :---: | :---: |
| [**Vojvoda**](https://play.bogosavljevic.me/vojvoda) | [**Posljednji junak**](https://play.bogosavljevic.me/posljednji-junak) | [**Katun**](https://play.bogosavljevic.me/katun) |
| Šest bitaka na dva puta | Akcioni pohod u šest poglavlja | Gradnja sela i život na katunu |

Uputstva za igranje prate svako novo izdanje. Pogledaj [Vojvodu](v4/README.md), [Posljednjeg junaka](v5/README.md) i [Katun](v6/README.md).

## Prve tri igre

| [![Vučji do](public/vucji-do-1876.png)](https://play.bogosavljevic.me/vucji-do) | [![Odbrana](v2/public/odbrana.png)](https://play.bogosavljevic.me/odbrana) | [![Galop](v3/public/galop.png)](https://play.bogosavljevic.me/galop) |
| :---: | :---: | :---: |
| [**Vučji do**](https://play.bogosavljevic.me/vucji-do) | [**Odbrana**](https://play.bogosavljevic.me/odbrana) | [**Galop**](https://play.bogosavljevic.me/galop) |
| Trčanje i dvoboji | Odbrana u 26 talasa | Četiri konjičke trke |

## Cijela zbirka

Za sva izdanja koristi Node.js 24 ili noviji, npm i naredbu `zip`.

```sh
npm ci
npm --prefix pc ci --ignore-scripts
npm --prefix diorama ci --ignore-scripts
npm --prefix katun3d ci --ignore-scripts
npm run play:check-all
npm run play:complete
```

Otvori `play/offline/dist/complete/index.html` ili prenesi `1876-browser-games.zip` iz istog direktorijuma. Za 3D prikaz preporučujemo hardversko ubrzanje.

### Šest izvornih igara

Za izradu svih šest igara pokreni `npm ci` pa `npm run play:verify` uz Node.js 22.18 ili noviji. Samostalne HTML fajlove i slike za dijeljenje naći ćeš u `play/dist/`. [Uputstvo za objavu](play/README.md)

Za zbirku sa zajedničkim menijem pokreni `npm run play:offline` uz instaliranu naredbu `zip`. Otvori `play/offline/dist/index.html` ili raspakuj `play/offline/dist/1876-igre.zip` na drugom uređaju i otvori `index.html`. Iz igre se vraćaš na izbor igara dugmetom za povratak u pregledaču.

U meniju pauze možeš isključiti **Muziku** i zadržati zvučne efekte. Dugme sa zvučnikom isključuje sav zvuk. Pregledač pamti izbor muzike pod ključem `1876-melody` ako je čuvanje podataka dozvoljeno.

Za razvoj koristi `npm run dev`. Prva igra je na putanji `/`, a ostale na `/v2/`, `/v3/`, `/v4/`, `/v5/` i `/v6/`. Svako novo izdanje ima svoju simulaciju i crteže. [Zajednički kod](shared/) upravlja zvukom, pauzom, unosom i crtanjem dijela pejzaža.

Izvorni kod, originalne ilustracije i muzika dostupni su pod [MIT licencom](LICENSE). Fontovi Vollkorn i Source Sans 3 imaju zasebne licence SIL OFL 1.1. 3D izdanja koriste i Three.js pod MIT licencom. Svaka igra sadrži odgovarajuća obavještenja.

## Vučji do · 1876

[Zaigraj u pregledaču](https://play.bogosavljevic.me/vucji-do)

Vuk, crnogorski borac, prenosi poruku preko Grahova. Put ga vodi preko Bišine do logora kod Vrbice. U posljednjem poglavlju, u bici na Vučjem dolu, treba da stigne do barjaka.

Igra je na crnogorskom jeziku, latinicom. Radi na uspravnom i vodoravnom ekranu, na dodir, mišem ili tastaturom.

**[Odbrana · Vučji do 1876](https://play.bogosavljevic.me/odbrana)** je zasebna igra u kojoj gradiš odbranu i vodiš Vuka kroz 26 talasa. [Uputstvo za drugu igru](v2/README.md)

**[Galop · Crna Gora 1876](https://play.bogosavljevic.me/galop)** vodi Vuka kroz četiri konjičke trke. Izaberi konja, prestigni pet jahača i izazovi sopstveni rekord. [Uputstvo za treću igru](v3/README.md)

**[Galop 3D](galop3d/README.md)** donosi trke s pogledom iza jahača kroz četiri predjela, Kup Crne Gore, uzgoj konja i trke protiv snimaka prijatelja. Koristi [model konja autora Grab3D](galop3d/assets/horse.txt) pod licencom CC0 iz igre Banners of the Balkans. Izgradi zasebno izdanje komandom `npm run galop3d:verify`.

## Pokretanje

Za već izgrađenu igru dovoljan je jedan HTML fajl (`dist/index.html`). Otvori ga u pregledaču koji dozvoljava JavaScript u lokalnim fajlovima. Na telefonu ga možeš otvoriti i preko običnog statičkog veb-servera. Grafika, slova, muzika i zvučni efekti su u istom fajlu. Samo otvaranje izvora iz istorijskih zapisa traži internet.

Za izradu iz izvornog koda potrebni su Node.js 22.18 ili noviji i npm.

```sh
npm ci
npm run build
```

Za razvoj pokreni `npm run dev`. Prikaz se automatski osvježava nakon izmjena.

### Igra na telefonu preko Wi-Fi mreže

Poveži telefon i računar na istu privatnu Wi-Fi mrežu. Poslije `npm ci` pokreni `npm run play:phone` za zbirku ili `npm run phone` samo za Vučji do. Skeniraj QR kod kamerom telefona ili otvori ispisanu adresu u pregledaču. Drugim uređajima na toj mreži dostupne su samo odabrane igre i pripadajuće slike. Dijeljenje zaustavi pomoću `Ctrl+C`.

Ako računar ima više mrežnih adresa, možeš odabrati njegovu privatnu IPv4 adresu. Na primjer, za računar s adresom `192.168.1.25` na macOS-u ili Linuxu pokreni `PHONE_HOST=192.168.1.25 npm run phone`. Za nastavak sačuvane igre koristi istu adresu i isti pregledač.

## Kako igrati

Vuk trči sam. Znak iznad prepreke najavljuje potez. Kada zasijaju zlatni obod i odgovarajuće dugme, pritisni ga. Igra usporava kod prvog susreta s novom preprekom dok je uspješno ne savladaš.

| Potez | Na telefonu | Na tastaturi |
| --- | --- | --- |
| Skok | Lijeva polovina ekrana ili dugme sa strelicom. Zadrži za duži skok. | `Space`, `W`, `↑` |
| Napad | Desna polovina ekrana ili crveno dugme | `J`, `X`, `Enter`, `→` |
| Izmak | Plavo dugme s dvije strelice | `Shift`, `K`, `S`, `↓` |
| Pauza | Dugme gore desno | `P`, `Esc` |
| Zvuk | Zvučnik na naslovnoj strani ili meni pauze | `M` |
| Cio ekran | Uglovi ekrana na naslovnoj strani, ako pregledač to podržava | `F` |

U dvoboju prati znakove i odgovori prije isteka vremena. Svaki pečat vrijedi 250 bodova i vraća jedno srce. Svaki četvrti uspješan potez u nizu povećava množilac, do ×5. Oznaka ✦ označava precizan potez i dodatne bodove.

U svakom poglavlju možeš osvojiti po tri zvjezdice. Prvu dobijaš za dolazak do barjaka, drugu za sva tri pečata, treću za prolazak bez povrede. Kada završiš bitku na Vučjem dolu, u meniju **Pohod** otključavaš **Junački** režim. Vuk tada ima dva srca, trči 16% brže, a okršaji i nizovi poteza u dvobojima mijenjaju se pri svakom pokušaju.

Poglavlja, najbolji rezultati oba režima i postavka zvuka čuvaju se u pregledaču pod ključem `vucji-do:1`. Ako je čuvanje podataka zabranjeno, napredak važi do zatvaranja ili ponovnog učitavanja igre. Kada se igra prekine prelaskom na drugu karticu, ručno je nastavi preko menija pauze.

## Istorijski zapisi

Na naslovnoj strani otvori **Zapisi** ili izaberi **Zapis** na kraju poglavlja. [Izvori i autorske odluke](docs/istorija.md) objašnjavaju hronologiju, nošnju i barjak, kao i djelove priče koji su izmišljeni za igru.

## Kako je napravljena

- U [src/art](src/art) nalaze se ručno nacrtane SVG putanje, slojevi pejzaža, likovi, platno barjaka, čestice i ilustracije. Canvas 2D crta prizor i čuva samo potrebne djelove terena.
- [Simulacija](src/game/simulation.ts) koristi korake od 1/120 sekunde i interpolira položaj između kadrova. Pri punom skoku gravitacija iznosi 9,81 m/s². Kraći dodir skraćuje uspon. [Animacija](src/game/pose.ts) računa položaje zglobova, oslonac stopala, nagib i doskok. [Poglavlja](src/game/chapters.ts) određuju ritam susreta.
- [Glas s kamena](assets/music/vucji-do.mp3) je tema igre Vučji do. [Mikser](src/game/music.ts) je nakratko stišava kad se oglasi važan znak. [Zvučni efekti](src/game/runner-sound.ts) prate korake, skok i doskok. Zvuk se pokreće prvim korisničkim unosom.
- [Skripta za izradu](scripts/build.mjs) pakuje igru bez spoljnih biblioteka u toku igranja. Vollkorn i Source Sans 3 stižu iz paketa Fontsource. Licence SIL OFL su u izlaznom HTML fajlu.

## Dijeljenje igre

Open Graph i X koriste [naslovnu ilustraciju](public/vucji-do-1876.png) veličine 1200 × 630 piksela. `npm run build` kopira sliku u `dist` pored samostalnog HTML fajla. Za objavu na prvobitnoj adresi koristi `npm run deploy`. Ako mijenjaš javnu adresu, uskladi i adrese u [zaglavlju stranice](index.html).

Poslije izmjena naslovne ilustracije pokreni `npm run build:card` na udaljenoj Linux mašini s instaliranim Google Chromeom i alatom `pngquant`. [Skripta](scripts/share-card.mjs) ponovo crta naslovnu stranu bez dugmadi i čuva PNG za dijeljenje.

## Provjera

`npm run verify` provjerava TypeScript, izvršava testove bez grafičkog interfejsa i pravi samostalno izdanje. `npm test` provjerava i format zvučnih zapisa, jačinu signala i rad miksera.

Testovi pregledača izvode se na udaljenoj Linux mašini ili u CI okruženju. Poslije izrade cijele zbirke, `npm run play:audio` provjerava zvuk u svih šest igara. Pregledač se bira promjenljivom `ENGINE` (`chromium`, `webkit` ili `firefox`). Nakon `npm ci` i `npm run build`, na mašini s odgovarajućim Playwright pregledačima mogu se izvršiti ove provjere.

```sh
ENGINE=chromium SIZE=390x844 DPR=3 FAIL_RETRY=1 REPLAY=1 REACTION=180 npm run test:browser
ENGINE=webkit SIZE=844x390 npm run test:browser
ENGINE=firefox SIZE=1280x720 npm run test:browser
ENGINE=chromium npm run test:mobile
ENGINE=webkit npm run test:mobile
```

Poslije `npm run play:all`, na udaljenom računaru pokreni `ENGINE=chromium npm run test:multitouch`. Test u oba položaja telefona provjerava pauzu dok držiš drugu komandu, istovremeno kretanje i juriš u oba 2D izdanja Posljednjeg junaka i skok u galopu.

`ENGINE=chrome` bira instalirani Google Chrome. `REACTION` je kašnjenje u milisekundama od prikaza znaka do poteza. [Test pohoda](tests/browser.mjs) čita prikazane znakove i šalje dodire ili pritiske tastera, provjerava obje tabele i prijavljuje greške i neočekivane mrežne zahtjeve. [Test telefona](tests/mobile.mjs) provjerava i rotaciju, uvećanu gustinu piksela, rubove ekrana, zvuk i rad bez lokalne memorije. Snimci za provjeru nastaju u `.artifacts/`.
