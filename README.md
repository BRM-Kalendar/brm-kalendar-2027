# Randonneur Kalendar

Regionalni i međunarodni kalendar breveta, osobno planiranje, evidencija rezultata, statistika i praćenje randonneurskih priznanja.

**[Otvori aplikaciju / Open the app](https://brm-kalendar.github.io/brm-kalendar-2027/)**

Aktualna verzija aplikacije: **v4.8t**. Robot za prijave: **v4.3**.

### v4.8t – Država starta i prijave u godišnjem kalendaru

Godišnji kalendar prikazuje kraticu države uz mjesto starta, primjerice Orašje (BiH) i Rajsavac (HR). Za provjerene otvorene prijave poveznica **Prijave otvorene** ispod termina otvara obrazac organizatora.

<a id="orasje-2026-07-25"></a>

### v4.8s – Homologacije za BRM 200 km Orašje

Na brevetu u Orašju 25. srpnja 2026. **Mensur Krdžalić** završio je za **9 h 50 min** i ima broj **1067502**. **Tunjo Dominković** završio je za **11 h 40 min** i ima broj **1067503**. Organizatorova lista navodi 1067503 uz oba imena. Ispravak za Krdžalića potvrđen je uredniku 4. prosinca 2026. Obje su vožnje u glavnom registru homologacija i izvozu za Excel i Access. [Završna lista organizatora](https://www.randonneurs-srpska-bih.com/rezultati#h.i1fziomfji9i_l)

### v4.8r – Pretraga po broju homologacije

U odjeljku **Statistika → Broj homologacije** upiši cijeli broj ili oznaku za pretragu svih godina u hrvatskim i evidentiranim inozemnim rezultatima. Ako RC i ACP objavljuju različite oznake za isti završetak, obje vode do zapisa. Kod podudaranja više zapisa usporedi vozača, datum, udaljenost i izvor.

Za lokalni izvoz u Excel ili Access iz korijena preuzete kopije repozitorija pokreni `node scripts/izvezi-homologacije.mjs` (Node.js 18 ili noviji). Skripta čita svježe hrvatske rezultate i uključuje inozemne vožnje iz preuzete verzije. Sprema `Homologacije_Access.csv` u trenutačnu mapu. U čarobnjaku za uvoz odaberi UTF-8, razdjelnik točku sa zarezom i tekst za oba stupca s homologacijskim oznakama.

### v4.8q – Prikaz dopuna u poretku po broju breveta

U poretku za sve godine stupac „Dopuna RC-a” i njegovo objašnjenje prikazuju se kad barem jedna osoba u prikazanim retcima ima dopunu. Prikaz se prilagođava odabranoj kategoriji i proširenju popisa.

### v4.8p – Laktaši 2020. i Štrigova 2017.

Tereza Vuković i Damir Ćurić završili su BRM 200 km Laktaši – Ljekarice 8. kolovoza 2020. za 12 h 35 min. U godišnjaku RC-a vožnja se zove „Ljeto 2020”. Organizator je Terezi dodijelio homologaciju 753656, a Damiru 753657. Terezina vožnja u Bihaću 20. lipnja iste godine dobila je broj 750819 i vrijeme 11 h 55 min. [Laktaši](https://www.weebly.com/uploads/1/0/0/0/10009147/published/rezultat-200k-8-avg-2020-la.png?1597082745) · [Bihać](https://www.weebly.com/uploads/1/0/0/0/10009147/published/rez-20-6-2020-bihac.png?1593116490)

Rezultat iz Štrigove 8. travnja 2017., upisan pod prezimenom Husajina, pribraja se profilu Andree Heged. Svih devet njezinih domaćih završetaka sada ima pojedinačni zapis. [Rezultat 557729](https://randonneurscroatie.hr/brm-200-km-strigova-2017-rezultati/) · [Profil s oba prezimena](https://cqranking.com/women/asp/gen/rider.asp?riderid=11071)

### v4.8o – Rajsavac i oznake u Novostima

Za BRM 200 km Rajsavac 19. prosinca 2026. RC prima prijave do 17. prosinca u 23:59. Robot prepoznaje rok u rečenici uz prijavni obrazac. Novosti prikazuju status prijava i navode konkretne promjene datuma, vremena starta, rute ili roka.

### v4.8n – Ares Buršić u 2009. godini

Godišnji pregled RC-a priznaje Aresu Buršiću četiri breveta u Sloveniji, ukupno 1.100 km. Završna lista prvog hrvatskog breveta u Svetoj Nedelji ne sadrži njegovo ime.

### v4.8m – Prijave za Orašje i promjene u Novostima

Za Orašje 5. prosinca 2026. provjereni su obrazac i rok prijave. Novosti navode promijenjeni podatak. Posjet stranici organizatora bez nove informacije ne označava hrvatski brevet izmijenjenim. Dnevna provjera ACP-a izvršava se i kad GitHub kasnije pokrene planirani zadatak.

### v4.8l – Potvrđene kategorije za devet vozača

Urednik je potvrdio kategorije za osam sudionika breveta u Prelogu 2013. i za Kristijanu Pavlić. Sveukupni poredak obuhvaća 1.892 muškarca i 159 žena. Svi profili imaju dodijeljenu kategoriju i u izvanmrežnom prikazu.

### v4.8k – Pojedinačni rezultati Kosa, Babića i Zeca

Pet inozemnih breveta dobilo je poimeničnu potvrdu. Goran Zec završio je 2014. godine 600 km u Banjoj Luci i 200 km u Inđiji, a Siniša Babić u Mađarskoj 600 km 2014. i 1.000 km 2016. Darko Kos završio je u BiH dvije odvojene vožnje od 300 km u lipnju i srpnju 2023. Za njih trojicu time su riješene sve dopune RC-a. U poretku ostaju po jedna za Aresa Buršića i Andreu Heged. [Završne liste, pojedinačne homologacije i usporedba s godišnjacima](docs/rezultati/RC_Kos_Babic_Zec_2014-2023.pdf).

### v4.8j – Završne liste iz BiH i Srbije, 2015.–2020.

Sedamnaest pojedinačnih inozemnih rezultata zamjenjuje dopune RC-a. Za još 18 već evidentiranih vožnji dodani su podaci sa završnih lista. Zec i Horvat dobili su poimenične homologacije za 431 km na Flècheu Srbije 2019. Sveukupno preostaje sedam dopuna kod pet vozača. [Završne liste i izvorne poveznice](docs/rezultati/BRM_BiH_Srbija_2015-2020_zavrsne_liste.pdf).

### v4.8i – Godišnjaci RC-a od 2009. i tri Kosova breveta u Banjoj Luci

U Statistici su poimenične tablice za 2009.–2012., izvorni godišnjak i statistika za 2015. te obje datoteke za 2017. Dostupna je i statistika od 20. listopada 2016. Za 2013., 2014., 2016., 2018. i 2019. još se traži cjelovit poimenični godišnjak. Iz ranih tablica i godišnjaka za 2015. dodana su 73 inozemna završetka i dva hrvatska permanenta. Darko Kos dobiva tri potvrđene vožnje u Banjoj Luci (300, 400 i 600 km) iz 2015. Preostaju 24 pojedinačno nerazriješena završetka kod devet vozača.

### v4.8h – Prelog 2013., inozemni breveti 2017. i Rumunjska 2018.

U Prelogu je 21. rujna 2013. zabilježeno 35 završetaka s vremenom. Poimenični godišnjak RC-a za 2017. potvrđuje brevete u Banjoj Luci i Obudovcu te Velofrecciu Italianu. Za talijansku vožnju RC priznaje kilometre, a ACP u izvješću za 2017. navodi da vožnja nema njegovu homologaciju. Rumunjski registar za 2018. potvrđuje 600 km Gorana Zeca, vrijeme 39:25 i homologaciju 110642. Ukupni broj dopuna smanjen je s 45 na 27.

### v4.8g – Sveta Nedelja Classic 2017.

Prema najavi i završnoj listi Randonneurs Croatie svih 18 homologacija sa svetonedeljskog breveta od 300 km pripada 8. srpnja 2017. Arhivski zapis ranije je imao datum 8. srpnja 2016. Profili prikazuju ispravljenu sezonu i poveznicu na završnu listu s vremenima i pojedinačnim brojevima homologacija.

### v4.8f – Nenad Ciglar u Sloveniji 2007.–2009.

Slovenske završne liste potvrđuju tri BRM-a od 200 km. Nenad Ciglar završio je Zaključni brevet iz Črnuča 29. rujna 2007. te brevete iz Kopra 5. travnja 2008. i 4. travnja 2009. Svaki je rezultat povezan s datumom, vremenom i brojem homologacije. Za 2009. u njegovu profilu sada su vidljivi Koper i Sveta Nedelja, ukupno 400 km, koliko navodi i godišnji pregled RC-a.

### v4.8e – Trn u BiH i rezultati ekipnih breveta

Petru Gerstmanu BRM Trn od 200 km iz 2025. pribraja se vožnjama u Bosni i Hercegovini. Godišnjak RC-a navodi njegov završetak na stranici 29.

Dodano je šest pojedinačnih završetaka na Flèche Slovenija 2014. i pet na Flèche Hongrie 2016. Ekipi Randonneurs Croatie II sa startom u Zagrebu ACP je priznao 430 km. Ta udaljenost vrijedi za svih pet vozača, uključujući Sinišu Babića. Za dva breveta Silvija Pale-Halića na Sardiniji i jedan Darka Gelda iz 2023. upisani su datumi, brojevi homologacija i vremena iz talijanske završne liste.

Za 17 već evidentiranih rezultata Siniše Babića, Gorana Zeca i Darka Kosa dodane su poveznice na pojedinačne objave RC-a sa završnim listama. U poretku za razdoblje do kraja 2025. preostaje 45 dopuna kod deset vozača.

### v4.8d – Homologacije u Italiji i Austriji

Tri homologacije iz talijanske arhive zamjenjuju tri dopune RC-a. Ares Buršić završio je brevete od 600 km na Sardiniji i Siciliji, a Roberto Setnik brevet od 300 km u Veroni. Za Robertovih 600 km na Sardiniji potvrđeno je vrijeme od 38 sati i 15 minuta. Sinišinom brevetu od 600 km iz Haida preko Mariazella dodani su datum i broj homologacije uz postojeći izvor iz godišnjaka. Dopuna do kraja 2025. sada iznosi 45 vožnji kod deset vozača.

### v4.8c – Arhivske homologacije i ekipne vožnje

Dopuna RC-a do kraja 2025. smanjena je sa 136 na 48. Evidentirano je 98 dodatnih pojedinačnih završetaka, uključujući svih 15 homologacija zimskog breveta u Posedarju 17. prosinca 2016. Šest rezultata Kristine Bećirović iz razdoblja 2016.–2020. povezano je s profilom Kristine Koter. Deset ranije evidentiranih vožnji u Sloveniji i Mađarskoj dobilo je datum, broj homologacije i poveznicu na rezultat organizatora. Datum proljetnog breveta u Svetoj Nedelji 2013. usklađen je s objavom organizatora (28. travnja).

U poretku se posebno prikazuju poimenično potvrđeni breveti za koje godišnjak navodi samo godinu, naziv i kilometražu, a država još nije potvrđena. Kod inozemnog Flèchea rezultat ulazi u broj breveta, a kilometri se pribrajaju kada izvor potvrđuje ostvarenu udaljenost ekipe. U profilu vozača crtica u stupcu km označava da se ta udaljenost još provjerava.

### v4.8b – Pojedinačni rezultati iz arhive

Za 11 vozača iz kumulativnog poretka RC-a pronađeno je 30 dodatnih završetaka, a četiri postojeće homologacije Petra Gerstmana spojene su s njegovim profilom. Ručna dopuna za sve vozače smanjena je sa 170 na 136. Domaći nastupi na Croatian Super Randonnée vode se kao permanenti. U poretku se može otvoriti broj homologacije za svaki od tih nastupa.

Poimenični godišnji izvještaj RC-a potvrdio je 16 završitelja na BRM-u Stara Vaga u Čakovcu 13. listopada 2012. Za četiri završitelja na Four Corners of Croatia upisan je ispravan datum 21. lipnja 2023. prema registru LRM-a.

### v4.8a – Potvrđene kategorije u arhivskom poretku

Urednik je potvrdio kategoriju M za preostala 23 vozača. Njihovih 47 već evidentiranih vožnji sada je uključeno u muški poredak. U profilu svakog vozača nalazi se poveznica na rezultat RC-a.

### v4.8 – Međunarodne vožnje i provjera homologacija

U odjeljku **Međunarodne** prvi je prikaz Europa. U polju Područje odaberi Izvan Europe ili ECR. Popis država prati odabrano područje i godinu. NorthCape4000 ima vlastitu oznaku ultra vožnje. Kartica glavnog starta sadrži i datum starta iz Berlina.

U **Statistika → Hrvatski breveti → Po brevetima** otvori **Provjera homologacija po brevetu** za regionalni pregled. Robot jednom dnevno provjerava dospjele događaje. Za Hrvatsku su rokovi 7., 10. i 14. dan, za ostale zemlje 2., 4. i 7. dan. Nakon toga ponavlja provjeru tjedno dok se rezultati ne usklade. Potpuna hrvatska lista s novim vožnjama dopunjava evidenciju. Neslaganja i inozemne dopune pregledava urednik. Svaku novu razliku dobiva jednom u zbirnoj e-poruci. Slanje zahtijeva postavljeni račun za poštu.

### v4.7ac – Objedinjeni vozački profili i Flèche Croatie 2026.

Spojen je 21 par arhivskih profila. U pregledu svih godina zajedno su prikazane vožnje koje su prije bile razdvojene zbog pravopisa ili poretka imena i prezimena. Za Gorana Pihača, Damira Šimpovića i Vladimira Škrapca identitet je potvrdio urednik. Obje Marijeve vožnje prikazuju se pod imenom Mario Noršić-Hogać iz godišnjaka RC-a za 2024.

U odjeljku Statistika → Hrvatski breveti za 2026. zabilježeno je da Flèche Croatie te godine nije održan.

### v4.7ab – Breveti istog datuma i startni brojevi PBP-a

Na naslovnici su prikazani svi predstojeći breveti prvog raspoloživog datuma u odabranoj sezoni. Za 5. prosinca 2026. prikazani su Orašje i Beograd, po 200 km.

Za 46 hrvatskih završetaka PBP-a u izdanjima 2011., 2015., 2019. i 2023. startni broj vodi na redak u službenoj listi ACP-a. Primjer je Tihomir Šikić, J170, 89 h 08 min (2023.). U osobnom CSV-u startni broj ima vlastiti stupac. Brojevi sudionika koji se nisu kvalificirali kao završitelji izostavljeni su iz ovoga pregleda.

### v4.7aa – Arhivski poredak i BiH 2026.

Spojeno je 11 potvrđenih parova vozačkih zapisa. Urednik je potvrdio 20 dodatnih zapisa u kategoriji Ž. U pregledu svih godina evidentirano je 1.883 muškarca, 159 žena i 23 osobe za koje još treba potvrditi kategoriju.

Breveti od 1.000 km 19. lipnja i 22. kolovoza označeni su kao Multistart. Oba su povezana s odgovarajućom stavkom za Šamac u kalendaru ACP-a. U lipnju su Đuro Benković i Josip Lešić startali u Orašju. U kolovozu završna lista navodi Banju Luku i jednog završitelja, Slavena Saljija (BiH).

### v4.7y – Godišnji poredak

U odjeljku Statistika → Pregled po vozaču · M/Ž za svaku godinu i svaki odabir kategorije prvo se prikazuje poredak po broju breveta, a zatim po kilometrima. Ženski godišnji poredak odmah prikazuje sve vozačice s potvrđenom kategorijom. Klik na ime otvara vožnje, homologacije i izvor kategorije.

Za sezonu 2026. dodano je 14 potvrda kategorije. U pregledu od 2. prosinca 2026. ženski poredak tako obuhvaća 22 vozačice. Poredak se izračunava iz evidencije pri svakom prikazu.

### v4.7x – Petra Kovačić u ženskom poretku

U Statistici odaberi Pregled po vozaču · M/Ž → Žene. Petra Kovačić ima 13 hrvatskih breveta i 3.400 km. Tri završetka pripadaju 2025., a deset sezoni 2026. Urednik je potvrdio kategoriju. Poveznica na rezultat RC-a otvara popis homologacija u Laktecu. U ženski poredak uključene su i Kristina Bećirović, Maja Bonačić, Paula Barbarić Krajačić i Sandra Pasanec prema ženskoj tablici u godišnjaku RC-a za 2020., str. 10.

[Otvori ženski poredak i Petrine homologacije](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=vozac&kategorija=Z&godina=sve&vozac=Petra%20Kova%C4%8Di%C4%87)

### v4.7w – Zahtjev za RC12

U zahtjevu za RC12 za slanje popuni osobne podatke, odaberi dvanaest prihvatljivih mjesečnih završetaka i potvrdi vožnje i homologacije. Podatke o klubu i ACP broj možeš dopuniti za Word obrazac. Nepotpun zahtjev možeš preuzeti kao nacrt. Ranije spremljeni nacrti dostupni su pod istim vozačem i razdobljem.

### v4.7v – Povijesne homologacije LRM-a

U pojedinačnoj evidenciji dodano je 15 inozemnih završetaka hrvatskih vozača od 2010. do 2019. (22.932 km). U Statistici odaberi RC u inozemstvu → LRM 1200+ → Sve godine. Poveznica Rezultat vodi na pojedinačnu homologaciju. Za Zagreb od 24. svibnja 2023. deset postojećih završetaka dopunjeno je brojevima 18736–18745. U hrvatskoj evidenciji vožnja se i dalje obračunava kao 1.200 km.

[Pogledaj LRM rezultate u aplikaciji](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=inozemstvo&vrsta=lrm)

Pričuvna aplikacija: [Netlify](https://brm-kalendar-2027-pro.netlify.app/).

## v4.7t – Prijenos potvrđenih homologacija u statistiku

Potvrđene dopune hrvatskih završetaka iz BiH za 2026. učitavaju se iz `docs/rezultati/BiH_2026_dopune.js`. Prikazuju se u inozemnim rezultatima, poretku i pregledu sezone. Uz popis dopuna prenosi se i ažurirani CSV završetaka.

## v4.7s – Ispravak imena na BRM-u 200 km u Mostaru

Jelena Vukosavljević završila je vožnju 28. veljače 2026. za 13 h 10 min. Homologacija 1037357 evidentirana je za BiH. Administrator je potvrdio identitet, a država je provjerena u popisu rezultata PBP-a 2023., str. 19.

## v4.7r – Potvrđeni ishodi triju breveta u BiH

Bijeljina 200 km (9. svibnja 2026.) i Banja Luka 1.000 km (24. listopada 2026.) nisu održani. Na 300 km u Banjoj Luci 19. rujna nitko nije završio. Administrator je potvrdio ishode 2. prosinca 2026. Pregled obuhvaća 35 završnih lista i tri potvrđena ishoda. Evidentirana su 43 hrvatska završetka na brevetima i 11.200 km.

## v4.7q – Klub i ACP broj u zahtjevu RC12

U zahtjevu za RC12 otvori **Osobni podaci za zahtjev → Podaci o klubu**. Naziv i ACP broj preuzimaju se iz profila istog vozača kao u obrascu Super Randonneur. Možeš ih ispraviti, upisati drugi klub ili odabrati **Upiši Randonneurs Croatie**. U Wordu su odabrane vrijednosti u poljima **CLUB** i **ACP Code**, i pri preuzimanju nacrta i u privitku e-pošte.

## v4.7p – Zajednički osobni podaci za SR i RC12

Kad otvoriš zahtjev za istog vozača, oba obrasca preuzimaju ranije upisana polja. U RC12 iz osobne evidencije odaberi vozača pod **Osobni podaci za zahtjev → Podaci vozača** ili odaberi **Novi unos**. Svako polje možeš promijeniti. Podaci su dostupni dok radiš u otvorenoj stranici. Za sljedeći posjet označi **Spremi osobne podatke na ovom uređaju**. Aplikacija prepoznaje i osobne podatke iz ranijih spremljenih nacrta RC12. Gumb **Spremi nacrt** poravnan je s poljem za početni mjesec serije.

## v4.7o – Obrasci za medalju Super Randonneur i priznanje RC12

U SR obrascu otvori **Osobni podaci za zahtjev**. Ako označiš spremanje na uređaju, aplikacija može ponovno popuniti podatke za istog vozača u SR i RC12 obrascima otvorenima iz objavljenih rezultata. Uklanjanjem oznake uklanjaš spremljeni profil tog vozača. Odaberi po jedan brevet za 200, 300, 400 i 600 km. Oba obrasca završavaju gumbima **Preuzmi obrazac**, **Pošalji RC-u** i **Zatvori**. Za SR poruka sadrži godinu i odabrane četiri homologacije u privitku. Adresu primatelja vidiš iznad gumba.

## v4.7n – Potvrđena adresa za zahtjeve RC12

Zahtjevi za RC12 iz aplikacije pripremaju se za info@randonneurscroatie.hr. Adresu koristi i poruka s priloženim Word obrascem.

## v4.7l – Preuzimanje i slanje obrasca RC12

**Preuzmi obrazac** sprema Word na uređaj i kad serija ili osobni podaci još nisu potpuni. **Pošalji RC-u** priprema zahtjev nakon 12 valjanih mjeseci, popunjenih osobnih podataka i potvrda članstva te vožnji. Na uređaju koji podržava dijeljenje Word datoteka vozač odabire aplikaciju za e-poštu i upisuje prikazanu adresu primatelja. Na ostalim uređajima preuzima se poruka za e-poštu (.eml) s adresom i privitkom. Vozač potvrđuje slanje u svojoj pošti.

## v4.7k – Automatsko popunjavanje obrasca RC12

Za odabranog vozača aplikacija sama popunjava svih 12 mjeseci za koje ima homologirani završetak. Ako u mjesecu ima više vožnji, predlaže prvu prihvatljivu po datumu i nudi ostale. Odabir zamjenjuje datum, kilometre, naziv i homologaciju za taj mjesec. **Uredi podatke** otvara pojedinačni unos, a **Spremi nacrt** pamti izbor na uređaju. Isto vrijedi za zahtjev iz osobne evidencije. Nepotpunu seriju možeš preuzeti kao nacrt u Wordu. Ako je vožnja odgođena u sljedeći mjesec, u retku prvotnog mjeseca dovoljno je upisati datum stvarnog starta i potvrditi odgodu.

## v4.7j – Datumi provjere i promjene kalendara

GitHub Actions svakog dana u 07:00 po zagrebačkom vremenu zakazuje provjeru regionalnih kalendara ACP-a i LRM-a. Posao čita izvore i ako se izvršavanje odgodi. Ručna provjera dostupna je pod Actions → ACP daily calendar → Run workflow.

U podnožju svaki izvor ima svoj datum posljednje uočene promjene. Prvo uspješno očitanje nove verzije uspostavlja osnovu za usporedbu. U odjeljku **Posljednja uspješna provjera** vidi se vrijeme čitanja svakog izvora. Redoslijed redaka i tehničke oznake ne utječu na datum promjene.

## v4.7i – Kontakt u podnožju

Za opći upit otvori **Kontakt** iznad poveznice **Privatnost analitike**. U prozoru možeš pripremiti e-poruku ili kopirati adresu. Za popis vožnji koje treba dopuniti i dalje koristi **Pripremi prijavu e-poštom** ispod objavljenih rezultata u Statistici.

## v4.7h – Dopune i ispravci u Statistici

U odjeljku **Statistika** pregledaj objavljene rezultate. Ispod popisa nalazi se **Dopune i ispravci rezultata**. Gumb **Pripremi prijavu e-poštom** otvara poruku administratoru na randonneur.kalendar@gmail.com. Navedi sve vožnje koje nedostaju ili podatke koje želiš ispraviti. Možeš priložiti i vlastitu tablicu. Administrator provjerava prijavu prije unosa u javnu evidenciju.

## v4.7g – Zajednička prijava vožnji

Uvedena je jedna e-poruka za prijavu više vožnji iz različitih sezona.

## v4.7e – Datum održavanja breveta u Tešnju

BRM 200 Tešanj održan je 24. svibnja 2026. i povezan sa zapisom ACP-a od 23. svibnja. Na završnoj je listi 10 homologiranih završetaka i 2 DNS.

## v4.7d – Čokori 200 km i Banja Luka 1.000 km

Čokori i Banja Luka od 4. travnja isti su BRM 200, s 11 homologiranih završetaka.

U pregledu sezone BiH 2026. završen je pregled liste od 22. kolovoza. Jedini je završio Slaven Salji (BiH), 69 h 07 min, homologacija 27344. Jovan Živković ima oznaku DNF. Hrvatskih završetaka na ovom brevetu bilo je 0. Veza s kalendarskim zapisom za Šamac zaključena je u v4.7aa.

## v4.7c – Provjera spornih stavki BiH 2026.

Pregled prikazuje izvore i ishod provjere za svih osam stavki. Šćepan Polje ima državu starta Crnu Goru i organizatora iz BiH. Za dvojicu vozača lipanjskog multistarta dopisan je start u Orašju. U pregledu ostaju 43 hrvatska završetka na brevetima i 11.200 km.

## v4.7b – Manji autorski bicikl

Širina bicikla smanjena je za četvrtinu. Uz zadanu veličinu teksta bicikl zauzima 36 px na mobitelu i 42 px na većem zaslonu. Ista veličina vrijedi tijekom pomicanja i u podnožju.

## v4.7a – Bicikl uz donji rub stranice

Mali autorski bicikl prati pomicanje stranice ulijevo i udesno. Kad stigneš do podnožja, zaustavlja se ispod poveznice „Privatnost analitike”. Uz uključeno smanjeno kretanje prikazuje se na tom mjestu.

## v4.7 – Provjera potpunosti homologacija, BiH 2026.
 
U odjeljku Statistika → RC u inozemstvu otvori **Obuhvat sezone BiH 2026.** Pregled povezuje 38 stavki kalendara i najava s 35 pronađenih završnih lista. Za svaku vožnju vidi se izvor i broj potvrđenih hrvatskih završetaka. Banja Luka B-HARD ima zaseban pregled ultra rezultata. U zbroj su dodani Mario Balatinac, Vladimir Hodak i Tomislav Kremer u Brčkom te Josip Jozić u Prozoru, ukupno četiri homologacije i 800 km.

## v4.6s – Zajednički pregled inozemnih vožnji

Pod Statistika → RC u inozemstvu početni odabir Sve vožnje uključuje brevete i ultra vožnje. Za Aresa Buršića u sezoni 2026. vidi se talijanski LRM od 1.200 km i poljska ultra vožnja od 3.600 km, ukupno 4.800 km u inozemstvu. Statistika koristi službenu duljinu discipline. U završnoj listi organizator bilježi 3.599 prijeđenih kilometara. Zasebni filtri dostupni su za svaku vrstu vožnje.

Poveznica preko `osvjezi.html` provjerava novu verziju aplikacije prije otvaranja odabranog pregleda. Možeš je koristiti i kada postojećom instalacijom još upravlja izvanmrežna verzija.

## v4.6r – Dopuna rezultata vozača

Uvezeno je 70 homologacija BRM 200 km Štrigova od 8. travnja 2017. [Izvorna lista RC-a](https://randonneurscroatie.hr/brm-200-km-strigova-2017-rezultati/). Marijanu Klujberu pripisana je i Sveta Nedelja 2025., upisana kao „Marjan” pod brojem 1012058. Godišnjak RC-a za 2025., str. 22, navodi istu vožnju pod punim imenom. Do Benkovca 24. listopada 2026. evidencija sadrži 94 BRM-a i šest slovenskih permanenata, ukupno 100 završetaka.

Ares Buršić u Race Around Poland 2026. ima 3.599 km u vremenu 239:07:53. U konkurenciji solo bez pratnje zauzeo je šesto mjesto, a u kategoriji M50+ treće. U odjeljku Statistika → RC u inozemstvu odaberi Poljsku i Ostale ultra vožnje. Završna lista dostupna je uz rezultat.

## v4.6q – Priznanja i kvalifikacije

[**Tko je ispunio uvjete**](https://brm-kalendar.github.io/brm-kalendar-2027/?priznanja=serije) otvara serije SR i RC12, pripadajuće homologacije, zahtjeve i zaseban popis priznanja koja je objavio RC. U odabir ulaze i datirane inozemne homologacije vozača iz hrvatske evidencije za koje nema potvrde članstva za tu sezonu. RC potvrđuje članstvo i dodjelu priznanja.

[**Moj napredak**](https://brm-kalendar.github.io/brm-kalendar-2027/?planiranje=priznanja) omogućuje izravan odabir vozača iz objavljenih rezultata ili rad s osobnom evidencijom. Za nedostajući uvjet otvori **Pronađi** i dodaj vožnju u **Moj plan**.

## v4.6p – Službeni obrazac ACP-a za Super Randonneur

U **Priznanja i kvalifikacije → Tko je ispunio uvjete** odaberi godinu i vozača s potpunom serijom. Gumb **Pripremi zahtjev za medalju** otvara francuski obrazac ACP-a. Za svaku duljinu preuzima se prva homologirana vožnja, a drugu možeš odabrati s popisa istog vozača u toj godini. Datumi i brojevi homologacija prate odabir. Upiši osobne i klupske podatke ili ih dopuni poslije u Wordu. Gumb **Upiši Randonneurs Croatie** popunjava klub i njegov ACP broj 230000. Osobni podaci koriste se samo u otvorenom obrascu i preuzetoj Word datoteci.

## v4.6o – Autorski znak u korisničkim uputama

U podnožju svake stranice korisničkih uputa nalazi se autorski znak bicikla.

## v4.6n – Najave breveta u Srbiji

Na kartici breveta poveznica **Najava i kontrole** otvara odgovarajuću najavu organizatora. Uz **Trasa** sada je dostupna i **Garmin trasa** kada ju organizator objavi. Prijava otvara obrazac za odabranu vožnju. Kalendar prikazuje vrijeme starta, kotizaciju i rok prema lokalnom vremenu. U paketu su najave za Icebreaker Brevet i Zimsku tepsiju.

Postojeći robot za organizatore provjerava javni popis iz rubrike Najave svakih šest sati. Spaja ga s jedinstvenim zapisom u kalendaru prema datumu, nominalnoj kilometraži i mjestu starta. Pri privremenom prekidu zadržava zadnju uspješnu provjeru.

## v4.6m – Sveukupni broj breveta prema evidenciji RC-a

U poretku **Sve godine → Po broju breveta** stupac **Dopuna RC-a** pokazuje razliku između pojedinačnih zapisa do kraja 2025. i većeg službenog zbroja s 18. stranice klupske statistike za 2025. Izvor pokriva deset vozača i deset vozačica. Kad se pronađe ranija vožnja, ona ulazi u odgovarajući stupac i dopuna se automatski smanjuje. Vožnje od 2026. uključuju se pojedinačno. Uvrštene su i četiri Babićeve vožnje prema godišnjem pregledu RC-a za 2012.

## v4.6l – Zbijeniji pregled inozemnih rezultata

U pregledu **RC u inozemstvu** broj homologacije ostaje vidljiv u retku vožnje. Jedan izvor otvara se izravno, a kod više izvora odaberi **Izvori** za popis svih poveznica.

## v4.6k – Cijeli broj homologacije u inozemnim rezultatima

U pregledu **Statistika → RC u inozemstvu** uži stupac za ime vozača oslobađa prostor za homologacijski broj i izvor. Na užem zaslonu svaki završetak prikazuje se sa svim podacima, uključujući homologaciju.

## v4.6j – Manji autorski znak

Autorski bicikl prikazuje se odmah ispod poveznice **Privatnost analitike**, centriran prema poveznici. Na mobitelu je širok 48 px, a na širokom zaslonu 56 px pri zadanoj veličini teksta.

## v4.6i – Autorski znak

U podnožju svih odjeljaka prikazan je mali cestovni bicikl u bojama autorova znaka. Na telefonu je centriran, a na širem zaslonu poravnan desno. Znak je dostupan i u instaliranoj aplikaciji bez mreže.

## v4.6h – Slovenski permanenti vozača iz Hrvatske

Dodano je 111 homologiranih završetaka 24 vozača iz Hrvatske od 2017. do 2026., ukupno 28.400 km. Na 2026. otpadaju 33 završetka i 8.300 km. Svaki unos ima broj homologacije, datum, vrijeme te poveznice na rezultat trase i profil vozača u evidenciji Randonneurs Slovenija.

U **Statistika → RC u inozemstvu** odaberi **Slovenija → Permanenti** ili otvori [sve slovenske permanente](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=inozemstvo&drzava=SI&vrsta=perm). U pregledu vozača i osobnoj statistici objavljenih rezultata redak **Od toga permanenti u inozemstvu** pokazuje već uključeni dio ukupnog broja i kilometara. Isti se podzbroj prikazuje u PDF izvješću. Hrvoje Pezelj ima 16 slovenskih permanenata i 3.900 km, od toga 14 i 3.500 km u 2026. [Profil Hrvoja Pezelja](https://www.randonneurs.si/user/?id=7&brevet_year=)

## v4.6g – Devet homologacija iz BiH za 2026.

U statistiku šestorice vozača iz Hrvatske dodano je devet završenih breveta i 3.900 km. Svaki novi zapis sadrži datum, udaljenost, vrijeme, homologacijski broj i poveznicu na službenu listu.

| Datum | Brevet | Vozači |
|---|---|---|
| 25. 4. 2026. | Brčko, 300 km | Đuro Benković, Alen Gratz, Josip Lešić, Igor Prevendar i Siniša Vojtulek |
| 19. 6. 2026. | Multistart BiH, 1.000 km | Đuro Benković i Josip Lešić |
| 25. 7. 2026. | Orašje, 200 km | Đuro Benković |
| 29. 8. 2026. | Prozor, 200 km | Tomislav Stojanović |

U izborniku **Statistika → Pregled po vozaču · M/Ž** odaberi **Svi**, godinu ili **Sve godine**, pa ime vozača. Popis ispod zbroja pokazuje koje su vožnje uračunate. [Službene homologacije organizatora](https://www.randonneurs-srpska-bih.com/rezultati) · [Izvještaj RBK Županja o BRM 1000](https://rbk-kotur.hr/brm-1000-biciklom-1000km-kroz-bih/)

## v4.6f – Mostar, Herceg Novi i Orašje

U Mostaru 18. travnja 2026. po jedan BRM 200 dodan je Darku Kosu, Blažu Skenderu, Marku Omrčenu, Tomislavu Stojanoviću i Josipu Vinkoviću. Vinkoviću su dodani i BRM 200 iz Herceg Novog 7. ožujka te BRM 200 iz Orašja 25. srpnja. Svih sedam unosa sadrži osobni homologacijski broj, vrijeme i poveznicu na službenu tablicu. U hrvatskoj statistici Vinković ima potvrđenu pripadnost RH, a članstvo u klubu Randonneurs Croatie za ovu sezonu ostaje otvoreno. [Rezultati organizatora](https://www.randonneurs-srpska-bih.com/rezultati)

## v4.6e – Homologacije Marija Maršića

Uvrštena su dva završetka iz kalendara Randonneurs Srpska / BiH. Mario Maršić završio je BRM 200 Herceg Novi 7. ožujka 2026. za 11 h 25 min (1038971) i BRM 200 Mostar 18. travnja za 12 h 30 min (1052573). U pregledu svih godina sada ima 53 domaća i 13 inozemnih završetaka, odnosno 16.900 km. Vožnju iz Herceg Novog možeš pronaći pod Crnom Gorom po mjestu starta i pod Bosnom i Hercegovinom po organizatoru. U ukupnom poretku računa se jednom. [Herceg Novi – rezultati](https://www.randonneurs-srpska-bih.com/rezultati#h.wllh2v1kd9fo_l) · [Mostar – rezultati](https://www.randonneurs-srpska-bih.com/rezultati#h.9nrqm7q33xaf_l)

## v4.6d – Zagrebački BONK 2024.

U bazu su uvrštene sve 32 homologacije za BRM 200 Zagreb – BONK od 27. siječnja 2024. U tablici stoji 20. siječnja, a organizator je potvrdio start 27. siječnja u 8 sati. Uvoz usklađuje datum samo za tu vožnju. Mario Greč završio je za 10 h 26 min, uz homologacijski broj 924576. U pregledu svih godina ima 50 hrvatskih i jedan inozemni završetak. [Homologacije](https://randonneurscroatie.hr/zagreb-200-km-2024-homologacije/) · [Obavijest organizatora o startu](https://randonneurscroatie.hr/brm/200-km-zagreb-2024/)

## v4.6c – Inozemni završeci vozača iz Hrvatske

U **Statistika → RC u inozemstvu** odaberi državu starta, godinu i vrstu vožnje. **London–Edinburgh–London** (GB) ima tri hrvatske homologacije LRM 1400. **Race Through Slovakia** (SK) ima jedan potvrđeni hrvatski solo završetak na 650 km. **NorthCape4000** vodi se pod Italijom i ostalim ultra vožnjama. Uvršteno je sedam starijih završetaka uz već evidentiranu Ivanu Štukelj. Isti se prolazak kroz više zemalja broji samo jednom.

Dopunjena je baza Paris–Brest–Paris i B-HARD. PBP obuhvaća četiri hrvatska završetka iz 2011., devet iz 2015., četrnaest iz 2019. i devetnaest iz 2023. U rezultatima B-HARD-a vrsta vožnje ovisi o homologaciji konkretne izvedbe. Svaki novi završetak ima izvor. Izvori koji potvrđuju državu vozača i izvori koji potvrđuju pripadnost klubu služe za odvojene provjere.

Pregled arhiva obuhvaća dostupna izdanja od 2009. do 2026. Potpunost se razlikuje po organizatoru. U Poljskoj su dostupni nacionalni poreci 2022.–2026. i rezultati pojedinih starijih ultra vožnji. U Češkoj su pregledani 1000 Miles Adventure od 2011., dostupne brnske homologacije i Czechia 1200. Slovački registar BRM-a počinje 2020. U nacionalnim i klupskim arhivima bez države vozača mogu nedostajati hrvatski završeci. Međunarodna baza ručno se dopunjuje potvrđenim rezultatima.

Za domaći Flèche svaki homologirani član dobiva jedan završetak i ostvarenu udaljenost svoje ekipe. U šest izdanja od 2020. do 2025. potvrđena su 174 pojedinačna završetka i 74.542 km. Za izdanje 2024. mogu se provjeriti RC i ACP broj uz isti rezultat. Urednik je potvrdio da Flèche Croatie 2026. nije održan. U profilu vozača i PDF izvješću redak **Od toga Flèche u Hrvatskoj** pokazuje već uključeni dio ukupnog broja i kilometara. U godišnjem pregledu domaćih BRM-a i Flèchea zaseban stupac prikazuje pojedinačne Flèche završetke. U Poljskoj je uvršten BRM 200 Mińskie Agate Lenarske-Praljak. Njezino prebivalište je u Hrvatskoj, a sportska oznaka u izvornom rezultatu POL.

## v4.6b – Korisničke upute

Gumb **Upute** u gornjoj traci otvara korisnički priručnik na računalu i mobitelu. Priručnik je dostupan i nakon pripreme aplikacije za izvanmrežni rad.

## v4.6 – Planiranje sezone

U Kalendaru ili u odjeljku Međunarodni označi dva ili tri breveta i odaberi **Usporedi brevete**. Tablica prikazuje datum, mjesto starta, duljinu, objavljeni uspon, stanje i rok prijava.

U **Priznanjima** otvori **Pronađi** uz nedostajuću SR duljinu, RC12 mjesec ili kvalifikaciju za odabrano izdanje PBP-a. Odabranu vožnju jednim klikom spremaš u **Moj plan**. Godišnji filtar plana obuhvaća popis, zbrojeve i izvoz. Planer može koristiti osobnu evidenciju ili datirane homologacije vozača odabranog pod **Osobna statistika**. Upute za hrvatski SR i RC12 donosi [Randonneurs Croatie](https://randonneurscroatie.hr/titule/), a kvalifikacijsko razdoblje određuje [pravilnik PBP-a](https://www.paris-brest-paris.org/en/rules-and-regulations-of-paris-brest-paris-randonneur/).

U **Osobnoj statistici** dostupno je preuzimanje PDF izvješća za godinu ili sve godine. Oba izvora rezultata podržavaju PDF i CSV. PDF se izrađuje na uređaju. U korisničkim uputama poglavlja o kalendaru, priznanjima i osobnoj statistici uključuju planiranje sezone i izvoz izvješća.

## Osobna statistika u v4.5.1e

U **Statistika → Osobna statistika → Objavljeni rezultati** upiši ime ili prezime i odaberi svoje ime s popisa. Aplikacija na tom uređaju pamti tvoj odabir i izračunava statistiku iz objavljenih rezultata u svojoj bazi. Nakon odabira imena otvara se pregled **Sve godine** s ukupnim brojem breveta i kilometrima. Za pojedinu sezonu odaberi godinu u izborniku. Popis vožnji i izvoz u CSV prate odabrano razdoblje. Ime možeš promijeniti ili ukloniti.

Pod **Moja evidencija** i dalje se računaju vožnje označene kao odvožene, uključujući osobno upisane kilometre, trajanje i uspon. Ista se vožnja može nalaziti u oba pregleda. Svaki pregled računa svoj zbroj. Izravna poveznica `?statistika=osobna` otvara osobnu statistiku.

## Kilometri breveta i ostalih ultra vožnji u v4.5.1c

U prikazu **Pregled po vozaču · M/Ž** tablica **Po kilometrima** početno prikazuje kilometre breveta, ostale ultra kilometre i njihov zbroj. Isključi **Uključi ostale ultra vožnje** za poredak po kilometrima breveta. Klik na ime otvara vožnje i izvore za odabranu sezonu ili sve godine. Ivana Štukelj u 2026. ima sedam breveta (3.164 km) te NorthCape4000 (4.000 km), ukupno osam vožnji i 7.164 km.

U **RC u inozemstvu** početni filtar uključuje sve evidentirane rezultate. Pretragom po vožnji ili vozaču može se otvoriti BRM 200 km Derventa od 8. kolovoza 2026. i potvrđene homologacije Ivana Galovića, Petra Gerstmana i Vedrana Pešuta. Svakom je već uračunat jedan završetak na 200 km.

## Statistika M/Ž u v4.5.1b

U **Statistika → Pregled po vozaču · M/Ž** odaberi **Svi**, **Muškarci** ili **Žene** te godinu ili **Sve godine**. Oba poretka prikazuju mjesta unutar odabrane kategorije. Isti odabir dostupan je u **Hrvatski breveti → Poredak vozača**. Iznad tablica možeš vidjeti koliko vozača ima potvrđenu kategoriju i za koliko ih podatak nedostaje. U pojedinačnom pregledu vozača dostupna je poveznica na izvor kategorije.

Kategorije su preuzete iz odvojenih poredaka u godišnjacima Randonneurs Croatie te iz službenih evidencija ACP-a, LRM-a i Randonneurs Serbia. Zajednički poredak obuhvaća i vozače bez potvrđene kategorije. Izravna poveznica podržava, primjerice, `?statistika=vozac&godina=2026&kategorija=z` za žene i `?statistika=vozac&godina=sve&kategorija=m` za muškarce.

## Sveukupni poredak u v4.5.1

Puni paket objedinjuje v4.4.2b, dopune v4.4.2c i v4.4.2d, pregled vozača iz v4.5 i sveukupni poredak iz v4.5.1. Za izravnu nadogradnju s v4.4.2b prenesi sadržaj mape `Randonneur_v4.6m` u granu `main` postojećeg repozitorija. Uključi mapu `.github/workflows` i datoteku `docs/.nojekyll`. Objavljeni rezultati i kalendar osvježavaju se kroz postojeće podatkovne grane. Na istom uređaju, u istom pregledniku i na dosadašnjoj adresi aplikacija nastavlja koristiti postojeću osobnu evidenciju.

U izborniku **Statistika → Pregled po vozaču** početni je odabir **Sve godine**. Prvi poredak prikazuje mjesto, vozača, hrvatske i inozemne završetke te njihov zbroj. Vozači s jednakim zbrojem dijele mjesto. Ispod je zaseban poredak po kilometrima. Odaberi ime za pregled po godinama i popis evidentiranih vožnji s izvorima. Za jednu sezonu odaberi godinu. Međunarodna evidencija je djelomična.

[Otvori sveukupni poredak nakon objave v4.5.1](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=vozac&godina=sve)

Dopuna mađarskih rezultata od 1. prosinca 2026. U prikazu **Statistika → Pregled po vozaču → 2026.** evidentirani su Vedran Pešut (26994) i Tomislav Bačani (26973). Obojica su završila BRM 1000 Fifty-Fifty sa startom 20. kolovoza u Pečuhu za 72 h 24 min. Mađarski organizator objavljuje njihove homologacije, a pripadnost RC-u dokumentirana je u godišnjaku za 2025. [Službeni rezultati](https://www.brmhungary.hu/eredmenyek/brm1000--fiftyfifty-2026).

U rubrici **RC u inozemstvu → Ostale ultra vožnje** evidentiran je i NorthCape4000 Ivane Štukelj. Odaberi 2026. i zadrži **Svi evidentirani**. Vožnja od Rovereta do Nordkappa (25. srpnja – 12. kolovoza 2026.) ulazi u statistiku ultra vožnji. Nazivna duljina iznosi 4.000 km. [Službeni popis, str. 10](https://drive.google.com/file/d/1OP83kvtQruuEgOLoYznxjTUwZnbdW0Bg/view).

U dopuni **v4.5.1a** provjeren je i službeni popis sudionika NorthCape4000 za oba starta 2026. Jedina osoba s oznakom HR je Ivana Štukelj, koja je krenula iz Rovereta. Organizator je potvrdio njezin dolazak na Nordkapp 12. kolovoza. [Popis sudionika](https://northcape4000.com/it/riders/) · [Rezultati izdanja 2026.](https://www.northcape4000.com/mediacenter/)

## Pregled po vozaču u v4.5

U izborniku **Statistika → Pregled po vozaču** odaberi godinu i vozača ili klikni na ime u jednom od dvaju godišnjih poredaka. Prikaz donosi broj breveta i kilometre u Hrvatskoj, inozemstvu i ukupno. Svaku vožnju možeš provjeriti preko poveznice na rezultat ili stranicu godišnjaka. Poredak po kilometrima i poredak po broju breveta prikazuju se zasebno. Vozači s istim zbrojem dijele mjesto.

Testna faza. Hrvatski dio obuhvaća objavljene domaće završetke. Poredak vozača uključuje evidentirane završetke BRM-a, LRM-a i PBP-a u inozemstvu, neovisno o godini dokaza klupske pripadnosti. U pregledu **RC u inozemstvu** članstvo je zaseban filtar. Tu se vode i ostale ultra vožnje. Neke su godine obrađene djelomično.

Izdanja 4.4.2c i 4.4.2d uključena su u puni paket. S v4.4.2b možeš prijeći izravno na v4.5.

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

Prijavne poveznice, trase, termini i statusi mogu se promijeniti. Provjeri informacije kod organizatora. Prikaz napretka prema priznanjima koristi osobnu evidenciju. Za SR, RC12 i PBP možeš odabrati i datirane objavljene homologacije spremljenog vozača. Dodjelu potvrđuje nadležna organizacija. Posebne uvjete ECR ciklusa 2027.–2030. treba provjeriti prema službenim pravilima.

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

U odjeljku **Priznanja i kvalifikacije → Tko je ispunio uvjete** odaberi Super Randonneur ili RC12 i godinu završetka. Za RC12 možeš izabrati i završni mjesec. Otvori ime za popis vožnji i obrazac. Uključi **Prikaži i nepotpune serije** za pregled dionica ili mjeseci koji nedostaju. Obrazac RC12 možeš dopuniti i potom izvesti u Word. Za potpunu SR seriju možeš preuzeti zahtjev za medalju. Vozač pregledava i šalje zahtjev. RC zasebno objavljuje dodijeljena priznanja.

Hrvatski poredak obuhvaća domaće završetke s javnim rezultatom. U starijim godinama pojedini zapisi imaju samo vrijeme vožnje. Za priznanja se koriste datumi i osobni brojevi homologacije. **RC u inozemstvu** prikazuje provjerene zapise iz godišnjih pregleda članova RC-a i rezultata organizatora. Pregled je djelomičan. PBP je zasebna vrsta breveta. Ostale ultra vožnje imaju zaseban zbroj. Domaći rezultati osvježavaju se kroz postojeći GitHub Actions postupak. Međunarodni pregled i popis dodijeljenih priznanja ovog izdanja ugrađene su snimke objavljenih rezultata.

Za ažuriranje GitHub Pages raspakiraj ZIP i prenesi sadržaj mape **Randonneur_v4.6b** u korijen postojećeg repozitorija, zadržavajući isti raspored mapa. Verziju možeš provjeriti u Postavkama.

U v4.4.2b odaberi **Preuzmi zahtjev (.docx)** za spremanje zahtjeva Super Randonneur. U podržanim preglednicima **Spremi kao…** omogućuje odabir mape. U ugrađenom pregledu možeš otvoriti isti zahtjev u zasebnoj kartici.

## Hrvatska arhiva 2025. u v4.4.2c

U prikazu **Statistika → Hrvatski breveti → Po brevetima** odaberi godinu. Uz ukupan broj završetaka sada je vidljivo koliko ih ima objavljen broj homologacije. Godina 2025. obuhvaća 51 hrvatski brevet i 1.334 pojedinačne homologacije, uključujući 24 s Flèche Croatie. Jurovčak je evidentiran 7. lipnja. Za BRM Zagreb Bonk uzet je datum iz objave i naziva službene tablice, 25. siječnja 2025.

Za Flèche su provjereni pojedinačni brojevi i kilometri iz službenih rezultata ACP-a. U obrascu RC-a za Davorina Mancea stoji „Favorin”, a ACP uz broj HR-2025-1022 navodi Davorin. [Rezultati RC-a](https://randonneurscroatie.hr/fleche-2025-rezultati/) · [Godišnjak ACP-a](https://www.audax-club-parisien.com/wp-content/uploads/2026/07/Brochure-Resultats-Organisation-2025.pdf#page=30)

[Izravni pregled 2025. nakon objave v4.4.2c](https://brm-kalendar.github.io/brm-kalendar-2027/?statistika=hr&godina=2025)

U istom prikazu otvori **Godišnjaci Randonneurs Croatie**. Pregled obuhvaća sezone 2009.–2025. Za 2009.–2012. dostupne su poimenične tablice, a za 2015., 2017. i 2020.–2025. klupski PDF-ovi. Godine s dostupnim sažetkom i bez cjelovite poimenične tablice posebno su označene. Godišnji zbrojevi članova uključuju i međunarodne vožnje.

## RC u inozemstvu u v4.4.2d

U **Statistika → RC u inozemstvu** izaberi godinu, državu i vrstu vožnje. Poredak po kilometrima i poredak po broju završenih breveta otvaraju se zasebno. LRM, Paris–Brest–Paris i ostale ultra vožnje imaju zasebne filtre. Kad je dostupan podatak LRM-a, prikazuju se kilometri i osobni broj iz njegove evidencije.

Zadani pregled uključuje sve potvrđene rezultate vozača s evidentiranom vezom s RC-om u godini vožnje ili u ranijoj sezoni. Odabir **RC evidentiran u ranijoj sezoni** prikazuje rezultate za koje je veza vozača s RC-om dokumentirana u prethodnom razdoblju. U obrasce mogu ući datirani BRM i LRM s potvrđenim brojem homologacije i potvrđenom vezom s RC-om u godini vožnje, prema pravilima odabranog priznanja. Za dio zapisa postoji samo godišnja evidencija. Arhiva je djelomična i ugrađena u izdanje.

Izvori obuhvaćaju priložene godišnjake RC-a 2020.–2025., [rezultate slovenskih breveta](https://www.randonneurs.si/brevets/), [Randonere Srbije](https://www.randonneurs-serbia.rs/), [tablice Randonneurs Srpska/BiH](https://www.randonneurs-srpska-bih.com/rezultati), [rezultate LRM-a](https://www.randonneur.me/index.html) i [B-HARD](https://www.bhardultrarace.com/2026-results/).
