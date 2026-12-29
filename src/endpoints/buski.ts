import { BursaClient, RequestOptions } from "../client.js";

export interface BuskiBarajResponse {
    parametreler?: Record<string, unknown>;
    [key: string]: unknown;
}

export function buski(client: BursaClient) {
    return {
        /** BUSKİ anlık baraj doluluk oranlarını döndürür. */
        getBarajDolulukAnlik(requestOptions?: RequestOptions<BuskiBarajResponse>): Promise<BuskiBarajResponse> {
            return client.get<BuskiBarajResponse>("bbbAcikVeri_Buski/baraj", undefined, requestOptions);
        },

        /** BUSKİ günlük baraj doluluk oranlarını döndürür. */
        getBarajDolulukGunluk(requestOptions?: RequestOptions<BuskiBarajResponse>): Promise<BuskiBarajResponse> {
            return client.get<BuskiBarajResponse>(
                "bbbAcikVeri_Buski/baraj/dolulukOrani/gunluk",
                undefined,
                requestOptions,
            );
        },

        /** BUSKİ aylık baraj doluluk oranlarını döndürür. */
        getBarajDolulukAylik(requestOptions?: RequestOptions<BuskiBarajResponse>): Promise<BuskiBarajResponse> {
            return client.get<BuskiBarajResponse>(
                "bbbAcikVeri_Buski/baraj/dolulukOrani/aylik",
                undefined,
                requestOptions,
            );
        },

        /** BUSKİ yıllık baraj doluluk oranlarını döndürür. */
        getBarajDolulukYillik(requestOptions?: RequestOptions<BuskiBarajResponse>): Promise<BuskiBarajResponse> {
            return client.get<BuskiBarajResponse>(
                "bbbAcikVeri_Buski/baraj/dolulukOrani/yillik",
                undefined,
                requestOptions,
            );
        },

        /** BUSKİ barajlardan verilen günlük su miktarlarını döndürür. */
        getBarajVerilenSuGunluk(requestOptions?: RequestOptions<any>): Promise<any> {
            return client.get(
                "bbbAcikVeri_Buski/buskibarajverilensu/buskibarajverilensulistesi/gunluk",
                undefined,
                requestOptions,
            );
        },

        /** BUSKİ barajlardan verilen aylık su miktarlarını döndürür. */
        getBarajVerilenSuAylik(requestOptions?: RequestOptions<any>): Promise<any> {
            return client.get(
                "bbbAcikVeri_Buski/buskibarajverilensu/buskibarajverilensulistesi/aylik",
                undefined,
                requestOptions,
            );
        },

        /** BUSKİ barajlardan verilen yıllık su miktarlarını döndürür. */
        getBarajVerilenSuYillik(requestOptions?: RequestOptions<any>): Promise<any> {
            return client.get(
                "bbbAcikVeri_Buski/buskibarajverilensu/buskibarajverilensulistesi/yillik",
                undefined,
                requestOptions,
            );
        },

        /** BUSKİ ilçe bazlı abone sayılarını döndürür. */
        getAboneSayilari(requestOptions?: RequestOptions<any>): Promise<any> {
            return client.get(
                "bbbAcikVeri_Buski/buskiabonesayisi/buskiilcebazliabonesayisilistesi",
                undefined,
                requestOptions,
            );
        },

        /** BUSKİ hizmet noktalarını listeler. */
        getHizmetNoktalari(requestOptions?: RequestOptions<any>): Promise<any> {
            return client.get(
                "bbbAcikVeri_Buski/buskihizmetnoktasi/buskihizmetnoktasilistesi",
                undefined,
                requestOptions,
            );
        },

        /** BUSKİ planlı/anlık su kesintilerini döndürür. */
        getSuKesintileri(requestOptions?: RequestOptions<any>): Promise<any> {
            return client.get("bbbAcikVeri_Buski/buskisukesintisi/sukesintisilistesi", undefined, requestOptions);
        },
    };
}
