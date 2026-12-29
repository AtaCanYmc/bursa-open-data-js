# Uç Nokta Referansı

6 ad alanı, 71 metot. `query` dışındaki tüm metotlar `Promise` döndürür ve son argüman olarak [istek seçeneklerini](CONFIGURATION.md#istek-seçenekleri) alır.

| Kaynak | Taban adres | Ad alanları |
| :--- | :--- | :--- |
| API Gateway | `https://bapi.bursa.bel.tr/apigateway/` | `cbs`, `turizm`, `belediye`, `buski`, `istirakler` |
| Açık Yeşil | `https://acikyesil.bursa.bel.tr/api/3/action/` | `ckan` |

**Kayıt** sütunu 29 Aralık 2026 tarihli canlı yoklamanın sonucudur. O gün 12 metot iki denemede de başarısız oldu (`HTTP 500` veya süre aşımı), bir metot boş liste döndürdü. Güncel durumu görmek için `bursa-cli call <adAlani.metot>` komutunu çalıştırın.

## `api.cbs`

Belediyenin coğrafi bilgi sistemi. `FeatureCollection` dönen sonuçlar WGS 84 koordinatlıdır.

| Metot | İçerik | Dönüş | Yol | Kayıt |
| :--- | :--- | :--- | :--- | ---: |
| `getToplanmaAlanlari()` | Afet ve acil durum toplanma alanları | GeoJSON | `bbbAcikVeri_Cbs/Toplanma_yerleri` | 1.206 |
| `getIlceSinirlari()` | İlçe sınırları | GeoJSON | `bbbAcikVeri_Cbs/ILCE` | 17 |
| `getMahalleSinirlari()` | Mahalle sınırları | GeoJSON | `bbbAcikVeri_Cbs/Mahalle` | 1.074 |
| `getIlceNufus(yil?)` | İlçe nüfusları. Varsayılan yıl 2025 | GeoJSON | `bbbAcikVeri_Cbs/ilce_nufus_{yil}` | 17 |
| `getPazarAlanlari()` | Çarşı ve pazar alanları | JSON | `bbbAcikVeri_Cbs/carsipazar/api/pazar/pazaralanilistesi` | 168 |
| `getDenizVeGoller()` | Deniz ve göl alanları | GeoJSON | `bbbAcikVeri_Cbs/Deniz_Gol` | 131 |
| `getAkarsular()` | Akarsular | GeoJSON | `bbbAcikVeri_Cbs/Akar_Su` | 776 |
| `getDiniTesisler()` | Cami, mescit ve diğer dini tesisler | `DiniTesis[]` | `bbbAcikVeri_Cbs/dinitesis/api/dinitesis/dinitesislistesi` | 1.801 |

## `api.turizm`

Her metot nokta geometrili bir `FeatureCollection` döndürür. Öznitelikler: `title`, `address`, `content_summary`, `hashtags`, `image_url`, `status`.

| Metot | İçerik | Dönüş | Yol | Kayıt |
| :--- | :--- | :--- | :--- | ---: |
| `getMuzeler()` | Müzeler ve ören yerleri | GeoJSON | `acik_veri_turizm/muzeler` | 54 |
| `getKutuphaneler()` | Kütüphaneler | GeoJSON | `acik_veri_turizm/kutuphaneler` | 11 |
| `getParklar()` | Parklar | GeoJSON | `acik_veri_turizm/parklar` | 17 |
| `getPlajlar()` | Plajlar | GeoJSON | `acik_veri_turizm/plajlar` | 22 |
| `getTarihiHamamlar()` | Tarihi hamamlar | GeoJSON | `acik_veri_turizm/tarihi_hamamlar` | 19 |
| `getHanlarVeCarsilar()` | Hanlar ve çarşılar | GeoJSON | `acik_veri_turizm/hanlar_ve_carsilar` | 53 |
| `getCamilerVeTurbeler()` | Camiler ve türbeler | GeoJSON | `acik_veri_turizm/camiler_ve_turbeler` | 97 |
| `getTermalKaplicalar()` | Termal ılıcalar ve kaplıcalar | GeoJSON | `acik_veri_turizm/termal_ilicalar_ve_kaplicalar` | 24 |
| `getLezzetDuraklari()` | Lezzet durakları | GeoJSON | `acik_veri_turizm/bursanin_lezzet_duraklari` | 56 |
| `getUnescoMirasAlanlari()` | UNESCO Dünya Mirası alanları | GeoJSON | `acik_veri_turizm/unesco_dunya_miras_alanlari` | 8 |
| `getSanalTurlar()` | 360 derece sanal turlar | GeoJSON | `acik_veri_turizm/360_derece_bursa_sanal_turlari` | 59 |
| `getKongreVeKulturMerkezleri()` | Kongre ve kültür merkezleri | GeoJSON | `acik_veri_turizm/kongre_ve_kultur_merkezleri` | 59 |
| `getPiknikAlanlari()` | Piknik alanları | GeoJSON | `acik_veri_turizm/piknik_alanlari` | 38 |
| `getMaceraSporlari()` | Macera sporları noktaları | GeoJSON | `acik_veri_turizm/macera_sporlari` | 26 |
| `getKiliseVeHavralar()` | Kiliseler ve havralar | GeoJSON | `acik_veri_turizm/kilise_ve_havralar` | 35 |
| `getArkeolojikAlanlar()` | Arkeolojik alanlar | GeoJSON | `acik_veri_turizm/arkeolojik_alanlar` | 42 |
| `getTiyatrolar()` | Tiyatrolar | GeoJSON | `acik_veri_turizm/tiyatrolar` | 15 |
| `getKaleVeKopruler()` | Kaleler ve köprüler | GeoJSON | `acik_veri_turizm/kale_ve_kopruler` | 26 |
| `getSimgeselEserler()` | Şehrin simgesel eserleri | GeoJSON | `acik_veri_turizm/sehrin_simgesel_ozellikleri` | 46 |
| `getUludagDogalGuzellikler()` | Uludağ doğal güzellikleri | GeoJSON | `acik_veri_turizm/uludag_dogal_guzellikler` | 31 |

## `api.belediye`

Belediyenin kurumsal verileri ve hal fiyatları.

| Metot | İçerik | Dönüş | Yol | Kayıt |
| :--- | :--- | :--- | :--- | ---: |
| `getHalFiyatlari()` | Toptancı hali sebze ve meyve fiyatları | `HalFiyati[]` | `acikveri/hal-fiyatlari` | 157 |
| `getEtkinlikler()` | Etkinlik listesi | `BursaEtkinlik[]` | `acikveri/etkinlik` | 5 |
| `getHaberler()` | Haberler | dizi | `acikveri/haber` | 1.000 |
| `getDuyurular()` | Duyurular | dizi | `acikveri/duyuru` | HTTP 500 |
| `getMuhtarlar()` | Mahalle muhtarları | dizi | `acikveri/muhtarlar` | 1.073 |
| `getMeclisKararlari()` | Meclis toplantıları | dizi | `acikveri/meclis-kararlari` | 419 |
| `getMeclisKararDetayi(id)` | Bir toplantının gündemi ve kararları | `MeclisKararDetay` | `acikveri/meclis-kararlari/{id}` | 1 |
| `getYayinlar()` | Belediye yayınları | `BursaYayin[]` | `acikveri/yayinlar` | 2.824 |
| `getIdariYapi()` | Birimler ve yöneticiler | `IdariBirim[]` | `acikveri/idari` | 135 |
| `getIhaleler()` | İhale duyuruları | dizi | `acikveri/ihaleler` | 6 |
| `getOnemliNumaralar()` | Telefon rehberi | dizi | `acikveri/rehber` | 85 |
| `getWifiNoktalari()` | Ücretsiz Wi-Fi noktaları | GeoJSON | `acikveri/mobil_kesfet_acikveri/179` | 92 |
| `getCanliKameralar()` | Turistik canlı yayın kameraları | GeoJSON | `acikveri/turistik_kameralar` | HTTP 500 |
| `getTrafikKameralari()` | Trafik kameraları | GeoJSON | `acikveri/kameralar_acikveri/135` | HTTP 500 |
| `getProjeler()` | Belediye projeleri | GeoJSON | `acikveri/projeler` | 48 |

## `api.buski`

Bursa Su ve Kanalizasyon İdaresi. Ölçümler yanıtın `sonuc` dizisindedir. `barajID: 9` "Bursa Geneli" toplamıdır.

| Metot | İçerik | Dönüş | Yol | Kayıt |
| :--- | :--- | :--- | :--- | ---: |
| `getBarajDolulukAnlik()` | Son ölçüm: doluluk oranı, kalan hacim ve kapasite | `BuskiBarajResponse` | `bbbAcikVeri_Buski/baraj` | 2 |
| `getBarajDolulukGunluk()` | Günlük doluluk geçmişi | `BuskiBarajResponse` | `bbbAcikVeri_Buski/baraj/dolulukOrani/gunluk` | 2.008 |
| `getBarajDolulukAylik()` | Aylık doluluk geçmişi | `BuskiBarajResponse` | `bbbAcikVeri_Buski/baraj/dolulukOrani/aylik` | 67 |
| `getBarajDolulukYillik()` | Yıllık doluluk geçmişi | `BuskiBarajResponse` | `bbbAcikVeri_Buski/baraj/dolulukOrani/yillik` | 6 |
| `getBarajVerilenSuGunluk()` | Barajlardan verilen günlük su | JSON | `bbbAcikVeri_Buski/buskibarajverilensu/buskibarajverilensulistesi/gunluk` | HTTP 500 |
| `getBarajVerilenSuAylik()` | Barajlardan verilen aylık su | JSON | `bbbAcikVeri_Buski/buskibarajverilensu/buskibarajverilensulistesi/aylik` | HTTP 500 |
| `getBarajVerilenSuYillik()` | Barajlardan verilen yıllık su | JSON | `bbbAcikVeri_Buski/buskibarajverilensu/buskibarajverilensulistesi/yillik` | HTTP 500 |
| `getAboneSayilari()` | İlçelere göre abone sayıları | JSON | `bbbAcikVeri_Buski/buskiabonesayisi/buskiilcebazliabonesayisilistesi` | HTTP 500 |
| `getHizmetNoktalari()` | BUSKİ hizmet noktaları | JSON | `bbbAcikVeri_Buski/buskihizmetnoktasi/buskihizmetnoktasilistesi` | HTTP 500 |
| `getSuKesintileri()` | Planlı ve anlık su kesintileri | JSON | `bbbAcikVeri_Buski/buskisukesintisi/sukesintisilistesi` | HTTP 500 |

## `api.istirakler`

BESAŞ, BURFAŞ ve BURULAŞ servisleri.

| Metot | İçerik | Dönüş | Yol | Kayıt |
| :--- | :--- | :--- | :--- | ---: |
| `getBesasBayileri()` | BESAŞ ekmek bayileri | dizi | `bbbAcikVeri_Besas/besasbayi/besasbayilistesi` | Boş liste |
| `getBurfasSosyalTesisler()` | BURFAŞ sosyal tesisleri | dizi | `bbbAcikVeri_Burfas/burfassosyaltesis/burfassosyaltesislistesi` | HTTP 500 |
| `getBurfasMenuler()` | BURFAŞ menüleri | dizi | `bbbAcikVeri_Burfas/burfasmenu/burfasmenulistesi` | HTTP 500 |
| `getBurulasDuyurular()` | BURULAŞ duyuruları | dizi | `bbbAcikVeri_Burulas/bbbus/bbbusduyurulistesi` | HTTP 500 |

## `api.ckan`

[Bursa Açık Yeşil](https://acikyesil.bursa.bel.tr) portalının CKAN v3 Action API'si. Katalogda 50 veri seti ve 62 kaynak vardır.

| Metot | İçerik | CKAN aksiyonu |
| :--- | :--- | :--- |
| `searchPackages(query?, options?)` | Veri setlerini arar. `rows`, `start`, `fq` ve `sort` kabul eder | `package_search` |
| `getPackage(idOrName)` | Veri setinin üst verisi ve kaynakları | `package_show` |
| `listPackages(options?)` | Veri seti kısa adları. `limit` ve `offset` kabul eder | `package_list` |
| `query(resourceId)` | Datastore için `CKANQueryBuilder` başlatır | `datastore_search` |
| `searchDatastore(resourceId, options?)` | Datastore tablosunu filtreler ve sayfalar | `datastore_search` |
| `dumpDatastore(resourceId)` | Datastore tablosunun tamamı | `/datastore/dump/` |
| `listOrganizations()` | Yayıncı kurumlar | `organization_list` |
| `listGroups()` | Veri grupları | `group_list` |
| `listTags(options?)` | Etiketler. `query` ile süzülür | `tag_list` |
| `getResource(id)` | Tek kaynağın üst verisi | `resource_show` |
| `getOrganization(idOrName)` | Kurum ayrıntısı | `organization_show` |
| `getGroup(idOrName)` | Grup ayrıntısı | `group_show` |
| `getTag(idOrName)` | Etiket ayrıntısı | `tag_show` |
| `getPortalStatus()` | CKAN sürümü ve eklentileri | `status_show` |

> **Datastore durumu:** 29 Aralık 2026 itibarıyla portaldaki 62 kaynağın hiçbirinde Datastore etkin değildir. `query`, `searchDatastore` ve `dumpDatastore` portal bu özelliği açana kadar sonuç döndürmez. Kaynak dosyalarına `getPackage` ile dönen `url` alanından ulaşın.
