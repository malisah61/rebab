/* Perdeler, makamlar, ahenkler ve makam tahmini.
   Bütün perdeler "koma" ile yazılır: 1 oktav = 53 koma, rast = 0. Nota yazımı Arel-Ezgi-Uzdilek. */
(function (kok) {
  'use strict';
  const ADIM = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, HARF = 'CDEFGAB', TAB = [0, 9, 18, 22, 31, 40, 49];
  const HECE = { C: 'do', D: 're', E: 'mi', F: 'fa', G: 'sol', A: 'la', B: 'si' };
  const ARIZA = { '-1': 'koma bemol', '-4': 'bakiye bemol', '-5': 'küçük mücennep bemol', '-8': 'büyük mücennep bemol', '1': 'koma diyez', '4': 'bakiye diyez', '5': 'küçük mücennep diyez', '8': 'büyük mücennep diyez' };

  /** "B4b1" → { h, oktav, ariza, koma }. İsteğe bağlı "~16" icradaki koma yeridir. */
  function perde(s) {
    const m = /^([A-G])(-?\d)(?:([b#])(\d))?(?:~(-?[\d.]+))?$/.exec(s); if (!m) throw new Error('perde? ' + s);
    const a = m[3] ? (m[3] === 'b' ? -m[4] : +m[4]) : 0, k = 53 * (m[2] - 4) + TAB[ADIM[m[1]]] - 31 + a;
    return { h: m[1], oktav: +m[2], ariza: a, koma: k, icra: m[5] !== undefined ? +m[5] : k };
  }
  const yaz = (p) => HECE[p.h] + (p.ariza ? ' ' + ARIZA[p.ariza] : '');

  const ADLAR = {
    '-31': 'kaba çârgâh', '-27': 'kaba nim hicâz', '-26': 'kaba hicâz', '-23': 'kaba dik hicâz', '-22': 'yegâh', '-18': 'kaba nim hisâr', '-17': 'kaba hisâr', '-14': 'kaba dik hisâr',
    '-13': 'hüseynî aşîran', '-9': 'acem aşîran', '-8': 'dik acem aşîran', '-5': 'ırak', '-4': 'geveşt', '-1': 'dik geveşt', 0: 'rast', 4: 'nim zirgüle', 5: 'zirgüle', 8: 'dik zirgüle', 9: 'dügâh',
    13: 'kürdî', 14: 'dik kürdî', 17: 'segâh', 18: 'bûselik', 21: 'dik bûselik', 22: 'çârgâh', 26: 'nim hicâz', 27: 'hicâz', 30: 'dik hicâz', 31: 'nevâ', 35: 'nim hisâr', 36: 'hisâr', 39: 'dik hisâr',
    40: 'hüseynî', 44: 'acem', 45: 'dik acem', 48: 'eviç', 49: 'mâhur', 52: 'dik mâhur', 53: 'gerdâniye', 57: 'nim şehnâz', 58: 'şehnâz', 61: 'dik şehnâz', 62: 'muhayyer', 66: 'sünbüle', 67: 'dik sünbüle',
    70: 'tiz segâh', 71: 'tiz bûselik', 74: 'tiz dik bûselik', 75: 'tiz çârgâh', 79: 'tiz nim hicâz', 80: 'tiz hicâz', 83: 'tiz dik hicâz', 84: 'tiz nevâ', 88: 'tiz nim hisâr', 89: 'tiz hisâr', 92: 'tiz dik hisâr', 93: 'tiz hüseynî', 97: 'tiz acem', 101: 'tiz eviç', 102: 'tiz mâhur', 106: 'tiz gerdâniye'
  };
  const YIRMIDORT = Object.keys(ADLAR).map(Number).sort((a, b) => a - b);
  // çalarken geçici değişen perdeler için genel yazım (makam ayrıca söylemezse)
  const GENEL = ['C4#4', 'D4b4', 'D4b1', 'D4#4', 'E4b4', 'E4b1', 'E4#4', 'F4#4', 'F4#5', 'F4#1', 'G4b1', 'G4#4', 'G4#5', 'A4b1', 'B4b5', 'B4b4', 'B4b1', 'B4', 'C5b1', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4'].map(perde);

  /* don = donanım; dizi = karar çevresinden tize ana perdeler; ek = makamda sık görülen geçici perdeler.
     "~" icrada duyulan yer: ör. Uşşak'ta segâh yazılır, yaklaşık bir koma pest basılır. */
  const M = [
    ['rast', 'Rast', 'G4', 'D5', 'F4#4', 'B4b1 F5#4', 'D4 E4 F4#4 G4 A4 B4b1 C5 D5 E5 F5#4 G5 A5', 'F5 B4b1', 'çıkıcı', 'Rast beşlisi + nevâda rast dörtlüsü. İnerken eviç yerine çoğu kez acem (fa) basılır.', 'Rast civarından başlar, nevâda asma kalış yapar, rastta karar eder.'],
    ['ussak', 'Uşşak', 'A4', 'D5', 'G4', 'B4b1', 'E4 F4#4 G4 A4 B4b1~16.2 C5 D5 E5 F5 G5 A5', 'F5#4 B4b5', 'çıkıcı', 'Uşşak dörtlüsü + nevâda bûselik beşlisi. Segâh, inerken yazılandan 1–2 koma pest basılır.', 'Dügâh–rast çevresinden başlar, nevâda durur, dügâhta karar eder.'],
    ['beyati', 'Beyâtî', 'A4', 'D5', 'G4', 'B4b1', 'E4 G4 A4 B4b1~16.2 C5 D5 E5 F5 G5 A5', 'F5#4 B5b5', 'inici-çıkıcı', 'Dizisi Uşşak ile aynıdır; farkı seyridir.', 'Nevâ çevresinden başlar, acemi sever, dügâhta karar eder.'],
    ['huseyni', 'Hüseynî', 'A4', 'E5', 'G4', 'B4b1 F5#4', 'E4 G4 A4 B4b1~16.2 C5 D5 E5 F5#4~47.4 G5 A5 B5b1 C6', 'F5', 'inici-çıkıcı', 'Hüseynî beşlisi + hüseynîde uşşak dörtlüsü. İnerken eviç yerine acem basılabilir.', 'Hüseynî çevresinden başlar, dügâhta karar eder.'],
    ['muhayyer', 'Muhayyer', 'A4', 'A5', 'G4', 'B4b1 F5#4', 'G4 A4 B4b1~16.2 C5 D5 E5 F5#4~47.4 G5 A5 B5b1 C6 D6', 'F5', 'inici', 'Hüseynî dizisinin inici şeklidir.', 'Muhayyer çevresinden (tizden) başlar, hüseynîde durur, dügâha iner.'],
    ['neva', 'Nevâ', 'A4', 'D5', 'G4', 'B4b1 F5#4', 'E4 G4 A4 B4b1~16.4 C5 D5 E5 F5#4 G5 A5', 'F5 C5#4', 'inici-çıkıcı', 'Uşşak dörtlüsü + nevâda rast beşlisi.', 'Nevâ çevresinden başlar, dügâhta karar eder.'],
    ['tahir', 'Tâhir', 'A4', 'A5', 'G4', 'B4b1 F5#4', 'G4 A4 B4b1~16.4 C5 D5 E5 F5#4 G5 A5 B5b1 C6 D6', 'F5', 'inici', 'Nevâ dizisinin inici şeklidir.', 'Muhayyer çevresinden başlar, nevâda durur, dügâha iner.'],
    ['gerdaniye', 'Gerdâniye', 'A4', 'G5', 'G4', 'B4b1 F5#4', 'G4 A4 B4b1~16.4 C5 D5 E5 F5#4 G5 A5 B5b1 C6', 'F5', 'inici', 'Gerdâniyede rast çeşnisi + yerinde hüseynî.', 'Gerdâniyeden başlar, hüseynî ve nevâda durur, dügâhta karar eder.'],
    ['gulizar', 'Gülizâr', 'A4', 'E5', 'G4', 'B4b1 F5#4', 'G4 A4 B4b1~16.2 C5 D5 E5 F5#4 G5 A5 B5b1 C6', 'E5b4 F5', 'inici', 'Hüseynî–muhayyer dizisi, içinde karcığar geçkisi.', 'Muhayyer–gerdâniye çevresinden başlar, dügâhta karar eder.'],
    ['isfahan', 'Isfahân', 'A4', 'D5', 'G4', 'B4b1', 'E4 G4 A4 B4b1~16.4 C5 D5 E5 F5 G5 A5', 'C5#4 F5#4', 'inici-çıkıcı', 'Beyâtî dizisi; nevâyı nim hicâz ile süsler.', 'Nevâ çevresinde gezinir, dügâhta karar eder.'],
    ['acem', 'Acem', 'A4', 'F5', 'G4', 'B4b1', 'G4 A4 B4b1~16.4 C5 D5 E5 F5 G5 A5 B5b5', 'F5#4', 'inici', 'Acemde çârgâh çeşnisi + yerinde beyâtî.', 'Acem perdesinden başlar, dügâhta uşşak ile karar eder.'],
    ['karcigar', 'Karcığar', 'A4', 'D5', 'G4', 'B4b1 E5b4 F5#4', 'G4 A4 B4b1~16.4 C5 D5 E5b4~36.6 F5#4~47.4 G5 A5 B5b1 C6', 'E5 F5 B5b5', 'inici-çıkıcı', 'Uşşak dörtlüsü + nevâda hicâz beşlisi.', 'Nevâ çevresinden başlar, dügâhta karar eder.'],
    ['beyatiaraban', 'Beyâtîarabân', 'A4', 'D5', 'G4', 'B4b1 E5b4 F5#4', 'G4 A4 B4b1~16.4 C5 D5 E5b4~36.6 F5#4 G5 A5 B5b5 C6', 'E5 F5', 'inici', 'Tizde nevâda hicâz, yerinde beyâtî.', 'Muhayyer–gerdâniye çevresinden başlar, dügâhta karar eder.'],
    ['arazbar', 'Arazbâr', 'A4', 'G5', 'G4', 'B4b1 E5b1', 'G4 A4 B4b1~16.4 C5 D5 E5b1~38 F5 G5 A5 B5b5', 'E5', 'inici', 'Nevâda uşşak + yerinde uşşak.', 'Gerdâniyeden başlar, dügâhta karar eder.'],
    ['hicaz', 'Hicâz', 'A4', 'D5', 'G4', 'B4b4 F5#4 C5#4', 'E4 F4#4 G4 A4 B4b4 C5#4~25.8 D5 E5 F5#4 G5 A5 B5b5', 'F5 G4#4', 'inici-çıkıcı', 'Hicâz dörtlüsü + nevâda rast beşlisi. İnerken acem (fa) basılır.', 'Nevâ ya da dügâhtan başlar, dügâhta karar eder.'],
    ['humayun', 'Hümâyûn (Hicâz)', 'A4', 'D5', 'G4', 'B4b4 C5#4', 'E4 F4 G4 A4 B4b4 C5#4~25.8 D5 E5 F5 G5 A5', 'F5#4 G4#4', 'inici-çıkıcı', 'Hicâz dörtlüsü + nevâda bûselik beşlisi. Eviç yerine acem kullanır.', 'Nevâ–dügâh arasında başlar, dügâhta karar eder.'],
    ['uzzal', 'Uzzâl (Hicâz)', 'A4', 'E5', 'G4', 'B4b4 F5#4 C5#4', 'E4 G4 A4 B4b4 C5#4~25.8 D5 E5 F5#4 G5 A5 B5', 'F5', 'inici-çıkıcı', 'Hicâz beşlisi + hüseynîde uşşak dörtlüsü.', 'Hüseynî çevresinden başlar, dügâhta karar eder.'],
    ['zirguleli', 'Zirgüleli Hicâz', 'A4', 'E5', 'G4#4', 'B4b4 F5#1 C5#4 G5#4', 'E4 F4 G4#4 A4 B4b4 C5#4~25.8 D5 E5 F5#1 G5#4 A5', 'G4 G5 F5', 'inici-çıkıcı', 'Hicâz beşlisi + hüseynîde hicâz dörtlüsü. Karara zirgüle ile gelir.', 'Dügâh çevresinden başlar, hüseynîde durur, dügâhta karar eder.'],
    ['sehnaz', 'Şehnâz', 'A4', 'A5', 'G4', 'B4b4 F5#1 C5#4 G5#4', 'G4 A4 B4b4 C5#4~25.8 D5 E5 F5#1 G5#4 A5 B5 C6', 'F5 F5#4 G5 G4#4', 'inici', 'Hicâz ailesinin inici makamı; muhayyere şehnâz ile varır.', 'Muhayyer çevresinden başlar, hüseynîde durur, dügâhta hicâz ile karar eder.'],
    ['saba', 'Sabâ', 'A4', 'C5', 'G4', 'B4b1 D5b4', 'F4 G4 A4 B4b1~16.2 C5 D5b4~27.8 E5 F5 G5 A5b4', 'D5 A5 B5b1', 'çıkıcı', 'Sabâ dörtlüsü + çârgâhta zirgüleli hicâz. Hicâz perdesi yazılandan biraz dik duyulur.', 'Dügâh–çârgâh arasında gezinir, dügâhta karar eder.'],
    ['dugah', 'Dügâh', 'A4', 'C5', 'G4#4', 'B4b1 D5b4', 'E4 F4 G4 A4 B4b1 C5 D5b4~27.8 E5 F5 G5', 'G4#4 B4b4 C5#4 D5', 'çıkıcı', 'Sabâ ile başlar, dügâhta zirgüleli hicâz ile biter.', 'Dügâh çevresinde gezinir, zirgüle ile dügâhta kalır.'],
    ['cargah', 'Çârgâh', 'C5', 'E5', 'B4b1', 'B4b1 D5b4', 'G4 A4 B4b1~16.6 C5 D5b4~27.8 E5 F5 G5 A5b4', 'B4 D5 A5', 'inici-çıkıcı', 'İlâhîlerdeki eski çârgâh: sabâ perdeleriyle gezinir, çârgâhta kalır.', 'Çârgâh çevresinden başlar, çârgâhta karar eder.'],
    ['kurdi', 'Kürdî', 'A4', 'D5', 'G4', 'B4b5', 'E4 F4 G4 A4 B4b5 C5 D5 E5 F5 G5 A5', 'B4 E5b5', 'inici-çıkıcı', 'Kürdî dörtlüsü + nevâda bûselik beşlisi.', 'Nevâ–dügâh çevresinden başlar, dügâhta karar eder.'],
    ['acemkurdi', 'Acemkürdî', 'A4', 'F5', 'G4', 'B4b5', 'F4 G4 A4 B4b5 C5 D5 E5 F5 G5 A5 B5b5', 'E5b5', 'inici', 'Acemde çârgâh çeşnisi + yerinde kürdî.', 'Acem çevresinden başlar, dügâhta kürdî ile karar eder.'],
    ['muhayyerkurdi', 'Muhayyerkürdî', 'A4', 'A5', 'G4', 'B4b5', 'G4 A4 B4b5 C5 D5 E5 F5 G5 A5 B5b5 C6', 'E5b5 F5#4', 'inici', 'Muhayyer ile başlar, kürdî ile biter.', 'Muhayyer çevresinden başlar, dügâhta karar eder.'],
    ['buselik', 'Bûselik', 'A4', 'E5', 'G4#4', '', 'E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5', 'G4#4 G5#4 D5#4', 'inici-çıkıcı', 'Bûselik beşlisi + hüseynîde kürdî (ya da hicâz) dörtlüsü.', 'Dügâh–hüseynî arasında başlar, dügâhta karar eder.'],
    ['hisarbuselik', 'Hisârbûselik', 'A4', 'E5', 'G4#4', '', 'E4 G4#4 A4 B4 C5 D5 E5 F5 G5 A5 B5', 'G4 G5#4 D5#4', 'inici-çıkıcı', 'Hüseynîyi nim hisâr ile süsler, bûselik ile biter.', 'Hüseynî çevresinden başlar, dügâhta karar eder.'],
    ['nisaburek', 'Nişâbûrek', 'A4', 'E5', 'G4#4', 'F5#5 C5#4 G5#4', 'E4 G4#4 A4 B4 C5#4~25.4 D5 E5 F5#5 G5#4~56 A5', 'G5 G4', 'inici-çıkıcı', 'Dügâhta rast dizisi.', 'Hüseynî çevresinden başlar, dügâhta karar eder.'],
    ['nihavent', 'Nihâvend', 'G4', 'D5', 'F4#4', 'B4b5 E5b5', 'D4 E4b5 F4 G4 A4 B4b5 C5 D5 E5b5 F5 G5 A5 B5b5', 'F4#4 F5#4 E5', 'inici-çıkıcı', 'Rastta bûselik dizisi.', 'Nevâ çevresinden başlar, rastta karar eder.'],
    ['nikriz', 'Nikrîz', 'G4', 'D5', 'F4#4', 'B4b4 F5#4 C5#4', 'D4 E4 F4#4 G4 A4 B4b4 C5#4 D5 E5 F5 G5 A5', 'F5#4 B4b1 C5', 'inici-çıkıcı', 'Nikrîz beşlisi + nevâda rast ya da bûselik dörtlüsü.', 'Nevâ–rast çevresinden başlar, rastta karar eder.'],
    ['neveser', 'Neveser', 'G4', 'D5', 'F4#4', 'B4b4 E5b4 F5#4 C5#4', 'D4 E4b4 F4#4 G4 A4 B4b4 C5#4 D5 E5b4 F5#4 G5 A5', 'F5 C5', 'inici-çıkıcı', 'Nikrîz beşlisi + nevâda hicâz dörtlüsü.', 'Nevâ çevresinden başlar, rastta karar eder.'],
    ['mahur', 'Mâhur', 'G4', 'G5', 'F4#5', 'F5#5', 'D4 E4 F4#5 G4 A4 B4 C5 D5 E5 F5#5 G5 A5 B5 C6', 'F5 B4b1', 'inici', 'Rastta çârgâh (majör) dizisi, inici.', 'Gerdâniye çevresinden başlar, nevâda durur, rasta iner.'],
    ['zavil', 'Zâvil', 'G4', 'G5', 'F4#5', 'F5#5', 'D4 E4 F4#5 G4 A4 B4 C5 D5 E5 F5#5 G5 A5 B5', 'B4b4 C5#4 F5 B4b1', 'inici', 'Mâhur ile başlar, nikrîz ile biter.', 'Gerdâniye çevresinden başlar, rastta karar eder.'],
    ['rehavi', 'Rehâvî', 'G4', 'D5', 'F4#4', 'B4b1 F5#4', 'D4 E4 F4#4 G4 A4 B4b1 C5 D5 E5 F5#4 G5', 'F5 B4', 'çıkıcı', 'Rast makamının yegâha kadar genişleyen şekli.', 'Rast çevresinden başlar, pestte yegâha iner, rastta karar eder.'],
    ['suzinak', 'Sûzinâk', 'G4', 'D5', 'F4#4', 'B4b1 E5b4 F5#4', 'D4 F4#4 G4 A4 B4b1 C5 D5 E5b4 F5#4 G5 A5', 'A4b4 E5', 'inici-çıkıcı', 'Rast beşlisi + nevâda hicâz dörtlüsü.', 'Nevâ çevresinden başlar, rastta karar eder.'],
    ['zirgulelisuzinak', 'Zirgüleli Sûzinâk', 'G4', 'D5', 'F4#4', 'B4b1 E5b4 A4b4 F5#4', 'D4 F4#4 G4 A4b4 B4b1 C5 D5 E5b4 F5#4 G5 A5b4', 'A4 A5 F5', 'inici-çıkıcı', 'Rastta zirgüleli hicâz dizisi.', 'Nevâ çevresinden başlar, rastta karar eder.'],
    ['hicazkar', 'Hicazkâr', 'G4', 'G5', 'F4#4', 'B4b1 E5b4 A4b4 F5#4', 'F4#4 G4 A4b4 B4b1 C5 D5 E5b4 F5#4 G5 A5b4 B5b1', 'A5 F5 B5b5 A4', 'inici', 'Rastta zirgüleli hicâz dizisinin inici şekli.', 'Gerdâniye çevresinden başlar, nevâda durur, rasta iner.'],
    ['kurdilihicazkar', 'Kürdîlihicazkâr', 'G4', 'G5', 'F4', 'B4b5 E5b5 A4b5', 'F4 G4 A4b5 B4b5 C5 D5 E5b5 F5 G5 A5b5 B5b5 C6', 'A5 E5 D5b5 F5#4', 'inici', 'Rastta kürdî dizisi, inici.', 'Gerdâniye çevresinden başlar, rasta iner.'],
    ['segah', 'Segâh', 'B4b1', 'D5', 'A4#4', 'B4b1 E5b1 F5#4', 'F4#4 G4 A4 B4b1 C5 D5 E5b1 F5#4 G5 A5 B5b1', 'A4#4 F5 E5 A5#4', 'inici-çıkıcı', 'Segâh beşlisi + eviçte hicâz dörtlüsü. Karara çoğu kez la diyez (kürdî) ile gelinir.', 'Segâh çevresinden başlar, nevâda durur, segâhta karar eder.'],
    ['maye', 'Segâh Mâye', 'B4b1', 'D5', 'A4#4', 'B4b1 E5b1 F5#4', 'F4#4 G4 A4 B4b1 C5 D5 E5b1 F5 G5 A5', 'A4#4 F5#4 E5', 'inici-çıkıcı', 'Uşşak çeşnileriyle gezinir, segâhta kalır.', 'Nevâ çevresinden başlar, segâhta karar eder.'],
    ['huzzam', 'Hüzzâm', 'B4b1', 'D5', 'A4#4', 'B4b1 E5b4 F5#4', 'F4#4 G4 A4 B4b1 C5 D5 E5b4~36.8 F5#4~47.2 G5 A5 B5b1 C6', 'A4#4 E5b1 F5', 'inici-çıkıcı', 'Hüzzâm beşlisi + eviçte hicâz dörtlüsü. Hisâr, yazılandan yaklaşık bir koma dik basılır.', 'Nevâ çevresinden başlar, segâhta karar eder.'],
    ['mustear', 'Müsteâr', 'B4b1', 'D5', 'A4#4', 'B4b1 E5b1 F5#4', 'G4 A4#4 B4b1 C5#4 D5 E5b1 F5#4 G5 A5', 'C5 F5 A4', 'inici-çıkıcı', 'Segâhta müsteâr beşlisi: çârgâh yerine nim hicâz.', 'Nevâ çevresinden başlar, segâhta karar eder.'],
    ['irak', 'Irak', 'F4#4', 'A4', 'E4#4', 'B4b1 F5#4', 'D4 F4#4~-5.6 G4 A4 B4b1~16.4 C5 D5 E5 F5#4 G5 A5', 'E4#4 F5 C5#4', 'inici-çıkıcı', 'Dügâhta uşşak + ırakta segâh çeşnisi.', 'Dügâh çevresinden başlar, ırakta karar eder.'],
    ['evic', 'Eviç', 'F4#4', 'F5#4', 'E4#4', 'B4b1 F5#4 C5#4', 'F4#4 G4 A4 B4b1 C5#4 D5 E5 F5#4 G5 A5 B5b1', 'C5 E5#4 E4#4 F5', 'inici', 'Eviçte segâh çeşnisi ile başlar, ırakta segâh ile biter.', 'Eviç çevresinden başlar, nevâda durur, ırakta karar eder.'],
    ['ferahnak', 'Ferahnâk', 'F4#4', 'F5#4', 'E4#4', 'F5#4 C5#4', 'F4#4 G4 A4 B4 C5#4 D5 E5 F5#4 G5 A5 B5', 'C5 B4b1 E4#4', 'inici', 'Irakta ferahnâk beşlisi.', 'Eviç çevresinden başlar, ırakta karar eder.'],
    ['bestenigar', 'Bestenigâr', 'F4#4', 'C5', 'E4#4', 'B4b1 D5b4', 'F4#4~-5.2 G4 A4 B4b1~16.4 C5 D5b4~27.8 E5 F5 G5 A5b4', 'E4#4 D5 F5#4 A5', 'çıkıcı', 'Sabâ + ırakta segâh çeşnisi.', 'Sabâ gibi gezinir, ırakta karar eder.'],
    ['evcara', 'Evcârâ', 'F4#4', 'F5#4', 'E4#4', 'B4b1 F5#4 C5#4 A4#4 E5#4', 'F4#4 G4 A4#4 B4b1 C5#4 D5 E5#4 F5#4 G5 A5#4 B5b1', 'E4#4 E5 A5', 'inici', 'Irakta zirgüleli hicâz dizisi.', 'Eviç çevresinden başlar, ırakta karar eder.'],
    ['acemasiran', 'Acemaşîran', 'F4', 'F5', 'E4', 'B4b5', 'E4 F4 G4 A4 B4b5 C5 D5 E5 F5 G5 A5 B5b5 C6', 'B4 E5b5', 'inici', 'Acemaşîranda çârgâh (majör) dizisi, inici.', 'Acem çevresinden başlar, çârgâhta durur, acemaşîrana iner.'],
    ['sevkefza', 'Şevkefzâ', 'F4', 'F5', 'E4', 'B4b5 D5b4', 'E4 F4 G4 A4 B4b5 C5 D5b4 E5 F5 G5 A5b4 B5b1', 'D5 A5 A4b4', 'inici', 'Çârgâhta hicâz + acemaşîranda çârgâh çeşnisi.', 'Acem–gerdâniye çevresinden başlar, acemaşîranda karar eder.'],
    ['huseyniasiran', 'Hüseynîaşîran', 'E4', 'E5', 'D4', 'B4b1 F5#4', 'D4 E4 F4#4~-5.8 G4 A4 B4b1~16.4 C5 D5 E5 F5#4 G5 A5', 'F5', 'inici-çıkıcı', 'Hüseynî + hüseynîaşîranda uşşak dörtlüsü.', 'Hüseynî çevresinden başlar, hüseynîaşîranda karar eder.'],
    ['suzidil', 'Sûzidil', 'E4', 'E5', 'D4#4', 'F5#1 G5#4 D5#4', 'D4#4 E4 F4#1 G4#4 A4 B4 C5 D5#4 E5 F5#1 G5#4 A5 B5', 'D5 G5 G4 F5', 'inici', 'Hüseynîaşîranda zirgüleli hicâz dizisi.', 'Hüseynî çevresinden başlar, hüseynîaşîrana iner.'],
    ['yegah', 'Yegâh', 'D4', 'D5', 'C4#4', 'B4b1 F5#4', 'D4 E4 F4#4~-5.6 G4 A4 B4b1~16.4 C5 D5 E5 F5#4 G5 A5', 'C5#4 B4 F5', 'inici', 'Nevâ + yegâhta rast çeşnisi.', 'Nevâ çevresinden başlar, yegâhta karar eder.'],
    ['sultaniyegah', 'Sultânîyegâh', 'D4', 'D5', 'C4#4', 'B4b5 C5#4', 'C4#4 D4 E4 F4 G4 A4 B4b5 C5#4 D5 E5 F5 G5 A5 B5b5', 'C5', 'inici', 'Yegâhta bûselik dizisi (hicâzlı), inici.', 'Nevâ çevresinden başlar, dügâhta durur, yegâha iner.'],
    ['ferahfeza', 'Ferahfezâ', 'D4', 'F5', 'C4#4', 'B4b5', 'C4#4 D4 E4 F4 G4 A4 B4b5 C5 D5 E5 F5 G5 A5 B5b5', 'C5#4 B4b1', 'inici', 'Acemaşîran ile başlar, sultânîyegâh ile biter.', 'Acem çevresinden başlar, yegâhta karar eder.'],
    ['sedaraban', 'Şedarabân', 'D4', 'D5', 'C4#4', 'B4b4 E5b4 F5#4 C5#4', 'D4 E4b4 F4#4 G4 A4 B4b4 C5#4 D5 E5b4 F5#4 G5 A5', 'C5 B4b5 C4#4', 'inici', 'Yegâhta zirgüleli hicâz dizisi, inici.', 'Nevâ çevresinden başlar, yegâha iner.']
  ];
  const liste = M.map(m => {
    const p = s => s.split(' ').filter(Boolean).map(perde);
    return { id: m[0], ad: m[1], karar: perde(m[2]), guclu: perde(m[3]), yeden: perde(m[4]), don: p(m[5]), dizi: p(m[6]), ek: p(m[7]), seyir: m[8], tarif: m[9], yol: m[10] };
  });
  const by = Object.fromEntries(liste.map(m => [m.id, m]));

  /** Makamın bütün oktavlardaki perdeleri: { koma (icra), yazi (perde), bedel }. */
  function merdiven(mk, alt, ust) {
    const out = [], var_ = [], ekle = (p, bedel, aralik) => {
      for (let o = -3; o <= 3; o++) {
        const k = p.icra + 53 * o, n = p.koma + 53 * o; if (k < alt || k > ust) continue;
        if (var_.some(x => Math.abs(x - k) < aralik)) continue;
        var_.push(k); out.push({ koma: k, nota: n, h: p.h, oktav: p.oktav + o, ariza: p.ariza, bedel });
      }
    };
    // önce kendi bölgesinde yazılan perdeler, sonra oktav katları, sonra geçici perdeler
    for (const p of mk.dizi) if (p.icra >= alt && p.icra <= ust && !var_.some(x => Math.abs(x - p.icra) < 1.5)) { var_.push(p.icra); out.push({ koma: p.icra, nota: p.koma, h: p.h, oktav: p.oktav, ariza: p.ariza, bedel: 0 }); }
    for (const p of mk.dizi) ekle(p, 0, 3);
    ekle(mk.yeden, .3, 2.2); for (const p of mk.ek) ekle(p, .3, 2.2);
    for (const p of GENEL) ekle(p, 1, 2.6);
    return out.sort((a, b) => a.koma - b.koma);
  }
  const perdeAdi = k => { if (k < -31.5) return 'kaba ' + perdeAdi(k + 53); if (ADLAR[k] !== undefined) return ADLAR[k]; let e = 99, a = ''; for (const n of YIRMIDORT) if (Math.abs(n - k) < e) { e = Math.abs(n - k); a = ADLAR[n]; } return e <= 1.6 ? a : ''; };

  /* Ahenk = yazılan nota ile duyulan ses arasındaki bağ. rastFrek: rast (sol) perdesinin duyulan sesi, 4. oktav. */
  const AHENK = [
    ['Bolâhenk', 293.665, 're'], ['Bolâhenk–Dâvud mâbeyni', 311.127, 'mi bemol'], ['Dâvud', 329.628, 'mi'], ['Şâh', 349.228, 'fa'], ['Şâh–Mansûr mâbeyni', 369.994, 'fa diyez'], ['Mansûr', 391.995, 'sol'],
    ['Mansûr–Kız mâbeyni', 415.305, 'la bemol'], ['Kız neyi', 440, 'la'], ['Yıldız', 466.164, 'si bemol'], ['Müstahsen', 493.883, 'si'], ['Süpürde', 523.251, 'do'], ['Bolâhenk–Süpürde mâbeyni', 554.365, 'do diyez']
  ].map(a => ({ ad: a[0], rast: a[1], ses: a[2] }));
  function ahenkBul(rastHz) {
    let e = null; for (const a of AHENK) { const s = 1200 * Math.log2(rastHz / a.rast), d = ((s % 1200) + 1800) % 1200 - 600; if (!e || Math.abs(d) < Math.abs(e.sapma)) e = { ahenk: a, sapma: d, oktav: Math.round((s - d) / 1200) }; } return e;
  }

  // ---------- Makam ve karar tahmini ----------
  const B = 159, BC = 1200 / B, S53 = 1200 / 53, LO = -31, HI = 85;
  const cek = sig => { const k = new Float64Array(B); let s = 0; for (let i = 0; i < B; i++) { const x = Math.min(i, B - i) * BC; k[i] = Math.exp(-.5 * (x / sig) ** 2); s += k[i]; } for (let i = 0; i < B; i++) k[i] /= s; return k; };
  const K12 = cek(12), K15 = cek(15), K3 = [-2, -1, 0, 1, 2].map(i => Math.exp(-.5 * (i * S53 / 20) ** 2)); { const s = K3.reduce((a, b) => a + b); for (let i = 0; i < 5; i++) K3[i] /= s; }
  const mod = (a, b) => ((a % b) + b) % b;
  function pcd(v, a, b, ref, K) {
    const h = new Float64Array(B), y = new Float64Array(B); if (b <= a) return y.fill(1 / B);
    for (let i = a; i < b; i++) h[Math.floor(mod(v[i] - ref, 1200) / BC + .5) % B]++;
    for (let i = 0; i < B; i++) { if (!h[i]) continue; for (let j = 0; j < B; j++) y[(i + j) % B] += h[i] * K[j]; }
    for (let i = 0; i < B; i++) y[i] /= (b - a); return y;
  }
  const f53 = p => { const o = new Float64Array(53); for (let k = 0; k < 53; k++) o[k] = p[mod(3 * k - 1, B)] + p[3 * k] + p[3 * k + 1]; return o; };
  function pd3(v, a, b, r, w, out) {
    const n = HI - LO, h = new Float64Array(n); let s = 0;
    for (let i = a; i < b; i++) { const q = Math.floor((v[i] - r) / S53 + .5) - LO; if (q >= 0 && q < n) { h[q]++; s++; } }
    for (let i = 0; i < n; i++) { let x = 0; for (let j = -2; j <= 2; j++) if (i + j >= 0 && i + j < n) x += h[i + j] * K3[2 - j]; out.push(w * Math.sqrt(x / Math.max(1, s))); }
  }
  const ortanca = v => { const s = Array.from(v).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
  function kararOktavi(v, t) {   // kararın, ezginin gezindiği oktavdaki yeri
    const n = v.length, e = ortanca(v.subarray(Math.floor(n * .93), n)); let r = t + 1200 * Math.round((e - t) / 1200);
    for (let q = 0; q < 3; q++) { let a = 0, b = 0; for (const x of v) { if (x < r - 500) a++; else if (x > r + 1500) b++; } if (a / n > .35) r -= 1200; else if (b / n > .35) r += 1200; else break; }
    return r;
  }
  function oznitelik(v, t) {
    const n = v.length, r = kararOktavi(v, t), out = [];
    for (const x of f53(pcd(v, 0, n, t, K15))) out.push(Math.sqrt(x));
    pd3(v, 0, Math.min(n, Math.floor(n * .12) + 1), r, .5, out); pd3(v, Math.floor(n * .12), Math.min(n, Math.floor(n * .4) + 1), r, .5, out); pd3(v, Math.floor(n * .85), n, r, .5, out);
    for (const x of f53(pcd(v, Math.floor(n * .96), n, t, K15))) out.push(.7 * Math.sqrt(x));
    return out;
  }
  let model = null, sablon = null;
  function modelYukle(j) {
    const b = typeof atob === 'function' ? atob(j.model.w) : Buffer.from(j.model.w, 'base64').toString('binary'), n = b.length / 2, q = new Int16Array(n);
    for (let i = 0; i < n; i++) { let x = b.charCodeAt(2 * i) | (b.charCodeAt(2 * i + 1) << 8); if (x > 32767) x -= 65536; q[i] = x; }
    model = { sinif: j.model.sinif, boy: j.model.boy, olcek: j.model.olcek, q };
    sablon = {}; for (const k in j.sab) { const v = Float64Array.from(j.sab[k]); let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s); sablon[k] = v.map(x => x / s); }
  }
  const DIGER = { humayun: 'hicaz_humayun', uzzal: 'hicaz_uzzal', zirguleli: 'hicaz_zirgule', beyatiaraban: 'beyati_araban', zirgulelisuzinak: 'suzinak_zirgule', maye: 'segah_maye' };
  const benzer = (oz, id) => { const s = sablon[DIGER[id] || id]; if (!s) return 0; let t = 0; for (let i = 0; i < 53; i++) t += oz[i] * s[i]; return t; };

  /** f0: Hz dizisi (0 = sessiz). kararHz verilirse yalnız o karar denenir. → { adaylar:[{id, puan, kararHz}], } */
  function tahmin(f0, kararHz) {
    const v = new Float32Array(f0.length); let n = 0; for (const f of f0) if (f > 0) v[n++] = 1200 * Math.log2(f / 440); if (n < 100) return { adaylar: [], kararlar: [], kararIcin: () => null };
    const c = v.subarray(0, n), aday = [];
    if (kararHz) aday.push(mod(1200 * Math.log2(kararHz / 440), 1200));
    else {
      const p = pcd(c, 0, n, 0, K12), ix = []; for (let i = 0; i < B; i++) if (p[i] > p[mod(i - 1, B)] && p[i] >= p[(i + 1) % B]) ix.push(i); ix.sort((a, b) => p[b] - p[a]);
      for (const i of ix.slice(0, 14)) { const a = p[mod(i - 1, B)], b = p[i], g = p[(i + 1) % B]; aday.push(mod((i + .5 * (a - g) / (a - 2 * b + g + 1e-12)) * BC, 1200)); }
    }
    const nc = model.sinif.length, D = model.boy, son = [], kararlar = [], tum = [];
    for (const t of aday) {
      const x = oznitelik(c, t), z = []; let mx = -Infinity;
      for (let k = 0; k <= nc; k++) { let s = model.q[k * D + D - 1]; for (let i = 0; i < D - 1; i++) s += model.q[k * D + i] * x[i]; s *= model.olcek[k]; if (kararHz && k === nc) s = -1e9; z.push(s); if (s > mx) mx = s; }
      let top = 0; for (let k = 0; k <= nc; k++) { z[k] = Math.exp(z[k] - mx); top += z[k]; }
      const hz = 440 * Math.pow(2, kararOktavi(c, t) / 1200); let enIyi = 0; const pt = 1 - z[nc] / top; kararlar.push({ hz, puan: pt }); tum.push({ hz, pt, x, z: z.slice(0, nc).map(v => v / top) });
      for (let k = 0; k < nc; k++) { son.push({ id: model.sinif[k], puan: z[k] / top, kararHz: hz, benzer: benzer(x, model.sinif[k]) }); enIyi = Math.max(enIyi, z[k] / top); }
      // modelde olmayan makamlar: nota dağılımı belirgin biçimde daha uygunsa öneriye girer
      const eb = Math.max(...son.slice(-nc).map(s => s.benzer));
      for (const m of liste) if (!model.sinif.includes(m.id)) { const b = benzer(x, m.id); if (b > eb - .01) son.push({ id: m.id, puan: enIyi * Math.min(.95, .45 + (b - eb) * 12), kararHz: hz, benzer: b, ek: true }); }
    }
    son.sort((a, b) => b.puan - a.puan);
    const gor = new Set(), out = []; for (const s of son) { const k = s.id + Math.round(1200 * Math.log2(s.kararHz) / 60); if (gor.has(k)) continue; gor.add(k); out.push(s); if (out.length >= 8) break; }
    kararlar.sort((a, b) => b.puan - a.puan);
    const kararIcin = id => { const k = model.sinif.indexOf(id); let e = null; for (const a of tum) { const p = k >= 0 ? a.z[k] + .02 * a.pt * benzer(a.x, id) : (.05 + a.pt) * Math.exp((benzer(a.x, id) - 1) * 14); if (!e || p > e.puan) e = { puan: p, kararHz: a.hz }; } return e; };
    return { adaylar: out, kararlar: kararlar.slice(0, 7), kararIcin };
  }

  const Makam = { perde, yaz, perdeAdi, liste, by, merdiven, AHENK, ahenkBul, tahmin, modelYukle, kararOktavi, oznitelik, HECE, ARIZA, HARF, ADIM, TAB, YIRMIDORT };
  if (typeof module !== 'undefined' && module.exports) module.exports = Makam; kok.Makam = Makam;
})(typeof globalThis !== 'undefined' ? globalThis : self);
