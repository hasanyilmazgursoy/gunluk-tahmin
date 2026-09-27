# gunluk-tahmin

Fotoğraflı günlük sayı tahmin oyunu. Her gün tek soru, 5 tahmin hakkı, spoiler'sız paylaşım kartı.
İngilizce ve Türkçe: tarayıcı diline göre otomatik açılır, istatistik penceresinden değiştirilebilir.

Ürün kararları ve arka plan: [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md)

## Geliştirme

```sh
cd web
npm install
npm run dev      # http://localhost:5173
npm test         # birim + içerik testleri
npm run lint     # oxlint (güvenlik kuralları dahil)
npm run build    # dist/ -> statik hosting
npm run preview  # production build, _headers içindeki CSP ile
```

Node 25 ile çalışır (vitest 4.1). Kurulum script'leri `.npmrc` ile kapalı.

### Sadece geliştirmede çalışan adresler

| Adres | Ne işe yarar |
|---|---|
| `?date=2026-10-05T10:00` | Saati ileri/geri alır: gün dönümü, streak ve gelecek linkleri denemek için |
| `?p=3` | 3 numaralı bulmacayı açar (production'da da çalışır; gelecek bulmacalar kilitli) |
| `?lang=tr` / `?lang=en` | Dili zorlar (production'da da çalışır, tercihi kaydetmez) |
| `?specimen` | Tasarım örnek sayfası: token'lar, tipografi, cetvelin tüm durumları |
| `?og` | 1200×630 link önizleme kartı; ekran görüntüsü `public/og.png` olur |

Production build'de `?date`, `?specimen` ve `?og` derlenmez.

## İçerik ekleme

1. `tools/images.json` dosyasına Commons dosya adını ve nötr bir çıktı adı (`p04`) ekle.
2. `py tools/fetch_images.py tools/images.json` — görseli 1280px WebP'ye çevirir, tüm metadata'yı siler, atıf bilgilerini yazdırır. Lisans allowlist dışındaysa durur (CC0, Public domain, CC BY, CC BY-SA).
3. Çıktıyı `web/src/data/puzzles.json` sonuna ekle. **Sadece sona ekle**: sıra = bulmaca numarası. Her bulmacaya `tr` alanı (soru, alt metin, bilgi notu) zorunlu.
4. `npm test` — içerik testi lisansı, cevabın soru/alt metinde geçmemesini, görsel boyutunu ve EXIF yokluğunu denetler.

## Yayın (Cloudflare Pages)

- Root: `web` · Build: `npm ci && npm run build` · Output: `dist`
- Ortam değişkeni: `VITE_SITE_URL=https://<alan-adı>` (paylaşım linkleri ve önizleme etiketleri)
- Yayından önce `src/config.ts` içinde `EPOCH_DATE` = linkin gönderileceği gün.
- `public/_headers` güvenlik başlıklarını otomatik uygular (GitHub Pages bu dosyayı okumaz).
