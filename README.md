# Christmas Party 🎄

Pozivnica za firmu, s pismom, kovertom i prijavama gostiju.

## Prvo isprobaj

Otvori **public/index.html** u pregledniku.

Klikni „YES”, upiši ime i klikni „SEAL & SEND”. Pismo se preklopi, koverta se zatvori naljepnicom srca, odleti i pojave se konfete.

Kad otvaraš datoteku direktno, radi **pregled animacija**: prijave se ne spremaju. To je označeno u pismu. Na objavljenoj stranici ime se prvo sprema u bazu pa tek onda kreće animacija.

## Šta gdje mijenjaš

| Fajl / folder            | Za šta služi                                     |
| ------------------------ | ------------------------------------------------ |
| **public/index.html**    | Naslov, tekst pozivnice, datum, lokacija i pismo |
| **public/styles.css**    | Boje, veličine, raspored i animacije             |
| **public/app.js**        | Dugmad, slanje prijave, koverta i konfete        |
| **public/assets/**       | Jelka, kolačić, logo i naljepnica srca           |
| **functions/**           | Spremanje prijava i privatni spisak              |
| **drizzle/**             | Tabela za prijave u bazi                         |
| **wrangler.jsonc**       | Povezivanje s bazom i hostingom                  |
| **docs/POSTAVLJANJE.md** | Koraci za GitHub i objavljivanje                 |
| **tests/**               | Provjere servera                                 |

## Kad želiš link za kolege

Kod postavi na GitHub i poveži ga s Cloudflare Pages. Potrebno je jednom napraviti bazu i postaviti svoju lozinku. Upute su u **docs/POSTAVLJANJE.md**.

Nakon postavljanja:

- `https://tvoja-adresa.pages.dev` — link za goste.
- `https://tvoja-adresa.pages.dev/admin` — tvoj spisak prijavljenih.
- Korisničko ime za spisak: **admin**. Lozinku biraš sama.
- Na spisku možeš preuzeti CSV datoteku za Excel.

Stranica nema vanjske promotivne oznake. Lozinke nisu dio koda i ne stavljaju se na GitHub.

## Lokalni server (opcionalno)

Uz instaliran Node.js i npm, nakon podešavanja lokalne baze prema uputama:

```powershell
npm run dev
```

Provjera servera (Node.js 24):

```powershell
npm test
```

