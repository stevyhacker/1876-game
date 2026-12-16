# Zvučni efekti · 1876

Google Lyria 4 je na osnovu tekstualnih opisa napravila šest zvučnih zapisa s udarcima po drvetu, šljunkom, metalom, zvonima, žicama i ritmom kopita. Kratki djelovi tih zapisa su izdvojeni, filtrirani, podešeni po visini tona i spojeni sa sintetizovanim zvucima. Šum tkanine, voda i glas ptice imaju dodatne slojeve generisane kodom. Svaka igra ima i svoju [muzičku temu](../music/).

Svaka igra sadrži samo zapise koje koristi. [Mikser](../../src/game/foley.ts) čita zvuk iz samog HTML fajla i čuva ga u memoriji nakon prvog korišćenja. Igranje i izrada igre ne zahtijevaju ključ za API ni pristup servisu za generisanje zvuka.

## Editing the sounds

- Use a mono WAV at 24 kHz with signed little-endian PCM16 samples and the standard 44-byte header. Strip metadata and extra chunks. Keep a little headroom and fade both ends to silence.
- Add a named export in [clips.ts](../../src/game/clips.ts) and use that export in the game's event handler. Use a group of takes to vary repeated steps. Set a gap in seconds for busy events such as automatic harvests.
- Run `npm run play:verify` to check the recordings, mixer and all six builds. Run `npm run play:audio` on a remote browser runner with `ENGINE=chromium`, `ENGINE=webkit` or `ENGINE=firefox` to check the audio output and phone controls.
