# Kaporta 3D

Sahibinden ve arabam.com araç ilanlarında kasa tipine uygun 3D boya/değişen şeması gösteren ücretsiz tarayıcı eklentisi.

[Tanıtım ve kurulum](https://apps.atakanzengin.com/kaporta-3d) · [ZIP indir](https://github.com/atakanzengin/kaporta-3d/releases/latest/download/kaporta-3d.zip)

## Kurulum

1. Releases bölümünden kaporta-3d.zip dosyasını indirin ve açın.
2. Edge için edge://extensions, Chrome için chrome://extensions sayfasını açın.
3. Geliştirici modunu açın, Açılmışı Yükle / Paketlenmemiş öğe yükle seçeneğine basın.
4. İçinde manifest.json bulunan kaporta-3d klasörünü seçin.
5. Sahibinden veya arabam.com araç ilanını açın ya da yenileyin.

## Özellikler

- Kasa tipine göre döndürülebilen 3D araç ve renkli parça durumları.
- Boyalı, lokal boyalı ve değişen parçaları grup olarak vurgulama.
- Yakınlaştırma, uzaklaştırma ve başlangıç görünümüne dönüş.
- Açılıp kapanan parça listesi, Sadece 3D modu ve taşınabilir panel.
- Yıllık kilometre hesabı ve 15.000 km/yıl referansıyla kullanım puanı.

Yıllık kilometre = toplam kilometre / (mevcut yıl − model yılı). En az bir yıl kabul edilir. Kullanım puanı = min(100, 15.000 / yıllık kilometre × 100). İlan sahibinin beyanına dayanır ve araç modelinin temsili görünümünü kullanır.

## Gizlilik

Eklenti yalnızca desteklenen sitelerin /ilan/ sayfalarında çalışır. Sayfadaki açık alanları yerel olarak okur. Veri göndermez, hesap veya API anahtarı istemez. Eksik veya çelişkili parça bilgileri belirtilmemiş gösterilir. İlan açıklamasından parça durumu tahmin edilmez.

## Geliştirme

Node.js ile npm test, Python 3 ile npm run package çalıştırın. Üretilen paket outputs/kaporta-3d.zip konumundadır. tests/browser.html tarayıcı içinde DOM ve WebGL testlerini çalıştırır.

## Lisans

Kod MIT lisanslıdır. Quaternius Realistic Car Pack modelleri CC0 1.0 kapsamındadır. Kaynak ve lisans bilgileri extension/MODEL-LICENSE.txt dosyasındadır.
