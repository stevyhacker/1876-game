# Muzika iz igara · Crna Gora 1876

Svaka igra ima svoju instrumentalnu temu. Za svaku su posebno osmišljeni motivi, tempo i tok kompozicije. Snimci su napravljeni pomoću modela Google Lyria 4, a zatim odabrani, montirani za ponavljanje i usklađeni po glasnoći.

| Igra | Tema | Trajanje | Šta se čuje |
| --- | --- | ---: | --- |
| Vučji do | [Glas s kamena](vucji-do.mp3) | 2:16 | Kratki potezi gudala i duži odgovor u ritmu trka. |
| Odbrana | [Straža nad klancem](odbrana.mp3) | 3:00 | Niski tonovi i odmjerene fraze ostavljaju prostor za znak da stiže novi talas. |
| Galop | [Vjetar u grivi](galop.mp3) | 1:48 | Svirala povede živu melodiju, a žice uhvate ritam kopita. |
| Vojvoda | [Dva barjaka](vojvoda.mp3) | 2:28 | Dvije grupe duvača dozivaju se iznad ravnomjernog koraka. |
| Posljednji junak | [Trag kroz noć](posljednji-junak.mp3) | 2:34 | Naglašeni udarci i kratki trzaji žica smjenjuju se tokom potjere. |
| Katun | [Zora na katunu](katun.mp3) | 3:22 | Tihom prebiranju žica pridružuje se pastirska svirala. |

## Odakle dolaze motivi

Za Vučji do polazište je bilo kazivanje epskog stiha uz gusle. U Galopu se prepoznaje polet zajedničkog plesa, a u Katunu zvuk pastirskih svirala. O tim oblicima muziciranja pišu [Hrvatska enciklopedija](https://www.enciklopedija.hr/clanak/crnogorci) i časopis [Matica, br. 65](https://maticacrnogorska.me/wp-content/uploads/2016/03/Matica-br.-65.pdf#page=195). Vojvoda se oslanja na još jedan zvuk tog doba. Vojni orkestar je već 1872. nastupao na Cetinju ([Luka I. Milunović, Matica, br. 102](https://maticacrnogorska.me/wp-content/uploads/2025/09/Casopis-MATICA-br.-102-ljeto-2025.pdf#page=367)).

Melodije i aranžmani nastali su za igre. Tradicija je poslužila kao inspiracija. Nijedna tema se ne predstavlja kao izvorna pjesma iz 1876.

## Kako radi zvuk

Svaka igra u svom HTML fajlu nosi samo svoju temu u formatu MP3 (stereo, 44,1 kHz, 112 kb/s). [Plejer](../../src/game/soundtrack.ts) počinje da svira poslije prvog korisničkog unosa. Pauza čuva mjesto u kompoziciji. [Mikser](../../src/game/music.ts) nakratko stišava muziku kad se oglasi važan znak. U meniju pauze možeš isključiti **Muziku** i zadržati [zvučne efekte](../foley/). Za igru i izradu iz izvornog koda nijesu potrebni internet ni ključ za Lyriju ako su razvojne zavisnosti već instalirane.

Za provjeru svih šest izdanja pokreni `npm run play:verify`. Za provjeru reprodukcije na udaljenom računaru ili u CI okruženju koristi `npm run play:audio` uz `ENGINE=chromium`, `ENGINE=firefox` ili `ENGINE=webkit`.
