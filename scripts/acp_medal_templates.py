"""Generate browser templates from the two supplied Word forms (LibreOffice, lxml)."""
import base64
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from lxml import etree

FORMS = Path(__file__).resolve().parents[1] / 'docs' / 'obrasci'
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
FIELDS = {
    'LAST NAME': 'LAST NAME {{last}}     First Name {{first}}     Birth date {{birth}}',
    'Address': 'Address {{address}}',
    'ZIP Code': 'ZIP Code {{zip}}     City {{city}}     Country / State {{country}}',
    'CLUB ': 'CLUB {{club}}     ACP Code {{code}}',
    'Date of First Event': 'Date of First Event {{from}}     Date of Last Event {{to}}',
    'Beginning date': 'Beginning date of First Event {{from}}     End date of Last Event {{to}}',
    'KILOMETER': 'KILOMETERS TOTAL: {{km}}',
}


def prepare(source, directory):
    subprocess.run(['soffice', '-env:UserInstallation=' + (directory / 'profile').as_uri(),
                    '--headless', '--convert-to', 'docx', '--outdir', str(directory), str(source)], check=True)
    with ZipFile(directory / source.with_suffix('.docx').name) as archive:
        root = etree.fromstring(archive.read('word/document.xml'))
        body = root.find(W + 'body')
        changed = 0
        for paragraph in body.findall(W + 'p'):
            nodes = paragraph.findall('./' + W + 'r/' + W + 't')
            text = ''.join(n.text or '' for n in nodes)
            for prefix, replacement in FIELDS.items():
                if text.startswith(prefix):
                    nodes[0].text = replacement
                    for node in nodes[1:] + paragraph.findall('./' + W + 'r/' + W + 'tab'):
                        node.getparent().remove(node)
                    changed += 1
                    break
        assert changed == 6, 'The applicant section of the ACP form has changed.'
        # Allow long event names to wrap instead of being clipped at the original handwriting height.
        for height in body.iter(W + 'trHeight'):
            height.set(W + 'hRule', 'atLeast')
        parts = {name:base64.b64encode(archive.read(name)).decode() for name in archive.namelist()
                 if name != 'word/document.xml'}
        template = {'xml':etree.tostring(root, encoding='unicode'), 'parts':parts}
        (FORMS / (source.stem.split('_')[0] + '.json')).write_text(json.dumps(template, ensure_ascii=False))


if __name__ == '__main__':
    with TemporaryDirectory() as tmp:
        for target in (5000, 10000):
            prepare(FORMS / f'R{target}_formulaire_EN.doc', Path(tmp))
