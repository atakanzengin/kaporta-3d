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
- Sahibinden ve arabam.com ilanlarını ortak favorilere kaydetme ve haritada görme.
- Yaklaşık konum araması, elle pin düzeltme ve sıralanabilir ziyaret listesi.
- Yıllık kilometre hesabı ve 15.000 km/yıl referansıyla kullanım puanı.

Yıllık kilometre = toplam kilometre / (mevcut yıl − model yılı). En az bir yıl kabul edilir. Kullanım puanı = min(100, 15.000 / yıllık kilometre × 100). İlan sahibinin beyanına dayanır ve araç modelinin temsili görünümünü kullanır.

## Gizlilik

3D panel desteklenen sitelerin /ilan/ sayfalarında çalışır. Sahibinden arama sonuçları ve banaozel.sahibinden.com/favori-ilanlar sayfalarındaki araç kartlarında hızlı ekleme butonu da bulunur. Sayfadaki açık alanları yerel olarak okur. Favoriler bu tarayıcının chrome.storage.local alanında saklanır. Harita için OpenFreeMap, adres araması için Photon / OpenStreetMap kullanılır. Hızlı eklemede seçilen ilan mevcut tarayıcı oturumunda arka plan sekmesinde açılır; bilgileri okunduktan sonra bu geçici sekme kapatılır. Erişilemiyorsa kart bilgisi korunur. Adres araması sırasında yalnızca konum sorgusu Photon servisine gönderilir. Harita sağlayıcısı görüntülenen bölgeye ait harita verilerini sağlar. Yol tarifi bağlantısına basıldığında seçili koordinatlar Google Maps ile açılır. Hesap veya API anahtarı istemez. Eksik veya çelişkili parça bilgileri belirtilmemiş gösterilir. İlan açıklamasından parça durumu tahmin edilmez.

## Geliştirme

Node.js ile npm test, Python 3 ile npm run package çalıştırın. Üretilen paket outputs/kaporta-3d.zip konumundadır. tests/browser.html tarayıcı içinde DOM ve WebGL testlerini çalıştırır.

## Lisans

Kod MIT lisanslıdır. Quaternius Realistic Car Pack modelleri CC0 1.0 kapsamındadır. Kaynak ve lisans bilgileri extension/MODEL-LICENSE.txt dosyasındadır.

## Favoriler ve harita

İlan panelindeki Listeme ekle düğmesi başlık, fiyat, model, yıl, kilometre ve ilan konumunu kaydeder. Favorilerim ve Harita düğmesi veya tarayıcı araç çubuğundaki eklenti simgesi haritayı açar.

Her araç kartında takip durumu **Yeni, İletişime geçilecek, Görüşüldü, Görüldü veya Elendi** olarak seçilebilir. Harita pinleri bu duruma göre renklenir. Satıcı, ekspertiz ya da araçla ilgili kişisel not eklenebilir. Durum ve notlar favoriyle birlikte yalnızca tarayıcıda saklanır; toplu ilan güncellemelerinde korunur ve aramada bulunabilir. Arayüz, kaydın arka plan tarafından gerçekten yazıldığını doğrular; eski sürüm etkinse yeniden yükleme uyarısı verir.

İlk açılışta il/ilçe/mahalle sorgularından yaklaşık konum bulunur ve önbelleğe alınır. Eksik konumlar Konumu düzenle ile adres araması, haritaya tıklama veya pin sürükleme üzerinden tamamlanır. Arama sonuçları yaklaşık konum olarak kalır, elle işaretlenen pin ayrı etiketlenir. Ziyaret listesi sırayla düzenlenebilir. Mobil yol tarifi sınırları için uzun listeler dört duraklık bağlantılara bölünür.

İki sitenin kendi favori listelerinden otomatik içeri aktarma yapılmaz. İlanlar Kaporta panelindeki düğmeyle eklenir. Eklentiyi kaldırmak tarayıcıdaki kayıtları silebilir.

Harita motorları Leaflet 1.9.4, MapLibre GL JS 4.7.1 ve MapLibre GL Leaflet 0.0.22 paket içinde yerel olarak bulunur. Lisansları extension/vendor klasöründedir.

### Listeden hızlı ekleme

Sahibinden arama sonuçlarında ve Favori ilanlarım listesindeki yayında olan araç kartlarında **+ Kaporta’ya ekle** düğmesine basın. Kayıtlı araçta **✓ Kaporta’da kayıtlı** görünür; tekrar basıldığında mevcut kayıt güncellenir. Her eklemede seçilen ilan arka planda açılıp konum, yıl, km ve fiyat bilgileri otomatik güncellenir. Erişim engelinde kayıt korunur; ilanı açıp Kaporta panelinden güncelleyebilir veya haritada konum ekleyebilirsiniz. Sitedeki mevcut favori listeniz değişmez.

`tests/quick-add.html` tarayıcıda hızlı ekleme, eksik alan tamamlama, hatadan sonra kayıt koruma ve dinamik satır güncellemelerini doğrular.

### Toplu güncelleme

Harita ekranında **Tümünü güncelle** bütün kayıtları; **Eksikleri tamamla** bilgisi eksik veya son güncellemesi başarısız kayıtları sırayla yeniler. **Durdur** açık olan ilanın işi bittikten sonra kuyruğu durdurur. Harita ekranını açık tutun. Her araçta ayrıca Güncelle düğmesi bulunur. Elle işaretlenmiş konumlar ve ziyaret sırası korunur; erişilemeyen ilan silinmez. Site doğrulaması otomatik çözülmez, ilgili kayıtta hata gösterilir. Yeni konumlar harita açıkken otomatik bulunmaya çalışılır.

Harita konumu okunurken önce ilanın `#gmap` üzerindeki doğrulanmış koordinatı kullanılır. Bunlar yaklaşık ilan konumu olarak gösterilir. Koordinat bulunamazsa adres araması önce tam adresi, sonra ilçe/il merkezini dener. Konum bulunmadan güncelleme tam başarılı sayılmaz; harita konumu eksik kayıtlar Eksikleri tamamla kuyruğuna dahil edilir.

Favorilerim ve Harita listesindeki kartlarda ve harita bilgi kutularında yıllık ortalama km ile 15.000 km/yıl referanslı kullanım puanı gösterilir. Hesap 3D panelle aynı işlevi kullanır; model yılı ve kilometre eksikse puan üretilmez. Hesabın ayrıntısı özetin üzerinde bekleyince görünür.

Harita ekranı kompakt araç kartları, açılır Liste işlemleri alanı ve araç başına üç nokta menüsüyle düzenlenmiştir. Sahibinden hızlı ekleme düğmesi satır içinde sabit 68 × 21 px boyutundadır; işlem durumu kısa süreli bir bildirimde gösterilir ve satır yüksekliğini değiştirmez.
