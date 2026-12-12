"""Generate the public user guide with Python, ReportLab and DejaVu Sans."""
from datetime import date
from pathlib import Path

from PIL import Image
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

EDITION = 'v5.1.3'
REVISION = date(2026, 12, 12)
BASE = 'https://brm-kalendar.github.io/brm-kalendar-2027/'
PDF = Path(__file__).resolve().parents[1] / 'docs' / 'BRM_2027_Korisnicke_upute.pdf'
WIDTH, HEIGHT = A4
MARGIN = 46
LINE = WIDTH - 2 * MARGIN
INK = '#17334A'
TEAL = '#006B68'

# Each chapter starts on its own page. Links to the app use its public navigation.
CHAPTERS = [
    ('Prvi koraci u aplikaciji', 'Korisničke upute', [
        ('intro', 'Randonneur Kalendar služi za pronalaženje breveta, planiranje vožnji i vođenje osobne evidencije. Brevet je vožnja zadane udaljenosti s kontrolnim točkama i vremenskim ograničenjem.'),
        ('1. Otvori aplikaciju', 'Otvori <b>Kalendar</b> za termine u Hrvatskoj, BiH, Srbiji, Sloveniji i Sjevernoj Makedoniji. Za Austriju i Mađarsku odaberi <b>Međunarodne → Europa</b>.'),
        ('link', 'Otvori kalendar breveta', ''),
        ('2. Upoznaj početni zaslon', 'Zupčanik otvara <b>Postavke</b>. U njima je pri dnu odjeljak <b>Pomoć i upute</b>. Na računalu odaberi karticu iz gornjeg izbornika. Na telefonu dodirni <b>Odjeljak</b>.'),
        ('3. Pronađi prvu vožnju', 'Otvori <b>Filtri</b>, označi <b>Hrvatska</b> i <b>200 km</b>. Odaberi mjesec na grafikonu ili u polju <b>Mjesec</b>. Za novi izbor pritisni <b>Poništi filtre</b>.'),
        ('mobile_image',),
        ('Kako se kretati kroz upute?', 'Na sljedećoj je stranici sadržaj. Dodirni naslov da prijeđeš na poglavlje. Na dnu svake stranice poveznica <b>Sadržaj</b> vraća te na popis. Poveznice poput <b>Otvori moje rezultate</b> vode iz PDF-a u odgovarajući prikaz aplikacije.'),
        ('Gdje što spremam?', 'U <b>Rezultatima</b> upiši svoje prezime za vožnje iz objavljenih lista. U <b>Moj plan</b> spremi buduće vožnje. Pod <b>Statistika → Regija</b> usporedi vozače po završecima u svim zemljama. Za medalje i zahtjeve otvori <b>Priznanja i rekordi</b>.'),
    ]),
    ('Sadržaj', 'Korisničke upute', [
        ('intro', 'Dodirni naslov za skok na poglavlje. Za pregled svojih vožnji kreni od poglavlja <b>Moji rezultati po imenu</b>.'),
        ('contents',),
    ]),
    ('Odaberi brevet', 'Kalendar  /  Međunarodne  /  Karta', [
        ('intro', 'Ako znaš mjesto starta, upiši ga u tražilicu. Ako tek biraš vožnju, kreni od države, udaljenosti i mjeseca koji ti odgovara.'),
        ('Kada je kalendar provjeren?', 'Zupčanikom otvori <b>Postavke → Ažuriranje kalendara</b>. Pritisni trokut za vremena posljednjih uspješnih provjera i promjene u regionalnom kalendaru ACP-a i LRM-a.'),
        ('Kako su raspoređeni termini?', 'Uz polje <b>BRM sezona</b> vidiš točne datume. Sezona ACP-a 2027. traje od 1. studenoga 2026. do 31. listopada 2027. Najduža noć u Rajsavcu 19. prosinca 2026. pripada ovoj sezoni, a za <b>Super Randonneur</b> računa se u 2026. godinu. Za ranije vožnje uključi <b>Prikaži protekle</b>.'),
        ('Primjer pretrage po mjestu', 'Upiši <b>Rajsavac</b> u polje <b>Traži datum, mjesto, organizatora ili klub</b>. U popisu provjeri datum, kilometre i državu starta. Ako nema rezultata, odaberi <b>Poništi filtre</b>, provjeri sezonu pa ponovi pretragu.'),
        ('Kako otvoriti pojedinosti?', 'Na kartici dodirni <b>Pojedinosti</b> za podatke o organizatoru, trasi i prijavama. U godišnjem pregledu dodirni naziv vožnje. Gumb <b>Otvori mjesec</b> vraća mjesečni popis.'),
        ('Kako usporediti dvije vožnje?', 'Označi <b>Za usporedbu</b> uz dva ili tri breveta pa odaberi <b>Usporedi brevete</b>. Usporedi datum, udaljenost, objavljeni uspon i prijave. Kratica uz mjesto označava državu starta, primjerice Orašje (BiH) ili Rajsavac (HR).'),
        ('Gdje su druge države i stalne rute?', '<b>Karta</b> prikazuje približno mjesto starta. U kartici <b>Međunarodne</b> prvi je prikaz Europa. Za ostale kontinente odaberi <b>Izvan Europe</b>. Za stalnu rutu s datumom po izboru otvori <b>Permanenti</b> i provjeri postupak prijave kod organizatora.'),
    ]),
    ('Filtri i usporedba termina', 'Kalendar', [
        ('intro', 'Tražiš cestovni brevet od 200 km koji starta u Hrvatskoj ili Sloveniji. Kad pronađeš dva prihvatljiva termina, možeš ih staviti jedan pokraj drugoga.'),
        ('1. Suzi popis', 'Proširi <b>Filtri</b>. Odaberi <b>Hrvatska</b> i <b>Slovenija</b>, zatim <b>200 km</b>. U polju <b>Podloga</b> odaberi <b>Cesta – potvrđeno</b>. Možeš označiti više država ili duljina. U pretraživanju kombiniraj datum i mjesto.'),
        ('2. Provjeri što filtar izostavlja', 'Ako pod <b>Najviše uspona (m)</b> odabereš 2.000 m, u popisu ostaju samo vožnje s poznatim usponom do te vrijednosti. Za vožnje bez tog podatka vrati <b>Sve (i nepoznato)</b>. Kod podloge <b>Nije navedeno</b> znači da vrstu podloge treba provjeriti kod organizatora.'),
        ('3. Poredaj ili pogledaj cijelu sezonu', 'Pod <b>Sortiranje</b> možeš staviti najmanji poznati uspon ili najveću duljinu na početak. Uključi <b>Godišnji kalendar</b> za pregled po mjesecima. Klik na naziv otvara javnu karticu. Kad želiš natrag u mjesečni popis, odaberi <b>Otvori mjesec</b>.'),
        ('4. Usporedi i odluči', 'Uz svaki od dva termina označi <b>Za usporedbu</b>. Na traci pritisni <b>Usporedi brevete</b>. U istoj tablici vidiš start, objavljeni uspon, stanje i rok prijave te organizatora. Možeš dodati i treću vožnju. Za novi izbor pritisni <b>Poništi odabir</b>.'),
        ('Kako izdvojiti izmjene?', 'Uključi <b>Samo novi, izmijenjeni i otkazani</b>. Ostali filtri i dalje vrijede. Ako očekivani brevet nedostaje, ukloni filtar prijava ili mjeseca, a po potrebi odaberi <b>Poništi filtre</b>.'),
    ]),
    ('Međunarodne vožnje', 'Međunarodne', [
        ('intro', 'Za europski BRM izvan pet regionalnih država otvori <b>Međunarodne → Europa</b>. U sezoni 2027. dostupno je 26 država, uključujući Austriju i Mađarsku.'),
        ('1. Odaberi područje i start', 'U polju <b>Vrsta vožnje</b> odaberi <b>BRM</b>, zatim državu i duljinu. Primjerice, za austrijski brevet odaberi <b>Austrija</b> i <b>400 km</b>. Za punu sezonu zadrži <b>Sve</b> godine i uključi <b>Prikaži protekle</b>.'),
        ('screen', 'europa', 'Za pregled svih europskih BRM termina odaberi BRM i uključi protekle vožnje.', 139),
        ('2. Pronađi drugu vrstu vožnje', 'BRM možeš izdvojiti prema duljini od 200 do 1000 km. Za duge vožnje izaberi LRM ili PBP. Za CroULTRA odaberi <b>Ultra vožnja</b> i upiši <b>Oriovac</b>.'),
        ('3. Izdvoji vožnje za ECR', 'Označi <b>Prikaži samo vožnje za ECR</b>. Prikaz uključuje PBP, LEL, 1001 Miglia Italia i kandidate za četvrtu vožnju. Ciklus odabireš u <b>Priznanja i rekordi → Moj napredak → ECR</b>.'),
        ('4. Provjeri podatke prije odluke', 'Pritisni <b>Dodaj u Moj plan</b>. Za prijavu otvori poveznicu organizatora. Ako mjesto starta nedostaje, na kartici je naveden klub. <b>Prikaži još vožnji</b> proširuje popis.'),
        ('link', 'Otvori europski BRM kalendar', '?odjeljak=medunarodne&vrsta=brm'),
    ]),
    ('Europski brevet na telefonu', 'Međunarodne  /  Mobitel', [
        ('intro', 'U gornjem izborniku <b>Odjeljak</b> odaberi <b>Međunarodne</b>. Filtri se na uskom zaslonu raspoređuju u dva stupca.'),
        ('screen', 'telefon-europa', 'Mobilni pregled europskih BRM vožnji.', 310),
        ('Primjer pretraživanja', 'Želiš li pronaći mađarski BRM od 600 km, odaberi <b>Mađarska</b> i <b>600 km</b>. Zadrži <b>Sve</b> u polju za prijave ako želiš vidjeti i termine bez objavljenog obrasca.'),
        ('Spremi i provjeri', 'Dodirni <b>Dodaj u Moj plan</b>. Gumb sada vodi u plan. Za prijevoz i dolazak na start provjeri točnu lokaciju na stranici organizatora.'),
        ('link', 'Otvori europske brevete', '?odjeljak=medunarodne&vrsta=brm'),
    ]),
    ('Nađi start na karti', 'Karta', [
        ('intro', 'Karta pomaže pri izboru polazišta. Oznaka obično prikazuje približno središte mjesta. Za dolazak na start preuzmi adresu iz najave organizatora.'),
        ('1. Odaberi koje vožnje želiš vidjeti', 'Odaberi <b>Regija</b>, <b>Europa</b> ili <b>Svijet – LRM</b>. Filtri za vrstu, godinu, državu i duljinu sužavaju prikaz. Za prošle vožnje uključi <b>Prikaži protekle</b>.'),
        ('2. Otvori grad', 'Broj na oznaci predstavlja vožnje. Dodirni skupinu da povećaš prikaz, a pojedinačno mjesto za datume i duljine. Gumb <b>Vrati</b> vraća početni obuhvat.'),
        ('screen', 'karta', 'Osnovna karta Europe grupira obližnja mjesta starta.', 182),
        ('3. Potraži mjesto bez oznake', 'Otvori <b>Sva startna mjesta i poveznice</b> i odaberi mjesto. Vožnje bez navedenog mjesta potraži u međunarodnom kalendaru prema datumu ili klubu.'),
        ('Koju kartu otvoriti na telefonu?', '<b>Osnovna karta</b> koristi podlogu spremljenu s aplikacijom. <b>Detaljna karta (internet)</b> učitava mrežnu podlogu OpenStreetMap. Ako se pločice karte ne učitaju, vrati se na osnovnu kartu. Za samu trasu otvori poveznicu na vožnji.'),
        ('link', 'Otvori kartu Europe', '?odjeljak=karta&podrucje=europa'),
    ]),
    ('Prijavi se i spremi vožnju u plan', 'Kalendar  /  Moj plan  /  Novosti', [
        ('intro', 'Prijavu zaprima organizator breveta. Oznake Planiran i Prijavljen služe tebi za praćenje vožnji koje si odabrao. Nakon slanja obrasca pričekaj potvrdu prema uputi organizatora.'),
        ('1. Spremi vožnju koja te zanima', 'Na kartici breveta odaberi <b>Dodaj u Moj plan</b>. U <b>Mojem planu</b> odaberi godinu vožnje i provjeri spremljeni termin. Isti se brevet u planu pojavljuje samo jednom.'),
        ('2. Pošalji prijavu organizatoru', 'U <b>Kalendaru</b> uključi <b>Prijave otvorene</b>. Uz javno dostupan popis vidiš broj prijavljenih i vrijeme zadnje provjere. Odaberi <b>Prijavi se</b> i pošalji obrazac organizatoru. Ako je obrazac zajednički za više vožnji, odaberi svoj brevet.'),
        ('3. Označi da si se prijavio', 'Vrati se u <b>Moj plan</b> i na toj vožnji promijeni <b>Moj status</b> u <b>Prijavljen</b>. Ako u kalendaru postoji samo datum održavanja, otvori najavu organizatora i ondje provjeri kada se otvaraju prijave.'),
        ('Provjeri promjene prije polaska', 'U <b>Mojem planu</b> pogledaj <b>Obavijesti za moj plan</b> ako ih ima. U <b>Novostima</b> možeš izdvojiti državu organizatora. Ako je start pomaknut i poznata su oba vremena, prikazuju se prethodno i novo vrijeme.'),
        ('Prenesi termine u osobni kalendar', 'U <b>Mojem planu</b> odaberi godinu pa <b>Izvoz plana .ics</b> za kalendarsku aplikaciju ili <b>Izvoz plana CSV</b> za tablicu. U glavnom Kalendaru isti formati obuhvaćaju filtrirani prikaz događaja.'),
    ]),
    ('Novosti, dijeljenje i podsjetnici', 'Novosti  /  Kalendar  /  Moj plan', [
        ('intro', 'U Novostima odaberi državu organizatora. Za rezultate utrka u Oriovcu otvori <b>Statistika → CroULTRA</b>.'),
        ('Kako pratiti jedan brevet?', 'Ispod naslova vidiš status vožnje. Kad stignu rezultati, zamjenjuju obavijest o čekanju. Završnu listu otvori poveznicom ispod broja završetaka. <b>Provjereno</b> označava zadnju provjeru izvora.'),
        ('Kako otvoriti detalje i označiti pročitano?', 'Vijesti s oznakom <b>NOVO</b> nalaze se na vrhu. Dodirni naslov da pročitaš vijest. Brojač se smanjuje za jedan. Gumb <b>Označi sve pročitanim</b> vrijedi za sve države u ovom pregledniku.'),
        ('Podijeli karticu sa suvozačem', 'Na kartici javno objavljenog breveta odaberi <b>Podijeli</b>. Na telefonu odaberi aplikaciju i primatelja. Ako se otvori mogućnost kopiranja, zalijepi poveznicu u poruku. Primatelj otvara podatke o istom brevetu. Tvoj status i bilješke ostaju u tvojoj evidenciji.'),
        ('Podsjetnik za vožnju', 'Odaberi <b>Podsjetnik .ics</b> na kartici i otvori ili uvezi datoteku u svoju kalendarsku aplikaciju. U izvozu je termin vožnje i podsjetnik dan prije. Provjeri postavke obavijesti u kalendaru na telefonu.'),
        ('Podsjetnik za zadnji dan prijave', 'Ako postoji budući rok, na kartici potraži <b>Rok prijave u Google kalendar</b>. Otvori pripremljeni unos i spremi ga. To je podsjetnik na zatvaranje prijava. Prijavu i dalje šalješ putem obrasca organizatora.'),
        ('link', 'Otvori Novosti', '?odjeljak=novosti'),
    ]),
    ('CroULTRA u Oriovcu', 'Međunarodne  /  Statistika', [
        ('intro', 'Za planiranje vožnje otvori <b>Međunarodne</b>. Za rezultate prethodnih utrka otvori <b>Statistika → CroULTRA</b>.'),
        ('1. Pronađi vožnju', 'Odaberi <b>Europa</b> i <b>Ultra vožnja</b>. Upiši <b>Oriovac</b>. Provjeri datume i termine starta za 6, 12 i 24 sata. Odaberi prijavu kod organizatora ili dodaj događaj u svoj plan.'),
        ('2. Odaberi rezultate', 'Otvori <b>Statistika → CroULTRA</b>. Odaberi godinu i trajanje od 6, 12 ili 24 sata. Za pregled svih izdanja odaberi <b>Sve godine</b> i <b>Sva trajanja</b>.'),
        ('screen', 'croultra', 'Odabirom godine, trajanja i dobne kategorije sužavaš prikaz rezultata.', 74),
        ('3. Usporedi plasmane', 'Odaberi dobnu kategoriju za pregled pobjednika u toj skupini. Prikazuju se samo rezultati za koje je organizator objavio podjelu po dobi. Za ostale rezultate vrati <b>Sve kategorije</b>.'),
        ('4. Pregledaj pojedinačne nastupe', 'Proširi <b>Svi rezultati</b>. Popis sadržava plasman u izvornoj kategoriji, broj krugova, kilometre i ostvareno vrijeme.'),
        ('link', 'Otvori rezultate CroULTRA', '?statistika=croultra'),
    ]),
    ('Vlastiti događaj i statusi vožnje', 'Moj plan  /  Rezultati', [
        ('intro', 'Kada vožnje nema u objavljenom kalendaru, možeš je dodati kao vlastiti događaj. Prije toga pretraži mjesto i datum kako istu vožnju ne bi unio dvaput.'),
        ('1. Dodaj buduću vožnju', 'Otvori <b>Moj plan → Dodaj vlastiti događaj</b>. Upiši mjesto ili naziv, datum, državu organizatora, vrstu i duljinu. Za vožnju koju želiš odvoziti odaberi <b>Planiran</b> i <b>Spremi</b>. U <b>Godina plana</b> odaberi godinu ili <b>Sve godine</b>.'),
        ('2. Kad dobiješ potvrdu prijave', 'Promijeni status u <b>Prijavljen</b>. Oba statusa, <b>Planiran</b> i <b>Prijavljen</b>, prikazuju vožnju u Mojem planu. Ako želiš vidjeti koliko si se kilometara obvezao voziti te godine, odaberi godinu i pročitaj <b>Planirana kilometraža</b>.'),
        ('3. Poslije vožnje', 'U <b>Uredi moj zapis</b> odaberi <b>Odvožen</b> i spremi. Vožnja se sada pojavljuje u <b>Osobna statistika → Moja evidencija</b>. Za vožnju od koje si odustao odaberi <b>Odustao</b>. Taj se status izostavlja iz plana i iz zbroja završetaka.'),
        ('4. Promijeni odluku ili ispravi unos', 'Javno objavljeni brevet ponovo pronađi u Kalendaru, za prošlu vožnju uz <b>Prikaži protekle</b>, i promijeni status. Vlastiti unos u planu ili rezultatima otvori kroz <b>Uredi moj zapis</b>. <b>Obriši vlastiti unos</b> traži potvrdu. Prije brisanja važnih zapisa izvezi sigurnosnu kopiju.'),
        ('Ako naknadno unosiš staru vožnju', 'Počni u <b>Osobna statistika → Moja evidencija → Dodaj povijesni rezultat</b>. Upiši stvarni datum i dodaj homologaciju prema završnoj listi. Zapis ćeš poslije naći pomoću filtara godina, država, duljina ili <b>Naziv ili homologacija</b>.'),
    ]),
    ('Zabilježi odvoženi brevet', 'Moj plan  /  Rezultati', [
        ('intro', 'Nakon cilja spremi vožnju u osobnu evidenciju. Vrijeme možeš upisati odmah, a broj homologacije dodati kad organizator objavi završnu listu.'),
        ('1. Otvori svoj zapis', 'U <b>Mojem planu</b> pronađi vožnju i odaberi <b>Uredi moj zapis</b>. Otvorit će se obrazac <b>Osobni zapis</b>. Isti obrazac možeš otvoriti i na kartici vožnje u Kalendaru. Za prošli datum uključi <b>Prikaži protekle</b>.'),
        ('2. Spremi završetak', 'U polju <b>Status</b> odaberi <b>Odvožen</b>. Upiši ukupno vrijeme u satima i minutama, primjerice <b>37:12</b>. Vrijeme vožnje možeš upisati zasebno. Po želji dodaj stvarnu duljinu, uspon ili poveznicu na aktivnost na Garminu ili Stravi pa odaberi <b>Spremi</b>. Pod <b>Osobna statistika → Moja evidencija</b> sada možeš pronaći tu vožnju.'),
        ('3. Dodaj broj homologacije', 'Homologacija je službena potvrda o završetku vožnje. Kada dobiješ broj, u <b>Mojoj evidenciji</b> ponovno odaberi <b>Uredi moj zapis</b>, upiši ga u <b>Homologacijski broj (ACP / LRM / RCP)</b> i odaberi <b>Spremi</b>.'),
        ('Kako upisati stariju vožnju?', 'Ako vožnju ne možeš pronaći u kalendaru, otvori <b>Osobna statistika → Moja evidencija → Dodaj povijesni rezultat</b>. Unesi datum, mjesto ili naziv, vrstu i udaljenost. Odaberi status <b>Odvožen</b> i spremi zapis.'),
        ('Gdje je spremljen upis?', 'Svoj zapis uređuješ u pregledniku na ovom uređaju. Za prijenos osobne evidencije koristi sigurnosnu kopiju iz Postavki. Službeno objavljene završetke organizatora možeš zasebno pregledati u Statistici.'),
        ('link', 'Otvori moje rezultate', '?odjeljak=rezultati'),
    ]),
    ('Odaberi i odvezi permanent', 'Permanenti  /  Moj plan  /  Rezultati', [
        ('intro', 'Permanent ima utvrđenu trasu, a datum biraš u dogovoru s organizatorom. Evo kako spremiti Kondrić u plan i evidentirati završetak.'),
        ('1. Odaberi rutu', 'Otvori <b>Permanenti → Hrvatska</b> i pronađi <b>Kondrić · 200 km</b>. Oznaka 200 km predstavlja nazivnu duljinu. Na kartici su navedeni i stvarna duljina trase, približno 204 km, uspon i vremenski limit. Ispod kartica je <b>Službeni popis permanenata</b>.'),
        ('2. Provjeri uvjete i prijavi se', 'Na kartici rute otvori <b>Detalji i trasa</b>. Odaberi datum vožnje pa na vrhu odjeljka dodirni <a href="https://randonneurscroatie.hr/o-nama/prijavi-permanent-brevet/" color="#006B68"><b>Prijavi se za vožnju</b></a> i ispuni službeni obrazac. Za pitanja odaberi <a href="mailto:permanent@randonneurscroatie.hr?subject=Upit%20o%20permanent%20brevetu" color="#006B68"><b>Pošalji upit</b></a>. Otvorit će se e-poruka organizatoru.'),
        ('3. Dodaj u osobni plan', 'Vrati se na karticu i pritisni <b>Dodaj u moj plan</b>. U osobnom zapisu postavi dogovoreni datum, provjeri vrstu i duljinu, odaberi <b>Planiran</b> ili <b>Prijavljen</b> pa spremi. Otvori <b>Moj plan</b> i provjeri datum uz Kondrić.'),
        ('4. Spremi rezultat', 'Nakon cilja odaberi <b>Uredi moj zapis → Odvožen</b>. Upiši trajanje, a stvarnu duljinu i uspon prema svojoj vožnji. Kada organizator potvrdi završetak, upiši njegovu oznaku u polje homologacije. Za priznavanje u RC12 slijedi iduće poglavlje.'),
        ('Posebna vožnja od 600 km', '<b>Croatian Super Randonnée</b> posebno je označena u katalogu. Za nju provjeri objavljene uvjete organizatora.'),
        ('Slovenski permanenti', 'Odaberi <b>Slovenija</b> pa na kartici rute <b>Detalji i prijava</b>. U <b>Potvrđenim završecima</b> pregledaj rezultate. U slovenskom poretku možeš izdvojiti i permanente od 100 ili 150 km.'),
    ]),
    ('RC12 kroz 12 uzastopnih mjeseci', 'Priznanja i rekordi  /  Obrasci  /  Moj napredak', [
        ('intro', 'RC12 prati 12 uzastopnih mjeseci. Prednost ima dovršeni, neiskorišteni niz sa završetkom u ovoj godini, zatim niz u tijeku. Za 11 mjeseci od siječnja do studenoga obrazac otvara siječanj–prosinac.'),
        ('1. Postavi početak i izvor', 'Otvori <b>Moj napredak</b> i odaberi <b>Moja evidencija</b> ili <b>Objavljeni rezultati</b> pa vozača. Niz može prijeći u drugu godinu. Početak možeš izmijeniti od siječnja 2024. nadalje. Gumb <b>Odredi automatski</b> vraća prijedlog. Za brevet vrijedi datum starta.'),
        ('2. Pročitaj stanje mjeseca', '<b>Računa se</b> znači da je ispunjen uvjet za taj mjesec. Ako je homologacija potvrđena, a aplikacija nema broj, dopuni ga u obrascu. Posebno su označeni završeci koji čekaju potvrdu i mjeseci iskorišteni za ranije priznanje. Za budući mjesec odaberi <b>Pronađi</b>.'),
        ('3. Ako želiš iskoristiti permanent', 'Provjeri kod RC-a može li se u mjesecu bez organiziranog breveta priznati permanent od najmanje 200 km. U <b>Mojoj evidenciji</b> spremi vožnju kao odvoženu, dodaj broj i tek nakon potvrde označi <b>RC je potvrdio prihvatljivost permanenta za RC12</b>. Vrati se na RC12 i provjeri taj mjesec.'),
        ('4. Ako je organizator odgodio brevet', 'Zadrži stvarni datum starta. Za organizirani brevet koji je pomaknut u idući mjesec otvori <b>Uredi moj zapis → Odgoda za RC12</b>, provjeri ponuđeni mjesec i označi <b>Računaj za…</b>. Provjeri niz nakon spremanja. Kad je izvorni datum poznat iz rezultata, provjeri već dodijeljeni mjesec.'),
        ('5. Pregledaj zahtjev', 'Na kartici pritisni <b>Popuni RC12 zahtjev (Word)</b>. U svakom mjesecu provjeri datum, vrstu, kilometre i broj. Za više završetaka koristi <b>Odaberi vožnju</b>. Za nepotpuno polje odaberi <b>Dopuni vožnju</b> ili <b>Uredi podatke</b>. Prije slanja provjeri homologacije i potvrdi da mjesece već nisi iskoristio za ranije priznanje.'),
        ('Izravno iz Obrazaca', 'Pod <b>Priznanja i rekordi → Obrasci</b> odaberi <b>RC12 · Hrvatska</b>. Za <b>Objavljene rezultate</b> odaberi vozača. Za vožnje spremljene na uređaju odaberi <b>Moja evidencija</b>. Pritisni <b>Popuni RC12 zahtjev (Word)</b>.'),
        ('link', 'Otvori obrazac RC12', '?priznanja=obrasci&titula=rc12'),
        ('link', 'Otvori Moj napredak i RC12', '?priznanja=napredak#rc12'),
    ]),
    ('Moji rezultati po imenu', 'Rezultati  /  Moji rezultati', [
        ('intro', 'Svoje objavljene rezultate možeš otvoriti i na novom telefonu. Dovoljno je odabrati ime iz evidencije.'),
        ('1. Pronađi svoje vožnje', 'Otvori <b>Rezultati</b>. Upiši ime ili prezime i odaberi vozača. Raniji zapisi imena koje je urednik potvrdio vode na isti profil. Za drugi profil dodirni <b>Promijeni vozača</b>. Preglednik pamti odabir na tom uređaju.'),
        ('2. Odaberi godinu i pronađi vrijeme', 'U polju <b>Kalendarska godina</b> odaberi godinu ili <b>Sve godine</b>. Pod <b>Pojedinačno evidentirane vožnje</b> pronađi brevet po nazivu i datumu. Uz njega pročitaj <b>Vrijeme vožnje</b>. Ako vrijeme nedostaje ili odstupa, otvori poveznicu na rezultat i usporedi sa završnom listom.'),
        ('3. Pročitaj stupac Homologacija', '<b>DA</b> označava potvrđenu homologaciju. <b>Str. br.</b> označava da je zabilježen startni broj. <b>NE</b> znači da za tu vožnju u evidenciji nema potvrde homologacije ni startnog broja. Ishodi DNS i DNF prikazani su zasebno.'),
        ('4. Preuzmi ili predloži dopunu', 'Za ispis ili dijeljenje odaberi <b>Izvezi izvješće PDF</b>. Za rad s pojedinačnim redcima odaberi <b>Izvezi objavljene rezultate CSV</b>. Ispod popisa nalazi se <b>Predloži promjene</b>. U poruci možeš navesti više vožnji i priložiti završnu listu.'),
        ('link', 'Otvori moje rezultate', '?odjeljak=rezultati'),
    ]),
    ('Provjeri objavljeni rezultat', 'Rezultati / Statistika', [
        ('intro', 'U Rezultatima možeš provjeriti broj homologacije ili pronaći vožnje odabranog vozača. U Statistici možeš potražiti brevet po nazivu.'),
        ('Imam broj homologacije', 'Otvori <b>Rezultati → Provjeri homologaciju</b>. Upiši cijeli broj ili oznaku s kartona ili završne liste. Ako si u <b>Mojim rezultatima</b> odabrao svoje ime, odmah vidiš podudara li se s vozačem u zapisu. Ako je broj evidentiran uz više vozača, usporedi brevete i datume. Oznaka <b>Tvoja vožnja</b> izdvaja zapis koji odgovara tvom odabranom imenu.'),
        ('Znam naziv hrvatskog breveta', 'Otvori <b>Hrvatski breveti → Po brevetima</b>, odaberi godinu i upiši mjesto ili naziv. Otvori redak breveta. Stupac <b>R. br.</b> broji prikazane završitelje od 1 za svaki brevet. Za usporedbu s ukupnim brojem pregledaj cijeli popis bez filtra na ime.'),
        ('Tražim vožnje iste osobe', 'Za sve objavljene vožnje otvori <b>Rezultati</b>, upiši prezime i odaberi osobu. U prikazu <b>Pojedinačno evidentirane vožnje</b> usporedi datum, državu, kilometre, vrijeme vožnje i status homologacije. Poveznica <b>Rezultat ↗</b> vodi do izvora kad je dostupan.'),
        ('Tražim vožnju u inozemstvu', 'U <b>RC u inozemstvu</b> odaberi godinu, državu ili vrstu. Za Paris–Brest–Paris možeš tražiti po startnoj oznaci vozača. Ona označava njegov start. Upisani datum za izdanja 2011., 2015., 2019. i 2023. odnosi se na start tog vozača.'),
        ('Kako prijaviti ispravak?', 'Na dnu odjeljka <b>Moji rezultati</b> dodirni <b>Predloži promjene</b>. Otvorit će se program za e-poštu s primateljem, predmetom i predloškom poruke. Za odabranog vozača već je upisano ime. Dodaj ispravke i izvor, provjeri poruku pa je pošalji.'),
        ('link', 'Provjeri homologaciju', '?rezultati=homologacija'),
        ('link', 'Otvori pregled po vozaču', '?statistika=vozac&godina=sve'),
        ('link', 'Otvori RC u inozemstvu', '?statistika=inozemstvo'),
    ]),
    ('Godišnji pregledi i inozemni završeci', 'Statistika  /  Hrvatski breveti  /  RC u inozemstvu', [
        ('intro', 'Broj nastupa u godišnjaku, broj potvrđenih završetaka i broj pronađenih homologacija odgovaraju na različita pitanja. Prije usporedbe provjeri što tablica broji i koje si filtre odabrao.'),
        ('Godišnje brojke u Hrvatskoj', 'Otvori <b>Hrvatski breveti → Po brevetima → Godišnji pregled BRM-a i domaćeg Flèchea 2009.–2025.</b> U retku godine pročitaj broj završetaka po udaljenosti, ukupne završetke i kilometre. Stupac Flèche računa svakog potvrđenog člana ekipe. Klikni godinu za izvor.'),
        ('Je li završna lista već obrađena?', 'U istom prikazu proširi <b>Provjera homologacija po brevetu</b> ako je dostupna. Uz mjesto i datum vidiš stanje, kada je brevet provjeren te sljedeći predviđeni pregled. Oznaka <b>Čeka se lista</b> objašnjava zašto još nema poimeničnih rezultata.'),
        ('Završeci izvan Hrvatske', 'Otvori <b>RC u inozemstvu</b>. Odaberi godinu, državu, vrstu vožnje i filtar <b>Evidencija RC-a</b>. Za pregled koji obuhvaća i vozače iz Hrvatske bez potvrđenog kluba odaberi <b>Svi evidentirani</b>. Za PBP upiši prezime ili startnu oznaku. Za LRM postoji poveznica na međunarodni registar, a za BiH 2026. pogledaj <b>Obuhvat sezone BiH 2026.</b> kad je ponuđen.'),
        ('Gdje piše odakle potječe rezultat?', 'U stupcu <b>Izvor</b> otvori <b>Rezultat ↗</b> za završnu listu. Kada je godišnjak jedini izvor za vožnju, prikazan je njegov navod. Ako vrijeme nedostaje, uredniku možeš poslati dopunu preko gumba <b>Predloži promjene</b> u Mojim rezultatima.'),
        ('Kako usporediti javne zbrojeve?', 'Za hrvatski brevet kreni od njegove završne liste. Za inozemne vožnje pogledaj ljestvice <b>Po kilometrima</b> i po broju vožnji za iste filtre. Za ukupnu evidenciju osobe u više država otvori <b>Poredak · Hrvatska i inozemstvo</b>.'),
        ('link', 'Otvori rezultate iz inozemstva', '?statistika=inozemstvo'),
    ]),
    ('Poredak vozača i provjera zbroja', 'Statistika  /  Hrvatski breveti', [
        ('intro', 'Želiš li provjeriti od kojih se vožnji sastoji nečiji godišnji rezultat? Kreni od imena u poretku i otvori popis pojedinačnih završetaka.'),
        ('1. Otvori odgovarajući poredak', 'Odaberi <b>Statistika → Po državama → Hrvatska → Hrvatski breveti → Poredak vozača</b>. Izaberi godinu, kategoriju i po želji <b>Distanca</b>. Uz sve distance vidiš završetke različitih duljina. Za primjer odaberi samo 200 km i pogledaj kako se oba poretka mijenjaju.'),
        ('2. Pročitaj dvije ljestvice', '<b>Najviše kilometara</b> poredava vozače po zbroju homologiranih kilometara. <b>Najviše završenih breveta</b> poredava ih po broju završetaka. Vozači s jednakim rezultatom dijele mjesto. Upiši prezime u <b>Pronađi vozača</b> ili odaberi <b>Prikaži još vozača</b>.'),
        ('3. Otvori ime i provjeri retke', 'Odabirom imena dobivaš datume, brevete, duljine, vremena i homologacije na kojima se temelji zbroj. Ako su tri navedena završetka po 200 km, zajedno daju 600 homologiranih kilometara. Za usporedbu gledaj istu godinu i iste filtre u oba prikaza.'),
        ('4. Gdje su inozemni završeci?', '<b>Inozemstvo</b> prikazuje završetke u ostale četiri države regije. Odaberi broj za popis s datumima i vremenima. <b>Ukupno</b> zbraja domaće i regionalne vožnje. Za širi pregled odaberi <b>RC u inozemstvu</b>.'),
        ('5. Kako javiti da zapis nedostaje?', 'Otvori <b>Rezultati</b> i odaberi vozača. Ispod popisa dodirni <b>Predloži promjene</b>. U jednoj poruci navedi sve vožnje koje treba dopuniti, svaku u svojem retku. Priloži službenu završnu listu ili poveznicu.'),
        ('link', 'Otvori pregled po vozaču za sve godine', '?statistika=vozac&godina=sve'),
    ]),
    ('Regija i pregledi po državama', 'Statistika  /  Regija', [
        ('intro', 'Regija rangira vozače iz Hrvatske, BiH, Srbije, Slovenije i Sjeverne Makedonije. U poredak ulaze njihovi pojedinačno evidentirani završeci u bilo kojoj zemlji.'),
        ('Gdje pronaći povijest breveta?', 'Ispod gumba <b>Pošalji podatke</b> otvori <b>Povijest breveta u regiji</b> za pregled početaka u svih pet zemalja.'),
        ('Kako provjeriti poredak?', 'Otvori <b>Statistika → Regija</b> i odaberi <b>Sve godine</b> ili jednu kalendarsku godinu. Uz ime su mjesto i ukupan broj breveta. Za raspodjelu po državama dodirni ime. Ako dva vozača imaju jednak zbroj, dijele mjesto.'),
        ('region_image',),
        ('Što znače oznake uz ime?', 'Država uz ime odnosi se na vozača. <b>NEP*</b> znači da država još nije utvrđena. Prikaz raspodjele ispod imena govori gdje su vožnje evidentirane.'),
        ('Gdje pronaći završnu listu pojedinog breveta?', 'Otvori <b>Statistika → Po državama</b> i odaberi državu, godinu i duljinu. Dodirni naziv breveta za popis. Vožnje organizatora iz BiH sa startom u Crnoj Gori ubrajaju se u BiH. DNS i DNF ne povećavaju broj završetaka.'),
        ('Kako dostaviti podatke?', 'Pri vrhu <b>Regije</b> odaberi <b>Pošalji podatke</b>. Otvara se poruka za urednika. Navedi državu, datum, naziv i kilometre, dodaj poveznicu ili priloži službenu završnu listu. U istoj poruci možeš navesti ispravke imena i drugih podataka.'),
        ('link', 'Otvori poredak vozača Regije', '?statistika=regija'),
        ('link', 'Otvori završne liste za Sjevernu Makedoniju', '?statistika=mkd'),
    ]),
    ('Kartica vozača i značenje ukupnih brojeva', 'Statistika  /  Poredak · Hrvatska i inozemstvo', [
        ('intro', 'Kada želiš saznati koliko je jedna osoba vozila u Hrvatskoj i koliko u inozemstvu, kreni od kartice vozača. Isti prikaz daje godišnji i višegodišnji pregled.'),
        ('1. Odaberi godinu, kategoriju i osobu', 'Otvori <b>Statistika → Po državama → Hrvatska → Poredak · Hrvatska i inozemstvo</b>. Odaberi godinu ili <b>Sve godine</b>. Možeš prikazati sve, muškarce ili žene. Pod <b>Pronađi vozača</b> upiši prezime i odaberi puno ime. Ako osobu ne vidiš u kategoriji, pokušaj pod <b>Svi</b>.'),
        ('2. Prati podzbrojeve', 'Otvori odabranog vozača pa pročitaj broj vožnji i kilometre u Hrvatskoj i inozemstvu. Ako država nije utvrđena, takvi zapisi imaju svoju skupinu. Retci <b>Od toga</b> pokazuju koliko već uračunatih vožnji čine domaći Flèche ili permanenti.'),
        ('3. Kako čitati ukupan broj za sve godine?', 'Ako službena statistika RC-a do kraja 2025. ima više završetaka od broja pronađenih pojedinačnih zapisa, prikaz može sadržavati <b>Dopuna RC-a do 2025.</b> U tom slučaju zbroj uključuje i tu razliku. Zato broj redaka s nazivom i datumom može biti manji od ukupnog broja breveta.'),
        ('4. Pregledaj vožnje i izvore', 'U tablici <b>Pojedinačno evidentirane vožnje</b> svaki redak ima svoj redni broj. Usporedi datum, državu, naslov, kilometre i izvor. Ako je poznata samo godina, u stupcu <b>Start / godina</b> piše godina.'),
        ('5. Gdje su ultra vožnje?', 'Na kartici čitaj odvojene podzbrojeve za brevete i ostale ultra vožnje. Ako želiš usporediti i ultra vožnje u poretku koji nudi tu mogućnost, uključi <b>Uključi ostale ultra vožnje</b> pa provjeri naslov i stupce.'),
        ('link', 'Otvori pregled hrvatskih i inozemnih vožnji', '?statistika=vozac&godina=sve'),
    ]),
    ('Osobna statistika i izvoz', 'Rezultati  /  Statistika', [
        ('intro', 'U Osobnoj statistici izvor određuje koje ćeš vožnje vidjeti u izvješću.'),
        ('Objavljeni rezultati', 'Otvori <b>Statistika → Osobna statistika → Objavljeni rezultati</b>. Upiši prezime, odaberi puno ime pa godinu ili <b>Sve godine</b>. Preglednik pamti odabranog vozača.'),
        ('Moja evidencija', 'Za pregled vlastitih upisa odaberi <b>Osobna statistika → Moja evidencija</b>. Ako koja vožnja nedostaje, provjeri je li u tvom osobnom zapisu označena kao <b>Odvožen</b> i je li obuhvaćena odabranom godinom.'),
        ('Stvarni kilometri, vrijeme i uspon', 'U osobni zapis možeš upisati stvarnu duljinu, uspon, ukupno vrijeme, vrijeme vožnje i poveznicu na aktivnost. Kada stvarna duljina nedostaje, osobni zbroj koristi nominalnu. Uz vrijeme i uspon provjeri za koliko vožnji postoji podatak.'),
        ('Izvezi vožnje odabranog vozača', 'Pod <b>Kalendarska godina</b> odaberi jednu godinu ili <b>Sve godine</b>. <b>Izvezi objavljene rezultate CSV</b> preuzima tablicu za Excel ili Calc, a <b>Izvezi izvješće PDF</b> izvješće za čitanje ili ispis. Oba izvoza uključuju vrijeme vožnje kada je evidentirano.'),
        ('Uvezi vlastitu tablicu', 'U <b>Osobna statistika → Moja evidencija</b> odaberi <b>Izvoz rezultata CSV</b> kao predložak. Zadrži zaglavlja i kodiranje UTF-8. Nakon <b>Uvezi CSV</b> pregledaj broj novih, preskočenih i neispravnih redaka pa potvrdi uvoz.'),
        ('link', 'Otvori osobnu statistiku', '?statistika=osobna'),
    ]),
    ('Titule po godinama', 'Priznanja i rekordi  /  Titule', [
        ('intro', 'Za pregled dodijeljenih titula otvori <b>Priznanja i rekordi → Titule</b>. Svaka titula prvo prikazuje <b>Sve godine</b>. Za uži pregled odaberi godinu.'),
        ('Pronađi objavljenu titulu', 'Odaberi <b>Super Randonneur</b>, <b>RC12</b>, <b>Randonneur 5000</b> ili <b>Randonneur 10000</b>. Za Super Randonneur i RC12 odaberi <b>Službeni dobitnici</b>. Prikaz navodi godinu i ime dobitnika prema objavljenom popisu RC-a.'),
        ('Provjeri razdoblje dodijeljenog RC12', 'U <b>Službenim dobitnicima</b> odaberi RC12. Uz ime dobitnika prikazano je evidentirano razdoblje. Ti se mjeseci izuzimaju iz sljedeće serije. Ako nedostaje podatak ili je razdoblje pogrešno, odaberi <b>Pošalji ispravak</b> uz ime i dopuni pripremljenu poruku.'),
        ('Tko je ispunio uvjete za RC12?', 'Uz RC12 odaberi <b>Tko je ispunio uvjete?</b> i filtriraj po <b>Godini završetka</b> ili imenu vozača. Prikaz iz objavljenih rezultata navodi dovršena razdoblja. Za dodijeljena priznanja otvori <b>Službeni dobitnici</b>.'),
        ('Pripremi zahtjev za Super Randonneur', 'U prikazu <b>Tko je ispunio uvjete?</b> pronađi vozača, odaberi <b>Ispuni zahtjev za medalju</b> i provjeri vožnje za 200, 300, 400 i 600 km. U <b>Obrascima</b> potvrdi svoje ime. Za svaku duljinu odaberi željeni brevet. Njegov broj homologacije automatski se upisuje u zahtjev.'),
        ('Popuni obrazac RC12', 'U prikazu <b>Provjeri razdoblje</b> odaberi godinu početka i početni mjesec. Otvori vozača za pregled 12 mjeseci. Ranije iskorišteni mjeseci izuzeti su iz zbroja. Oznaka <b>Potrebna provjera</b> znači da nedostaje razdoblje ranijeg priznanja. Nakon provjere odaberi <b>Popuni obrazac RC12</b>.'),
        ('Pošalji zahtjev', 'Preuzmi popunjeni Word obrazac i otvori pripremljenu poruku. Provjeri primatelja i privitak pa pošalji iz svog programa za e-poštu. Ako privitak nedostaje, priloži preuzeti obrazac.'),
        ('link', 'Otvori titule', '?priznanja=titule'),
        ('link', 'Otvori službene dobitnike RC12 za 2025.', '?priznanja=titule&titula=rc12&godina=2025'),
    ]),
    ('Kako čitati rekorde', 'Priznanja i rekordi  /  Rekordi', [
        ('intro', 'U <b>Rekordima</b> odabireš klupski poredak. U <b>Mojem napretku</b> pratiš koje vožnje već ispunjavaju uvjete za odabrano priznanje.'),
        ('Rekordi po kilometrima i titulama', 'Rekorderi i rekorderke po <b>homologiranim kilometrima u godini</b> prvo prikazuju <b>Sve godine</b>. Zatim možeš odabrati jednu godinu. Za broj osvojenih SR titula odaberi <b>Hrvatski randoneri s najviše Super Randonneur titula</b>. Izvor je ispod svake tablice.'),
        ('Tri poretka Top 10', '<b>Top 10 po broju nastupa u godini</b> prikazuje deset najboljih pojedinačnih sezona. Isti se vozač može pojaviti s više godina. Za ukupni broj završenih breveta odaberi zaseban Top 10 hrvatskih randonera ili Top 10 hrvatskih randonerki.'),
        ('Nastupi na brevetima RC-a', 'U <b>Rekordima</b> možeš otvoriti najposjećenije brevete po duljini ili učestalost nastupa hrvatskih vozača po duljini i vrsti breveta. Izvor je statistika RC-a za 2025., str. 19.'),
        ('Što znači broj nastupa?', 'U tablici najposjećenijih breveta najprije pronađi nazivnu duljinu, primjerice 600 km. U istom retku pročitaj broj nastupa, datum i naziv. Dva izdanja iste vožnje mogu imati isti naziv i različit broj sudionika. U tablici završetaka pod Statistikom broje se vozači koji su završili.'),
        ('Što znači učestalost?', 'U pregledu učestalosti razlikuj vozače koji su nastupili barem jednom od onih koji su nastupili najmanje dvaput. Druga skupina već je uključena u prvu. Kod podjele prema duljini ista osoba može biti evidentirana na više udaljenosti.'),
        ('link', 'Otvori rekorde', '?priznanja=rekordi'),
        ('link', 'Otvori Moj napredak', '?priznanja=napredak'),
    ]),
    ('Od uvjeta do vožnje u planu', 'Priznanja i rekordi  /  Moj napredak', [
        ('intro', 'Primjerice, imaš homologirane brevete od 200, 300 i 600 km. Želiš provjeriti što ti nedostaje za hrvatski Super Randonneur i pronaći termin.'),
        ('1. Odaberi čije vožnje gledaš', 'Otvori <b>Priznanja i rekordi → Moj napredak</b>. Pod <b>Izvor rezultata za praćenje napretka</b> odaberi <b>Objavljeni rezultati</b>, upiši prezime i odaberi puno ime. Ako si homologacije unosio u svoje zapise na tom uređaju, možeš odabrati <b>Moja evidencija</b>.'),
        ('2. Provjeri godinu i udaljenosti', 'U <b>Super Randonneur (RC)</b> odaberi kalendarsku godinu. Traže se točno 200, 300, 400 i 600 km između 1. siječnja i 31. prosinca. Ako uz tri duljine vidiš kvačicu, uz četvrtu potraži <b>Pronađi · 400 km</b>.'),
        ('3. Odaberi budući brevet', 'U prozoru <b>Pronađi brevet koji mi nedostaje</b> usporedi datum, državu i stanje prijava. Ako postoji više država, možeš izabrati <b>Država organizatora</b>. Za duži popis odaberi <b>Prikaži još termina</b>. U popisu se nude datirani, odgovarajući termini. Ako ih nema, provjeri ponovo nakon dopune kalendara.'),
        ('4. Provjeri plan, a nakon cilja i napredak', 'Pritisni <b>Dodaj u Moj plan</b> pa otvori plan za odabranu godinu. Status je <b>Planiran</b>. Pošalji prijavu organizatoru. Nakon cilja spremi završetak i homologaciju ili pričekaj objavu rezultata, ovisno o odabranom izvoru.'),
        ('5. Otvori zahtjev', 'U <b>Obrasci → Super Randonneur</b> potvrdi <b>Ovo su moji podaci</b>. Odaberi kalendarsku godinu i zemlju predstavnika. Za svaku duljinu izaberi jednu vožnju. Uz odabranu vožnju automatski se učitava broj homologacije iz regionalne evidencije.'),
        ('link', 'Otvori Moj napredak za Super Randonneur', '?priznanja=napredak#sr'),
    ]),
    ('Randonneur 5000 i Randonneur 10000', 'Priznanja i rekordi  /  Moj napredak', [
        ('intro', 'Na svakoj kartici provjeri koliko je kilometara priznato i koje su obvezne vožnje evidentirane. I nakon dosegnute kilometraže može nedostajati pojedina vožnja.'),
        ('1. Postavi početak razdoblja', 'Odaberi izvor rezultata i vozača. Za <b>Randonneur 5000</b> provjeravaju se četiri godine, za <b>Randonneur 10000</b> šest. Početak možeš zadati ili pritisnuti <b>Predloži razdoblje</b>. Provjeri oba granična datuma. Za priznati PBP 2019. aplikacija prikazuje posebno produljenje.'),
        ('2. Provjeri obvezne vožnje', 'Za 5000 provjeri po jedan BRM od 200, 300, 400, 600 i 1.000 km, PBP i ekipni Flèche. Za 10000 potrebne su dvije takve BRM serije, PBP, Flèche, zaseban LRM od najmanje 1.200 km i dodatni BRM od 600 km s najmanje 8.000 m uspona.'),
        ('3. Otvori Uračunate vožnje', 'Pregledaj datum, naziv, kilometre i stupac <b>Broj / dokaz</b>. Poveznica uz vožnju otvara izvor ako je dostupan. U objavljenom PBP rezultatu završna lista može potvrđivati završetak i kad uz startnu oznaku nema posebnog homologacijskog broja.'),
        ('4. Utvrdi što treba dopuniti', '<b>Što još nedostaje</b> navodi preostale kilometre i vožnje. U <b>Za provjeru</b> možeš vidjeti, primjerice, završetak s poznatom godinom bez točnog datuma. U vlastitoj evidenciji dopuni zapis. Za pogrešku u objavljenom rezultatu prijavi ispravak s izvorom.'),
        ('5. Pregledaj obrazac', 'Na kartici odaberi <b>Ispuni zahtjev za medalju</b>. U sljedećem poglavlju opisani su pregled popisa, preuzimanje Word obrasca i izbor predstavnika ACP-a.'),
        ('link', 'Otvori karticu Randonneur 5000', '?priznanja=napredak#r5000'),
        ('link', 'Otvori karticu Randonneur 10000', '?priznanja=napredak#r10000'),
    ]),
    ('Zahtjev za medalju R5000 ili R10000', 'Priznanja i rekordi  /  Moj napredak', [
        ('intro', '<b>Obrasci</b> preuzimaju vozača iz <b>Rezultata</b> i predlažu potvrđenu državu predstavnika. <b>Promijeni vozača</b> vrijedi za trenutni obrazac. Pri povratku se učitava spremljeni profil. Potvrdi <b>Ovo su moji podaci</b>.'),
        ('Odaberi titulu i razdoblje', 'U izborniku <b>Priznanje</b> izaberi Randonneur 5000 ili 10000. Provjeri zemlju predstavnika i datum početka razdoblja. Odaberi <b>Popuni obrazac za predstavnika</b>.'),
        ('Provjeri popis za zahtjev', 'Otvori <b>Vožnje za zahtjev</b>. Obrazac prvo popunjava obvezne vožnje, a zatim dodaje duže vožnje do potrebne kilometraže. Svaki redak ima polja za vožnju i broj homologacije. Kad ima više mogućnosti, možeš promijeniti i obveznu i dodatnu vožnju. Jedina dostupna vožnja već je odabrana. Evidentirani broj učitava se automatski. Ako dohvat ne uspije, odaberi <b>Ponovno učitaj brojeve</b>.'),
        ('Dopuni osobne i klupske podatke', 'Upiši datum rođenja, adresu i podatke kluba. Odabirom zemlje upisuju se naziv i ACP broj predloženoga kluba. Ako nastupaš za drugi klub, možeš ih promijeniti. <b>Preuzmi Word</b> dostupan je i za nacrt. Za nastavak na istom uređaju odaberi <b>Spremi nacrt na ovaj uređaj</b>. U Obrascima ponovno potvrdi vozača, odaberi priznanje i <b>Nastavi spremljeni nacrt</b>.'),
        ('Pošalji svojem predstavniku', 'Odaberi zemlju i otvori obrazac. Ime i adresu primatelja provjeri uz zemlju predstavnika u obrascu. Kad ga popuniš, odaberi <b>Pripremi poruku za predstavnika</b>. Otvori preuzetu poruku s priloženim Word obrascem, provjeri je i potvrdi slanje. Na telefonu možeš odabrati i <b>Otvori u mojoj pošti</b> te ručno priložiti Word.'),
        ('Izravna prijava za R5000 i R10000', 'Odaberi <b>Podnesi zahtjev na portalu ACP-a</b>. Prijavi se, otvori <b>Registrations</b>, izaberi priznanje i dovrši prijavu na portalu.'),
        ('link', 'Otvori Moj napredak', '?priznanja=napredak'),
        ('link', 'Otvori obrasce za priznanja', '?priznanja=obrasci'),
    ]),
    ('Paris–Brest–Paris 2027', 'Priznanja i rekordi  /  Moj napredak', [
        ('intro', 'Pretprijava određuje od kada možeš izabrati startni val. Kvalifikacija za start provjerava četiri zasebna završetka. U aplikaciji svaka ima svoje razdoblje i svoj rezultat.'),
        ('1. Odaberi vozača i izdanje', 'Otvori <b>Moj napredak</b> i odaberi izvor rezultata. Za javni pregled odaberi i vozača. Dođi do <b>Paris–Brest–Paris 2027</b>. Ako aplikacija nudi više izdanja, provjeri polje <b>Izdanje PBP-a</b>. Dodir na medalju povećava fotografiju.'),
        ('2. Pročitaj razdoblje pretprijave', 'Za izdanje 2027. aplikacija pregledava vožnje od <b>1. studenoga 2025. do 31. listopada 2026.</b> Usporedi <b>Najdulju evidentiranu vožnju</b> i <b>Najraniji datum pretprijave</b>. Za redoslijed pretprijave LRM od najmanje 1.200 km vrijedi kao BRM od 1.000 km.'),
        ('3. Provjeri kvalifikaciju za start', 'Vožnje za kvalifikaciju moraju biti u razdoblju od <b>1. studenoga 2026. do 30. lipnja 2027.</b> Prati četiri retka za 200, 300, 400 i 600 km. Dulji BRM može popuniti kraći uvjet, a svaka vožnja zauzima samo jedno mjesto.'),
        ('4. Pronađi što ti nedostaje', 'Pritisni <b>Pronađi</b> uz prazni redak. Odaberi odgovarajući termin pa <b>Dodaj u Moj plan</b>. Nakon završetka provjeri prikazuju li se uz kvačicu datum, naziv i homologacija.'),
        ('5. Otvori službene prijave', 'Za točan rok konačne prijave i potvrde četvrtog breveta pročitaj tekst ispod serije. <b>Službeni kvalifikacijski uvjeti</b> vode do pravila organizatora, a <b>Prijave</b> na službenu stranicu za prijavu.'),
        ('link', 'Otvori pretprijavu i kvalifikaciju za PBP', '?priznanja=napredak#pbp'),
    ]),
    ('Međunarodna priznanja', 'Priznanja i rekordi  /  Moj napredak', [
        ('intro', 'Na dnu Mojeg napretka nalazi se zaseban pregled međunarodnih priznanja. Za ovaj izračun aplikacija uzima odvožene vožnje s homologacijom iz tvoje osobne evidencije na uređaju.'),
        ('ECR i četverogodišnji ciklus', 'Pod <b>Početak ciklusa</b> odaberi razdoblje. Među obveznim vožnjama pronađi Paris–Brest–Paris u Francuskoj, London–Edinburgh–London u Ujedinjenoj Kraljevini, 1001 Miglia u Italiji i dodatni LRM dulji od 1.200 km u četvrtoj europskoj državi. Za posebne uvjete odabranog ciklusa otvori <b>Pravila ECR</b>.'),
        ('ISR i četiri države', 'Za osnovni ISR aplikacija traži vožnje u četiri različite države koje odgovaraju pragovima od 200, 300, 400 i 600 km. U karticama <b>ISR 600, ISR 1000 i ISR 1200</b> svaka od četiri vožnje mora dosegnuti navedeni prag. Kod potpune kombinacije možeš pročitati i broj zastupljenih kontinenata.'),
        ('Kako evidentirati već iskorištenu vožnju?', 'U osobnom zapisu vožnje označi da je već iskorištena za ISR priznanje i spremi. Pri sljedećem pregledu aplikacija traži kombinaciju među preostalim homologiranim vožnjama. Provjeri državu organizatora svake vožnje.'),
        ('Challenge Lepertel', 'Pregled traži barem jedan završeni LRM ili PBP od 1.200 km ili više u svakoj od četiri uzastopne godine, uz najmanje dvije države. Prikaz izdvaja potpune cikluse. Za ranije cikluse i posebno razdoblje 2019.–2022. slijedi napomenu i poveznicu <b>LRM</b>.'),
        ('Gdje provjeriti uvjete?', 'Poveznica uz pojedinu karticu vodi do pravila organizacije koja priznanje dodjeljuje. Ako vožnja nedostaje iz izračuna, prvo provjeri status, datum, vrstu, kilometre, državu i broj u svojoj evidenciji.'),
        ('link', 'Otvori Moj napredak', '?priznanja=napredak'),
    ]),
    ('Galerija medalja', 'Priznanja i rekordi  /  Medalje', [
        ('intro', 'Otvori <b>Priznanja i rekordi → Medalje</b>. Cijela galerija dostupna je i prije odabira vozača.'),
        ('Medalje po udaljenosti', 'Prvi red prikazuje ACP seriju 2024.–2027. za BRM <b>200, 300, 400, 600 i 1.000 km</b>. Odaberi fotografiju da je povećaš i pročitaš za koju se vožnju medalja može zatražiti. Ispod fotografija je poveznica na brošuru ACP-a.'),
        ('Medalje za titule i priznanja', 'Ovdje su <b>Super Randonneur, RC12, Randonneur 5000 i Randonneur 10000</b>. Ispod naziva piše koje vožnje treba završiti. Uz Super Randonneur i Randonneur 5000 otvori <b>Druga izdanja</b> za još fotografija iz zbirke RC-a.'),
        ('Od medalje do svojih vožnji', 'Odaberi <b>Provjeri moj napredak</b> uz željenu titulu. Za provjeru iz objavljenih rezultata odaberi vozača. Uz medalju RC12 odaberi <b>Pogledaj priznanje</b> za uvećani primjerak priznanja.'),
        ('Medalje za PBP i LRM', 'Uz <b>Paris–Brest–Paris</b> prikazana je medalja za završetak vožnje. Uz <b>Les Randonneurs Mondiaux</b> vidiš medalju za homologirane brevete od najmanje 1.200 km. Dodirni sliku za povećanje.'),
        ('link', 'Otvori galeriju medalja', '?priznanja=medalje'),
    ]),
    ('Sigurnosna kopija i rad na telefonu', 'Postavke', [
        ('intro', 'Postavke otvori zupčanikom uz odabir teme. Plan i osobni zapisi spremaju se u ovom pregledniku. Za prijenos na drugi uređaj koristi <b>Postavke → Prijenos osobnog plana i postavki</b>.'),
        ('1. Spremi kopiju na starom uređaju', 'Odaberi <b>Izvezi sigurnosnu kopiju</b>. Datoteka <b>Randonneur_backup.json</b> sadrži tvoje statuse vožnji, osobne rezultate, ručno dodane događaje, povezane podatke, postavke i spremljene sukobe pri uvozu. Prenesi datoteku na drugi uređaj.'),
        ('2. Uvezi i pregledaj razlike', 'Odaberi <b>Uvezi sigurnosnu kopiju</b>. Na novom je uređaju označeno <b>Preuzmi postavke iz kopije</b>. Na uređaju koji koristiš uključi tu mogućnost ako želiš prenijeti i postavke. Provjeri broj novih vožnji, već evidentiranih i onih sa sukobom pa potvrdi.'),
        ('3. Provjeri svoj plan', 'Otvori <b>Moj plan</b> i odaberi istu godinu. Ako je vožnja lokalno planirana, a u kopiji odvožena, preuzima se odvoženi zapis. Kod ostalih sukoba zadržava se lokalni zapis. Drugu inačicu možeš pronaći u sljedećem izvozu.'),
        ('Dodaj aplikaciju na početni zaslon', 'Otvori <b>Postavke → Pomoć i upute → Instalacija aplikacije</b>. Na Androidu u Chromeu otvori izbornik i odaberi instalaciju ili dodavanje na početni zaslon. Na iPhoneu u Safariju odaberi <b>Dijeli → Dodaj na početni zaslon</b>. Na užem zaslonu odjeljke biraš pod <b>Odjeljak</b>.'),
        ('Ako vidiš stariju verziju', 'U <b>Postavkama</b> provjeri verziju aplikacije. Kad se prikaže <b>Dostupna nova verzija · osvježi</b>, pritisni taj gumb. Za otvaranje prijavnog obrasca organizatora potrebna je internetska veza.'),
    ]),
    ('Postavke i rad bez interneta', 'Postavke  /  Kalendar', [
        ('intro', 'Prije polaska možeš pripremiti aplikaciju za mjesta bez signala. Na vrhu zaslona vidiš jesu li podaci dostupni izvan mreže.'),
        ('1. Pripremi telefon kod kuće', 'Dok imaš vezu, otvori potrebne odjeljke, uključujući <b>Statistiku</b>, kartu i plan. Upute i predloške obrazaca otvori prije puta. Prije odlaska na put provjeri dostupnost podataka u zrakoplovnom načinu.'),
        ('2. Što možeš koristiti na putu?', 'Možeš pregledavati spremljeni plan i osnovnu kartu. Trasu zasebno spremi u navigaciju. Za poveznice organizatora i prijave potrebna je mrežna veza.'),
        ('3. Osvježi kalendar', 'Pritisni trokut uz <b>Ažuriranje kalendara</b> za pregled vremena provjera regije, Europe, LRM-a, prijava i rezultata. <b>Osvježi kalendar</b> učitava objavljene podatke. Europski BRM ima zasebno izdanje.'),
        ('screen', 'postavke', 'Vrijeme je iskazano po hrvatskom vremenu. Primjer prikazuje dio popisa.', 123),
        ('4. Protumači provjeru ACP-a i LRM-a', 'Ispod vremena provjere vidiš je li bilo promjena i kada je zabilježena zadnja promjena. Oznaka <b>Spremljeni podaci</b> upućuje na ranije dostupne zapise.'),
        ('5. Prilagodi prikaz i osvježi izdanje', 'Gumbi HR i EN mijenjaju jezik. Sunce i mjesec mijenjaju temu. Ako vidiš <b>Dostupna nova verzija · osvježi</b>, pritisni gumb za novo izdanje.'),
    ]),
    ('Kad nešto ne možeš pronaći', 'Pomoć pri svakodnevnom korištenju', [
        ('intro', 'Kreni od prikaza u kojem tražiš podatak, godine koju si odabrao i uređaja na kojem si spremio zapis.'),
        ('Na popisu nema očekivanog breveta', 'U Kalendaru odaberi <b>Poništi filtre</b>, provjeri <b>BRM sezonu</b> i za prošli datum uključi <b>Prikaži protekle</b>. Potraži mjesto bez pune oznake udaljenosti. Stalne rute potraži u <b>Permanentima</b>, a osobno dodanu vožnju u planu ili rezultatima.'),
        ('Vožnja je odvožena i više je nema u planu', 'Otvori <b>Osobna statistika → Moja evidencija</b> i odaberi godinu stvarnog starta. Status <b>Odvožen</b> premješta zapis među tvoje završetke. Za objavu organizatora koristi <b>Statistika</b>. Tamo potraži i broj ako ga još nemaš u vlastitom zapisu.'),
        ('Vidim završetak, ali mi nedostaje u napretku', 'Provjeri odabrano ime, izvor rezultata i vremensko razdoblje priznanja. Zatim pogledaj datum, vrstu vožnje i broj ili dokaz. Za hrvatski SR treba točna duljina. U kvalifikaciji za PBP dulja vožnja može pokriti kraći uvjet.'),
        ('Na telefonu nema plana koji vidim na računalu', 'Na računalu u pregledniku u kojem vidiš vožnje izvezi JSON. Na telefonu u Postavkama uvezi tu datoteku, provjeri sažetak i potvrdi. U Mojem planu otvori istu godinu i provjeri barem jednu vožnju po datumu i mjestu.'),
        ('Kako javiti pogrešku ili sačuvati upute?', 'U <b>Mojim rezultatima</b> ispod popisa odaberi <b>Predloži promjene</b>. Za opći upit odaberi <b>Kontakt</b> u podnožju. Otvori <b>Postavke → Pomoć i upute → Korisničke upute (PDF)</b> i spremi PDF na uređaj.'),
    ]),
    ('Pojmovnik', 'Kratice i oznake koje susrećeš u aplikaciji', [
        ('BRM, ACP i RC', '<b>BRM</b> (Brevets de Randonneurs Mondiaux) međunarodni su breveti homologirani pri francuskom klubu <b>ACP</b> (Audax Club Parisien). <b>RC</b> je Randonneurs Croatie. Na završnoj listi jedan red obično pripada jednom vozaču na jednoj vožnji.'),
        ('LRM, PBP i Flèche', '<b>LRM</b> (Les Randonneurs Mondiaux) vodi evidenciju dugih breveta od 1.200 km i više. <b>PBP</b> je Paris–Brest–Paris. <b>Flèche</b> je ekipna vožnja. U tablicama uz svaki završetak provjeri vrstu, kilometre i izvor.'),
        ('Homologacija, startna oznaka, DNS i DNF', '<b>Broj homologacije</b> označava potvrđeni završetak. Na PBP-u startna oznaka identificira vozača pri startu. Na završnim listama <b>DNS</b> znači da prijavljeni vozač nije startao, a <b>DNF</b> da je startao i nije završio.'),
        ('Permanent, SR i RC12', '<b>Permanent</b> je vožnja utvrđenom trasom na dogovoreni datum. <b>RCP</b> je oznaka koju susrećeš uz hrvatske permanente. Za hrvatski <b>Super Randonneur (SR)</b> prate se četiri duljine u kalendarskoj godini, a za <b>RC12</b> najmanje jedna prihvatljiva vožnja mjesečno kroz 12 uzastopnih mjeseci.'),
        ('Koju godinu ili duljinu gledam?', '<b>Sezona ACP-a</b> traje od 1. studenoga do 31. listopada sljedeće godine. <b>Kalendarska godina</b> za Super Randonneur traje od 1. siječnja do 31. prosinca. <b>Nazivna duljina</b> označava razred breveta, primjerice 200 km. <b>Stvarna duljina</b> udaljenost je koju upisuješ za odvoženu trasu.'),
        ('CSV, ICS, JSON i PDF', '<b>CSV</b> prenosi retke u tablični program. <b>ICS</b> prenosi termine u osobni kalendar. <b>JSON</b> služi za sigurnosnu kopiju i prijenos osobnih podataka između uređaja. <b>PDF</b> je oblik ovih uputa i izvješća pogodnih za čitanje ili ispis.'),
    ]),
    ('English quick guide', 'Calendar  /  Statistics  /  Awards and records', [
        ('intro', 'Choose <b>EN</b> for English. The calendar covers five regional countries. For Austria, Hungary and other European BRMs, select <b>International → Europe → BRM</b>. Use the question mark for help and the gear for settings.'),
        ('link', 'Open Randonneur Calendar', ''),
        ('Find a brevet and register', 'Select <b>Entries open</b> in the regional calendar. Open the ride, check the date, country and deadline, then choose <b>Register</b> to open the organiser’s form. The event shows a registration count and a check time when a list is available.'),
        ('Keep a plan', 'Set your status to <b>Planned</b> or <b>Registered</b>. In <b>My plan</b>, choose a year before exporting a CSV or ICS. In <b>News</b>, filter by organising country and select a headline to see the details. Entry openings, finishes and results appear as separate updates.'),
        ('Check a result', 'Open <b>Results</b>, enter a surname and select a rider. Check ride dates and times, then use <b>Suggest changes</b> below the list to send updates. Choose <b>Results → Check a homologation</b> to search by the full number or code. To compare riders across countries, open <b>Statistics → Region</b>.'),
        ('Export your results', 'Under <b>Personal statistics → Published results</b>, select a rider and year for a PDF or CSV. <b>My log</b> uses locally recorded rides. Use <b>Settings</b> to export a JSON backup for transfer to another browser or device.'),
        ('Find an award or a record', 'In <b>Titles</b>, choose the award and year. For SR and RC12, <b>Official recipients</b> lists published titles. Under RC12, review recorded award periods and choose <b>Send correction</b> if a period needs updating. To check a new series choose <b>Check a period</b>. For club rankings choose <b>Records</b>.'),
        ('link', 'Titles', '?priznanja=titule'),
        ('link', 'Records', '?priznanja=rekordi'),
        ('link', 'My progress', '?priznanja=napredak'),
    ]),
]


