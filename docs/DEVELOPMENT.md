# GoalFootball — üretim takip belgesi
Kapsam: 30 Aralık 2026 tarihli 1185 satırlık futbol oyunu brief'i ve takip eden kullanıcı yönlendirmesi. Oyun adı GoalFootball. Öncelik görsel kalite ve gerçek oynanış.

## Tamamlanan ve doğrulanan sistemler
- Fizik/motor: sabit 60 Hz hareket ve top fiziği, 6v6, iki devre, skor/kale/taç/korner/serbest vuruş, kaleci, uzatma ve seri penaltı; kontrollü/ofsaytlı hakem seçeneği. Kaptan pas verince değişmez.
- Modelleme: 17 kemikli iskelet, 5 vücut yapısı, özgün kıyafet ve krampon, CC0 anatomik yüz/el tabanları üzerinde farklı morfoloji, saç, bıyık, eldiven, bant, koruyucu parçalar; fotoğraf sprite değil gerçek skinned mesh. Sürekli forma ve şort yüzeyi implicit mesh ile dikildi; AO, mesh LOD, instancing, malzeme shader ve sınırlı model önbelleği. 12 Türk oyuncu ve 15 fantastik takım örnekleri çoklu görsel kontrol turunda render edildi. Omuz, şort, el, kafa ve boyun kusurları yeniden işlendi.
- İçerik: 32 milli takım × 12 oyuncu; 15 gizli takım × 12 oyuncu. 197 özel vuruş (57 temel, 12 Türkiye, 128 milli), 7 birleşik teknik, 37 bağlamsal teknik hareket, 9 takım hareketi; 15 kaleci gücü, 12 kaleci stili; 16 saha ve 15 hava.
- Gelişim: 34 ekipman; 11 tüketilebilir; 10 temel antrenman kategorisi; altın, sandık seçimi, kişilik, ilişki/moral, soyunma odası, bireysel XP, forma numarası, değişen milli teknikler. Tam 15 kariyer aşaması, ödül alma, 3 turluk eleme turnuvası, 25 maç/antrenman modu. Çoklu top, hedef ve çalım parkurunun fiziksel nesneleri mevcut.
- Arayüz: özgün üretilmiş 16 UI ikonu, amblem, 192/512 px uygulama ikonları; mobil joystick, tuş konum/ölçek/saydamlık ayarı, klavye ve gamepad, O tam ekran; kayıt ve mağazası olmayan offline web ekonomisi.
- Ses: özgün Web Audio efekt, tribün, galibiyet/mağlubiyet melodileri; mevcutsa yerel Türkçe ses; gol tekrarının atlanması ve kamera açısı.
- Dört kalite kademesi; açık onay, kademeli gölge/sahne ayrıntısı/piksel oranı geçişi. Gerçek WebGL, CPU/GPU yükü için kompakt sahne modeli. Düşük kalite tarayıcı renderında 6v6 sahne ölçülen yaklaşık 373 bin üçgen (önceki kalite turu); cihaz FPS ölçümü yerine geçmez.

## Test kanıtı
`npm test`: 32 tamamlanan milli maç ve kurallar, 197 sonlu fizik profili, 25 mod kurulumu, 15 tamamlanan fantastik rakip maçı, 37 teknik, 9 takım hareketi, 15 kaleci gücü, üç turluk kupa, kayıt/ödül idempotansı, 36 skinned karakter ve 16 stadyum geometri/LOD testi.
`tests/flow.cjs`: gerçek Chromium/WebGL 844×390, oyuncu seçme, kaptanı değiştirip ekipman satın alma/kuşanma, bağımsız 12 model, gerçek klavye olayından hareket ve kaptan kimliği, kaydet/ana menü/reload, simüle edilen tam maç, sonuç ve tek altın ödülü. Yazılım GPU ile sabit hızda simülasyon ilerletilen tarayıcı QA; gerçek insan oyun testi olarak sunulmaz.
`tests/mobile.cjs`: 844×390, 390×844, 1280×720 viewport, taşma ve gerçek sürükleme/büyütme/kayıt denetimleri. Pinned GitHub linki ayrı yükleme doğrulamasından geçecek.

## Bilerek ertelenenler / sınırlar
Reklam eşleme, gerçek reklam SDK'sı ve fiyatlandırma gerçek para bu sürümde kapalı; kullanıcı son yönlendirmesinde reklam işini daha sonra belirteceğini söyledi. AAB/APK/IPA, mağaza yayını başlatılmadı. Gerçek donanım FPS, oyun kolu fiziksel cihazı ve uzun kullanıcı deneyimi testi yapılmadı. Dış ağ multiplayer ve aynı cihazda eşzamanlı birden fazla futbolcu kontrolü bu tek kaptan tasarımında aktif değil; ayrı geliştirme gerektirir. İlk Türkçe sürüm ve dil altyapısı var, tam 16 dil çevirisi yok. Turnuva rakip sırası ve fizik profilleri özgün; ticari spor liglerinin gerçek lisanslı verisi yok. Görsel hedefe çoklu revizyon uygulanmıştır; üretilen konsept fotoğrafın birebir 3D taraması veya film stüdyosu seviyesinde garantili kalite iddiası yoktur.
