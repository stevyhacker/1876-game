// This notice describes the release configuration with no service or purchases.
// The same copy is used for the offline settings panel and the public page.
export const policyURL = 'https://privacy-1876.bogosavljevic.me/';
export const policyContact = 'info@dotenv.me';
export const policy = {
  en: {
    title: 'Privacy policy',
    date: 'Effective December 17, 2026',
    intro: 'This policy covers the offline iOS and Android editions of Odbrana, Katun 1876 and Posljednji junak by Stevan Bogosavljević (DotEnv), versions 1.0.1, 1.0.2 and 1.1.0. It also covers version 1.0.0 of Odbrana 3D, Katun 1876 3D and Posljednji junak 3D.',
    sections: [
      ['What stays on your device', 'The games work without an account. Each game saves its own progress, achievements, choices and preferences such as language and sound on your device. The games use the device clock for timed challenges and the screen layout to keep controls visible.'],
      ['What we collect', 'The games do not send us your personal information, gameplay or device identifiers. There are no ads, tracking tools, analytics, in-app purchases or online leaderboards in these editions. We do not sell or share player data. This applies to players of all ages.'],
      ['Keeping and deleting saves', 'Your local saves stay until replaced or deleted. To remove them, delete the app and its data. On Android you can also clear the app’s storage. Offloading an app may keep its data. Backups you control through your device or operating system may retain a separate copy. We have no server copy to restore or erase.'],
      ['Contact and changes', 'If you email info@dotenv.me, we use your address and message to answer your request, retaining them only as needed for support or legal obligations. Email and web hosting providers process information needed to deliver those services. Opening this page online sends a normal web request, including your IP address, to the hosting provider. The games do not contact the site automatically. Contact us about your data or to request deletion of support messages. We will update this policy when our practices change.'],
    ],
    link: 'Open privacy policy in browser',
  },
  cnr: {
    title: 'Politika privatnosti',
    date: 'Važi od 17. decembra 2026.',
    intro: 'Ova pravila se odnose na verzije 1.0.1, 1.0.2 i 1.1.0 igara Odbrana, Katun 1876 i Posljednji junak za iOS i Android koje rade bez interneta. Obuhvataju i verziju 1.0.0 igara Odbrana 3D, Katun 1876 3D i Posljednji junak 3D. Autor igara je Stevan Bogosavljević (DotEnv).',
    sections: [
      ['Šta ostaje na uređaju', 'Nalog nije potreban. Svaka igra zasebno čuva napredak, dostignuća, odluke i podešavanja poput jezika i zvuka na tvom uređaju. Igre koriste sat uređaja za vremenske izazove i podatke o rasporedu ekrana kako bi komande ostale vidljive.'],
      ['Koje podatke prikupljamo', 'Igre nam ne šalju lične podatke, podatke o igri ni oznake uređaja. U ovim izdanjima nema reklama, praćenja, analitike, kupovina u igri ni rang-lista na internetu. Podatke igrača ne prodajemo i ne dijelimo sa drugima. Ovo važi za igrače svih uzrasta.'],
      ['Čuvanje i brisanje', 'Sačuvane igre ostaju na uređaju dok ih ne zamijeniš ili izbrišeš. Za brisanje ukloni aplikaciju i njene podatke. Na Androidu možeš i da obrišeš podatke aplikacije. Privremeno uklanjanje aplikacije može sačuvati podatke. Rezervne kopije kojima upravljaš putem uređaja ili operativnog sistema mogu sadržati zasebnu kopiju. Nemamo primjerak na serveru koji bismo mogli da vratimo ili izbrišemo.'],
      ['Kontakt i izmjene', 'Ako pišeš na info@dotenv.me, adresu i poruku koristimo da odgovorimo na tvoj zahtjev. Čuvamo ih samo koliko je potrebno za podršku ili ispunjavanje zakonskih obaveza. Pružaoci usluga elektronske pošte i hostinga obrađuju podatke potrebne za te usluge. Kada otvoriš ovu stranicu u pregledaču, pružalac hostinga prima uobičajeni zahtjev koji uključuje tvoju IP adresu. Igre ne pristupaju sajtu automatski. Piši nam ako imaš pitanja o podacima ili želiš da izbrišemo poruke podršci. Ova pravila ćemo ažurirati ako promijenimo način postupanja sa podacima.'],
    ],
    link: 'Otvori pravila u pregledaču',
  },
} as const;

export function policyBody(english: boolean, web = false) {
  const p = english ? policy.en : policy.cnr;
  const blocks = p.sections.map(([title, body]) =>
    `<div><h3>${title}</h3><p>${body}</p></div>`
  ).join('');
  const body = `<article class="game-privacy"><p><strong>${p.date}</strong></p><p>${p.intro}</p>${blocks}`;
  if (web) return body.replace(policyContact, `<a href="mailto:${policyContact}">${policyContact}</a>`) + '</article>';
  return body + `<a href="${policyURL}" rel="noreferrer">${p.link}</a></article>`;
}
