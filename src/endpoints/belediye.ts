import { BursaClient, RequestOptions } from "../client.js";
import { GeoJSONFeatureCollection } from "../common/utils/geojson.js";

export interface HalFiyati {
    KategoriID?: number;
    KategoriIsim?: string;
    urun_ad?: string;
    min?: string;
    max?: string;
    br?: string;
    tarih?: string;
    [key: string]: unknown;
}

export interface BursaEtkinlik {
    id: number;
    adi: string;
    icerik?: string;
    [key: string]: unknown;
}

export interface MeclisKararDetay {
    id: number;
    baslik: string;
    gundem?: string;
    karar?: string;
    [key: string]: unknown;
}

export interface BursaYayin {
    id: number;
    baslik: string;
    aciklama?: string;
    file?: string;
    image?: string;
    tarih_yayin?: string;
    tarih_eklenme?: string;
    kat_id?: number;
    [key: string]: unknown;
}

export interface IdariBirim {
    id: number;
    bagli_id?: number;
    birim: string;
    yonetici?: string;
    gorev?: string;
    resim?: string;
    mail?: string;
    fax?: string;
    [key: string]: unknown;
}

export function belediye(client: BursaClient) {
    return {
        /** Bursa Toptancı Hali günlük sebze ve meyve fiyatlarını döndürür. */
        getHalFiyatlari(requestOptions?: RequestOptions<HalFiyati[]>): Promise<HalFiyati[]> {
            return client.get<HalFiyati[]>("acikveri/hal-fiyatlari", undefined, requestOptions);
        },

        /** Bursa Büyükşehir Belediyesi etkinlik listesini döndürür. */
        getEtkinlikler(requestOptions?: RequestOptions<BursaEtkinlik[]>): Promise<BursaEtkinlik[]> {
            return client.get<BursaEtkinlik[]>("acikveri/etkinlik", undefined, requestOptions);
        },

        /** Belediye haberlerini döndürür. */
        getHaberler(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>("acikveri/haber", undefined, requestOptions);
        },

        /** Belediye duyurularını döndürür. */
        getDuyurular(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>("acikveri/duyuru", undefined, requestOptions);
        },

        /** Bursa mahalle muhtarları listesini döndürür. */
        getMuhtarlar(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>("acikveri/muhtarlar", undefined, requestOptions);
        },

        /** Belediye meclis karar tarihlerini döndürür. */
        getMeclisKararlari(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>("acikveri/meclis-kararlari", undefined, requestOptions);
        },

        /** Belirli bir meclis toplantısının gündem ve karar detayını döndürür. */
        getMeclisKararDetayi(
            id: string | number,
            requestOptions?: RequestOptions<MeclisKararDetay>,
        ): Promise<MeclisKararDetay> {
            const cleanId = String(id).trim();
            if (!cleanId || !/^[a-zA-Z0-9_-]+$/.test(cleanId)) {
                throw new Error(`Geçersiz meclis karar kimliği: ${String(id)}`);
            }
            return client.get<MeclisKararDetay>(
                `acikveri/meclis-kararlari/${encodeURIComponent(cleanId)}`,
                undefined,
                requestOptions,
            );
        },

        /** Belediye yayınlarını listeler. */
        getYayinlar(requestOptions?: RequestOptions<BursaYayin[]>): Promise<BursaYayin[]> {
            return client.get<BursaYayin[]>("acikveri/yayinlar", undefined, requestOptions);
        },

        /** Belediye idari yapısını ve yöneticilerini döndürür. */
        getIdariYapi(requestOptions?: RequestOptions<IdariBirim[]>): Promise<IdariBirim[]> {
            return client.get<IdariBirim[]>("acikveri/idari", undefined, requestOptions);
        },

        /** Belediye ihale duyurularını döndürür. */
        getIhaleler(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>("acikveri/ihaleler", undefined, requestOptions);
        },

        /** Önemli telefon numaraları rehberini döndürür. */
        getOnemliNumaralar(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>("acikveri/rehber", undefined, requestOptions);
        },

        /** Ücretsiz belediye WiFi noktalarını GeoJSON olarak döndürür. */
        getWifiNoktalari(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acikveri/mobil_kesfet_acikveri/179",
                undefined,
                requestOptions,
            );
        },

        /** Turistik canlı yayın kameralarını GeoJSON olarak döndürür. */
        getCanliKameralar(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acikveri/turistik_kameralar", undefined, requestOptions);
        },

        /** Trafik kameralarını GeoJSON olarak döndürür. */
        getTrafikKameralari(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acikveri/kameralar_acikveri/135", undefined, requestOptions);
        },

        /** Belediye projelerini GeoJSON olarak döndürür. */
        getProjeler(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acikveri/projeler", undefined, requestOptions);
        },
    };
}
