# Günlük Tahmin Oyunu — Proje Özeti (Claude Code için başlangıç bağlamı)

Tarih: Eylül 2026. Bu doküman, araştırma ve karar aşamasının çıktısıdır. Kod aşamasında referans olarak kullanılacak. Bir karar burada yazıyorsa nedeni araştırılmıştır; tekrar tartışmaya açmak yerine uygula. Yeni bilgi çıkarsa dokümanı güncelle.

---

## 1. Amaç ve çerçeve

**Kim:** Solo geliştirici. Tam zamanlı iş var; proje akşam/hafta sonu. Backend (Python/FastAPI/Postgres/Docker/Redis) ve AI/veri tarafı güçlü. Oyun geliştirme, mobil yayın, retention/monetizasyon deneyimi yok — bunlar öğrenilecek.

**Neden:** Tecrübe kazanmak + tekrar kullanılabilir bir "günlük oyun altyapısı" kurmak + belki tutar. Bu ilk ürün; arkasından benzer oyunlar/uygulamalar gelecek. Para beklentisi düşük tutuluyor; başarı ölçütü retention.

**Ne DEĞİL:**
- Unity/Phaser oyunu değil. Oyun motoru yok, bu bir UI uygulaması.
- Multiplayer değil. Senkron hiçbir şey yok.
- Reklam bütçesiyle büyütülecek bir şey değil. Bütçe: Apple 99$ + Google 25$, başka harcama yok.
- Çocuklara yönelik değil. Genel kitle, İngilizce, global.
- İlk sürümde mobil uygulama değil. Web-first PWA; mobil ancak web tutarsa.

---

## 2. Ürün tanımı

