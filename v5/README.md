# Posljednji junak · 1876

**Igraj** vodi u Grahovo. Prođi šest poglavlja i podigni barjak na Vučjem dolu. Priča i raspored staza su izmišljeni za igru. [Istorijski okvir](../docs/istorija.md)

## Pohod

| Mjesto | Zadatak |
| --- | --- |
| Grahovo | Pokupi tri pisma i odnesi ih do kule. |
| Crni kuk | Ostani u krugu svakog ognjišta dok se ne rasplamsa vatra. |
| Bišina | Prati karavan preko mosta i odbrani ga od tri zasjede. |
| Klanac | Oslobodi tri izviđača i zajedno s njima otvori prolaz. |
| Vrbica | Sačuvaj barjak tokom četiri napada. |
| Vučji do | Savladaj dvojicu zapovjednika i pašu, pa podigni barjak. |

Dodirni zadatak na vrhu ekrana da otvoriš kartu. Odaberi odredište ili dodirni put na terenu. Vuk obilazi prepreke i napada sam. Za ručno kretanje povuci prstom ili mišem, koristi strelice ili tastere **WASD**. Razmak pokreće juriš, **E** aktivira poklič, a **M** otvara kartu zadatka.

Zlatne zvijezde donose iskustvo. Svaki novi nivo zaustavlja vrijeme dok ne izabereš moć dodirom ili tasterima **1–3**. U svakom poglavlju možeš osvojiti po jednu zvjezdicu za pobjedu, pronađeni pečat i završetak na vrijeme. U meniju **Pohod** izaberi zavjet, pogledaj najbolji rezultat ili ponovi otključano poglavlje.

## Izazovi

- **Do zore** traje najmanje tri minuta. Izdrži šest talasa i savladaj obojicu paša.
- **Izazov dana** ima isti početni raspored i zavjet za sve igrače. Smjenjuje se u ponoć po vremenu u Crnoj Gori.
- **Bez kraja** nastavlja s novim talasima i poslije svitanja.

Pregledač na istom uređaju odvojeno čuva po jednu partiju pohoda i izazova, ponuđene moći i rekorde. Ako si započeo izazov u prethodnom izdanju, nastavi ga u meniju **Izazovi**.

## Razvoj

Iz korijenskog direktorijuma pokreni `npm run v5:verify` za TypeScript provjeru, testove simulacije i samostalni `v5/dist/index.html`. Tokom razvoja koristi `npm run dev` i putanju `/v5/`.

Na udaljenom Linux računaru sa Playwright pregledačima pokreni `npm run v5:browser` za cijeli pohod. Promjenljiva `ENGINE` bira `chromium`, `firefox` ili `webkit`. Chromium provjerava i prolazak cijelog dnevnog izazova. Za naslovnu sliku iz igre upotrijebi `node scripts/preview-edition.mjs v5 --card` na istom računaru sa programom pngquant.
