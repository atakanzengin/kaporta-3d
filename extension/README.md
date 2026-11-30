# Kaporta 3D

Sahibinden ve arabam.com araç ilanını açtığında sağda kasa tipine uygun, döndürülebilir 3D boya/değişen şeması gösteren Chrome / Edge eklentisi.

## Kurulum

1. ZIP dosyasını bir klasöre çıkar.
2. Chrome'da `chrome://extensions` adresini aç. Edge için `edge://extensions`.
3. Sağ üstte **Geliştirici modu**nu aç.
4. **Paketlenmemiş öğe yükle** düğmesine bas.
5. İçinde `manifest.json` olan **kaporta-3d** klasörünü seç.
6. Açık Sahibinden araç ilanını yenile. Panel sağda otomatik açılır.

ZIP dosyasını doğrudan seçme; önce klasöre çıkar. Eklenti mağazada yayımlanmış değildir. Kurulum için her zaman aynı klasörü tut.

## Kullanım

- Aracı fareyle sürükleyerek 360° döndür; tekerlekle yakınlaştır.
- Ön, arka, sol, sağ ve üst görünüm düğmelerini kullan.
- 3D araçta bir parçaya veya parça listesindeki satıra tıkla.
- Mavi: boyalı; sarı: lokal boyalı; kırmızı: değişen; açık gri: açıkça orijinal; koyu gri: belirtilmemiş / okunamayan.
- Kasa tipi otomatik okunamazsa panelin altından seç.
- **−** düğmesi paneli küçültür. Sağdaki **3D** sekmesi yeniden açar.
- **İlandaki şema** düğmesi ilan sayfasındaki asıl bilgiye götürür.
- Klavyeyle canvas'a odaklanıp yön tuşlarıyla döndürebilirsin. Parça listesinin tamamı klavyeyle erişilebilir.

## Kasa tipleri

Sedan/liftback, hatchback (3 ve 5 kapı), SUV/crossover, station wagon, coupe, cabrio, pick-up ve minivan/panelvan için ayrı temsili gövdeler vardır. Marka/modelin birebir 3D kopyası değildir. Coupe, cabrio ve 3 kapılı hatchback'te arka kapılar bulunmaz; cabrio'da tavan gösterilmez. Pick-up genel çift kabin şemasıdır. Gövdeyle çelişen beyanlar panelde ayrıca yazılır.

## Veri okuma ve sınırlar

Güncel bir Sahibinden ilanının HTML yapısı tarayıcıda incelendi. Okuyucu hem eski liste alanlarını hem güncel `dl.classifiedInfoList` / `dt` / `dd` yapısını, `car-parts` parça sınıflarını (`original-new`, `painted-new`, `changed-new`) ve `pair-title` başlıklı hasar listelerini destekler. Bu yapıdan çıkarılmış test örneklerinde 13 parça ve kasa tipi doğrulandı. Eklentinin kurulu halde canlı site üzerindeki uçtan uca testi henüz yapılmadı; Sahibinden sayfa yapısını değiştirirse uyarlama gerekebilir. Hiç veri okunamaması, boyasız/değişensiz anlamına gelmez.

Sadece ilanın açık parça şeması/listesi kullanılır. Açıklama metninden tahmin yapılmaz. Listede yer almayan parça otomatik olarak orijinal sayılmaz. Aynı parça için kaynaklar çelişirse “belirtilmemiş” gösterilir. İlan henüz yükleniyorsa sayfa değişiklikleri izlenir ve panel güncellenir. Ekspertiz yerine geçmez; veriler ilan sahibinin beyanıdır.

## Gizlilik ve teknik yapı

İlan verileri açık sayfadan okunur. Favoriler için yerel depolama izni, konum sorgusu için Photon sunucusuna erişim kullanılır. Harita OpenFreeMap verilerini yükler. 3D panel HTTPS Sahibinden ve arabam.com `/ilan/` sayfalarında; hızlı ekleme betiği Sahibinden arama ve favori sayfalarında çalışır. Otomatik güncelleme yalnızca kendi açtığı geçici ilan sekmesini kapatır. 3D çizim, gerçek XYZ geometrisi ve derinlik tamponu kullanılarak WebGL üzerinde yapılır. WebGL kullanılamıyorsa Canvas 2D yedeği devreye girer.

## 1.1 sürümündeki görsel iyileştirmeler

Önceki geometrik gövdeler, Quaternius tarafından modellenmiş CC0 araçlarla değiştirildi. Sedan, hatchback, spor coupe ve SUV temel modellerinden diğer kasa tipleri uyarlandı. Yumuşak yüzey normalleri, parlak boya, cam yansımaları, stüdyo ışığı ve derinlik tamponu kullanılır. Tekerlekler, farlar, camlar ve trim parçaları kendi malzemelerini korur; kaporta yüzeyleri parça durumuna göre renklendirilir. Cabrio için açık kabin ve koltuklar, pick-up için açık yük kasası vardır. Marka/modelin birebir kopyası değildir. Model lisansı MODEL-LICENSE.txt içindedir.

`modeller.html` dosyasını açarak tüm kasaları yan yana görebilir ve boya/değişen örneğiyle karşılaştırabilirsin.

`demo.html` dosyasını tarayıcıda açarak kurulum yapmadan örnek arayüzü görebilirsin. Demodaki araç ve boya/değişen bilgileri kurmacadır; gerçek ilan değildir.

Bağımsız bir eklentidir; Sahibinden ile bağlantılı değildir.

## arabam.com desteği

arabam.com /ilan/ sayfalarında Kasa tipi, Yıl ve Kilometre alanları ile Boya, Değişen ve Tramer bölümündeki açık parça listeleri okunur. Orjinal, Lokal boyalı, Boyalı, Değişmiş ve Belirtilmemiş grupları desteklenir. Açıklama metni ve toplam boya sayısından parça durumu çıkarılmaz.

## Favorilerim ve Harita

İlanı Listeme ekle düğmesiyle kaydedin. Favorilerim ve Harita düğmesi veya eklentinin araç çubuğu simgesi ortak haritayı açar. İlanlar, konumlar ve ziyaret sırası bu tarayıcıda saklanır. Yaklaşık konumları Konumu düzenle ile düzeltebilirsiniz. Ziyaret listesine eklediğiniz araçların sırasını oklarla değiştirip Google Maps yol tarifi bağlantısını açabilirsiniz.

Harita OpenFreeMap verilerini yükler. Adres sorgusu Photon / OpenStreetMap servisine gönderilir ve 30 gün önbelleğe alınır. İlan başlığı, fiyatı veya favori listesi bu servislere gönderilmez. Google Maps bağlantısına tıkladığınızda seçtiğiniz ziyaret koordinatları Google ile açılır. Ayrıntılar proje README dosyasındadır.

Sahibinden arama ve Favori ilanlarım listelerindeki araçları **+ Kaporta’ya ekle** düğmesiyle doğrudan kaydedebilirsiniz. Eksik alanlar yalnızca tıklanan ilandan alınmaya çalışılır. İlan erişilemiyorsa kart kaydı korunur. Kayıtlı araçta tekrar tıklamak mevcut kaydı günceller.

Harita ekranındaki **Tümünü güncelle**, **Eksikleri tamamla** ve **Durdur** kontrolleriyle kayıtları topluca yenileyebilirsiniz. İlanlar sırayla arka planda açılıp okunur ve kapatılır. Harita ekranı açık kalmalıdır. Elle düzeltilmiş konum ve ziyaret seçimleri korunur. Site doğrulaması gerektiren ilanlar hata olarak gösterilir.
