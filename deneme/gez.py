# Emülatörde uygulamayı gezer: ekrandaki yazıya göre dokunur, ekran görüntüsü alır
import subprocess,re,time,sys,xml.etree.ElementTree as ET
def sh(*a,b=False): r=subprocess.run(['adb',*a],capture_output=True); return r.stdout if b else r.stdout.decode('utf-8','replace')
def agac():
    for _ in range(4):
        sh('shell','uiautomator','dump','/sdcard/u.xml'); x=sh('exec-out','cat','/sdcard/u.xml')
        try: return ET.fromstring(x[x.index('<?xml'):] if '<?xml' in x else x)
        except Exception: time.sleep(1)
    return ET.fromstring('<a/>')
def bul(t):
    for n in agac().iter():
        s=(n.get('text') or '')+' '+(n.get('content-desc') or '')
        if t.lower() in s.lower() and n.get('bounds'):
            a=list(map(int,re.findall(r'\d+',n.get('bounds'))))
            if a[2]>a[0] and a[3]>a[1]: return ((a[0]+a[2])//2,(a[1]+a[3])//2)
def bas(t,bek=2):
    p=None
    for _ in range(6):
        p=bul(t)
        if p: break
        time.sleep(1.5)
    print('dokun',t,p,flush=True)
    if p: sh('shell','input','tap',str(p[0]),str(p[1])); time.sleep(bek)
    return p
no=[0]
def cek(ad): no[0]+=1; open(f'cikti/{no[0]:02d}_{ad}.png','wb').write(sh('exec-out','screencap','-p',b=True)); y=[(n.get('text') or n.get('content-desc') or '') for n in agac().iter()]; print('EKRAN',ad,'|',' / '.join(x for x in y if x.strip())[:900],flush=True)
time.sleep(14); cek('acilis'); bas('Rebabı dinle',3); print('SES',[l for l in sh('shell','dumpsys','audio').split('\n') if 'com.sahinapps' in l or 'state:started' in l][:4],flush=True)
bas('Örnek eser aç',14); cek('ornek'); bas('Çal',8); cek('caliyor'); print('SES',[l for l in sh('shell','dumpsys','audio').split('\n') if 'state:started' in l][:4],flush=True); sh('shell','input','keyevent','4'); time.sleep(2); cek('geri')
bas('Hazır eserler',4); cek('kitaplik'); bas('Şol cennetin',3); bas('Eserlerime ekle',5); cek('hazir'); bas('Paylaş',3); cek('paylas'); bas('PDF',7); cek('pdf'); sh('shell','input','keyevent','4'); time.sleep(1)
print('ODAK',[l for l in sh('shell','dumpsys','window').split('\n') if 'mCurrentFocus' in l],flush=True)
