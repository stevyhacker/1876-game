# Galop · Crna Gora 1876

[Zaigraj u pregledaču](https://play.bogosavljevic.me/galop) · [Sve igre](https://stevan.bogosavljevic.me/games/)

Na startu je šest jahača. Izaberi **Konji** ako želiš da promijeniš Vukovog konja ili pritisni **Igraj** za početak trke. Završi među prva tri da otključaš sljedeću stazu.

| Trka | Dužina | Staza |
| --- | ---: | --- |
| Grahovo | 660 m | Sunčano polje i široki zavoji |
| Bišina | 820 m | Borovi i drveni mostovi predveče |
| Vrbica | 960 m | Noćna trka uz svjetlost baklji |
| Vučji do | 1 120 m | Usponi, brze promjene pravca i cilj u zoru |

## Kako igrati

| Potez | Dodir ili miš | Tastatura |
| --- | --- | --- |
| Skretanje | Dodirni strelicu ili prevuci prst po stazi. Zadrži strelicu za duže skretanje. | `A` i `D` ili `←` i `→` |
| Galop | Drži **Galop** za ubrzanje. Pusti dugme da vratiš snagu. | `Shift`, `W` ili `↑` |
| Skok | Kad dugme zasija, pritisni **Skok**, dodirni stazu ili prevuci prst nagore. | `Space` |
| Pauza | Dugme gore desno | `P` ili `Esc` |
| Zvuk | Zvučnik na naslovnoj strani ili meni pauze | `M` |
| Cijeli ekran | Dugme na naslovnoj strani ako ga pregledač podržava | `F` |

**Dorat** duže drži galop. **Vranac** je najbrži, ali se brže zamara. **Zelenko** najlakše skreće i najviše skače. Konj sam kreće na znak. U zavjetrini drugog jahača troši manje snage. Pomjeri se u stranu prije nego što ga stigneš.

Preskoči preponu ili iskoristi slobodnu stranu puta. Potkovice vraćaju snagu, a tri zaredom donose dodatno ubrzanje. Na cilju se poredak bilježi u trenutku kad Vuk prođe ispod barjaka. Za jahače koji još nijesu stigli prikazan je zaostatak u metrima.

## Rekordi i medalje

U meniju **Trke** izaberi **Protiv sebe**. Na svakoj završenoj stazi možeš da se takmičiš sa sjenkom svog najboljeg nastupa. Sjenka ne može da ti prepriječi put. U ovom režimu možeš da popraviš rekord. Medalje dobijaš u trci sa ostalim jahačima.

Igra čuva izbor konja, zvuk, najbolji plasman i putanju najbrže trke u lokalnoj memoriji pregledača pod ključem `galop-1876:3`. Ako pregledač zabrani čuvanje, napredak važi dok se stranica ne zatvori ili ponovo učita. Prelazak na drugu karticu pauzira trku.

## Ilustracije i istorija

[Izvori i bilješke](../docs/istorija.md) opisuju pohod iz 1876. godine, nošnju i barjak. U igri otvori **Trke → Zapisi iz 1876.** Vuk, ostali jahači, trke i raspored staza su izmišljeni.

Naslov, dorat, planinski vijenci, konji, jahači i staze nastaju iz SVG putanja i crteža na platnu. Simulacija radi u koracima od 1/120 sekunde. Položaj kopita, zamah repa i pokreti jahača prate korak konja. Trku prati [Vjetar u grivi](../assets/music/galop.mp3). [Zvuk kopita](src/sound.ts) prati korak konja i mijenja se na mostu i u vodi. U meniju pauze možeš isključiti muziku i zadržati zvučne efekte. [Slika za dijeljenje](public/galop.png) prikazuje naslovnu ilustraciju iz same igre.

## Izrada i provjera

U korijenu repozitorijuma koristi Node.js 22.18 ili noviji i npm.

```sh
npm ci
npm run v3:verify
```

Za razvoj pokreni `npm run dev` i otvori putanju `/v3/`. [Skripta za izradu](build.mjs) pakuje igru, muziku, slova i licence u samostalni HTML fajl (`v3/dist/index.html`). Igra radi i bez mreže. Otvaranje spoljnih izvora iz istorijskih zapisa traži internet.

Provjere koje otvaraju pregledač pokreću se na udaljenom računaru ili u CI okruženju sa instaliranim pregledačima za Playwright. Za izradu slike potreban je i `pngquant`.

```sh
npm run v3:browser
ENGINE=webkit npm run v3:browser
ENGINE=firefox npm run v3:browser
npm run v3:layout
npm run v3:journey
npm run v3:card
```

Promjenljiva `GAME_URL` usmjerava provjere pregledača na objavljenu igru. Provjera `v3:layout` provjerava raspored na 17 veličina ekrana. Provjera `v3:journey` počinje bez sačuvanih rezultata i dodirima igra sve četiri trke u stvarnom vremenu. Zatim ponovo učitava igru, provjerava medalje i vozi trku protiv rekorda.

## Objava

`npm run v3:deploy -- --dry-run` provjerava ime Cloudflare Workera i sadržaj oba fajla. `npm run v3:deploy` koristi `cf` iz direktorijuma `v3` za objavu na zasebnoj adresi `galop-1876`. [Vučji do](https://vucji-do-1876.stevyhacker.workers.dev/) i [Odbrana](https://odbrana-1876.stevyhacker.workers.dev/) imaju svoje pakete, adrese i sačuvane rezultate.
