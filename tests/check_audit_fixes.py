"""Run with python tests/check_audit_fixes.py (Node.js required for JS checks)."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile
import json

ROOT = Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self, source):
        super().__init__(); self.scripts=[]; self.attrs={}; self.buf=None; self.ids=set(); self.h1=0; self.titles=0
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if 'id' in attrs: self.ids.add(attrs['id'])
        if tag=='h1': self.h1+=1
        if tag=='title': self.titles+=1
        if tag=='script': self.attrs=attrs; self.buf=''
    def handle_data(self, text):
        if self.buf is not None: self.buf+=text
    def handle_endtag(self, tag):
        if tag=='script' and self.buf is not None:
            self.scripts.append((self.attrs,self.buf)); self.buf=None

with tempfile.TemporaryDirectory() as d:
    script=Path(d)/'check.mjs'
    count=0
    for file in ROOT.glob('*.html'):
        for attrs, code in Page(file.read_text()).scripts:
            if not code.strip() or attrs.get('type','') not in ('','module','text/javascript'):continue
            script.write_text(code)
            subprocess.run(['node','--check',str(script)],check=True,capture_output=True)
            count+=1
    portfolio=Page((ROOT/'portfolio.html').read_text())
    assert portfolio.titles==1 and portfolio.h1==1
    assert 'compareChart' not in portfolio.ids, 'Unverified chart must not be displayed'
    assert not any('Doughnut Volume' in code for _,code in portfolio.scripts)
    # Public enquiries must use the same shared popup, not inline lead forms.
    public = [file for file in ROOT.glob('*.html') if file.name not in {
        'admin.html','internship_verification.html','googlef7681694e8fb6d87.html','privacy.html'}]
    for file in public:
        content = file.read_text()
        assert 'data-mr-enquiry=' in content, file.name
        assert content.count('src="/lead-popup.js"') == 1, file.name
        assert not any('id="'+form+'"' in content for form in ('enquiry-form','contact-form','course-form')), file.name
    for file in ('lead-popup.js','enquiry-contact.js'):
        script.write_text((ROOT/file).read_text())
        subprocess.run(['node','--check',str(script)],check=True,capture_output=True)
    popup=(ROOT/'lead-popup.js').read_text()
    assert 'mr-lp-consent' in popup and 'privacyVersion' in popup
    assert 'subscribers' in popup and 'enquiries' in popup
    assert (ROOT/'privacy.html').exists()
    # Run the real homepage module with Firestore stubs; no writes or network calls.
    homepage=Page((ROOT/'index.html').read_text())
    module=next(code for attrs,code in homepage.scripts if 'async function loadPortfolioAndCharts()' in code)
    imports=[line for line in module.splitlines() if line.strip().startswith('import ')]
    assert any(all(x in line for x in ['getDocs','query','orderBy']) for line in imports)
    module='\n'.join(line for line in module.splitlines() if not line.strip().startswith('import '))
    script.write_text('''let reads=0;
const document={getElementById:()=>null,querySelector:()=>null};
const db={}; const collection=()=>({}); const query=()=>({}); const orderBy=()=>({});
const getDocs=async()=>{reads++;return {empty:true}};
const addDoc=()=>{throw Error('Unexpected write')}; const serverTimestamp=()=>0;
'''+module+"\nawait Promise.resolve();if(reads!==0)throw Error('Unused homepage portfolio request');")
    subprocess.run(['node',str(script)],check=True)
print(f'PASS: {count} inline scripts parse; one portfolio H1/title; public pages use a shared popup; privacy notice present; homepage avoids unused reads.')
