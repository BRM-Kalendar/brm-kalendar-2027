# Randonneur Kalendar

Regionalni i međunarodni kalendar breveta, osobno planiranje, evidencija rezultata, statistika i praćenje randonneurskih priznanja.

**[Otvori aplikaciju / Open the app](https://brm-kalendar.github.io/brm-kalendar-2027/)**

Aktualna verzija aplikacije: **v4.4.2c**. Robot za prijave: **v4.3**.

Pričuvna aplikacija: [Netlify](https://brm-kalendar-2027-pro.netlify.app/).

## Funkcionalnosti

- Regionalni BRM/LRM kalendar: Hrvatska, Slovenija, Srbija, Bosna i Hercegovina, Sjeverna Makedonija, Mađarska i Austrija.
- Međunarodni LRM kalendar, Paris–Brest–Paris, 1001 Miglia Italia i London–Edinburgh–London.
- Pretraživanje, filtri, osnovna i detaljna karta startnih mjesta te osobni plan.
- Novosti s brojem nepročitanih breveta, potvrđene otvorene prijave, rokovi prijava i obavijesti u Mojem planu.
- Dijeljenje javnog breveta, dodavanje roka prijave u Google Calendar i .ics podsjetnik (dan prije). Verzija aplikacije u Postavkama.
- Evidencija rezultata i homologacija, osobna statistika, uvoz i izvoz CSV-a te sigurnosne kopije u JSON formatu.
- Praćenje SR, RC12, Randonneur 5000, Randonneur 10000, ECR, ISR i Challenge Lepertel te kvalifikacija za PBP.
- Hrvatsko i englesko sučelje, svijetli i tamni prikaz, instalacija kao web-aplikacija (PWA) i pregled spremljene baze bez interneta.
- Hrvatski permanenti i [korisničke upute (PDF)](https://brm-kalendar.github.io/brm-kalendar-2027/BRM_2027_Korisnicke_upute.pdf).

## Izvori i ažuriranje

Glavni izvori: [Audax Club Parisien (ACP)](https://www.audax-club-parisien.com/), [Les Randonneurs Mondiaux (LRM)](https://www.randonneursmondiaux.org/) i javne stranice organizatora.

| Automatizacija | Namjena | Planirani raspored |
| --- | --- | --- |
| ACP daily calendar | Regionalni kalendar i promjene | Dnevno, oko 07:00 po zagrebačkom vremenu |
| LRM worldwide and organiser links | Međunarodni LRM kalendar i prijavne poveznice | Svakih šest sati |
| Croatian brevet homologations | Objavljeni rezultati hrvatskih breveta | Svakih šest sati (41. minuta UTC) |

Termini stvarnog izvršavanja ovise o GitHub Actions. Svaki se postupak može pokrenuti i ručno. Uspješno izvršavanje ne znači da su svi vanjski izvori dostupni ili svi podaci potpuni.

## Podaci i privatnost

Osobna evidencija čuva se lokalno u pregledniku. Prije brisanja podataka preglednika ili prelaska na drugi uređaj odnosno hosting izvezi sigurnosnu kopiju. Automatska sinkronizacija osobnih podataka između uređaja nije uvedena. Za statistiku posjećenosti glavne stranice koristi se Cloudflare Web Analytics ([privatnost](https://www.cloudflare.com/privacypolicy/)).

Prijavne poveznice, trase, termini i statusi mogu se promijeniti. Provjeri informacije kod organizatora. Prikaz napretka prema priznanjima temelji se na osobnoj evidenciji i nije službena potvrda homologacije ili ispunjavanja uvjeta. Posebne uvjete ECR ciklusa 2027.–2030. treba provjeriti prema službenim pravilima.

## Održavanje

- Grana `main`, mapa `docs/`: javna aplikacija na GitHub Pagesu. Zadržati `docs/.nojekyll`.
- `scripts/sync.py` i `scripts/changes.py`: regionalna sinkronizacija i praćenje promjena.
- `scripts/monitor.py`: međunarodni kalendar i praćenje prijava (v4.3).
- `scripts/organizer_overrides.json`: potvrđeni ispravci; `python scripts/organizer_overrides.py` generira `docs/organizer-overrides.js`. Prvi zapis je Orašje (ID sačuvan).
- Grana `calendar-data`: aktualne zajedničke datoteke `calendar.json`, `international.json` i `registrations.json`. Ne prepisivati ih starim pričuvnim kopijama.
- Netlify: pričuvni hosting; nadogradnju objaviti nakon provjere glavnog izdanja.

Testiranje v4.3: 36 provjera sučelja u Chromiumu s izravno učitanim HTML-om i simuliranim bazama te 17 programskih provjera robota. Sačuvano svih 241 regionalnih identifikatora. Produkcijski deployment, roboti, dijeljenje, stvarni PWA i Google Calendar uvoz te analitika zahtijevaju provjeru nakon objave.

Izravni i zajednički prijavni obrasci vode se odvojeno. Neuspješno očitanje ne uklanja prethodnu prijavu; ona se označuje kao nepotvrđena. Prisutnost poveznice nije dokaz otvorene prijave. Kvalifikacijski rokovi budućih PBP izdanja unose se nakon službene objave.

Geografska podloga: Natural Earth (public domain). Detaljna mrežna karta: Leaflet 1.9.4 i © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Hrvatski breveti u v4.4

U odjeljku **Statistika** odaberi **Hrvatski breveti**. Godišnji ACP-ovi izvještaji obuhvaćaju BRM od 200 do 1000 km u organizaciji Randonneurs Croatie od 2009. do 2025. U izdanju v4.4.2 prikazivali su se dosad obrađene objave. Rezultate možeš pretražiti po brevetu, vozaču i homologacijskom broju. Klik na naziv otvara poimeničnu tablicu.

U granu `main` dodaj sadržaj paketa uz zadržavanje strukture mapa, uključujući `.github/workflows/hr-results.yml`. Prva provjera pokreće se pri dodavanju postupka u granu `main`. Može se pokrenuti i ručno kroz **Actions → Croatian brevet homologations → Run workflow**. Postupak sam stvara granu `hr-results` i osvježava datoteku `hr-results.json`. Potrebna su omogućena Actions i dozvola za pisanje u sadržaj repozitorija. Sljedeći su termini svakih šest sati. Na objavljenoj stranici u hrvatskoj statistici provjeri datum zadnje provjere.

Izdanje v4.4.1 sadrži 1.482 poimenične homologacije sa svih 44 održana hrvatska breveta do 30. studenoga 2026. U kalendaru je u tom razdoblju još osam otkazanih vožnji. Pretraga koristi zapise iz službenih tablica, uključujući homologacijske brojeve i objavljeno vrijeme vožnje. Kada se datum u kalendaru i tablici razlikuju, statistika prikazuje datum iz homologacije.

Postupak svakih šest sati provjerava nove objave. U jednom prolazu čita do 18 novih ili izmijenjenih tablica, uključujući sve stranice dužih popisa. Nedostupnom izvoru pristupa ponovno pri sljedećim provjerama. Prikaz koristi ugrađene rezultate dok čeka novije podatke.

U izdanju v4.4.2 otvori **Statistika → Hrvatski breveti → Poredak vozača**. Dvije zasebne ljestvice prikazuju vozače s najviše homologiranih kilometara i vozače s najviše završenih breveta. Godina, distanca i pretraga imena vrijede za obje ljestvice. Dodirni ime vozača za pregled njegovih homologacija i raspodjelu po distancama.

Pregled je u testnoj fazi. U ukupnu kilometražu i broj završenih breveta ulaze samo hrvatski breveti iz evidencije Randonneurs Croatie.

## Statistika u v4.4.2a

U odjeljku **Statistika → Serije vozača** odaberi Super Randonneur ili RC12 i godinu završetka. Za RC12 možeš izabrati i završni mjesec. Otvori ime za popis vožnji i obrazac. Uključi **Prikaži i nepotpune serije** za pregled dionica ili mjeseci koji nedostaju. Obrazac RC12 možeš dopuniti i potom izvesti u Word. Za potpunu SR seriju možeš preuzeti zahtjev za medalju. Vozač pregledava i šalje zahtjev. RC zasebno objavljuje dodijeljena priznanja.

Hrvatski poredak obuhvaća domaće završetke s javnim rezultatom. U starijim godinama pojedini zapisi imaju samo vrijeme vožnje. Za priznanja se koriste datumi i osobni brojevi homologacije. **RC u inozemstvu** prikazuje provjerene zapise iz godišnjih pregleda članova RC-a i rezultata organizatora. Pregled je djelomičan. PBP je zasebna vrsta breveta. Ostale ultra vožnje imaju zaseban zbroj. Domaći rezultati osvježavaju se kroz postojeći GitHub Actions postupak. Međunarodni pregled i popis dodijeljenih priznanja ovog izdanja ugrađene su snimke objavljenih rezultata.

Za ažuriranje GitHub Pages raspakiraj ZIP i prenesi sadržaj mape **Randonneur_v4.4.2c** u korijen postojećeg repozitorija, zadržavajući isti raspored mapa. Verziju možeš provjeriti u Postavkama.

U v4.4.2b odaberi **Preuzmi zahtjev (.docx)** za spremanje zahtjeva Super Randonneur. U podržanim preglednicima **Spremi kao…** omogućuje odabir mape. U ugrađenom pregledu možeš otvoriti isti zahtjev u zasebnoj kartici.

## Hrvatska arhiva 2025. u v4.4.2c

U prikazu **Statistika → Hrvatski breveti → Po brevetima** odaberi godinu. Uz ukupan broj završetaka sada je vidljivo koliko ih ima objavljen broj homologacije. Godina 2025. obuhvaća 51 hrvatski brevet i 1.334 pojedinačne homologacije, uključujući 24 s Flèche Croatie. Jurovčak je evidentiran 7. lipnja. Za BRM Zagreb Bonk uzet je datum iz objave i naziva službene tablice, 25. siječnja 2025.

Za Flèche su provjereni pojedinačni brojevi i kilometri iz službenih rezultata ACP-a. U obrascu RC-a za Davorina Mancea stoji „Favorin”, a ACP uz broj HR-2025-1022 navodi Davorin. [Rezultati RC-a](https://randonneurscroatie.hr/fleche-2025-rezultati/) · [Godišnjak ACP-a](https://www.audax-club-parisien.com/wp-content/uploads/2026/07/Brochure-Resultats-Organisation-2025.pdf#page=30)

[Izravni pregled 2025. nakon objave v4.4.2c](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=hr&godina=2025)

U istom prikazu otvori **Godišnjaci Randonneurs Croatie**. Za svaku godinu od 2020. do 2025. dostupna su dva izvorna PDF-a, s vožnjama i kilometrima članova te s klupskim titulama, rekordima i statistikom. Godišnji zbrojevi članova uključuju i međunarodne vožnje.
