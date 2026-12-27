"""Uygulama paketine dosya ekler ve kişisel anahtarla yeniden imzalar (APK Signature Scheme v2)."""
import sys,zipfile,struct,hashlib,io
from cryptography.hazmat.primitives.serialization import pkcs12,Encoding,PublicFormat
from cryptography.hazmat.primitives.asymmetric import padding,rsa
from cryptography.hazmat.primitives import hashes
MB=1<<20
def eocd(b): i=b.rfind(b'PK\x05\x06'); return i,struct.unpack('<I',b[i+16:i+20])[0],struct.unpack('<I',b[i+12:i+16])[0]
def ozet(bolumler):
    d=[]
    for s in bolumler:
        for i in range(0,len(s),MB): c=s[i:i+MB]; d.append(hashlib.sha256(b'\xa5'+struct.pack('<I',len(c))+c).digest())
    return hashlib.sha256(b'\x5a'+struct.pack('<I',len(d))+b''.join(d)).digest()
lp=lambda b: struct.pack('<I',len(b))+b
def imzala(zipb,ks,parola):
    key,cert,_=pkcs12.load_key_and_certificates(open(ks,'rb').read(),parola.encode()); assert isinstance(key,rsa.RSAPrivateKey)
    e,cd,_=eocd(zipb); dg=ozet([zipb[:cd],zipb[cd:e],zipb[e:]]); ALG=0x0103
    sd=lp(lp(struct.pack('<I',ALG)+lp(dg)))+lp(lp(cert.public_bytes(Encoding.DER)))+lp(b'')
    sg=key.sign(sd,padding.PKCS1v15(),hashes.SHA256()); pk=key.public_key().public_bytes(Encoding.DER,PublicFormat.SubjectPublicKeyInfo)
    signer=lp(sd)+lp(lp(struct.pack('<I',ALG)+lp(sg)))+lp(pk); v2=lp(lp(signer)); cift=struct.pack('<QI',len(v2)+4,0x7109871a)+v2
    dolgu=(-(8+len(cift)+12+8+16))%4096; cift+=struct.pack('<QI',dolgu+4,0x42726577)+b'\0'*dolgu
    boy=len(cift)+24; blok=struct.pack('<Q',boy)+cift+struct.pack('<Q',boy)+b'APK Sig Block 42'
    son=bytearray(zipb[e:]); son[16:20]=struct.pack('<I',cd+len(blok)); return zipb[:cd]+blok+zipb[cd:e]+bytes(son)
def dogrula(b):
    e,cd,_=eocd(b); assert b[cd-16:cd]==b'APK Sig Block 42','imza bloğu yok'; boy=struct.unpack('<Q',b[cd-24:cd-16])[0]; bas=cd-boy-8; p=bas+8; v2=None; ids=[]
    while p<cd-24:
        n,i=struct.unpack('<QI',b[p:p+12]); ids.append(hex(i)); 
        if i==0x7109871a: v2=b[p+12:p+8+n]
        p+=8+n
    al=lambda s: (s[4:4+struct.unpack('<I',s[:4])[0]],s[4+struct.unpack('<I',s[:4])[0]:])
    signers,_=al(v2); s,_=al(signers); sd,r=al(s); sigs,r=al(r); pk,_=al(r); sg,_=al(sigs); alg=struct.unpack('<I',sg[:4])[0]; sig,_=al(sg[4:]); dgs,r=al(sd); certs,_=al(r); cert,_=al(certs); d0,_=al(dgs); dg,_=al(d0[4:])
    from cryptography.hazmat.primitives.serialization import load_der_public_key; from cryptography import x509
    P=load_der_public_key(pk); P.verify(sig,sd,padding.PKCS1v15(),hashes.SHA256()); assert x509.load_der_x509_certificate(cert).public_key().public_bytes(Encoding.DER,PublicFormat.SubjectPublicKeyInfo)==pk
    son=bytearray(b[e:]); son[16:20]=struct.pack('<I',bas); assert ozet([b[:bas],b[cd:e],bytes(son)])==dg,'özet tutmuyor'
    return dict(alg=hex(alg),kimlik=ids,sertifika=hashlib.sha256(cert).hexdigest())
def paketle(giris,ekle,degis):
    z=zipfile.ZipFile(giris); o=io.BytesIO(); y=zipfile.ZipFile(o,'w')
    def yaz(ad,veri,tip):
        i=zipfile.ZipInfo(ad,(1981,1,1,1,1,2)); i.compress_type=tip; i.external_attr=0; i.create_system=0
        if tip==zipfile.ZIP_STORED: i.extra=b'\0'*0; ofs=o.tell()+30+len(ad.encode()); pay=(-ofs)%4; i.extra=(struct.pack('<HH',0xd935,pay+4-4+ (0 if pay else 0))+b'\0'*pay) if pay else b''; ofs2=o.tell()+30+len(ad.encode())+len(i.extra); assert ofs2%4==0,(ad,ofs2)
        y.writestr(i,veri,compress_type=tip,compresslevel=9 if tip else None)
    for n in z.infolist():
        if n.filename.startswith('META-INF/') and n.filename.rsplit('.',1)[-1] in('SF','RSA','MF','DSA','EC'): continue
        v=z.read(n); v=degis[n.filename](v) if n.filename in degis else v; yaz(n.filename,v,n.compress_type)
    for ad,v in ekle.items(): yaz(ad,v,zipfile.ZIP_DEFLATED)
    y.close(); return o.getvalue()
if __name__=='__main__':
    _,giris,cikis,ks,parola,banka,ozel=sys.argv
    print('gelen paket',dogrula(open(giris,'rb').read()))
    b=paketle(giris,{'assets/ses/benim.bin':open(banka,'rb').read(),'assets/js/ozel.js':open(ozel,'rb').read()},{'assets/index.html':lambda v:v.replace(b'<script>Uyg.basla()</script>',b'<script src="js/ozel.js"></script><script>Uyg.basla()</script>')})
    assert b'js/ozel.js' in zipfile.ZipFile(io.BytesIO(b)).read('assets/index.html'); c=imzala(b,ks,parola); print('yeni paket',dogrula(c)); open(cikis,'wb').write(c); z=zipfile.ZipFile(cikis); assert z.testzip() is None; print(len(c),'bayt',len(z.namelist()),'dosya')