def generate():
    for face, filename in [('Guide', 'DejaVuSans'), ('GuideBold', 'DejaVuSans-Bold')]:
        pdfmetrics.registerFont(TTFont(face, filename + '.ttf'))
    pdfmetrics.registerFontFamily('Guide', normal='Guide', bold='GuideBold')
    pdf = Canvas(str(PDF), pagesize=A4, invariant=True, lang='hr')
    pdf.setTitle('Randonneur Kalendar – Korisničke upute ' + EDITION)
    pdf.setAuthor('Randonneur Kalendar')
    pdf.setCreator('Randonneur Kalendar')
    pdf.setDateFormatter(lambda *_: REVISION.strftime("D:%Y%m%d000000Z"))
    pdf.setSubject('Kalendar, prijave, plan, rezultati, statistika, permanenti, priznanja i postavke')
    body = ParagraphStyle('body', fontName='Guide', fontSize=11, leading=16, textColor=colors.HexColor(INK))
    lead = ParagraphStyle('lead', parent=body, fontSize=12.4, leading=18)

    def label(x, y, value, size=11, colour=INK, face='Guide'):
        pdf.setFillColor(colors.HexColor(colour))
        pdf.setFont(face, size)
        pdf.drawString(x, y, value)

    def right(y, value, size=10):
        pdf.setFillColor(colors.HexColor(INK))
        pdf.setFont('Guide', size)
        pdf.drawRightString(WIDTH - MARGIN, y, value)

    def paragraph(y, value, style):
        para = Paragraph(value, style)
        _, height = para.wrap(LINE, HEIGHT)
        para.drawOn(pdf, MARGIN, y - height)
        return y - height

    # Size the existing author's mark to the header type and keep its aspect ratio.
    with Image.open(PDF.parent / 'autorski-znak.webp') as source:
        bicycle = ImageReader(source.crop(source.getchannel('A').getbbox()).convert('RGBA'))
    header_size = 13
    bike_height = header_size * 1.15
    pixel_width, pixel_height = bicycle.getSize()
    bike_width = bike_height * pixel_width / pixel_height

    for number, (title, area, items) in enumerate(CHAPTERS, 1):
        anchor = 'page' + str(number)
        pdf.bookmarkPage(anchor)
        pdf.addOutlineEntry(title, anchor)
        header_y = HEIGHT - 39
        label(MARGIN, header_y, 'Randonneur Kalendar', header_size, face='GuideBold')
        pdf.drawImage(bicycle, (WIDTH - bike_width) / 2, header_y - 4, width=bike_width, height=bike_height, mask='auto')
        right(HEIGHT - 38, f'{EDITION}  ·  {REVISION.day}. {REVISION.month}. {REVISION.year}.')
        pdf.setStrokeColor(colors.HexColor('#BDD3D2'))
        pdf.line(MARGIN, HEIGHT - 51, WIDTH - MARGIN, HEIGHT - 51)
        label(MARGIN, HEIGHT - 78, 'Korisničke upute' if number == 1 else area, 10, TEAL, 'GuideBold')
        title_size = min(23, 23 * LINE / pdfmetrics.stringWidth(title, 'GuideBold', 23))
        label(MARGIN, HEIGHT - 113, title, title_size, face='GuideBold')
        y = HEIGHT - 128
        for kind, *args in items:
            if kind == 'intro':
                y = paragraph(y, args[0], lead) - 25
            elif kind == 'contents':
                groups = {
                    'Prvi koraci u aplikaciji': 'Početak i izbor vožnje',
                    'Prijavi se i spremi vožnju u plan': 'Prijava, plan i osobna evidencija',
                    'Moji rezultati po imenu': 'Rezultati i statistika',
                    'Titule po godinama': 'Priznanja i rekordi',
                    'Sigurnosna kopija i rad na telefonu': 'Uređaji, postavke i pomoć',
                }
                for target, (chapter, _, _) in enumerate(CHAPTERS, 1):
                    if chapter == 'Sadržaj':
                        continue
                    if chapter in groups:
                        label(MARGIN, y - 5, groups[chapter], 10.3, face='GuideBold')
                        y -= 18
                    label(MARGIN + 9, y - 5, chapter, 10, TEAL)
                    right(y - 5, str(target))
                    pdf.linkRect('', 'page' + str(target), (MARGIN, y - 9, WIDTH - MARGIN, y + 5), thickness=0)
                    y -= 15
            elif kind in ('mobile_image', 'region_image','screen'):
                if kind=='screen':
                    name,caption,max_height=args
                    source = Path(__file__).parent / 'guide-images' / (name+'.png')
                    max_width=LINE
                elif kind == 'mobile_image':
                    source = Path(__file__).parent / 'guide-images' / 'pocetni-zaslon.png'
                    max_width, max_height = 239, 118
                    caption = 'Na telefonu odjeljak biraš iz izbornika iznad kalendara.'
                else:
                    source = Path(__file__).parent / 'guide-images' / 'regija-poredak.png'
                    max_width, max_height = LINE, 78
                    caption = 'Primjer iz prikaza Sve godine. Jednak broj završetaka donosi isto mjesto.'
                with Image.open(source) as original:
                    original.thumbnail((1000, 620), Image.Resampling.LANCZOS)
                    picture = ImageReader(original.convert('RGB'))
                w, h = picture.getSize()
                scale = min(max_width / w, max_height / h)
                pdf.drawImage(picture, (WIDTH-w*scale)/2, y - h * scale, w * scale, h * scale)
                y -= h * scale + 14
                label((WIDTH-pdfmetrics.stringWidth(caption,'Guide',9.2))/2, y, caption, 9.2)
                y -= 20
            elif kind == 'link':
                caption, route = args
                label(MARGIN, y - 11, caption, 10.5, TEAL, 'GuideBold')
                width = pdfmetrics.stringWidth(caption, 'GuideBold', 10.5)
                pdf.setStrokeColor(colors.HexColor(TEAL))
                pdf.setLineWidth(0.5)
                pdf.line(MARGIN, y - 13, MARGIN + width, y - 13)
                pdf.linkURL(BASE + route, (MARGIN - 1, y - 15, MARGIN + width + 1, y + 1), relative=0)
                y -= 21
            else:
                label(MARGIN, y - 10, kind, 12, face='GuideBold')
                y = paragraph(y - 17, args[0], body) - 17
        if y < 44:
            raise ValueError(f'Chapter {number} overlaps the footer: {y:.1f}')
        pdf.setStrokeColor(colors.HexColor('#BDD3D2'))
        pdf.line(MARGIN, 43, WIDTH - MARGIN, 43)
        label(MARGIN, 27, 'Korisničke upute', 9)
        if title != 'Sadržaj':
            caption = 'Contents' if title.startswith('English') else 'Sadržaj'
            mid = WIDTH / 2
            label(mid - 18, 27, caption, 9.5, TEAL, 'GuideBold')
            pdf.linkRect('', 'page2', (mid - 22, 22, mid + 33, 39), thickness=0)
        right(27, f'{number} od {len(CHAPTERS)}', 9)
        pdf.showPage()
    pdf.save()


if __name__ == '__main__':
    generate()
