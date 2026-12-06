"""Generate the public user guide with Python, ReportLab and DejaVu Sans."""
from datetime import date
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

EDITION = 'v4.13.2'
REVISION = date(2026, 12, 6)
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
        ('1. Otvori aplikaciju', 'Pritisni poveznicu ispod. Otvorit će se <b>Kalendar</b> s nadolazećim vožnjama u Hrvatskoj i okolnim državama. Možeš ga odmah koristiti u pregledniku, bez korisničkog računa i instalacije.'),
        ('link', BASE, ''),
        ('2. Upoznaj početni zaslon', 'Na vrhu tipkom <b>HR</b> ili <b>EN</b> biraš jezik. Na računalu odjeljke otvaraš klikom na naziv kartice. Na mobitelu dodirni <b>Odjeljak</b> i odaberi kamo želiš ići. Za početak ostani u <b>Kalendaru</b>.'),
        ('3. Pronađi prvu vožnju', 'Ispod grafikona odaberi <b>Hrvatska</b> i <b>200 km</b>. Pomakni se do popisa i pogledaj datum i mjesto prvog prikazanog breveta. Za povratak na sve države i udaljenosti odaberi <b>Poništi filtre</b>.'),
        ('contents',),
    ]),
    ('Odaberi brevet', 'Kalendar  /  Međunarodne  /  Karta', [
        ('intro', 'Ako znaš mjesto starta, upiši ga u tražilicu. Ako tek biraš vožnju, kreni od države, udaljenosti i mjeseca koji ti odgovara.'),
        ('Kada je kalendar provjeren?', 'Na dnu kalendara otvori <b>Posljednja uspješna provjera</b> za vrijeme provjere ACP-a i LRM-a. Prvo očitanje služi za usporedbu. Svaka sljedeća uspješna provjera pokazuje jesu li se regionalni podaci promijenili.'),
        ('Kako su raspoređeni termini?', 'U polju <b>BRM sezona</b> biraš razdoblje od studenoga do kraja listopada. Primjerice, sezona 2026/2027 uključuje i prosinac 2026. Dodirni stupac mjeseca na grafikonu za uži izbor. Za ranije održane vožnje uključi <b>Prikaži protekle</b>.'),
        ('Primjer pretrage po mjestu', 'Upiši <b>Rajsavac</b> u polje <b>Traži datum, mjesto, organizatora ili klub</b>. U popisu provjeri datum, kilometre i državu starta. Ako nema rezultata, odaberi <b>Poništi filtre</b>, provjeri sezonu pa ponovi pretragu.'),
        ('Kako otvoriti pojedinosti?', 'U mjesečnom popisu na telefonu proširi <b>Pojedinosti i moj zapis</b>. Ondje su organizator i poveznice na objavljene pojedinosti ili trasu. U prikazu <b>Godišnji kalendar</b> dodirni naziv vožnje za njezinu karticu. <b>Otvori mjesec</b> vraća mjesečni popis.'),
        ('Kako usporediti dvije vožnje?', 'Označi <b>Za usporedbu</b> uz dva ili tri breveta pa odaberi <b>Usporedi brevete</b>. Usporedi datum, udaljenost, objavljeni uspon i prijave. Kratica uz mjesto označava državu starta, primjerice Orašje (BiH) ili Rajsavac (HR).'),
        ('Gdje su druge države i stalne rute?', '<b>Karta</b> prikazuje približno mjesto starta. U kartici <b>Međunarodne</b> prvi je prikaz Europa. Za ostale kontinente odaberi <b>Izvan Europe</b>. Za stalnu rutu s datumom po izboru otvori <b>Permanenti</b> i provjeri postupak prijave kod organizatora.'),
    ]),
    ('Prijavi se i spremi vožnju u plan', 'Kalendar  /  Moj plan  /  Novosti', [
        ('intro', 'Prijavu zaprima organizator breveta. Oznake Planiran i Prijavljen služe tebi za praćenje vožnji koje si odabrao.'),
        ('1. Spremi vožnju koja te zanima', 'Na kartici breveta otvori <b>Pojedinosti i moj zapis</b> ako je odjeljak zatvoren. Pod <b>Moj status</b> odaberi <b>Planiran</b>. Otvori <b>Moj plan</b> i odaberi godinu vožnje kako bi je pronašao na popisu.'),
        ('2. Pošalji prijavu organizatoru', 'U <b>Kalendaru</b> uključi <b>Prijave otvorene</b>. Provjeri mjesto starta, datum, udaljenost i objavljeni rok. Odaberi <b>Prijavi se</b>, ispuni obrazac i pošalji ga. Ako je obrazac zajednički za više vožnji, u njemu odaberi svoj brevet.'),
        ('3. Označi da si se prijavio', 'Vrati se u <b>Moj plan</b> i na toj vožnji promijeni <b>Moj status</b> u <b>Prijavljen</b>. Ako u kalendaru postoji samo datum održavanja, otvori najavu organizatora i ondje provjeri kada se otvaraju prijave.'),
        ('Provjeri promjene prije polaska', 'Otvori <b>Moj plan</b> i pogledaj <b>Obavijesti za moj plan</b> ako ih ima. U <b>Novostima</b> vidiš promjene u posljednjih 14 dana. Ako je start pomaknut i poznata su oba vremena, prikazuju se prethodno i novo vrijeme.'),
        ('Prenesi termine u osobni kalendar', 'U <b>Mojem planu</b> odaberi godinu pa <b>Izvoz plana .ics</b> za kalendarsku aplikaciju ili <b>Izvoz plana CSV</b> za tablicu. U glavnom Kalendaru isti formati obuhvaćaju filtrirani prikaz događaja.'),
    ]),
    ('Zabilježi odvoženi brevet', 'Moj plan  /  Rezultati', [
        ('intro', 'Nakon cilja spremi vožnju u osobnu evidenciju. Vrijeme možeš upisati odmah, a broj homologacije dodati kad organizator objavi završnu listu.'),
        ('1. Otvori svoj zapis', 'U <b>Mojem planu</b> pronađi vožnju i odaberi <b>Uredi moj zapis</b>. Otvorit će se obrazac <b>Osobni zapis</b>. Isti obrazac možeš otvoriti i na kartici vožnje u Kalendaru. Za prošli datum uključi <b>Prikaži protekle</b>.'),
        ('2. Spremi završetak', 'U polju <b>Status</b> odaberi <b>Odvožen</b>. Upiši ukupno vrijeme. Po želji dodaj stvarnu duljinu, uspon ili poveznicu na aktivnost, a zatim odaberi <b>Spremi</b>. U kartici <b>Rezultati</b> pod naslovom <b>Moji rezultati</b> sada možeš pronaći tu vožnju.'),
        ('3. Dodaj broj homologacije', 'Homologacija je službena potvrda o završetku vožnje. Kada dobiješ broj, u <b>Rezultatima</b> ponovno odaberi <b>Uredi moj zapis</b>, upiši ga u <b>Homologacijski broj (ACP / LRM / RCP)</b> i odaberi <b>Spremi</b>.'),
        ('Kako upisati stariju vožnju?', 'Ako vožnju ne možeš pronaći u kalendaru, otvori <b>Rezultati → Dodaj povijesni rezultat</b>. Unesi datum, mjesto ili naziv, vrstu i udaljenost. Odaberi status <b>Odvožen</b> i spremi zapis.'),
        ('Gdje je spremljen upis?', 'Svoj zapis uređuješ u pregledniku na ovom uređaju. Za prijenos osobne evidencije koristi sigurnosnu kopiju iz Postavki. Službeno objavljene završetke organizatora možeš zasebno pregledati u Statistici.'),
        ('link', 'Otvori moje rezultate', '?odjeljak=rezultati'),
    ]),
    ('Provjeri objavljeni rezultat', 'Statistika', [
        ('intro', 'U Statistici možeš pronaći službeno objavljenu vožnju i provjeriti vrijeme ili broj homologacije. Za početak je dovoljan naziv breveta, ime vozača ili broj.'),
        ('Imam broj homologacije', 'Otvori <b>Statistika → Broj homologacije</b>. Upiši cijeli broj ili oznaku sa slovima. Ako isti završetak ima i zasebnu oznaku ACP-a, možeš ga pronaći po objema. Kada ima više pogodaka, usporedi vozača, datum, udaljenost i završnu listu.'),
        ('Znam naziv hrvatskog breveta', 'Otvori <b>Hrvatski breveti → Po brevetima</b>, odaberi godinu i upiši mjesto ili naziv. Otvori redak breveta. Stupac <b>R. br.</b> broji prikazane završitelje od 1 za svaki brevet. Za usporedbu s ukupnim brojem pregledaj cijeli popis bez filtra na ime.'),
        ('Tražim vožnje iste osobe', 'U <b>Pregled po vozaču · M/Ž</b> odaberi godinu ili <b>Sve godine</b> i klikni ime. Tablica <b>Pojedinačno evidentirane vožnje</b> prikazuje datum, državu, vrstu, kilometre, homologaciju i izvor. <b>Rezultat ↗</b> vodi do objavljenog izvora.'),
        ('Tražim vožnju u inozemstvu', 'U <b>RC u inozemstvu</b> odaberi godinu, državu ili vrstu. Za Paris–Brest–Paris možeš tražiti po startnoj oznaci vozača. Ona označava njegov start. Upisani datum za izdanja 2011., 2015., 2019. i 2023. odnosi se na start tog vozača.'),
        ('Kako prijaviti ispravak?', 'Uz vožnju odaberi <b>Prijavi ispravak</b>. Provjeri već upisano ime, brevet i broj, opiši izmjenu i dodaj izvor. Odaberi <b>Pripremi e-poštu</b> ili <b>Kopiraj prijavu</b>. Za vožnju koja nedostaje koristi obrazac ispod liste.'),
        ('link', 'Otvori pregled po vozaču', '?statistika=vozac&godina=sve'),
        ('link', 'Otvori RC u inozemstvu', '?statistika=inozemstvo'),
    ]),
    ('Osobna statistika i izvoz', 'Rezultati  /  Statistika', [
        ('intro', 'U Osobnoj statistici izvor određuje koje ćeš vožnje vidjeti u izvješću.'),
        ('Objavljeni rezultati', 'Otvori <b>Statistika → Osobna statistika → Objavljeni rezultati</b>. Upiši prezime, odaberi puno ime pa godinu ili <b>Sve godine</b>. Preglednik pamti odabranog vozača.'),
        ('Moja evidencija', 'Za pregled vlastitih upisa odaberi <b>Osobna statistika → Moja evidencija</b>. Ako koja vožnja nedostaje, provjeri je li u tvom osobnom zapisu označena kao <b>Odvožen</b> i je li obuhvaćena odabranom godinom.'),
        ('Stvarni kilometri, vrijeme i uspon', 'U osobni zapis možeš upisati stvarnu duljinu, uspon, ukupno vrijeme, vrijeme vožnje i poveznicu na aktivnost. Kada stvarna duljina nedostaje, osobni zbroj koristi nominalnu. Uz vrijeme i uspon provjeri za koliko vožnji postoji podatak.'),
        ('Izvezi vožnje odabranog vozača', 'Odaberi <b>Izvezi izvješće PDF</b> ili <b>Izvezi objavljene rezultate CSV</b>. CSV ima jedan redak po vožnji. Ako su za isti završetak poznate dvije oznake, u osobnom PDF-u vidiš obje. Podzbrojevi izdvajaju domaći Flèche i inozemne permanente kada ih vozač ima.'),
        ('Uvezi vlastitu tablicu', 'U <b>Rezultatima</b> odaberi <b>Izvoz rezultata CSV</b> kao predložak. Zadrži zaglavlja i kodiranje UTF-8. Nakon <b>Uvezi CSV</b> pregledaj broj novih, preskočenih i neispravnih redaka pa potvrdi uvoz.'),
        ('link', 'Otvori osobnu statistiku', '?statistika=osobna'),
    ]),
    ('Titule po godinama', 'Priznanja i rekordi  /  Titule', [
        ('intro', 'Za pregled dodijeljenih titula otvori <b>Priznanja i rekordi → Titule</b>. Svaka titula prvo prikazuje <b>Sve godine</b>. Za uži pregled odaberi godinu.'),
        ('Pronađi objavljenu titulu', 'Odaberi <b>Super Randonneur</b>, <b>RC12</b>, <b>Randonneur 5000</b> ili <b>Randonneur 10000</b>. Za Super Randonneur i RC12 odaberi <b>Službeni dobitnici</b>. Prikaz navodi godinu i ime dobitnika prema objavljenom popisu RC-a.'),
        ('Tko je dobio RC12 u 2025.?', 'Odaberi <b>RC12 → 2025. → Službeni dobitnici</b>. Iznad tablice piše koliko je titula objavljeno. Za provjeru serija iz evidentiranih vožnji iste godine odaberi <b>Tko je ispunio uvjete?</b>. Taj se popis može razlikovati od službenog popisa dobitnika.'),
        ('Pripremi zahtjev za Super Randonneur', 'U prikazu <b>Tko je ispunio uvjete?</b> pronađi vozača, odaberi <b>Ispuni zahtjev za medalju</b> i provjeri vožnje za 200, 300, 400 i 600 km. Provjeri brojeve homologacija i podatke koji će ući u zahtjev.'),
        ('Popuni obrazac RC12', 'Odaberi vozača i <b>Popuni obrazac RC12</b>. U poljima <b>Mjesec</b> i <b>Godina</b> odaberi početak serije. Provjeri svih 12 vožnji i njihove brojeve homologacije. Podaci o klubu za RC12 su neobvezni.'),
        ('Pošalji zahtjev', 'Preuzmi popunjeni Word obrazac i otvori pripremljenu poruku. Provjeri primatelja i privitak pa pošalji iz svog programa za e-poštu. Ako privitak nedostaje, priloži preuzeti obrazac.'),
        ('link', 'Otvori titule', '?priznanja=titule'),
        ('link', 'Otvori službene dobitnike RC12 za 2025.', '?priznanja=titule&titula=rc12&godina=2025'),
    ]),
    ('Rekordi i Moj napredak', 'Priznanja i rekordi  /  Permanenti', [
        ('intro', 'U <b>Rekordima</b> odabireš klupski poredak. U <b>Mojem napretku</b> pratiš koje vožnje već ispunjavaju uvjete za odabrano priznanje.'),
        ('Rekordi po kilometrima i titulama', 'Rekorderi i rekorderke po <b>homologiranim kilometrima u godini</b> prvo prikazuju <b>Sve godine</b>. Zatim možeš odabrati jednu godinu. Za broj osvojenih SR titula odaberi <b>Hrvatski randoneri s najviše Super Randonneur titula</b>. Izvor je ispod svake tablice.'),
        ('Tri poretka Top 10', '<b>Top 10 po broju nastupa u godini</b> prikazuje deset najboljih pojedinačnih sezona. Isti se vozač može pojaviti s više godina. Za ukupni broj završenih breveta odaberi zaseban Top 10 hrvatskih randonera ili Top 10 hrvatskih randonerki.'),
        ('Nastupi na brevetima RC-a', 'U <b>Rekordima</b> možeš otvoriti najposjećenije brevete po duljini ili učestalost nastupa hrvatskih vozača po duljini i vrsti breveta. Izvor je statistika RC-a za 2025., str. 19.'),
        ('Provjeri osobni napredak', 'Otvori <b>Moj napredak</b> pa odaberi vlastitu evidenciju ili <b>Objavljene rezultate</b> i vozača. Za SR odaberi godinu. Kad odabrani vozač ima 4/4, pritisni <b>Ispuni zahtjev za medalju</b>. U RC12 odaberi <b>Mjesec</b> i <b>Godinu</b>. Primjerice, niz od studenoga 2025. traje do listopada 2026.'),
        ('Randonneur 5000 i 10000', 'Odaberi <b>Objavljeni rezultati</b> i vozača. Svaka kartica prikazuje kilometre i što još nedostaje. Otvori <b>Uračunate vožnje</b> za datume i homologacije. U <b>Za provjeru</b> vidiš nepotpune zapise. Početak razdoblja možeš promijeniti na svakoj kartici.'),
        ('Paris–Brest–Paris 2027', 'Dodirni medalju uz naslov za povećanje. U <b>Pretprijavi</b> provjeri svoju najdulju vožnju i najraniji datum pretprijave. U <b>Kvalifikaciji za start</b> vidiš četiri potrebna BRM-a i koje si već završio. Svaki odjeljak prikazuje svoje razdoblje vožnji.'),
        ('Permanenti', 'Za stalne rute otvori karticu <b>Permanenti</b>, odaberi vožnju i datum. Pri uključivanju permanenta u RC12 provjeri uvjete RC-a i potvrdu koju traži organizator.'),
        ('link', 'Otvori rekorde', '?priznanja=rekordi'),
        ('link', 'Otvori Moj napredak', '?priznanja=napredak'),
    ]),
    ('Zahtjev za medalju R5000 ili R10000', 'Priznanja i rekordi  /  Moj napredak', [
        ('intro', 'Otvori <b>Moj napredak</b>, odaberi <b>Objavljeni rezultati</b> i potom svoje ime. Možeš koristiti i vožnje iz <b>Moje evidencije</b>.'),
        ('Odaberi titulu i razdoblje', 'Na kartici <b>Randonneur 5000</b> ili <b>Randonneur 10000</b> provjeri datum početka razdoblja. Odaberi <b>Ispuni zahtjev za medalju</b>.'),
        ('Provjeri popis za zahtjev', 'Otvori <b>Vožnje za zahtjev</b>. Obrazac prvo popunjava obvezne vožnje, a zatim dodaje duže vožnje do potrebne kilometraže. Provjeri datume i brojeve. Broj koji nedostaje možeš dopisati prema potvrdi organizatora.'),
        ('Dopuni osobne i klupske podatke', 'Upiši datum rođenja, adresu i podatke kluba. Ako nastupaš za RC, gumb <b>Upiši Randonneurs Croatie</b> upisat će naziv i ACP broj kluba. <b>Preuzmi Word</b> dostupan je i za nacrt.'),
        ('Pošalji hrvatskom ACP predstavniku', 'Kad su uvjeti ispunjeni i podaci potpuni, odaberi <b>Pošalji ACP predstavniku</b>. Otvori preuzetu poruku s priloženim Word obrascem, provjeri je i potvrdi slanje. Na telefonu možeš odabrati i <b>Otvori u mojoj pošti</b> te ručno priložiti Word.'),
        ('Službena prijava R5000', 'Od 2026. ACP službenu prijavu prima na svojem portalu. Poveznica <b>Otvori prijavu ACP-a</b> nalazi se u obrascu R5000.'),
        ('link', 'Otvori Moj napredak', '?priznanja=napredak'),
    ]),
    ('Galerija medalja', 'Priznanja i rekordi  /  Medalje', [
        ('intro', 'Otvori <b>Priznanja i rekordi → Medalje</b>. Cijela galerija dostupna je i prije odabira vozača.'),
        ('Medalje po udaljenosti', 'Prvi red prikazuje ACP seriju 2024.–2027. za BRM <b>200, 300, 400, 600 i 1.000 km</b>. Odaberi fotografiju da je povećaš i pročitaš za koju se vožnju medalja može zatražiti. Ispod fotografija je poveznica na brošuru ACP-a.'),
        ('Medalje za titule i priznanja', 'Ovdje su <b>Super Randonneur, RC12, Randonneur 5000 i Randonneur 10000</b>. Ispod naziva piše koje vožnje treba završiti. Uz Super Randonneur i Randonneur 5000 otvori <b>Druga izdanja</b> za još fotografija iz zbirke RC-a.'),
        ('Od medalje do svojih vožnji', 'Odaberi <b>Provjeri moj napredak</b> uz željenu titulu. Za provjeru iz objavljenih rezultata odaberi vozača. Na kartici napretka ponovno možeš otvoriti fotografiju medalje.'),
        ('Medalje za PBP i LRM', 'Uz <b>Paris–Brest–Paris</b> prikazana je medalja za završetak vožnje. Uz <b>Les Randonneurs Mondiaux</b> vidiš medalju za homologirane brevete od najmanje 1.200 km. Dodirni sliku za povećanje.'),
        ('link', 'Otvori galeriju medalja', '?priznanja=medalje'),
        ('Permanent medalje!!', 'U odjeljku <b>Priznanja i rekordi</b> odaberi zasebnu karticu <b>Permanent medalje!!</b>. Dodirni sliku za 200, 300, 400 ili 600 km za pregled svih 11 rješenja te udaljenosti. Nijedan prijedlog još nije poslan na odobrenje niti je odobren.'),
        ('link', 'Otvori radne prijedloge za permanente', '?priznanja=permanent-medalje'),
    ]),
    ('Sigurnosna kopija i rad na telefonu', 'Postavke', [
        ('intro', 'Plan i osobni zapisi spremaju se u ovom pregledniku. Za prijenos na drugi uređaj koristi <b>Postavke → Sigurnosna kopija</b>.'),
        ('1. Spremi kopiju na starom uređaju', 'Odaberi <b>Izvezi sigurnosnu kopiju</b>. Datoteka <b>Randonneur_backup.json</b> sadrži tvoje statuse vožnji, osobne rezultate, ručno dodane događaje, povezane podatke, postavke i spremljene sukobe pri uvozu. Prenesi datoteku na drugi uređaj.'),
        ('2. Uvezi i pregledaj razlike', 'Odaberi <b>Uvezi sigurnosnu kopiju</b>. Na novom je uređaju označeno <b>Preuzmi postavke iz kopije</b>. Na uređaju koji koristiš uključi tu mogućnost ako želiš prenijeti i postavke. Provjeri broj novih vožnji, već evidentiranih i onih sa sukobom pa potvrdi.'),
        ('3. Provjeri svoj plan', 'Otvori <b>Moj plan</b> i odaberi istu godinu. Ako je vožnja lokalno planirana, a u kopiji odvožena, preuzima se odvoženi zapis. Kod ostalih sukoba zadržava se lokalni zapis. Drugu inačicu možeš pronaći u sljedećem izvozu.'),
        ('Dodaj aplikaciju na početni zaslon', 'Na Androidu u Chromeu otvori izbornik i odaberi instalaciju ili dodavanje na početni zaslon. Na iPhoneu u Safariju odaberi <b>Dijeli → Dodaj na početni zaslon</b>. Na užem zaslonu odjeljke biraš pod <b>Odjeljak</b>. Gumb <b>Upute</b> otvara ovaj PDF.'),
        ('Ako vidiš stariju verziju', 'U <b>Postavkama</b> provjeri verziju i oznaku izdanja. Kad se prikaže <b>Dostupna nova verzija · osvježi</b>, pritisni taj gumb. Za otvaranje prijavnog obrasca organizatora potrebna je internetska veza.'),
    ]),
    ('English quick guide', 'Calendar  /  Statistics  /  Awards and records', [
        ('intro', 'Open Randonneur Calendar in your browser. The first screen lists upcoming regional rides. No account is required. Select <b>EN</b> at the top for English. On a phone, use <b>Section</b> to switch views.'),
        ('link', 'Open Randonneur Calendar', ''),
        ('Find a brevet and register', 'Select <b>Entries open</b> in the regional calendar. Open the ride, check the date, country and deadline, then choose <b>Register</b> to open the organiser’s form. In the annual calendar, selecting the event opens its public details.'),
        ('Keep a plan', 'Set your status to <b>Planned</b> or <b>Registered</b>. In <b>My plan</b>, choose a year before exporting a CSV or ICS. <b>News</b> lists recent changes. Changes to saved rides also appear in your plan.'),
        ('Check a result', 'In <b>Statistics</b>, search by complete homologation number or ACP ID. For PBP bibs use <b>RC abroad</b>. Each event’s finisher list is numbered. Choose <b>Report a correction</b> beside a result to prepare an email or copy a report.'),
        ('Export your results', 'Under <b>Personal statistics → Published results</b>, select a rider and year for a PDF or CSV. <b>My log</b> uses locally recorded rides. Use <b>Settings</b> to export a JSON backup for transfer to another browser or device.'),
        ('Find an award or a record', 'In <b>Titles</b>, choose the award and year. For SR and RC12, <b>Official recipients</b> lists published titles. <b>Who has qualified?</b> shows eligible riders and application forms. For club rankings, choose <b>Records</b>. To see what you still need, choose <b>My progress</b>.'),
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
    pdf.setSubject('Kalendar, prijave, rezultati, priznanja i rekordi')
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

    for number, (title, area, items) in enumerate(CHAPTERS, 1):
        anchor = 'page' + str(number)
        pdf.bookmarkPage(anchor)
        pdf.addOutlineEntry(title, anchor)
        label(MARGIN, HEIGHT - 39, 'Randonneur Kalendar', 13, face='GuideBold')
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
                label(MARGIN, y - 10, 'Sadržaj', 12, face='GuideBold')
                y -= 26
                for target, (chapter, _, _) in enumerate(CHAPTERS[1:], 2):
                    label(MARGIN, y - 8, chapter, 10, TEAL)
                    right(y - 8, str(target))
                    pdf.linkRect('', 'page' + str(target), (MARGIN, y - 12, WIDTH - MARGIN, y + 3), thickness=0)
                    y -= 20
                y -= 5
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
        right(27, f'{number} od {len(CHAPTERS)}', 9)
        pdf.showPage()
    pdf.save()


if __name__ == '__main__':
    generate()