Wordle formatı, kelime dışı tema:
- Her gün herkese aynı tek soru (UTC gün).
- Fotoğraf + soru + **5 deneme**, her denemede nicel feedback (yüksek/düşük, yakınlık).
- Cevap açıklanır, kısa bilgi kartı, puan.
- **Metin-native paylaşım kartı** (emoji, spoiler'sız, çözüm yolculuğunu gösterir) + gerçek URL.
- Streak (7 gün), basit istatistik, arşiv (dünkü sorular).
- Push (mobilde): günde 1, pre-prompt ile.
- Tutorial yok, login yok, hesap yok. Açılışta doğrudan bugünün sorusu.

**İlk tema: "sayıyı tahmin et" (fiziksel dünya).** Örnek: bir köprü fotoğrafı → "kaç metre?"; bir hayvan → "kaç kg?"; bir şehir → "nüfusu?". Cevap sayısal, feedback "çok yüksek / yüksek / yakın / düşük / çok düşük" + sapma yüzdesi.

**Yedek tema (ikinci oyun adayı): uydudan şehir.** Sentinel/NASA görüntüsü, haritaya pin, mesafe + yön feedback'i.

**Elenen temalar:** coğrafya/ülke (doymuş: Worldle, Globle, Travle, Teuteuf portföyü), fotoğraf→yıl (TimeGuessr, Chronophoto, WhenTaken doluyor), tüketici fiyatı (Numbeo lisans sorunu), film/müzik (IP/lisans), tür tanıma (Metazooa var + çocuk oyunu görünümü riski; yedekte).

---

## 3. Araştırma özeti (9 deep-search raporu)

### Tür seçimi
- Idle tycoon: D30 ~%3, pazar "aşırı ısınmış", içerik tükenmesi. Elendi.
- Merge: yüksek ARPDAU ama meta-katman/LiveOps gerektiriyor; solo için ikinci oyun adayı, ilk değil.
- Günlük tahmin: en düşük CPI, en dayanıklı D30, içerik üretimi yok (veri seti var). Seçildi.
- Genel D1 medyanı %22-27. Hedef: D1 ≥ %25, D7 ≥ %10 (kelime/tahmin oyunları ortalaması ~%12).

### Rakip haritası (Similarweb, 3 aylık ort., Ağustos 2026)
- Worldle ~3.4M/ay web, Globle ~2.2M, Framed ~1.2M, Travle ~1.0M, Bandle ~0.9M, TimeGuessr ~430K, Metazooa ~400K, Chronophoto ~55K.
- Trafik ABD/UK/AU/CA ağırlıklı → İngilizce global doğru pazar.
- **Boşluklar:** fiziksel dünya sayı tahmini (neredeyse rakipsiz, talep kanıtsız), bilim/nesne tanıma (Metazooa kanıtı), uydu (Satle küçük), timeline akıl yürütme.
- **Web-first kanıtları:** Actorle — 3 günde yazılmış, 4 yıl sonra 10K DAU, ~3K$/ay reklam, uygulama yok. Worldle — uygulama çıktıktan yıllar sonra web hâlâ ana yüzey. Bandle — solo, web→mobil, Android 500K+, web checkout ödeyen kitleyi %30 artırdı.
- **Travle'ın klon iOS uygulaması:** push/streak/leaderboard/paylaşım kartı ekleyip 20 rating'de kaldı. Ders: native özellikler retention aracıdır, acquisition aracı değil.
- Hiçbir liderin kamuya açık D1/D7/D30 verisi yok.

### Büyüme kanalları
- Devlog/"oyunumu yapıyorum" içeriği öldü (300-800 izlenme, <%1 dönüşüm). Yapma.
- <500$ reklam = zarar (GeoMaze: 150$ → 5$ gelir). Yapma.
- Türkiye'den atılan TikTok/Reels içeriği bölge kilidiyle Türk kullanıcıya gider. Organik video kanalı yok.
- Çalışan: ASO (iOS organik indirmelerin ~%70'i arama) + oyunun ürettiği paylaşılabilir sonuç + featuring (piyango).
- ASO için tema "aranan bir şey" olmalı; Kalindis örneği (4.9 puan, ~50 indirme) niş arama hacmi yoksa kalitenin işe yaramadığını gösteriyor.
- Wordle'da oyuncuların ~%5'i Twitter'da public paylaşım yapmış (proxy, benchmark değil).

### Retention tasarım kuralları (ölçülmüş etkiler)
- Onboarding ≤3 ekran, ilk 60-90 sn'de eylem: D1 +%15-30. Bizde: 0 ekran.
- İlk oturumda interstitial yok (60-90 sn kuralı): D1 +%5-8. Bizde: ilk reklam 2. günün cevabından sonra.
- Bağlamsal push ("bugünün sorusu hazır") açılma %4.7→%16.3; haftada 6+ bildirim silme riskini 3.4x artırır. Bizde: günde 1.
- Push sistem iznini açılışta isteme; pre-prompt kullan (reddedilirse sistem hakkı yanmaz).
- D1→D7 düşüşü içerik tükenmesinden olur; günlük limit bunu çözer, streak "neden dönüyorum"u cevaplar.
- Arkadaş grubu testi seçilim yanlılığı taşır, 100 kişide ±%10 hata. **Arkadaş verisi sadece kill sinyalidir, go sinyali değil.** Gerçek okuma için birkaç yüz organik kullanıcı.

### Paylaşım kartı
- Ölçülmüş A/B verisi yok. En güçlü kanıt Wordle postmortemi: spoiler'sız ama "yolculuğu" gösteren emoji grid.
- Bu yüzden 5 denemeli yapı şart; tek tahminde kart sadece "84/100" der, yolculuk yok.
- Metin-native (Unicode), bitmap değil. Kopyala-yapıştır, dosya yükleme yok.
- Gerçek URL share payload'ında ayrı alan (Web Share API `url`); görsele basılmış link tıklanmaz.
- Gün numarası + sabit deneme sayısı → karşılaştırılabilir skor.
- Attribution token URL'de. North-star metrik: share butonu tıklaması değil, **alıcının linke tıklayıp oyuna başlaması**.
- Instagram Story görseli ikinci sürüm.

Örnek kart:
```
Guessle #142  3/5
🔻🔻🔺🟢
guessle.app/142?s=abc123
```

### Test yöntemi
- Ön kayıt: çöp. CPI reklam testi: bütçe yetmez, atla.
- Web'de yayınla, GameAnalytics JS SDK ile ölç (ücretsiz). Metrikler: oturum süresi, D1, D7, soru gördü→cevapladı→paylaştı hunisi.
- itch.io/Poki bizim kitle değil; test alanı kendi PWA'sı + paylaşım linki.

---

## 4. Teknoloji kararları

| Katman | Seçim | Neden |
|---|---|---|
| Backend | FastAPI + PostgreSQL, Docker | Mevcut uzmanlık. 3-4 endpoint. |
| Frontend | React + TypeScript + Vite, PWA | UI uygulaması; oyun motoru gereksiz. Claude Code ile hızlı iterasyon. |
| Mobil (sonra) | Capacitor | Aynı kod. Eklentiler: admob, push, haptics, share, app-review, preferences. |
| IAP (sonra) | RevenueCat (Capacitor eklentisi resmi) | Makbuz doğrulama derdi yok; web checkout da destekler. |
| Reklam | AdMob, **mediation yok** | Capacitor'da AppLovin MAX resmi SDK yok; her ek SDK = ek uyumluluk yükü. |
| Analitik | GameAnalytics JS SDK | Ücretsiz, oyun metrikleri hazır. |
| Paylaşım görseli | Backend'de OG image (Pillow/Playwright) | Link önizlemesi için; ana kart metin. |
| Deploy | Hetzner VPS veya Fly.io/Railway | Trafik düşük; günün sorusu tek JSON, cache/CDN. |
| Auth | Yok | Cihaz kimliği + anonim id. Cross-device sync ancak sonra. |

**Neden Unity değil:** hybrid-casual rewarded-video ekonomisi Unity ister; bu oyunda o yok. Web stack 3 haftada sürüm verir. Daha önce market oyununda Unity'den web'e geçilmişti, izometri/sprite pipeline'ında takılınmıştı — bu üründe o problem yok.

**Neden Phaser değil:** WebGL yok → termal/bellek/beyaz-kutu sorunları yok, Apple 4.2 riski azalır.

**Gün tanımı:** UTC. Kullanıcı saat dilimine göre değil; yoksa paylaşım kartları uyuşmaz.

---

## 5. Mimari: ortak altyapı vs oyuna özel

Bu ilk oyun; iskelet sonraki oyunlarda aynen kullanılacak. Ayrımı baştan koy, fazla mühendislik yapma.

**Ortak (bir kere yazılır):**
- Günün sorusu servisi: UTC gün, yayın takvimi, immutable snapshot
- Deneme/feedback döngüsü, puanlama, streak, istatistik
- Paylaşım kartı üretici, attribution link
- GameAnalytics olayları ve huni
- Reklam/UMP/privacy katmanı
- İçerik pipeline'ı: kaynak adaptörü → lisans filtresi → kalite kontrol → moderasyon → snapshot

**Oyuna özel (her oyunda değişir):**
- Soru tipi ve giriş UI'ı (sayı girişi / harita pini)
- Feedback kuralı (yüksek-düşük + % sapma / mesafe + yön)
- Veri adaptörü (Wikidata+Commons / Copernicus)

---

## 6. Veri kaynakları ve içerik pipeline'ı

**Kullanılacak (lisans temiz, otomasyona uygun):**
- **Wikidata** (CC0): varlık, yükseklik/kütle/nüfus/uzunluk/tarih alanları. SPARQL.
- **Wikimedia Commons**: görsel. Lisans **dosya bazında** okunmalı; metadata CC0 olması görselin CC0 olduğu anlamına gelmez. Allowlist: CC0, CC BY, CC BY-SA, PD. `unknown != allowed`.
- **World Bank** (CC BY 4.0), **OECD** (SDMX API): ülke×gösterge×yıl soruları.
- (Uydu teması için) **Copernicus Sentinel**, **NASA Earthdata**: kendi render'ın, paylaşım kartına koyulabilir.
- (Tarih için) Library of Congress "Free to Use and Reuse" (2.610 kayıt), NASA (insan/logo filtresiyle).

**Kullanılmayacak:** Google Maps görüntüsü (cache/export/reshare yasak), Unsplash API (otomatik hasat riskli), Numbeo (yazılı ticari lisans olmadan), e-ticaret API'leri (belirsiz), Flickr (mümkün ama ticari API key + çift atıf, gerek yok).

**Hedef:** 600-1.000 onaylı soru, 365'i takvime.

**Soru kaydı şeması (lisans first-class veri):**
```
QuestionAsset
  source_provider, source_item_id, canonical_source_url, original_asset_url
  creator_name, creator_url
  license_code, license_url, rights_statement_raw
  commercial_use_ok, modification_ok, attribution_required
  share_card_ok, permanent_cache_ok      # ayrı boolean'lar
  attribution_short, attribution_full
  fetched_at, rights_checked_at, source_revision, content_hash
  answer_value, answer_unit, observation_period, answer_as_of, answer_source
  confidence (EXACT / RANGE / CIRCA / UNKNOWN)
  moderation_status
```
- Yayınlanan soru immutable snapshot; kaynak sonradan revize olsa cevap değişmez.
- Atıf iki seviyeli: görsel altında kısa (`Photo: X · CC BY 4.0 · Wikimedia Commons`), "Source & credits" ekranında tam.
- Paylaşım kartına `attribution_short` gider (kart uygulamadan ayrı dolaşır).

---

## 7. Gelir modeli

- Günlük soru her zaman ücretsiz (viral döngüyü bozma).
- Para: arşiv/geçmiş sorular paketi, "reklamsız" — tek seferlik satın alma. Web'de de checkout (Bandle dersi: kitlenin 1/3'ü masaüstü-only).
- Reklam: interstitial, cevaptan sonra, günde 1. İlk oturumda hiç yok. Rewarded video bu üründe anlamsız.
- Beklenti: Tier-1 eCPM Türkiye'nin 5-10 katı ama günlük oyun ARPDAU'su düşük (~0.02-0.08$). 10K DAU ≈ ayda birkaç bin $. Para için değil, kitle için.
- İkinci oyuna cross-promo ile kitle aktarımı asıl değer.

---

## 8. Uyumluluk (mağaza aşamasında, ~10 saat)

- Genel kitle, çocuk hedefi yok → Kids Category/Families beyanı yapma; çizgi film/maskot/"for kids" dili kullanma.
- Privacy policy: HTTPS statik sayfa (PDF değil), mağazada + uygulama içinde link. AdMob'un topladıklarını (IP, cihaz kimliği, etkileşim, tanılama) yaz. "Hesap yok = veri yok" deme.
- AdMob konsolu: European Regulations + US States mesajları yayınla.
- Kod: her açılışta `requestConsentInfo` → `canRequestAds` false ise hiçbir reklam isteği (preload dahil). Ayarlar'da "Privacy Choices".
- iOS ATT: kişiselleştirilmiş reklam kullanılmayacaksa isteme. İstenecekse UMP'den sonra, oyuna giriş şartı yapmadan.
- Play Data Safety ve Apple App Privacy: AdMob SDK'nın gerçek davranışına göre doldur.
- Web'de reklam varsa aynı EEA consent web'de de gerekli (Google web CMP).
- Apple 4.2 (Minimum Functionality) için native checklist: offline cache, haptik, push, in-app review, AdMob native katman. Hepsi Capacitor eklentisi.
- Google Play 12 testçi / 14 gün kuralı: 20 kişiyle başla (tampon). Günlük oyun mekaniği testçileri doğal olarak her gün açtırır.

---

## 9. Yol haritası

1. **Repo iskeleti** (1 gün): FastAPI + React/TS + Postgres, Docker compose.
2. **İçerik pipeline'ı** (2-3 gün): Wikidata SPARQL → Commons görsel + lisans filtresi → 100+ aday soru → basit moderasyon arayüzü/CSV. Buradan başla; en güçlü olunan kısım.
3. **Oyun döngüsü** (3-4 gün): günün sorusu, 5 deneme, feedback, cevap ekranı, streak, istatistik, paylaşım kartı + Web Share.
4. **PWA + ölçüm** (1-2 gün): service worker, GameAnalytics olayları (question_view, attempt, solve, share_click, share_recipient_start), attribution token.
5. **Yayın** (link): önce 20 arkadaş (kill sinyali), sonra paylaşım kartıyla yabancı kohort.
6. **30 gün veri**: D1 ≥ %25, D7 ≥ %10 → devam. Değilse önce soru tipini/feedback'i değiştir, iskeleti at değil.
7. **Mobil** (web tutarsa): Android → native checklist → iOS. Uyumluluk listesi burada.
8. **İkinci oyun**: ilk oyun 30 gün veri toplamadan başlama.

---

## 10. İlkeler (kısa)

- Yapılmış kararı yeniden araştırma; kod yaz.
- Her özellik retention ya da paylaşımı ölçülebilir şekilde etkilemeli; etkilemiyorsa ilk sürümde yok.
- Lisans belirsizse içerik yayınlanmaz.
- Arkadaş verisiyle "tuttu" deme; yabancı kohort bekle.
- İlk sürüm 3 haftayı geçerse kapsam fazla; kes.

---

## 11. Kararlar (Eylül 2026, kod aşaması başlarken)

Brief incelemesinden sonra verilen kararlar. Bunlar yukarıdaki ilgili maddelerin yerine geçer.

**Sıra:** Önce backend'siz, oynanabilir prototip (React + TS + Vite, statik host). Elle seçilmiş ~15 soru bir JSON dosyasında. Amaç: "oyun eğlenceli mi" sorusuna erken cevap (arkadaş testi = kill sinyali). FastAPI + Postgres + `/events` analitiği + attribution, Wikidata pipeline'ı, PWA ve birim değiştirici sonraki aşamalar.

**Gün tanımı: yerel gece yarısı** (§4'teki UTC kararının yerine). Paylaşım kartında bulmaca numarası olduğu için kartlar yine karşılaştırılabilir. UTC'de yeni soru ABD'de akşam 17-20 arasında çıkıyordu. Bulmaca no = yerel takvim günü − `EPOCH_DATE` + 1. Gelecek bulmaca oynanamaz. Geçmiş bulmaca `?p=N` ile açılır ve istatistiğe sayılmaz.

**Geri bildirim** (§2'deki "yüksek/düşük + sapma yüzdesi" yerine). Tam yüzde her tahminde gösterilirse cevap ilk tahminden hesaplanıyor. Bu yüzden:
- Kazanma: `|tahmin − cevap| / cevap ≤ tolerans`, varsayılan **%5**. Belirsiz değerlerde soru bazında en fazla %10. %10 varsayılanla, hiçbir şey bilmeyen oyuncu log-ikili aramayla ~%100 kazanıyordu.
- Bantlar, simetrik oran f = max(t/c, c/t) ile: 🟨 f ≤ 1.25 ("Within 25%"), 🟧 f ≤ 2 ("Within 2x"), 🟥 f > 2. Yön: ⬆️ Go higher / ⬇️ Go lower.
- Tam sapma sadece oyun bitince gösterilir.

**Streak:** Wordle kuralı, ardışık günlük kazanç. Kayıp veya atlanan gün sıfırlar.

**Paylaşım:** URL metnin içinde, son satırda. `?p=N` linki o bulmacayı her zaman ücretsiz açar; ileride arşiv ücretli olsa bile paylaşılan link paywall'a çıkmaz.

**İsim:** "Guessle" alınmış (guessle.io). Geçici kod adı kullanılıyor, isim sonra.

**Rakipler (brief'teki "neredeyse rakipsiz" iddiası düzeltmesi):** Magnitudle, Estimatle, Amountle, Size It Up ve günlük higher/lower oyunları var. Hepsi küçük. Fark mekanikte olmalı: bilgi taşıyan fotoğraf (ölçek referansı) ve 5 denemeli bant geri bildirimi.

**Arayüz: "Ölçüm defteri".**
- Görsel dil:
  - Kâğıt beyazı, mürekkep ve şerit metre sarısı.
  - IBM Plex Sans ve Plex Mono, kendi sunucumuzda barındırılıyor. Her sayı Mono ve eş genişlikte.
  - İnce çizgiler ve cetvel çentikleri. Gölge yok, gradient yok, radius en fazla 2px.
  - Karanlık mod sıcak siyah.
- Kullanıcı arayüzün "yapay zeka yapmış gibi" durmamasını istiyor, bu yüzden her arayüz kilometre taşı anti-AI kontrol listesiyle gözden geçiriliyor.
- Mobilde sistem klavyesi yerine özel sayı tuş takımı var: `1–9 . 0 ⌫`, `k/mn/bn` ekleri ve GUESS. Tuşlar her bulmacada aynı, yoksa cevabın büyüklüğünü ele verirdi.

**Logaritmik cetvel (imza öğesi).**
- Her tahmin cetvelde işaretlenir. Cevabın olabileceği aralık sarı bir bantla gösterilir ve her tahminde daralır.
- Oyun sürerken cetvel hesabı cevabı hiç görmez; bu, tiple zorlanıyor.
- **Ölçülen yan etki:** Bant, en iyi stratejiyi (aralığı kesiştir, log ölçekte ortadan böl) herkese veriyor. İlk tahmini cevabın 10 katı içinde olan oyuncu %5 toleransla %100 kazanıyor. Bilgi farkı kazanıp kaybetmede değil, tahmin sayısında görünüyor: ilk tahmin 2 kat içindeyse ~2.8, 100 kat içindeyse ~3.9 tahmin.
- **Karar:**
  - Bant açık çıkıyor. `RULER.showFeasible` ile kapatılabilir.
  - Arkadaş testinde bulmacalar genelinde medyan ≤3 tahmin çıkarsa tolerans %3'e iner.
  - Tahmin hakkı 4'e düşürülmez: paylaşım kartındaki "yolculuk" kısalır, bilgisi zayıf oyuncu cezalanır.

**Güvenlik ve gizlilik (Aşama 1, statik).**
- Sıkı CSP: `default-src 'none'`, script, stil, görsel ve font sadece `'self'`. Inline kod ve `data:` URI yok.
- Sıfır üçüncü taraf isteği, cookie yok.
- `?p` katı regex'le doğrulanıyor. Dış linkler https ve host allowlist'iyle kontrol ediliyor.
- localStorage güvenilmeyen veri: kayıt kayıt doğrulanıyor, oyun durumu tahminlerden yeniden hesaplanıyor.
- Görsellerin EXIF/IPTC metadata'sı siliniyor (konum ve cevap sızabilir), dosya adları nötr.
- Hosting Cloudflare Pages, çünkü GitHub Pages `_headers` dosyasını okumuyor.

**Kabul edilen riskler (arkadaş testi için bilinçli). Aşama 2'deki backend kapatacak.**
1. Gelecek bulmacaların cevapları JS bundle'ında. DevTools'la okunabilir.
2. Gelecek bulmaca engeli (`?p`) sadece istemci tarafında.
3. İstatistikler cihazda ve düzenlenebilir. Liderlik tablosu olmadığı için etkisi yok.

**Aşama 2 backend ve Aşama 3 mobil için şimdiden uyulan kurallar.**
- `GET /v1/puzzles/{n}`, n'nin günü dünyada en erken saat diliminde (UTC+14) başlamadıysa 404 döner.
- `/v1/events` şema doğrulamalı, boyut sınırlı, rate-limitli. IP saklanmaz; günlük değişen salt ile hash tutulur.
- Paylaşım linki her zaman `SITE_URL`'den kurulur; uygulama içinde `location.origin` `capacitor://localhost` olur.
- `resolveRequest` parametre alır; depolama, paylaşım, haptik ve dış linkler küçük sürücü arayüzlerinin arkasında. Capacitor eklentileri bu arayüzlere takılacak.

**İçerik (Aşama 1).**
- **Sayı:** 23 bulmaca. İlk 15'i arkadaş testinin ilk iki haftası, 8'i yedek; test 23 gün sürebilir.
- **Seçim kuralları:**
  - Fotoğrafta ölçek ipucu olmalı: insan, araç, ağaç.
  - Sayı ezberde olmamalı. Eyfel, Everest ve Burj gibi konular elendi.
  - Cevap Wikipedia ya da Wikidata'da tek bir değer olmalı. Soruda tanım kesin olmalı ("kanat ucundan kanat ucuna", "tepe platformu dahil").
- **Soru tipleri:** yükseklik ve uzunluk (çoğunluk), kütle (kg ve t) ve sayma.
- **%10 tolerans verilenler:** sadece doğası gereği tahmini olan iki değer (Terracotta askerleri, crawler).
- **Elenenler ve nedenleri:**
  - Niagara: kaynaklar 51–57 m arasında çelişiyor.
  - BelAZ kamyonu: lisansı uygun fotoğraf yok.
  - Empire State pencereleri: binanın tamamını gösteren fotoğraf yok.
  - Pisa: yükseklik tanımı belirsiz.
- **Görseller:** `tools/fetch_images.py` ile metadata'sız WebP, en fazla 1280 px, 200 KB altı. Oyun sonunda lisans linki ve "resized" notu (CC değişiklik bildirimi).

**Dil: İngilizce + Türkçe, otomatik algılama.**
- Arkadaş testi Türk arkadaşlarla yapılacağı için eklendi; hedef kitle hâlâ İngilizce/global.
- **Dil seçimi:** tarayıcı dili Türkçe olana Türkçe, diğerlerine İngilizce açılır. İstatistik penceresinden değiştirilebilir, tercih cihazda saklanır. `?lang=tr|en` ile zorlanabilir.
- **Paylaşım kartı dilden bağımsız** (emoji, bulmaca numarası, link). Türk ve yabancı oyuncuların kartları karşılaştırılabilir kalır.
- **Türkçe sayı yazımı:** "1.200" bin iki yüz, "1,5" bir buçuk. Ekler bin/milyon/milyar (bin, mn, mr); tek başına "b" kabul edilmez. Tuş takımında virgül ve bin/mn/mr tuşları. Tarih "5 EKİ PZT", sapma "+%4,2".
- **İçerik:** her bulmacada `tr` alanı (soru, alt metin, bilgi notu) zorunlu; içerik testi denetliyor. Cevap iki dilde de soru ve alt metinde geçemez.
