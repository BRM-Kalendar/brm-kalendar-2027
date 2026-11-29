# Randonneur Kalendar

Regionalni i međunarodni kalendar breveta, osobno planiranje, evidencija rezultata, statistika i praćenje randonneurskih priznanja.

**[Otvori aplikaciju / Open the app](https://brm-kalendar.github.io/brm-kalendar-2027/)**

Aktualna verzija aplikacije: **v4.2**. Robot za prijave: **v4.2**.

Pričuvna aplikacija: [Netlify](https://brm-kalendar-2027-pro.netlify.app/).

## Funkcionalnosti

- Regionalni BRM/LRM kalendar: Hrvatska, Slovenija, Srbija, Bosna i Hercegovina, Sjeverna Makedonija, Mađarska i Austrija.
- Međunarodni LRM kalendar, Paris–Brest–Paris, 1001 Miglia Italia i London–Edinburgh–London.
- Pretraživanje, filtri, osnovna i detaljna karta startnih mjesta te osobni plan.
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

Termini stvarnog izvršavanja ovise o GitHub Actions. Oba robota mogu se pokrenuti i ručno. Uspješno izvršavanje ne znači da su svi vanjski izvori dostupni ili svi podaci potpuni.

## Podaci i privatnost

Osobna evidencija čuva se lokalno u pregledniku. Prije brisanja podataka preglednika ili prelaska na drugi uređaj odnosno hosting izvezi sigurnosnu kopiju. Automatska sinkronizacija osobnih podataka između uređaja nije uvedena. Za statistiku posjećenosti glavne stranice koristi se Cloudflare Web Analytics ([privatnost](https://www.cloudflare.com/privacypolicy/)).

Prijavne poveznice, trase, termini i statusi mogu se promijeniti. Provjeri informacije kod organizatora. Prikaz napretka prema priznanjima temelji se na osobnoj evidenciji i nije službena potvrda homologacije ili ispunjavanja uvjeta. Posebne uvjete ECR ciklusa 2027.–2030. treba provjeriti prema službenim pravilima.

## Održavanje

- Grana `main`, mapa `docs/`: javna aplikacija na GitHub Pagesu. Zadržati `docs/.nojekyll`.
- `scripts/sync.py` i `scripts/changes.py`: regionalna sinkronizacija i praćenje promjena.
- `scripts/monitor.py`: međunarodni kalendar i praćenje prijava (v4.2).
- Grana `calendar-data`: aktualne zajedničke datoteke `calendar.json`, `international.json` i `registrations.json`. Ne prepisivati ih starim pričuvnim kopijama.
- Netlify: pričuvni hosting; nadogradnju objaviti nakon provjere glavnog izdanja.

Testiranje v4.2: 30 lokalnih provjera sučelja i 23 provjere robota na testnim podacima. Nakon objave provjeriti stvarnu sinkronizaciju, prijave, PWA, izvanmrežni rad i analitiku. Nisu iscrpno testirane sve kombinacije priznanja. Dinamičko sučelje Srbije, ograničeni pristup Mađarskoj i 1001 Miglia te Facebook objave zahtijevaju dodatnu provjeru.

Izravni i zajednički prijavni obrasci vode se odvojeno. Neuspješno očitanje ne uklanja prethodnu prijavu; ona se označuje kao nepotvrđena. Prisutnost poveznice nije dokaz otvorene prijave. Kvalifikacijski rokovi budućih PBP izdanja unose se nakon službene objave.

Geografska podloga: Natural Earth (public domain). Detaljna mrežna karta: Leaflet 1.9.4 i © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
