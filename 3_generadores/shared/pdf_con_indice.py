# -*- coding: utf-8 -*-
"""Abre cada .docx en LibreOffice, actualiza el índice y exporta a PDF. Uso: python3 pdf_con_indice.py a.docx b.docx ..."""
import sys, os, time, subprocess, tempfile
sys.path.insert(0, '/mnt/skills/public/docx/scripts')
from office.soffice import get_soffice_env
import uno
from com.sun.star.beans import PropertyValue

def prop(n, v):
    p = PropertyValue(); p.Name = n; p.Value = v; return p

prof = tempfile.mkdtemp(prefix='lo_prof_')
env = get_soffice_env()
port = 2083
proc = subprocess.Popen(['soffice', '--headless', '--invisible', '--norestore', '--nologo', f'-env:UserInstallation=file://{prof}',
                         f'--accept=socket,host=127.0.0.1,port={port};urp;StarOffice.ComponentContext'], env=env,
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
local = uno.getComponentContext()
resolver = local.ServiceManager.createInstanceWithContext('com.sun.star.bridge.UnoUrlResolver', local)
ctx = None
for _ in range(60):
    try:
        ctx = resolver.resolve(f'uno:socket,host=127.0.0.1,port={port};urp;StarOffice.ComponentContext'); break
    except Exception:
        time.sleep(1)
if ctx is None: proc.kill(); sys.exit('no se pudo conectar con LibreOffice')
desktop = ctx.ServiceManager.createInstanceWithContext('com.sun.star.frame.Desktop', ctx)
try:
    for f in sys.argv[1:]:
        url = uno.systemPathToFileUrl(os.path.abspath(f))
        doc = desktop.loadComponentFromURL(url, '_blank', 0, (prop('Hidden', True),))
        idx = doc.getDocumentIndexes()
        for i in range(idx.getCount()): idx.getByIndex(i).update()
        doc.refresh()
        try: doc.getTextFields().refresh()
        except Exception: pass
        for i in range(idx.getCount()): idx.getByIndex(i).update()   # segunda pasada: los números de página ya cuentan el índice
        out = uno.systemPathToFileUrl(os.path.abspath(os.path.splitext(f)[0] + '.pdf'))
        doc.storeToURL(out, (prop('FilterName', 'writer_pdf_Export'),))
        doc.close(True)
        print('pdf', f, 'índices:', idx.getCount() if False else 'ok')
finally:
    try: desktop.terminate()
    except Exception: pass
    time.sleep(1); proc.kill()
