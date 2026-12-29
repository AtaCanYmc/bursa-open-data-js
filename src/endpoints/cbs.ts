import { BursaClient, RequestOptions } from "../client.js";
import { GeoJSONFeatureCollection } from "../common/utils/geojson.js";

export interface DiniTesis {
    id?: number;
    adi?: string;
    ilceId?: number;
    ilce?: string;
    mahalleId?: number;
    mahalle?: string;
    diniTesisTipi?: string;
    ibadetDurumu?: string;
    sorumluGorevli?: string;
    adres?: string;
    [key: string]: unknown;
}

export function cbs(client: BursaClient) {
    return {
        /** Afet ve acil durum toplanma alanlarını GeoJSON olarak döndürür. */
        getToplanmaAlanlari(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("bbbAcikVeri_Cbs/Toplanma_yerleri", undefined, requestOptions);
        },

        /** Bursa ilçe sınırlarını GeoJSON olarak döndürür. */
        getIlceSinirlari(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("bbbAcikVeri_Cbs/ILCE", undefined, requestOptions);
        },

        /** Bursa mahalle sınırlarını GeoJSON olarak döndürür. */
        getMahalleSinirlari(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("bbbAcikVeri_Cbs/Mahalle", undefined, requestOptions);
        },

        /** Belirli yıla ait ilçe bazlı nüfus GeoJSON verisini döndürür (örn. 2025, 2024). */
        getIlceNufus(
            yil = 2025,
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            if (typeof yil !== "number" || !Number.isFinite(yil)) {
                throw new Error(`Geçersiz yıl değeri: ${String(yil)}`);
            }
            const safeYear = Math.floor(yil);
            if (safeYear < 2000 || safeYear > 2100) {
                throw new Error(`Geçersiz yıl değeri: ${safeYear}`);
            }
            return client.get<GeoJSONFeatureCollection>(
                `bbbAcikVeri_Cbs/ilce_nufus_${safeYear}`,
                undefined,
                requestOptions,
            );
        },

        /** Çarşı ve pazar alanları listesini döndürür. */
        getPazarAlanlari(requestOptions?: RequestOptions<any>): Promise<any> {
            return client.get("bbbAcikVeri_Cbs/carsipazar/api/pazar/pazaralanilistesi", undefined, requestOptions);
        },

        /** Bursa deniz ve göl sınırlarını GeoJSON olarak döndürür. */
        getDenizVeGoller(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("bbbAcikVeri_Cbs/Deniz_Gol", undefined, requestOptions);
        },

        /** Bursa akarsularını GeoJSON olarak döndürür. */
        getAkarsular(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("bbbAcikVeri_Cbs/Akar_Su", undefined, requestOptions);
        },

        /** Bursa dini tesislerini (cami, mescit vb.) listeler. */
        getDiniTesisler(requestOptions?: RequestOptions<DiniTesis[]>): Promise<DiniTesis[]> {
            return client.get<DiniTesis[]>(
                "bbbAcikVeri_Cbs/dinitesis/api/dinitesis/dinitesislistesi",
                undefined,
                requestOptions,
            );
        },
    };
}
