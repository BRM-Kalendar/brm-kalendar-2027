"""Generate the public user guide with Python, ReportLab and DejaVu Sans."""
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

EDITION = 'v4.13.1'
DATE = '5. 12. 2026.'
BASE = 'https://brm-kalendar.github.io/brm-kalendar-2027/'
PDF = Path(__file__).resolve().parents[1] / 'docs' / 'BRM_2027_Korisnicke_upute.pdf'
WIDTH, HEIGHT = A4
MARGIN = 46
LINE = WIDTH - 2 * MARGIN
INK = '#17334A'
TEAL = '#006B68'

# Each chapter starts on its own page. Links to the app use its public navigation.
CHAPTERS = [
    ('Pronađi brevet', 'Kalendar', [
        ('intro', 'U kalendaru pronađi termin i prijavu. Objavljene vožnje provjeri u Statistici, a titule i poretke u kartici <b>Priznanja i rekordi</b>.'),
        ('Odaberi sezonu i mjesto starta', 'U <b>Kalendaru</b> odaberi BRM sezonu, državu i duljinu. U tražilicu upiši mjesto ili klub. Za raniji datum uključi <b>Prikaži protekle</b>. BRM sezona traje od studenoga do kraja listopada.'),
        ('Pregledaj godišnji kalendar', 'Uključi <b>Godišnji kalendar</b>. Svaki redak prikazuje datum, mjesto, kraticu države i kilometre. Orašje (BiH) i Rajsavac (HR) možeš razlikovati i kad se voze istog dana. Klikni naziv za pojedinosti ili <b>Otvori mjesec</b> za mjesečni popis.'),
        ('Usporedi vožnje', 'Označi <b>Za usporedbu</b> uz dva ili tri breveta pa odaberi <b>Usporedi brevete</b>. U kartici <b>Međunarodne</b> prvi je prikaz Europa. Za ostale kontinente odaberi <b>Izvan Europe</b>. Karta prikazuje približno mjesto starta.'),
        ('contents',),
        ('link', 'Otvori kalendar', ''),
    ]),
    ('Prijave, novosti i Moj plan', 'Kalendar  /  Novosti  /  Moj plan', [
        ('intro', 'Za prijavu na brevet potrebno je ispuniti obrazac organizatora. U Mojem planu možeš pratiti svoj status i promjene do dana starta.'),
        ('1. Pronađi otvorene prijave', 'U regionalnom kalendaru uključi <b>Prijave otvorene</b>. Otvori vožnju i provjeri datum, državu starta, udaljenost i rok prijave. Ako vidiš samo datum, za ostale pojedinosti otvori najavu organizatora.'),
        ('2. Otvori obrazac organizatora', 'Odaberi <b>Prijavi se</b>. Ako organizator koristi zajednički obrazac za više vožnji, u obrascu provjeri naziv, datum i udaljenost te pošalji prijavu.'),
        ('3. Spremi vožnju', 'Na kartici breveta pod <b>Moj status</b> odaberi <b>Planiran</b>. Nakon prijave kod organizatora možeš ga promijeniti u <b>Prijavljen</b>. U <b>Mojem planu</b> odaberi godinu za popis spremljenih breveta i zbroj kilometara.'),
        ('Gdje se vidi promjena starta?', '<b>Novosti</b> prikazuju promjene u posljednjih 14 dana. Ako organizator pomakne start i poznata su oba vremena, prikazuju se prethodno i novo vrijeme. Promjene spremljenih vožnji možeš vidjeti i u <b>Mojem planu</b>.'),
        ('Prenesi termine', '<b>Izvoz plana .ics</b> sprema termine odabrane godine za osobni kalendar. <b>Izvoz plana CSV</b> sprema plan u tablicu. U glavnom Kalendaru izvozi obuhvaćaju trenutačno filtrirani prikaz.'),
    ]),
    ('Pronađi rezultat ili homologaciju', 'Statistika', [
        ('intro', 'Ako imaš broj, kreni od pretrage homologacija. Ako znaš ime vozača ili naziv breveta, odaberi odgovarajući pregled.'),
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
        ('Moja evidencija', 'U <b>Rezultatima</b> odaberi <b>Uredi zapis</b> ili <b>Dodaj povijesni rezultat</b>. Označi odvoženu vožnju, dodaj vrijeme i broj homologacije kada ga dobiješ. Zbroj svojih zapisa vidiš pod <b>Osobna statistika → Moja evidencija</b>.'),
        ('Stvarni kilometri, vrijeme i uspon', 'U osobni zapis možeš upisati stvarnu duljinu, uspon, ukupno vrijeme, vrijeme vožnje i poveznicu na aktivnost. Kada stvarna duljina nedostaje, osobni zbroj koristi nominalnu. Uz vrijeme i uspon provjeri za koliko vožnji postoji podatak.'),
        ('Izvezi vožnje odabranog vozača', 'Odaberi <b>Izvezi izvješće PDF</b> ili <b>Izvezi objavljene rezultate CSV</b>. CSV ima jedan redak po vožnji. Ako su za isti završetak poznate dvije oznake, u osobnom PDF-u vidiš obje. Podzbrojevi izdvajaju domaći Flèche i inozemne permanente kada ih vozač ima.'),
        ('Uvezi vlastitu tablicu', 'U <b>Rezultatima</b> odaberi <b>Izvoz rezultata CSV</b> kao predložak. Zadrži zaglavlja i kodiranje UTF-8. Nakon <b>Uvezi CSV</b> pregledaj broj novih, preskočenih i neispravnih redaka pa potvrdi uvoz.'),
        ('link', 'Otvori osobnu statistiku', '?statistika=osobna'),
    ]),
    ('Titule po godinama', 'Priznanja i rekordi  /  Titule', [
        ('intro', 'Za službene dobitnike i provjeru serija otvori <b>Priznanja i rekordi → Titule</b>. Na istom mjestu biraš titulu i godinu.'),
        ('Pronađi objavljenu titulu', 'Odaberi <b>Super Randonneur</b>, <b>RC12</b>, <b>Randonneur 5000</b> ili <b>Randonneur 10000</b>. Za Super Randonneur i RC12 odaberi <b>Službeni dobitnici</b>. Prikaz navodi godinu i ime dobitnika prema objavljenom popisu RC-a.'),
        ('Primjer: tko je dobio RC12 u 2025.?', 'Odaberi <b>RC12 → 2025. → Službeni dobitnici</b>. Iznad tablice piše koliko je titula objavljeno. Za provjeru serija iz evidentiranih vožnji iste godine odaberi <b>Tko je ispunio uvjete?</b>. Taj se popis može razlikovati od službenog popisa dobitnika.'),
        ('Pripremi zahtjev za Super Randonneur', 'U prikazu <b>Tko je ispunio uvjete?</b> pronađi vozača, odaberi <b>Pripremi zahtjev za medalju</b> i provjeri vožnje za 200, 300, 400 i 600 km. Provjeri brojeve homologacija i podatke koji će ući u zahtjev.'),
        ('Popuni obrazac RC12', 'Odaberi vozača i <b>Popuni obrazac RC12</b>. Provjeri početni mjesec serije, svaku od 12 odabranih vožnji i pripadajući broj. Podaci o klubu za RC12 su neobvezni.'),
        ('Pošalji zahtjev', 'Preuzmi popunjeni Word obrazac i otvori pripremljenu poruku. Provjeri primatelja i privitak pa pošalji iz svog programa za e-poštu. Ako privitak nedostaje, priloži preuzeti obrazac.'),
        ('link', 'Otvori titule', '?priznanja=titule'),
        ('link', 'Otvori službene dobitnike RC12 za 2025.', '?priznanja=titule&titula=rc12&godina=2025'),
    ]),
    ('Rekordi i Moj napredak', 'Priznanja i rekordi  /  Permanenti', [
        ('intro', 'U <b>Rekordima</b> odabireš klupski poredak. U <b>Mojem napretku</b> pratiš koje vožnje već ispunjavaju uvjete za odabrano priznanje.'),
        ('Rekordi po kilometrima i titulama', 'Odaberi rekordere ili rekorderke po <b>homologiranim kilometrima u godini</b> pa godinu koja te zanima. Za broj osvojenih SR titula odaberi <b>Hrvatski randoneri s najviše Super Randonneur titula</b>. Izvor je ispod svake tablice.'),
        ('Tri poretka Top 10', '<b>Top 10 po broju nastupa u godini</b> prikazuje deset najboljih pojedinačnih sezona. Isti se vozač može pojaviti s više godina. Za ukupni broj završenih breveta odaberi zaseban Top 10 hrvatskih randonera ili Top 10 hrvatskih randonerki.'),
        ('Provjeri osobni napredak', 'Otvori <b>Moj napredak</b> pa odaberi vlastitu evidenciju ili <b>Objavljene rezultate</b> i vozača. Za SR postavi godinu i pogledaj koje su duljine popunjene. Za RC12 postavi početni mjesec i provjeri slijed od 12 mjeseci.'),
        ('Planiraj sljedeći završetak', 'Za neispunjenu udaljenost u pregledu SR-a odaberi <b>Pronađi</b>. U planeru možeš pratiti i kvalifikacije za PBP te dulja priznanja, primjerice Randonneur 5000 i 10000. Za pravila koristi poveznice uz priznanje.'),
        ('Permanenti', 'Za stalne rute otvori karticu <b>Permanenti</b>, odaberi vožnju i datum. Pri uključivanju permanenta u RC12 provjeri uvjete RC-a i potvrdu koju traži organizator.'),
        ('link', 'Otvori rekorde', '?priznanja=rekordi'),
        ('link', 'Otvori Moj napredak', '?priznanja=napredak'),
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
        ('intro', 'Use the calendar to register, Statistics for results, and <b>Awards and records</b> for titles, rankings and personal progress. On a phone, use <b>Section</b> to switch views.'),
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
        right(HEIGHT - 38, EDITION + '  ·  ' + DATE)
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
