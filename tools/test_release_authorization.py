import copy
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
import release_authorization as auth

class AuthorizationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.key = rsa.generate_private_key(public_exponent=65537,key_size=2048)
        cls.tmp = tempfile.TemporaryDirectory()
        cls.path = Path(cls.tmp.name)/'key.pem'
        cls.path.write_bytes(cls.key.private_bytes(serialization.Encoding.PEM,serialization.PrivateFormat.PKCS8,serialization.NoEncryption()))
        cls.mock = patch('firmware_signing.pinned',return_value=cls.key.public_key())
        cls.mock.start()
    @classmethod
    def tearDownClass(cls):
        cls.mock.stop(); cls.tmp.cleanup()
    def fixture(self, firmware=True):
        meta = dict(format='wordclock-release',manifestVersion=1,version='3.8.0-dev',channel='development',firmwareVersion='3.8.0-dev' if firmware else None,webVersion='3.8.0',compatibility={'board':'d1','webApiVersion':1},artifacts={})
        for k,p,n in [('web','web.zip',10000),('webManifest','web-manifest.json',2000),('notes','CHANGELOG.md',100)]+([('firmware','firmware.bin',600000),('firmwareSignature','firmware.sig',256)] if firmware else []):
            meta['artifacts'][k] = dict(path=p,size=n,sha256='a'*64)
        return meta
    def test_roundtrip(self):
        for firmware in (True,False):
            m=self.fixture(firmware); m['releaseAuthorization']=auth.sign(m,self.path); auth.verify(m)
    def test_changes(self):
        m=self.fixture(); m['releaseAuthorization']=auth.sign(m,self.path)
        for k,v in [('version','3.8.1-dev'),('webVersion','3.8.1'),('firmwareVersion','3.8.1-dev'),('channel','stable'),('compatibility',{'board':'other','webApiVersion':1}),('releaseAuthorization','0'*512),('releaseAuthorization',None)]:
            with self.subTest(k=k):
                c=copy.deepcopy(m); c[k]=v
                with self.assertRaises(ValueError): auth.verify(c)
        for k in m['artifacts']:
            for field,value in [('sha256','b'*64),('size',1),('path','other')]:
                with self.subTest(k=k,field=field):
                    c=copy.deepcopy(m); c['artifacts'][k][field]=value
                    with self.assertRaises(ValueError): auth.verify(c)
    def test_legacy(self):
        m=self.fixture(); m['version']='3.7.2-dev'; auth.verify(m)
        m['releaseAuthorization']='0'*512
        with self.assertRaises(ValueError): auth.verify(m)
    def test_wrong_key(self):
        m=self.fixture(); m['releaseAuthorization']=auth.sign(m,self.path)
        other=rsa.generate_private_key(public_exponent=65537,key_size=2048)
        with patch('firmware_signing.pinned',return_value=other.public_key()):
            with self.assertRaises(ValueError): auth.verify(m)
    def test_browser_contract(self):
        node=shutil.which('node')
        if not node: self.skipTest('Node.js absent')
        source=Path(__file__).resolve().parents[1]/'data/www/maintenance.js'
        js="""const fs=require('node:fs'),vm=require('node:vm');const source=fs.readFileSync(process.argv[1],'utf8');const a=source.indexOf('function authorizationPayload('),b=source.indexOf('function validate(m,rel)',a);if(a<0||b<0)throw Error('Missing encoder');const r=JSON.parse(fs.readFileSync(0,'utf8'));process.stdout.write(vm.runInNewContext(source.slice(a,b)+'\\n authorizationPayload(r)',{r}));"""
        for has_fw in (True,False):
            for dev in (True,False):
                m=self.fixture(has_fw)
                if not dev:
                    m.update(version='3.8.1',channel='stable',webVersion='3.8.1',firmwareVersion='3.8.1' if has_fw else None)
                m['releaseAuthorization']=auth.sign(m,self.path)
                out=subprocess.check_output([node,'-e',js,str(source)],input=json.dumps(m).encode())
                self.assertEqual(out,auth.payload(m)+m['releaseAuthorization'].encode())
    def test_firmware_parser_contract(self):
        compiler=shutil.which('g++') or shutil.which('clang++')
        if not compiler: self.skipTest('Host C++ compiler absent')
        root=Path(__file__).resolve().parents[1]
        exe=Path(self.tmp.name)/'release-parser.exe'
        subprocess.run([compiler,'-std=c++11','-Wall','-Wextra','-Werror','-I',str(root/'include'),str(root/'tools/test_release_authorization_parser.cpp'),'-o',str(exe)],check=True)
        def run(raw): return subprocess.run([str(exe)],input=raw,capture_output=True)
        for has_fw in (True,False):
            for dev in (True,False):
                m=self.fixture(has_fw)
                if not dev: m.update(version='3.8.1',channel='stable',webVersion='3.8.1',firmwareVersion='3.8.1' if has_fw else None)
                raw=auth.payload(m)
                r=run(raw); self.assertEqual(r.returncode,0,r.stderr)
                expected='|'.join([m['firmwareVersion'] or '-',m['webVersion'],str(int(dev)),str(600000 if has_fw else 0),'a'*64 if has_fw else '0'*64,'2000','a'*64])
                self.assertEqual(r.stdout.decode().strip(),expected)
                for cut in range(0,len(raw),max(1,len(raw)//20)):
                    self.assertNotEqual(run(raw[:cut]).returncode,0)
                self.assertNotEqual(run(raw[:-1]).returncode,0)
                self.assertNotEqual(run(raw+b'x').returncode,0)
        raw=auth.payload(self.fixture())
        for a,b in [(b'\nd1\n',b'\nother\n'),(b'\n1\n',b'\n2\n'),(b'3.8.0-dev',b'3.8.0-dev.4294967296'),(b'\ndevelopment\n',b'\nstable\n'),(b'firmware:600000:',b'firmware:1:'),(b'firmwareSignature:256:',b'firmwareSignature:255:'),(b'webManifest:2000:',b'webManifest:4097:'),(b'notes:100:',b'notes:0:'),(b'a'*64,b'g'+b'a'*63),(b'web:10000:',b'web:010000:'),(b'web:10000:',b'web:-'),(b'3.8.0\nfirmware',b'3.8.0-dev\nfirmware')]:
            with self.subTest(change=b): self.assertNotEqual(run(raw.replace(a,b,1)).returncode,0)

if __name__=='__main__': unittest.main(verbosity=2)
