# GoalFootball ⚽
Türkiye milli takımının kaptanıyla oynanan özgün fantastik 3D arcade futbol oyunu. Three.js r160, mobil tarayıcı ve Capacitor'a uygun yerel web varlıkları. Sunucu hesabı veya reklam SDK'sı gerektirmez.

## Oynama
Web giriş noktası `www/index.html`. Yerel:
```bash
npm install
npm start
```
Klavye: WASD/oklar hareket, J pas/müdahale, K şut/mücadele, L zıpla, I depar, U özel, Y süper, Q takım komutları, F ileri hareketler, E isteğe bağlı kontrol değişimi, Shift koşu, **O tam ekran**. Dokunmatik analog joystick ve yeniden düzenlenebilir butonlar. A+B, A+C, B+C, C+D, D+B, Özel+A/B/C/D kombinasyonları. Gamepad normal tek-kaptan kontrolünü destekler.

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
