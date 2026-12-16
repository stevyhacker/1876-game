# Vojvoda · 1876

Strategija u stvarnom vremenu na dva puta. Dodirni **Igraj**, pa jednu crvenu strelicu da pošalješ prvu četu. Bitka počinje tek kad izdaš naredbu. Raspored puteva i zadaci su izmišljeni za igru. [Istorijski okvir](../docs/istorija.md)

## Komande

- Izaberi kartu pa dodirni put ili povuci kartu na put. Plave oznake najavljuju protivničke čete. Brani crveni tabor.
- **Četa** zaustavlja konjicu. **Straža** dugo zadržava četu. **Konjica** brzo stiže do mosta i razbija stražu prvim naletom.
- **Vuk** ne troši zalihe. Izaberi ga ponovo da pređe na drugi put. Pomaže borcima u blizini i vraća se deset sekundi nakon poraza.
- Zalihe se same obnavljaju. Držanje sredine puta ubrzava oporavak zaliha. Kad na jednom putu već imaš četiri čete, zeleni **+** šalje pojačanje prvim redovima. Skuplja karta duže pomaže.
- **Poklič** liječi i ubrzava saborce na oba puta. Dodirni cilj na vrhu za detalje ili oznaku **1×** za dvostruku brzinu.
- Tasteri **1–4** biraju kartu. Strelice ili **Q** i **W** šalju četu. Razmak pokreće poklič, **F** mijenja brzinu, a **Esc** otvara pauzu.

## Pohod

| Mjesto | Cilj |
| --- | --- |
| Grahovo | Osvoji plavi tabor. |
| Crni kuk | Drži oba mosta ukupno 14 sekundi. |
| Bišina | Isprati dva karavana do kraja puta. Kola čekaju pratnju. |
| Klanac | Zauzmi obje kule. |
| Vrbica | Odbij pet talasa i sačuvaj tabor do svitanja. |
| Vučji do | Zauzmi kule, odbij protivnapad i osvoji plavi tabor. |

Pobjeda otključava sljedeću bitku. Za još dvije zvjezdice završi na vrijeme i sačuvaj bar 70% snage svog tabora. U meniju **Slobodna igra** čekaju te **Vježba** i **Bez predaha**. Pregledač na istom uređaju pamti bitku, zvjezdice i rekorde ako je lokalna memorija dostupna.

Nova pravila koriste zasebno mjesto za čuvanje. Stare partije sa selima ostaju u memoriji pregledača i mogu se nastaviti samo u prethodnom izdanju.

## Razvoj

Iz korijenskog direktorijuma pokreni `npm run v4:verify` za TypeScript provjeru, testove simulacije i samostalni `v4/dist/index.html`. Tokom razvoja koristi `npm run dev` i putanju `/v4/`.

Na udaljenom Linux računaru sa Playwright pregledačima pokreni `npm run v4:browser` za cijeli pohod. Promjenljiva `ENGINE` bira `chromium`, `firefox` ili `webkit`. Za naslovnu sliku iz igre upotrijebi `node scripts/preview-edition.mjs v4 --card` na istom računaru sa programom pngquant.
