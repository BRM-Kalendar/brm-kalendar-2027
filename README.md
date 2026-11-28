# BRM 2027 — ACP Sync (Standard v1b / Pro v2b)

## Što paket sadrži
- `standard/` i `pro/`: postojeća izdanja sa zajedničkim učitavanjem podataka i početnom lokalnom kopijom. Osobni identifikatori i ključevi localStorage ostaju isti.
- `data/calendar.json`: svih 241 postojećih događaja s izvornim identifikatorima.
- `.github/workflows/acp-sync.yml`: dnevna automatizacija oko 07:00 po Zagrebu (GitHub može odgoditi izvršenje).
- `scripts/sync.py`: adapter za javni ACP obrazac, s kontrolom svih sedam država, parsiranjem i sigurnim spajanjem.
- `scripts/configure.mjs`: automatski upis adrese zajedničke baze prilikom Netlify builda iz GitHuba.

## Jednokratna aktivacija
1. Na github.com otvori besplatan račun i kreiraj **javni** repozitorij `brm-kalendar-2027`. Javni je potreban da preglednici mogu čitati podatke bez lozinke. Ne stavljati osobne rezultate, lozinke ili Netlify tokene u repozitorij. Raspakiraj ovaj ZIP i učitaj sve njegove mape u korijen repozitorija, uključujući skrivenu `.github` mapu (ako je web upload ne prenese, napravi datoteku `.github/workflows/acp-sync.yml` ručno preko Add file > Create new file i kopiraj sadržaj). GitHub Desktop također može objaviti lokalni repozitorij.
2. GitHub > Actions > ACP daily calendar > Run workflow. Ako je potrebno, dopusti Actions i workflow permissions za read/write. Provjeri zapis izvršenja. Tek uspješan dohvat svih država stvara granu `calendar-data` s `calendar.json`. Ako adapter ne prepozna stvarni obrazac, posao će prijaviti grešku i zadržati staru bazu. U tom slučaju pošalji zapis greške za doradu adaptera.
3. U Netlifyju otvori POSTOJEĆI Standard projekt `brm-kalendar-2027` > Project configuration > Build & deploy / Continuous deployment > Link repository. Poveži isti GitHub repozitorij. Production branch: `main` (ili stvarna zadana grana), Base directory: prazno, Build command: `node scripts/configure.mjs`, Publish directory: `standard`.
4. U POSTOJEĆEM Pro projektu `brm-kalendar-2027-pro` ponovi isto, ali Publish directory: `pro`. Nemoj stvarati nove projekte niti mijenjati adrese. Ako Netlify nudi opciju za praćenje dodatnih grana, isključi branch deploys i ostavi samo produkcijsku granu.
5. Provjeri da oba projekta učitavaju istu granu `calendar-data`, ne produkcijsku granu `main`. Status na vrhu pokazuje posljednju uspješnu provjeru, početne podatke ili nedostupan mrežni izvor. Prvi dohvat mora uspjeti prije nego se sustav smatra aktivnim. Dnevni zapisi na zasebnoj grani podataka ne zahtijevaju novi produkcijski deploy na Netlifyju.
6. Osobni podaci ostaju na istim domenama u pregledniku. Prije objave izvezi sigurnosnu kopiju iz Pro verzije. Između domena nema automatskog prijenosa osobnih podataka.

## Alternativa: ZIP objava bez povezivanja Netlifyja s Gitom
Nakon kreiranja repozitorija, u obje mape `standard` i `pro` otvori `feed-config.js` i zamijeni prazan URL s `https://raw.githubusercontent.com/TVOGITHUBIME/brm-kalendar-2027/calendar-data/calendar.json` (zamijeni TVOGITHUBIME stvarnim imenom). ZIP svake mape mora sadržavati index.html u korijenu. Učitaj svaki paket u svoj postojeći Netlify projekt. GitHub Actions i dalje treba aktivirati prema koracima 1–2. Ova opcija čuva postojeći postupak ZIP objave.

## Sigurnost podataka i ograničenja
- ACP ne nudi potvrđeni dokumentirani API za ovaj zadatak. Adapter koristi javni obrazac, a njegovi stvarni selektori i format rezultata tek se moraju provjeriti u prvom mrežnom izvršenju. Ovdje nije bilo mrežnog pristupa za testiranje tog obrasca u pregledniku.
- Dvosmisleni zapisi i mogući pomaci termina idu u `review`. Ako ACP pruža trajni ID, postojeći identitet se čuva pri promjeni datuma. Bez trajnog ID-a promjena koja bi mogla biti novi brevet zahtijeva provjeru. Nedostatak zapisa u jednom dohvatu nije dokaz otkazivanja. Ništa se ne briše automatski.
- LRM, Flèche i postojeći podaci organizatora ostaju sačuvani. Automatski LRM i nacionalni adapteri nisu aktivni, jer nije potvrđen strojno dostupan odgovarajući kalendar. Izravni izvori ostaju povezani.
- Izvorni kalendar obuhvaća sezonu do 06.11.2027.; nije samopodesiv za 2028. godinu. GitHub može odgoditi zakazane poslove i može ih zaustaviti nakon dulje neaktivnosti javnog repozitorija.
- Posjeti i objave podliježu Netlify limitima besplatnog paketa. GitHub Actions radi u okviru primjenjivih limita.

Izvori: https://www.audax-club-parisien.com/en/our-organizations/brm-world/ · https://www.randonneursmondiaux.org/ · https://docs.netlify.com/deploy/create-deploys/
