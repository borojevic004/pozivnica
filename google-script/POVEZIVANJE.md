# Povezivanje pisma s Google obrascem — jednom

Pozivnica već ima ime, napomenu, kovertu i pojačane konfete. Za automatsko slanje treba jednom objaviti skriptu na tvom Google računu.

## 1. Otvori skriptu iz obrasca

Otvori svoj obrazac kao vlasnica, u načinu uređivanja. Gore desno otvori meni s tri tačke i izaberi Apps Script / Script editor. Važno: skriptu otvori iz ovog obrasca kako bi bila povezana s njim.

## 2. Zalijepi kod

U Apps Script editoru otvori Code.gs, zamijeni početni kod cijelim sadržajem fajla `google-script/Code.gs` iz ovog projekta i sačuvaj.

## 3. Pokreni setup

Na vrhu izaberi funkciju `setup` i klikni Run. Odobri skripti pristup svom obrascu na svom Google računu. Ona koristi samo taj obrazac i postavke svog projekta.

Ako piše da obrazac nije pronađen, provjeri da si Apps Script otvorila iz menija svog obrasca, a ne kao nepovezan novi projekt.

## 4. Objavi skriptu

Klikni Deploy → New deployment → ikonica zupčanika → Web app.

- Execute as: Me / tvoj račun.
- Who has access: Anyone.

Klikni Deploy i kopiraj Web app URL koji završava s `/exec`. To je javni link za slanje prijava. Ne treba ti API ključ ni token.

## 5. Poveži pozivnicu

Pošalji mi taj `/exec` link da ga unesem, ili ga sama zalijepi u `public/config.js` između navodnika za `scriptUrl`.

Tek nakon povezivanja postavi ažurirane `index.html`, `styles.css`, `app.js`, `config.js` i folder `assets` iz `public` na svoju web stranicu.

## Kako radi

- Ime i napomena šalju se POST zahtjevom, a ne u adresi stranice.
- Skripta upisuje odgovor u postojeći Google obrazac.
- Pozivnica provjerava samo status nasumične potvrde slanja; ne objavljuje listu imena niti napomene.
- Koverta odleti i konfete krenu tek kad Google skripta potvrdi spremanje.
- Ako nema potvrde, pozivnica pokaže poruku i omogućava ponovni pokušaj.
- Prazna napomena sprema se kao `None`, jer je to pitanje trenutno obavezno u obrascu.
- Prijave vidiš pod Responses / Odgovori. Povezana Google Sheets tabela također ih prima.

Dok `/exec` link nije unesen, automatsko slanje ne radi. Pozivnica umjesto lažne potvrde ponudi obični Google obrazac s unaprijed popunjenim podacima.

Ako promijeniš pitanja ili napraviš novi obrazac, treba prilagoditi skriptu. Ako mijenjaš objavljeni kod skripte, idi na Deploy → Manage deployments → Edit → New version → Deploy.

Službene upute: https://developers.google.com/apps-script/guides/web
