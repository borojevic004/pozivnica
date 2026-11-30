# Christmas Party — HTML projekt za VS Code i GitHub

Ovo je samostalan projekt: HTML, CSS, JavaScript, slike, mali server i baza za prijave.

## Šta radi

- „NO” bježi od miša i dodira.
- „YES” otvara pismo u koje gost upisuje ime.
- „SEAL & SEND” prvo sprema ime u bazu. Tek nakon uspješnog spremanja pismo se sklapa, ulazi u kovertu, odleti i pojave se konfete.
- `/admin` prikazuje spisak i vrijeme prijave, uz preuzimanje CSV datoteke za Excel.
- Spisak je zaštićen korisničkim imenom `admin` i lozinkom koju TI postaviš.
- Ponovni pokušaj slanja iz istog preglednika ažurira postojeću prijavu umjesto da je duplira.

## Važno: GitHub i hosting

Kod možeš čuvati na GitHubu i uređivati u VS Codeu. Za cijelu aplikaciju koristi **Cloudflare Pages povezan s GitHub repozitorijem**, uz Cloudflare D1 bazu. GitHub Pages sam ne izvršava server kod potreban za spremanje prijava.

Ovaj paket nema postavljenu bazu niti tvoje lozinke. Jednom podesi korake ispod. Nakon povezivanja repozitorija, Cloudflare automatski objavljuje promjene koje pošalješ na GitHub.

## 1. Otvori projekt i postavi ga na GitHub

Raspakuj ZIP, otvori cijeli folder u VS Codeu i učitaj sadržaj u svoj GitHub repozitorij. Folderi `public`, `functions` i `drizzle`, uz `wrangler.jsonc`, trebaju biti na vrhu repozitorija.

Najvažniji fajlovi:

- `public/index.html` — tekst pozivnice i pisma.
- `public/styles.css` — boje, izgled i animacije.
- `public/app.js` — dugmad, spremanje prijave i redoslijed animacija.
- `public/assets/` — tvoje slike.
- `functions/[[path]].js` — server: prijave i privatni spisak.
- `drizzle/0000_rsvps.sql` — tabela za prijave.

## 2. Napravi D1 bazu

U Cloudflare računu otvori **D1**, napravi bazu `christmas-party-rsvps` i kopiraj njen Database ID.

U fajlu `wrangler.jsonc` zamijeni `REPLACE_WITH_YOUR_D1_DATABASE_ID` tim ID-om, pa sačuvaj promjenu na GitHubu. To je identifikator baze, a ne lozinka.

U konzoli te D1 baze izvrši SQL iz `drizzle/0000_rsvps.sql`. Time se napravi tabela `rsvps`. SQL izvrši jednom, prije nego što počneš slati pozivnicu.

## 3. Poveži GitHub i Cloudflare Pages

U Cloudflareu otvori **Workers & Pages → Create application → Pages → Import an existing Git repository** i odaberi svoj repozitorij.

Postavke:

- Framework: **None**
- Build command: **exit 0**
- Build output directory: **public**
- Root directory: ostavi prazno ako je projekt na vrhu repozitorija.

Konfiguracija `wrangler.jsonc` povezuje bazu s serverom pod nazivom `DB`.

## 4. Postavi dvije tajne vrijednosti

U postavkama Cloudflare Pages projekta dodaj ove vrijednosti kao **Secrets**, za Production:

- `ADMIN_PASSWORD` — tvoja jaka lozinka za spisak, najmanje 16 znakova. Korisničko ime je uvijek `admin`.
- `RSVP_SIGNING_KEY` — drugi, nasumični tajni niz od najmanje 32 znaka. Služi za potpisivanje zahtjeva za prijavu.

Nemoj ove vrijednosti stavljati u HTML, JavaScript, GitHub ili `wrangler.jsonc`.

Nakon dodavanja Secrets pokreni novo objavljivanje (Retry deployment / novi commit). Ako koristiš Preview deployments, odvojeno podesi njihove Secrets i bazu ili ih nemoj koristiti za prijave.

## 5. Linkovi i provjera

Cloudflare će ti dodijeliti adresu poput `https://ime-projekta.pages.dev`.

- **Gostima šalješ:** tu osnovnu adresu.
- **Tvoj spisak:** ista adresa + `/admin`.
- Za spisak preglednik traži korisničko ime `admin` i lozinku koju si postavila.
- Na spisku klikni **Download CSV for Excel** da preuzmeš prijave.

Prije slanja kolegama otvori pozivnicu, pošalji jedno probno ime i provjeri da se pojavilo na `/admin`. Probna prijava ostaje na spisku; ovaj mali projekt nema dugme za brisanje.

Ako se pojavi „Your RSVP could not be saved”, provjeri D1 tabelu, binding `DB` i `RSVP_SIGNING_KEY`, pa ponovo objavi projekt. Pismo i konfete neće potvrditi uspjeh dok server ne spremi ime.

## Lokalni rad u VS Codeu (opcionalno)

Za pregled dizajna možeš otvoriti `public/index.html` direktno. Stvarno spremanje prijava treba server.

Za lokalno spremanje instaliraj Node.js, zatim u terminalu iz korijena projekta:

```powershell
npx wrangler login
npx wrangler d1 migrations apply christmas-party-rsvps --local
```

Kopiraj `.dev.vars.example` u `.dev.vars`, unesi dvije svoje lokalne testne vrijednosti i pokreni:

```powershell
npm run dev
```

Lokalna testna baza je odvojena od prave baze gostiju. Za lokalne provjere servera koristi Node.js 24 i `npm test`. Testovi koriste zasebnu bazu u memoriji.

## Napomene

Prijave se spremaju u D1, ne šalju se emailom. Gost upisuje ime bez registracije; aplikacija ne provjerava njegov identitet. Spisak prikazuje vremena u zoni Europe/Berlin, a CSV ih sadrži u UTC-u.

Ovaj projekt koristi tvoju Cloudflare bazu. Prijave s drugih verzija pozivnice ne prenose se automatski.

Službene upute:

- https://developers.cloudflare.com/pages/framework-guides/deploy-anything/
- https://developers.cloudflare.com/pages/get-started/git-integration/
- https://developers.cloudflare.com/pages/functions/wrangler-configuration/
- https://developers.cloudflare.com/pages/functions/bindings/
