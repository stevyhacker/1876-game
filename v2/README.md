# Odbrana · Vučji do 1876

[Zaigraj Odbranu](https://play.bogosavljevic.me/odbrana) · [Sve igre](https://stevan.bogosavljevic.me/games/)

Odbrani barjak u 26 talasa na četiri mjesta. Na Grahovu pratiš jednu stazu, na Bišini čuvaš most, na Vrbici braniš logor, a na Vučjem dolu zatvaraš tri prilaza. Poslije posljednje pobjede možeš odabrati beskrajnu stražu na bilo kojem od ta četiri puta.

U meniju **Pohod** pronaći ćeš i dodatne bitke.

- **Zasjede** se otvaraju poslije prve pobjede na Grahovu. U 18 novih talasa braniš okuke Kamenice, raskršće u Jelovoj gori i tri prilaza Suvom klancu. Ove tri bitke su izmišljene.
- **Izazovi** se otvaraju za svako odbranjeno mjesto u pohodu. Grahovo braniš sa jednim životom, Bišinu bez gradina, Vrbicu bez odrona i pojačanja, a na Vučjem dolu imaš šest sekundi manje između talasa.
- **Odličja** prikazuju šest podviga i uslove za njihovo osvajanje. Igra priznaje i podvige iz ranijih izdanja.

## Kako igrati

Dodirni znak **+** i izaberi građevinu. Prvi talas čeka da pritisneš **Kreni**. Prije početka možeš slobodno premještati odbranu prodajom i ponovnom gradnjom. U toku bitke prodaja vraća 70% uloženog zlata.

| Odbrana | Prva cijena | Uloga |
| --- | ---: | --- |
| Kula | 70 | Brzo pogađa po jednog protivnika. |
| Četa | 80 | Zadržava protivnike na putu. Dodirni **Zbor** za novi položaj. |
| Gradina | 115 | Pogađa cijelu grupu, naročito kad je četa zadrži. |
| Zvonik | 95 | Usporava protivnike u dometu. |

Dodirni građevinu da je ojačaš do trećeg nivoa. Kuli i gradini možeš promijeniti cilj. Izaberi prvog protivnika do barjaka ili najjačeg u dometu.

Na trećem nivou ponovo dodirni građevinu i izaberi **Obuka**. Svaka građevina može besplatno dobiti jednu prednost do kraja bitke ili prodaje.

| Građevina | Prvi izbor | Drugi izbor |
| --- | --- | --- |
| Kula | **Strijelci** pogađaju još jedan cilj sa pola štete. | **Proboj** udvostručuje štetu gardistima i zapovjedniku. |
| Četa | **Bedem** daje svakom borcu još 60 života. | **Juriš** nanosi još 10 štete po udarcu. |
| Gradina | **Rasap** povećava poluprečnik udara za 30%. | **Potres** zaustavlja trupe na pola sekunde, a zapovjednika na desetinku. |
| Zvonik | **Odjek** usporava protivnike do 70%. | **Melem** vraća obližnjim borcima 20 života kad zvono odjekne. |

| Radnja | Dodir ili miš | Tastatura |
| --- | --- | --- |
| Premjesti Vuka | Dodirni put ili prevuci Vukov lik iz donjeg menija na put. | `1`, zatim izaberi mjesto |
| Pozovi pojačanje | Pošalji tri borca na put na 13 sekundi. | `2`, zatim izaberi mjesto |
| Pokreni odron | Izaberi grupu na putu. | `3`, zatim izaberi mjesto |
| Pozovi talas | Pritisni crveno dugme prije isteka vremena za dodatno zlato. | `Space` |
| Pregledaj talas | Dodirni ime mjesta ili dugme za talas dok je tamno. | `I` |
| Promijeni brzinu | Dodirni **1×** ili **2×**. | `F` |
| Odustani od izbora | Ponovo dodirni izabranu komandu ili zatvori meni. | `Esc` |
| Pauza | Dodirni znak u gornjem desnom uglu. | `P` |

Za pobjedu dobijaš jednu zvjezdicu, za najmanje 14 života još jednu, a za svih 20 i treću. U meniju **Pohod → Vještine** uloži zvjezdice iz četiri bitke pohoda ili ih vrati i rasporedi drugačije. Zvjezdice zasjeda i rekordi izazova vode se odvojeno. Pamte se završene bitke, najbolji rezultati, vještine, zvuk i rekord straže. Podaci ostaju u pregledaču pod ključem `odbrana-1876:2`. Ako pregledač ne dozvoli čuvanje, napredak važi dok je stranica otvorena.

## Istorijska građa

[Izvori i bilješke prve igre](../docs/istorija.md) opisuju pohod 1876. godine, krajeve i odjeću. Vuk, zapovjednik u završnom talasu, raspored puteva, most, građevine i odbrambeni zadaci izmišljeni su za igru. U meniju **Zapisi** nalaze se istorijski kontekst i veze do izvora.

## Izrada i provjera

Pokreni naredbe iz korijena repozitorijuma uz Node.js 22.18 ili noviji.

```sh
npm ci
npm run v2:verify
```

Za razvoj pokreni `npm run dev` i otvori putanju `/v2/`. Gotova igra u `v2/dist/index.html` radi i bez mreže. S prvom igrom dijeli dio crteža i slova. Muzička tema Odbrane je [Straža nad klancem](../assets/music/odbrana.mp3). Teren, građevine, konjica i pokreti nastaju iz koda. Statička slika `v2/public/odbrana.png` služi za dijeljenje veze.

Sljedeće provjere pokreću pregledač na udaljenom računaru ili u CI okruženju. Potrebni su Chrome i Playwright. Za sliku za dijeljenje potreban je i `pngquant`.

```sh
npm run v2:browser
ENGINE=webkit npm run v2:browser
ENGINE=firefox npm run v2:browser
npm run v2:layout
npm run v2:journey
npm run v2:card
```

Promjenljiva `GAME_URL` usmjerava provjere `v2:browser` i `v2:journey` na objavljenu igru. Provjera `v2:journey` igra sva četiri poglavlja od početka koristeći samo dugmad i dodire. Provjera `v2:layout` unaprijed otključava mape u zasebnom pregledaču radi provjere rasporeda.

## Odvojena objava

`npm run v2:deploy -- --dry-run` provjerava da je Cloudflare odabrao `odbrana-1876` i da obje datoteke odgovaraju pripremljenom veb izdanju. Za objavu se koristi `npm run v2:deploy`. Skripta poziva `cf` iz direktorijuma `v2`. Prva igra ima zasebnu putanju `dist` i Worker `vucji-do-1876`.
