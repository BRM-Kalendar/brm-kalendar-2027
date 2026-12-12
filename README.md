# Randonneur Kalendar

[Otvori kalendar breveta](https://brm-kalendar.github.io/brm-kalendar-2027/)

Pregledaj termine breveta, mjesta starta, udaljenosti i prijave organizatora. U godišnjem kalendaru uz mjesto starta prikazana je kratica države. Svoje vožnje možeš dodati u **Moj plan**, a objavljene rezultate potražiti u odjeljku **Statistika**.

Osobni plan i ručno upisane vožnje spremaju se u preglednik. Za prijenos na drugi uređaj koristi **Postavke → Prijenos osobnog plana i postavki**.

[Korisničke upute v5.1.2 (PDF)](https://brm-kalendar.github.io/brm-kalendar-2027/BRM_2027_Korisnicke_upute.pdf)

Upute vode od prve prijave na brevet do evidencije završetka, provjere homologacije i zahtjeva za medalju. U sadržaju odaberi i poglavlja o permanentima, međunarodnim priznanjima, sigurnosnoj kopiji ili radu bez interneta.

## Aktualna verzija · v5.1.2

U Novostima se uz objavljene rezultate vide broj završetaka i poveznice na završne liste breveta. U Obrascima za RC12 možeš provjeriti predloženo razdoblje od 12 uzastopnih mjeseci. U Postavkama su provjere kalendara objedinjene pod **Ažuriranje kalendara**.

Regionalni kalendar obuhvaća Hrvatsku, BiH, Srbiju, Sloveniju i Sjevernu Makedoniju. U [Međunarodne → Europa](https://brm-kalendar.github.io/brm-kalendar-2027/?odjeljak=medunarodne&vrsta=brm) uključeni su i austrijski i mađarski breveti. Zahtjev RC12 dostupan je u Obrascima. CroULTRA prikazuje rezultate utrka od 2023. do 2026.

Zupčanik u zaglavlju otvara instalaciju, prijenos plana i osvježavanje kalendara. Veći dokumenti preuzimaju se pri prvom korištenju. Prije odlaska na put preuzmi obrasce koji će ti trebati bez interneta.

## v4.15.0

Urednik sada može učitati službenu završnu listu iz Excela, CSV-a ili TSV-a. Pregled razlikuje nove završetke, dopune, jednake retke i sukobe. Potvrđena lista sprema se na poslužitelju i ažurira objavljene rezultate.

U pregledu homologacija otvori **Provjera po vozaču** za usporedbu završnih lista, osobne statistike i vožnji ponuđenih za SR, R5000 ili R10000. Pojedinačni urednički zapisi dostupni su nakon prijave. U obrascima R5000 i R10000 možeš spremiti nacrt na ovaj uređaj i nastaviti s istim vozačem i priznanjem. [Otvori pregled](https://brm-kalendar.github.io/brm-kalendar-2027/homologacije.html)

## v4.14.3

U obrascima Randonneur 5000 i 10000 svaka obvezna i dodatna vožnja ima polje za izbor i broj homologacije. Kad promijeniš vožnju, obrazac dohvaća njezin evidentirani broj i prenosi odabir u Word. Obrasci obuhvaćaju i evidentirane vožnje u inozemstvu. [Otvori obrasce](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=obrasci)

## v4.14.2

U **Postavkama → Homologacije po brevetu** mogu se provjeriti završeci, evidentirane homologacije i dostupnost u SR obrascu za HR, SLO, BiH, SRB i MKD. Pregled prikazuje datum provjere i može se filtrirati po godini, zemlji organizatora i nepotpunim zapisima. Urednički detalji dostupni su nakon prijave. [Otvori pregled](https://brm-kalendar.github.io/brm-kalendar-2027/homologacije.html)

## v4.14.1

U SR obrascu potvrdi svoje ime, odaberi kalendarsku godinu i zemlju predstavnika. Za svaku duljinu odaberi jednu završenu vožnju. Obrazac dohvaća njezin homologacijski broj. Uključene su evidentirane vožnje organizatora iz Hrvatske, BiH, Slovenije, Srbije i Sjeverne Makedonije. [Otvori SR obrazac](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=obrasci)

## v4.14

U podnožju su međunarodni kalendari ACP i LRM označeni globusom i kraticama, a ispod njih su poveznice na nacionalne organizatore. [Otvori podnožje](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=obrasci#footer)

Za rezultate iz Srbije osobna statistika prikazuje potvrdu homologacije prema službenom registru. [Otvori statistiku Srbije](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=srb)

## v4.13.36

Pri otvaranju zahtjeva za SR, Randonneur 5000 ili Randonneur 10000 najprije odaberi zemlju. Ime i adresa predstavnika prikazani su jednom u otvorenom obrascu, gdje možeš provjeriti kome će biti adresirana pripremljena poruka. [Otvori obrasce](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=obrasci)

U podnožju zastavice i kratice zemalja vode na stranice nacionalnih organizatora.

## v4.13.35

Rezultati, Moj napredak i obrazac RC12 koriste istu evidenciju. Uz svaki mjesec vidiš koja se vožnja računa, gdje treba dopuniti homologaciju i koji je mjesec iskorišten za ranije priznanje. Aplikacija nudi osvježavanje kada je spremila i provjerila sve datoteke novog izdanja. [Otvori RC12](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=napredak#rc12)

Za pripremu izdanja nakon izmjena u mapi `docs` pokreni `python scripts/release_assets.py` kako bi aplikacija mogla provjeriti datoteke za izvanmrežni rad.

## v4.13.34

U rezultatima i statistici objedinjene su 263 potvrđene skupine inačica imena. Pretraga prihvaća ranije zapise imena, a isti se završetak u ukupnom poretku broji jednom. [Otvori Regiju](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=regija)

## v4.13.33

U prikazu **RC12 → Službeni dobitnici** uz dobitnike su vidljiva evidentirana razdoblja priznanja. Ti se mjeseci izuzimaju pri provjeri nove serije. Uz svaki je redak gumb **Pošalji ispravak**. [Otvori službene dobitnike](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=titule&titula=rc12)

## v4.13.32

U rezultatima iz Srbije ispravljena su hrvatska i srpska latinična slova u starijim završnim listama. Potvrđene inačice imena vode do istog vozača. [Otvori Regiju](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=regija)

## v4.13.31

U **Novostima** odaberi državu organizatora. Otvaranje prijava, završetak breveta i objava rezultata prikazuju se kao zasebne vijesti. Naslov otvara detalje u Novostima, a poveznica na završnu listu otvara se u novoj kartici. [Otvori Novosti](https://brm-kalendar.github.io/brm-kalendar-2027/?odjeljak=novosti)

## v4.13.30

U odjeljku **Priznanja i rekordi → RC12 → Tko je ispunio uvjete?** pregledaj dovršena razdoblja prema objavljenim homologacijama. Odaberi godinu završetka ili ime vozača. [Otvori pregled RC12](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=rc12&pregled=ispunjeni)

## v4.13.29

Pod **Statistika → Po državama** odaberi državu i željeni pregled. U **Priznanjima i rekordima** možeš odabrati državu organizatora. Pod **Permanenti → Hrvatska / Slovenija** otvori **Potvrđeni završeci** uz rutu. Hrvatski i slovenski katalog te liste završetaka provjerava postojeće GitHubovo ažuriranje rezultata svakih šest sati (00:41, 06:41, 12:41 i 18:41 UTC). Prikaz navodi vrijeme posljednje uspješne provjere za odabranu državu. Slovenski poredak uključuje i potvrđene permanente kategorija 100 i 150 km. Duljina u poretku je nazivna, a na kartici slovenske rute prikazana je stvarna duljina trase.

Slovenski pregled prikazuje permanente zasebno i u ukupnom zbroju. Usklađeni su pojedinačni rezultati i „RC u inozemstvu”, a u slovensku evidenciju uvršten je i Flèche Slovenija 2026.

## v4.13.28

Glavne radnje u odjeljcima **Moj plan**, **Rezultati**, **Statistika**, **Priznanja i rekordi** i **Permanenti** imaju ujednačene gumbe i ikone. U **Postavkama** se upute za instalaciju prikazuju odmah ispod verzije aplikacije.

## v4.13.27

U odjeljku **Priznanja i rekordi → Obrasci** odaberi SR, Randonneur 5000 ili Randonneur 10000 i zemlju predstavnika. Za SR potvrdi odabranog vozača iz Statistike. Za svaku od četiri duljine možeš odabrati brevet, a obrazac preuzima njegov evidentirani homologacijski broj. [Otvori obrasce](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=obrasci)

## v4.13.3

U Kalendaru se uz odabranu sezonu ACP-a prikazuju njezini datumi i razdoblje za Super Randonneur. Pod **Titule → RC12 → Provjeri razdoblje** odaberi godinu početka i mjesec. U **Službenim dobitnicima** možeš prema odobrenom zahtjevu na svom uređaju zabilježiti razdoblje ranijeg priznanja. Aplikacija označava iskorištene mjesece i dobitnike čije razdoblje još treba provjeriti.

## v4.13.2

Provjera regionalnih kalendara ACP-a i LRM-a zakazana je svakoga dana u 07:15 po zagrebačkom vremenu. Ako GitHub kasni, provjera se obavlja pri pokretanju. U 14:45 robot ponovno pokušava očitati samo izvore za koje još nema uspješne provjere toga dana. Na dnu kalendara za svaki izvor vidiš ishod usporedbe i vrijeme posljednje uspješne provjere.

U odjeljku **Priznanja i rekordi → Medalje** prvo možeš pregledati pet BRM medalja po udaljenosti iz ciklusa 2024.–2027. Slijede medalje za Super Randonneur, RC12, Randonneur 5000 i Randonneur 10000. Uz svaku titulu možeš otvoriti svoj napredak. Slijede medalje za Paris–Brest–Paris i vožnje Les Randonneurs Mondiaux od 1.200 km ili više. [Galerija medalja](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=medalje)

U prikazu **Moj napredak** dodirni medalju uz naslov **Paris–Brest–Paris 2027** za povećanje. [Otvori karticu PBP-a](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=napredak#pbp)

## v4.13.1

- U **Moj napredak → Paris–Brest–Paris 2027** prikazane su **Pretprijava** i **Kvalifikacija za start**, svaka sa svojim razdobljem i pripadajućim vožnjama.

- U **Moj napredak** kartice **Randonneur 5000** i **Randonneur 10000** prikazuju kilometre, uračunate vožnje i uvjete koji nedostaju odabranom vozaču u odabranom razdoblju. Gumb **Ispuni zahtjev za medalju** priprema Word obrazac i e-poruku hrvatskom ACP predstavniku.

- U **Moj napredak → Super Randonneur (RC)** vozač s četiri potrebne homologacije u odabranoj godini može otvoriti **Ispuni zahtjev za medalju**.

- U **Moj napredak → RC12** i u zahtjevu za priznanje početak serije biraš u zasebnim izbornicima **Mjesec** i **Godina**.

- U **Rekordima** su dostupni breveti RC-a s rekordnim brojem nastupa te učestalost nastupa hrvatskih vozača prema duljini i vrsti breveta (statistika RC-a za 2025., str. 19).

- U **Priznanjima i rekordima** svaka službena titula i svaki godišnji poredak po kilometrima prvo prikazuju **Sve godine**. Za pregled pojedine godine odaberi je u filtru.

- Kartica **Priznanja i rekordi** okuplja [Titule](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=titule), [Rekorde](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=rekordi) i [Moj napredak](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=napredak).
- Za Super Randonneur i RC12 titulu i godinu odabereš jednom. Pregled **Službeni dobitnici** prikazuje objavljene titule, a **Tko je ispunio uvjete?** prikazuje serije iz evidentiranih vožnji i omogućuje pripremu zahtjeva. Ranije poveznice iz Statistike vode u novu karticu.
- Korisničke upute prate novi raspored priznanja i rekorda. Iz PDF-a se može izravno otvoriti i pregled po vozaču ili osobna statistika.

## v4.13

- **Statistika → [Titule i rekordi](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=titule)** prikazuje službeno objavljene dobitnike četiriju titula po godinama te godišnje i ukupne rekorde. Poredak po broju nastupa prikazuje deset najboljih pojedinačnih sezona.
- Popis Super Randonneura u odjeljku **Priznanja** dopunjen je službenim popisom za 2025.

## v4.12.8

- U tablici **Pojedinačno evidentirane vožnje** stupci **Vrsta** i **Država** prikazuju cijele riječi. Oznaka „Permanent” i naziv „Slovenija” stanu u jedan red.

## v4.12.7

- Svih 46 evidentiranih završetaka Paris–Brest–Parisa iz 2011., 2015., 2019. i 2023. ima upisan datum starta vozača. Datum je vidljiv u pregledu vozača i u odjeljku **RC u inozemstvu**.

## v4.12.6

- Rezultati BRM-a 200 km Sveta Nedelja prikazuju datum održavanja 28. veljače 2026. Uz završnu listu vidi se i prvotno upisani datum.
- Usklađeno je ime vozača u rezultatima, poretku i pretrazi homologacija.

## v4.12.5

- Dodana su dva rezultata s breveta u Ohridu 2026., s brojevima homologacija i poveznicom na završnu listu organizatora.

## v4.12.4

- Dopunjen je rezultat breveta u Skoplju za 2025. U pretrazi homologacija dostupni su broj i poveznica na završnu listu organizatora.

## v4.12.3

- U pojedinačnim vožnjama i pretrazi homologacija kilometraža se prikazuje u jednom retku, uključujući udaljenosti od 1.200 km.

## v4.12.2

- Ispravljeno je ime vozača u hrvatskim i inozemnim rezultatima, poretku i godišnjem izvješću. Pretraga prihvaća oba zabilježena oblika imena.

## v4.12.1

- U pregledu vozača, pretrazi homologacija i godišnjem izvješću objedinjeni su rezultati objavljeni pod različitim oblicima imena.

## v4.12

- Listu završetaka svakog breveta možeš provjeriti prema stupcu **R. br.** Numeriranje počinje od 1 u svakom prikazanom popisu.
- Zasebni urednički alat za odabranu godinu priprema Excel s hrvatskim brevetima, poretkom vozača i nalazima za provjeru.

## v4.11

- Osobni PDF prikazuje zasebnu oznaku ACP-a uz broj homologacije kada izvor navodi obje oznake. Uklonjen je skupni CSV s pregleda rezultata u BiH.

- Dodani su brojevi homologacija, datumi, vremena i poveznice na rezultate za 19 završetaka u Mađarskoj i dva u Srbiji.

- Dopunjeni su brojevi homologacija za 16 završetaka na hrvatskim brevetima od 2009. do 2014. Uz svaki broj dostupna je poveznica na slovenski izvor.

- U stupcu **Izvor** odaberi **Rezultat ↗** za završnu listu. Uz vožnje koje potvrđuje samo godišnjak prikazuje se referenca RC-a. Broj homologacije i zasebna oznaka ACP-a otvaraju svoje izvore kada su poveznice dostupne.

- U **Statistika → Broj homologacije** i u pregledu vozača svaki se rezultat na užem zaslonu prikazuje kao kartica s brojem homologacije, izvorom i gumbom **Prijavi ispravak**.
- Pri uvozu sigurnosne kopije vidiš broj novih, već evidentiranih i konfliktnih vožnji. Na novom uređaju aplikacija nudi prijenos postavki. Na uređaju koji već koristiš tu mogućnost možeš uključiti ručno.
- U **Postavkama** uz verziju vidiš i oznaku izdanja. Automatske provjere obuhvaćaju kalendar, prijave, rezultate i prijenos sigurnosne kopije.

## v4.10

Uz pojedinačni rezultat odaberi **Prijavi ispravak**. Obrazac preuzima vozača, brevet i evidentirani broj homologacije. Upiši što treba ispraviti i, ako je imaš, dodaj poveznicu na završnu listu. Gumb **Pripremi e-poštu** otvara poruku koju možeš pregledati i poslati uredniku. Gumb **Kopiraj prijavu** priprema isti sadržaj za ručno slanje.

Evidenciji inozemnih rezultata dodan je potvrđeni završetak slovenskog breveta iz rujna 2026.

## v4.9

- U regionalnom kalendaru uključi **Prijave otvorene**. Uz vožnju vidiš mjesto i državu starta, udaljenost, objavljeni rok te gumb **Prijavi se** za obrazac organizatora.
- U godišnjem kalendaru odaberi naziv breveta za javne podatke o startu, prijavi i trasi. **Uredi moj zapis** služi za tvoju osobnu evidenciju.
- **Novosti** prikazuju konkretne promjene. Kada su dostupna oba vremena starta, vidiš prijašnje i novo vrijeme. Promjene spremljenih vožnji nalaze se i u **Mojem planu**.

## v4.8v

- Ažurirane su korisničke upute za kalendar i statistiku.
- U rezultatima vožnje **Flèche Slovenija 2018.** dvjema je postojećim homologacijama dodano po **438,9 km** prema trasi ekipe *Slow Dance*. Svakom se vozaču i dalje računa jedan završetak.
- Dopunjeni su ekipni kilometri u rezultatima za Flèche Slovenija 2016. i 2018.
- Iz javne Statistike uklonjena je zbirka godišnjaka. Pojedinačni rezultati i poredak vozača i dalje su dostupni.

## Pregled ranijih dorada

| Verzija | Dorada |
| --- | --- |
| v4.8u | Pojednostavljena je početna stranica repozitorija. S nje se otvaraju kalendar i korisničke upute. |
| v4.8t | Godišnji kalendar uz mjesto starta prikazuje državu, primjerice **Orašje (BiH)** i **Rajsavac (HR)**. Kad su prijave otvorene i obrazac provjeren, poveznica uz termin vodi na prijavu. |
| v4.8s | Ispravljeni su podaci o homologacijama za BRM 200 km Orašje u registru i izvozu rezultata. |
| v4.8r | U odjeljku **Statistika → Broj homologacije** možeš pretražiti domaće i inozemne rezultate. Ako je uz vožnju evidentirana i zasebna oznaka ACP-a, možeš je pronaći po objema oznakama. |
| v4.8p–v4.8q | Usklađeni su rezultati iz Laktaša i Štrigove. Stupac s dopunama RC-a prikazuje se kada ih ima u odabranom poretku. |
| v4.8m–v4.8o | U **Novostima** se vidi što se promijenilo kod pojedinog breveta, primjerice datum, vrijeme starta, ruta ili rok prijave. |
| v4.8a–v4.8l | Dopunjeni su domaći i inozemni rezultati, sastavi ekipa i kategorije vozača. Više završetaka ima pojedinačni zapis s izvorom. |
| v4.8 | U odjeljku **Međunarodne** početni je prikaz Europa. Za ostale zemlje u filtru **Područje** odaberi **Izvan Europe**. |
| v4.7 | Proširena je evidencija regionalnih homologacija, objedinjeni su zapisi istih vozača i dorađeni obrasci za priznanja SR i RC12. |
| v4.6 | Usporedba dvaju ili triju breveta prikazuje datum, mjesto starta, udaljenost, uspon i prijave. U **Priznanjima** možeš pronaći vožnju koja ti nedostaje za odabranu seriju i dodati je u **Moj plan**. |
| v4.5 | **Pregled po vozaču** povezuje domaće i inozemne rezultate. Poredak po kilometrima i poredak po broju završenih vožnji možeš pregledati po godini i kategoriji. |
| v4.4 | Uvedena je pretraga hrvatskih rezultata po brevetu, vozaču i broju homologacije. |

## Izvori

Podaci o brevetima potječu iz kalendara organizatora, Audax Club Parisien i Les Randonneurs Mondiaux. Karta koristi Natural Earth i [OpenStreetMap](https://www.openstreetmap.org/copyright).

### Facebook objave za MKD

Za redovitu provjeru službene Facebook stranice Randonneurs Macedonia postavi brojčani ID stranice u GitHub Actions varijablu `MK_FACEBOOK_PAGE_ID`, a odobreni Meta Graph API token s pravom čitanja u tajnu `MK_FACEBOOK_ACCESS_TOKEN`. Zatim ručno pokreni postojeći workflow **Croatian brevet homologations** i provjeri MKD u Novostima. Redoviti workflow provjerava do 50 najnovijih objava. Za objave koje Meta označi javnima aplikacija prikazuje datum i poveznicu na izvor. [Meta Graph API](https://developers.facebook.com/docs/graph-api/reference/page/published_posts/)
