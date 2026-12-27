# Rebabî

İlâhîden ya da şarkıdan notayı çıkarır, makamını ve kararını çözer, çıkan notayı rebap sesiyle çalar. Bütün hesap telefonda yapılır, ses dosyası hiçbir yere gönderilmez.

## Android
[Son APK'yı indir](https://github.com/malisah61/rebab/releases/latest/download/rebabi.apk), aç, istenirse "bu kaynaktan yükle" iznini ver.

## iPhone ve bilgisayar
https://malisah61.github.io/rebab/ adresini aç. iPhone'da Safari, Paylaş, **Ana Ekrana Ekle**.

## Neler yapar
- **Nota:** MP3, M4A, WAV dosyasından ya da mikrofondan ana ezgiyi bulur, Arel-Ezgi-Uzdilek işaretleriyle porteye yazar. Notaya dokununca düzeltilir.
- **Makam:** 55 makam. Kararı ve makamı tahmin eder, elle değiştirilir. Her perdenin kayıtta kaç koma dik ya da pest basıldığını gösterir.
- **Gerçek rebap sesi:** Notaları, gerçek bir rebap kaydından alınmış seslerle çalar. İstersen kendi rebabını 30–40 saniye kaydedersin, notalar onunla çalınır.
- **Yazarak ekleme:** Nota adlarını (la sol la si) ya da perde adlarını yazarsan porteye döker. Güfte yazarsan var olan eserlerden öğrendikleriyle yeni bir ezgi kurar: ritmini hece ve usulce en çok benzeyen eserden, seyrini aynı makamdan başka bir eserden, perde geçişlerini o makamın bütün eserlerinden alır ve hangilerine benzettiğini gösterir.
- **Hazır eserler:** 728 ilâhî, türkü ve şarkının sözlü bölümünün notası. Rebaptan dinlenir, eserlere eklenip çalışılır. Kayıttan çıkan ezgi bunlardan birine benziyorsa uygulama söyler.
- **Çalışma:** Yavaşlatma, bölüm döngüsü, tel üzerinde parmak yeri, mikrofonla birlikte çalma, kaydı kendi akorduna kaydırma, akort, kudüm ve dem eşliği.
- **Paylaşma:** PDF, resim, MusicXML, rebap sesi (WAV).

## Bilmen gerekenler
- Tek ezgi izler. Kalabalık saz ve koro eşliğinde yanılabilir; makam tahmini aynı diziyi kullanan makamları (uşşak ile beyâtî gibi) karıştırabilir.
- Eserler yalnız telefonda durur. Uygulama silinirse onlar da silinir.
- `android/kisisel.keystore` kişisel kurulum içindir ve herkese açıktır. Google Play'e bununla yükleme.

## Lisans ve kaynaklar
- `www/js/makam-model.js`, [OTMM Makam Recognition Dataset](https://github.com/MTG/otmm_makam_recognition_dataset) (Karakurt, Şentürk, Serra 2016) ve [SymbTr](https://github.com/MTG/SymbTr) (Karaosmanoğlu 2012) verilerinden türetildi. Lisansı **CC BY-NC-SA 4.0**: reklamlı ya da ücretli bir uygulamada kullanılamaz.
- `www/js/ezgiler.js`, SymbTr 2.4.3'ün 728 eserinden hazırlandı. Yalnız anonim ya da bestecisi 1955 ve öncesinde ölmüş eserler alındı, sözler alınmadı. Lisansı **CC BY-NC-SA 4.0**.
- `www/ses/rebap.bin`, Xavier Serra'nın 2012'de İstanbul'da, Ruhi Ayangil'in stüdyosunda kaydettiği rebap solosundan hazırlandı ([sufi-6.wav](https://freesound.org/people/xserra/sounds/162203/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Gürültüsü azaltıldı, sesler ayrıldı, renkleri birbirine yaklaştırıldı.
- Yazı tipleri SIL OFL: Bravura (nota), Fondamento (başlık), Alegreya Sans (metin). Metinleri `lisanslar/` içinde.

## Geliştirme
- `www/` uygulamanın tamamı. `ezgi.js` perde takibi, `makam.js` makamlar ve tahmin, `nota.js` notalara bölme ve vuruş, `porte.js` nota çizimi, `ornek.js` gerçek rebap seslerini ayırma ve çalma, `rebap.js` nota ve yay eğrileri, `ogren.js` var olan eserlerden ezgi kurma ve benzerini bulma, `ezgiler.js` kütüphane, `beste.js` yazıdan nota; `app.js`, `eser.js`, `yazma.js`, `kitaplik.js`, `sayfalar.js` ekranlar.
- `android/` www'yi saran küçük kabuk. `test/test.js` uçtan uca deneme (`node test/test.js`).
- `main` dalına her gönderimde test çalışır, site (`gh-pages`) ve APK yayımlanır.
