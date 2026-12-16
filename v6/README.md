# Katun · 1876

Od proljeća do zime vodiš jedno domaćinstvo između sela u Kučima i ljetnjeg katuna na Kučkoj planini. Godišnje doba se mijenja tek kad završiš poslove i odabereš da kreneš dalje. Nema vremenskog ograničenja.

1. **Proljeće** – dodirni pašnjak označen ovcom. Pokupi sijeno s livade i sagradi sjenik. Kad završiš poslove, izaberi **Izdig**.
2. **Ljeto** – na planini sagradi kolibu i mljekar. Pas vodi stado između pašnjaka, a planinka od mlijeka pravi sir.
3. **Jesen** – vrati se u selo, razmijeni robu na pazaru i podigni staju. Spremi sijeno i drva.
4. **Zima** – dodirni staju da nahraniš stado i kuću da naložiš vatru. Ako zafali sijena, na pazaru ga možeš dobiti za drvo i kamen.

S proljeća dolaze jaganjci ako ima mjesta u toru. Oba naselja se čuvaju i naredne godine. Poslovi se obavljaju samo tamo gdje je domaćinstvo. U režimu **Po volji** gradiš bez troškova i biraš godišnje doba. Pregledač čuva zasebne zapise za ova dva imanja kad dozvoljava lokalnu memoriju.

Za gradnju dodirni praznu parcelu ili izaberi **Gradnja** pa mjesto na mapi. Dodirni građevinu za premještanje, poboljšanje ili uklanjanje. Dodirni godišnje doba za spisak poslova. U meniju pauze izaberi **Predio** da sakriješ komande.

Na tastaturi `G` otvara gradnju, `S` prikazuje stado, `T` otvara trampu, `P` prikazuje predio i `Esc` otkazuje izbor ili otvara pauzu.

## Istorijski okvir

- Sezonsko kretanje porodica i stoke između sela i visokih pašnjaka osnova je igre. [Ministarstvo kulture i medija o izdigu](https://www.gov.me/clanak/tradicionalno-sezonsko-stocarstvo-i-zivot-na-katunima-katunovanje-izdig-novo-je-nematerijalno-kulturno-dobro-crne-gore) i [Sezonalnost katuna](https://www.katunroads.me/katunski-put-granicni-visovi/sezonalnost-katuna/) opisuju tu tradiciju.
- Koliba sa kamenim zidovima i krovom od dasaka oslanja se na opis gradnje od sredine XIX vijeka u [istraživanju katuna na Kučkoj planini](https://www.mdpi.com/2073-445x/9/8/248). Na istoj planini postojalo je više tipova koliba.
- Poslovi planinke, mljekar i tor prikazani su prema opisima u člancima [Izdig i život na katunima](https://www.katunroads.me/katunski-put-neispricana-bjelasica/izdig-i-zivot-na-katunima/) i [Tradicionalno graditeljstvo u katunima dinarskih planina](https://parksdinarides.org/tradicionalno-graditeljstvo-u-katunima-dinarskih-planina/).

Domaćinstvo i raspored naselja su izmišljeni. Broj ovaca, trajanje poslova, razmjere građevina, prinosi i cijene u trampi prilagođeni su igri.

## Razvoj

Iz korijena repozitorijuma pokreni `npm run v6:verify` za TypeScript provjeru, testove simulacije i samostalni `v6/dist/index.html`. Tokom razvoja koristi `npm run dev` i putanju `/v6/`.

Na udaljenom Linux računaru sa Playwright pregledačima pokreni `npm run v6:browser` za prolazak kroz godinu i slobodnu gradnju. Promjenljiva `ENGINE` bira `chromium`, `firefox` ili `webkit`. Za naslovnu sliku iz igre upotrijebi `node scripts/preview-edition.mjs v6 --card` na istom računaru sa programom pngquant.
