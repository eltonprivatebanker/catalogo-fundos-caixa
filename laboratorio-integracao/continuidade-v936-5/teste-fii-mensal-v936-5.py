#!/usr/bin/env python3
import importlib.util, sys, tempfile, unittest, zipfile
from pathlib import Path
BASE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('auditar',BASE/'auditar-fii-mensal-v936-5.py')
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
ORIGINAL=Path(sys.argv.pop(1)).resolve()
class Test(unittest.TestCase):
    def test_real(self):
        d=mod.audit(ORIGINAL)
        self.assertEqual({r['siico'] for r in d['registros']},{'5859','6360','6589'})
        self.assertEqual(sum(len(r['informes']) for r in d['registros']),33)
        self.assertTrue(all(r['ultimo']['competencia']=='2026-11' for r in d['registros']))
        self.assertFalse(d['publicar'])
    def altered(self, transform):
        with tempfile.TemporaryDirectory() as folder:
            p=Path(folder)/'x.zip'
            with zipfile.ZipFile(ORIGINAL) as z, zipfile.ZipFile(p,'w') as w:
                for n in z.namelist():w.writestr(n,transform(n,z.read(n)))
            with self.assertRaises(ValueError):mod.audit(p)
    def test_duplicate(self):
        def t(n,data):
            if 'complemento' not in n:return data
            line=next(x for x in data.splitlines() if x.startswith(b'17.098.794/0001-70;'))
            return data+b'\n'+line+b'\n'
        self.altered(t)
    def test_missing_pair(self):
        def t(n,data):
            if 'complemento' not in n:return data
            return b'\n'.join(x for x in data.splitlines() if not x.startswith(b'17.098.794/0001-70;'))
        self.altered(t)
    def test_wrong_value(self):
        def t(n,data):
            if 'complemento' not in n:return data
            return data.replace(b'77.7321434672793',b'177.7321434672793',1)
        self.altered(t)
if __name__=='__main__':unittest.main()
