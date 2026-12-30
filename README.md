# GoalFootball ⚽
Türkiye milli takımının kaptanıyla oynanan özgün fantastik 3D arcade futbol oyunu. Three.js r160, mobil tarayıcı ve Capacitor'a uygun yerel web varlıkları. Sunucu hesabı veya reklam SDK'sı gerektirmez.

## Oynama
Web giriş noktası `www/index.html`. Yerel:
```bash
npm install
npm start
```
Yön için analog çubuğu, okları veya WASD tuşlarını kullan. Aynı yöne iki kez basınca veya çubuğu sona itince oyuncu koşar. Shift de koşmayı sağlar.

- A (J) pas verir, B (K) şut çeker. Top rakipteyken aynı tuşlar kayma ve omuz müdahalesi yapar.
- A+B için iki tuşa birlikte bas, ortalarına dokun veya boşluk tuşuna bas. Topsuz zıplarsın. Top ayağındayken durarak topu kaldırır, koşarak topla sıçrarsın.
- Düşen topu A ile sektir. Tepe noktasında A+B ile sıçra, B parlayınca özel şut çek. Ters yön ve B röveşata, havada A pas verir.
- Duraklatma menüsünden takım komutlarına ve hareketlere erişebilirsin. O tam ekranı açıp kapatır.

## İçerik
- 32 milli takım ve 15 zafer sayısıyla açılan fantastik takım; toplam 564 kurmaca futbolcu kaydı, 94 kaleci. Ortak 17 kemikli iskelet; 5 vücut yapısı, farklı yüz morfolojisi, saç, forma, ekipman ve özel takım aksesuarları. Karakter ve top gerçek üç boyutlu mesh; yalnız UI ikonları raster görseller.
- 6v6 maç fiziği, top kontrolü, bağımsız takım AI, farklı taktik/kişilikler, iki devre, isteğe bağlı ofsayt, taç/korner/serbest vuruş/penaltı, uzatma/seri penaltı, oyuncu değişimi, sakatlık/yorgunluk, hakem seviyesi. Varsayılan sabit kaptan.
- 197 özel şut tanımı (57 temel, 12 kişisel Türkiye tekniği, 128 milli varyant) ve 7 öğrenilen birleşik teknik; 37 bağlama duyarlı ileri teknik hareket, 9 takım tekniği, 15 özel kaleci gücü.
- 16 üç boyutlu saha, 15 hava koşulu; altın gol, çoklu top, hedef vurma, parkur, kaleci kariyeri, özel güç, turnuva ve diğer toplam 25 mod.
- Kariyer, takım kadrosu, özel diziliş, 3 turluk eleme turnuvaları, 34 takılabilir eşya, 11 tüketilebilir, 10 temel antrenman kategorisi, sandık seçimi, moral/ilişki, forma numarası, görevler, kayıt ve devam. Bireysel XP, milli teknik öğrenme, gizli rakipler.
- 4 grafik kalitesi, açıkça uygulanan kademeli ayarlar, tuş düzenleyici, sürükleme/boyut/saydamlık, minimap, atlanabilen gol tekrarı, özgün prosedürel ses/tribün ve varsa cihazın yerel Türkçe sesi.

## Testler
```bash
npm test
npx playwright install chromium
npm run test:browser
npm run test:mobile
node tests/flow.cjs
```
Otomatik simülasyon ve WebGL tarayıcı kontrolleri gerçek mobil cihaz veya mağaza sertifikasyonu değildir. İlk sürüm Türkçe; çeviri yapılmadı.

Reklam/mağaza SDK'sı kapalı ve boş: kullanıcının reklam planını daha sonra belirleme isteği. Native kaynak hazırlığı yalnız istenirse `node scripts/hazirla.js android` veya `ios`; AAB/APK/IPA imzalanmadı, mağazaya gönderilmedi. Çevrim içi multiplayer yapılmadı; tek kaptan ana tasarım. Çoğul yerel kontrol ve çevrim içi senkronizasyon ayrı geliştirme gerektirir.

Varlık lisansları [docs/ASSETS.md](docs/ASSETS.md), doğrulama kapsamı [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
