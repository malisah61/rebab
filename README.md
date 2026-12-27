# Rebabî

İlâhîden ya da şarkıdan notayı çıkarır, makamını ve kararını çözer, çıkan notayı rebap sesiyle çalar. Bütün hesap telefonda yapılır, ses dosyası hiçbir yere gönderilmez.

## Android
[Son APK'yı indir](https://github.com/malisah61/rebab/releases/latest/download/rebabi.apk), aç, istenirse "bu kaynaktan yükle" iznini ver.

## iPhone ve bilgisayar
https://malisah61.github.io/rebab/ adresini aç. iPhone'da Safari, Paylaş, **Ana Ekrana Ekle**.

## Neler yapar
- **Nota:** MP3, M4A, WAV dosyasından ya da mikrofondan ana ezgiyi bulur, Arel-Ezgi-Uzdilek işaretleriyle porteye yazar. Notaya dokununca düzeltilir.
- **Makam:** 55 makam. Kararı ve makamı tahmin eder, elle değiştirilir. Her perdenin kayıtta kaç koma dik ya da pest basıldığını gösterir.
- **Rebap sesi:** Notadan ya da okuyanın kaydırmalarıyla çalar. Kendi rebabını tanıtırsan tınısını ona benzetir.
- **Yazarak ekleme:** Nota adlarını (la sol la si) ya da perde adlarını yazarsan porteye döker. Güfte yazarsan seçtiğin makam ve usulde hecelere göre bir ezgi kurar, sözleri altına yazar. Bu ezgi uygulamanın kendi kurgusudur.
- **Çalışma:** Yavaşlatma, bölüm döngüsü, tel üzerinde parmak yeri, mikrofonla birlikte çalma, kaydı kendi akorduna kaydırma, akort, kudüm ve dem eşliği.
- **Paylaşma:** PDF, resim, MusicXML, rebap sesi (WAV).

## Bilmen gerekenler
- Tek ezgi izler. Kalabalık saz ve koro eşliğinde yanılabilir; makam tahmini aynı diziyi kullanan makamları (uşşak ile beyâtî gibi) karıştırabilir.
- Eserler yalnız telefonda durur. Uygulama silinirse onlar da silinir.
- `android/kisisel.keystore` kişisel kurulum içindir ve herkese açıktır. Google Play'e bununla yükleme.

## Lisans ve kaynaklar
- `www/js/makam-model.js`, [OTMM Makam Recognition Dataset](https://github.com/MTG/otmm_makam_recognition_dataset) (Karakurt, Şentürk, Serra 2016) ve [SymbTr](https://github.com/MTG/SymbTr) (Karaosmanoğlu 2012) verilerinden türetildi. Lisansı **CC BY-NC-SA 4.0**: reklamlı ya da ücretli bir uygulamada kullanılamaz.
- Yazı tipleri SIL OFL: Bravura (nota), Fondamento (başlık), Alegreya Sans (metin). Metinleri `lisanslar/` içinde.

## Geliştirme
- `www/` uygulamanın tamamı. `ezgi.js` perde takibi, `makam.js` makamlar ve tahmin, `nota.js` notalara bölme ve vuruş, `porte.js` nota çizimi, `rebap.js` rebap sesi, `beste.js` yazıdan nota; `app.js`, `eser.js`, `yazma.js`, `sayfalar.js` ekranlar.
- `android/` www'yi saran küçük kabuk. `test/test.js` uçtan uca deneme (`node test/test.js`).
- `main` dalına her gönderimde test çalışır, site (`gh-pages`) ve APK yayımlanır.
