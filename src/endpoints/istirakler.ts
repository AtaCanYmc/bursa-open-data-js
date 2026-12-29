import { BursaClient, RequestOptions } from "../client.js";

export function istirakler(client: BursaClient) {
    return {
        /** BESAŞ ekmek bayilerini listeler. */
        getBesasBayileri(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>("bbbAcikVeri_Besas/besasbayi/besasbayilistesi", undefined, requestOptions);
        },

        /** BURFAŞ sosyal tesislerini listeler. */
        getBurfasSosyalTesisler(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>(
                "bbbAcikVeri_Burfas/burfassosyaltesis/burfassosyaltesislistesi",
                undefined,
                requestOptions,
            );
        },

        /** BURFAŞ menü listesini döndürür. */
        getBurfasMenuler(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>("bbbAcikVeri_Burfas/burfasmenu/burfasmenulistesi", undefined, requestOptions);
        },

        /** BURULAŞ / BBBUS duyurularını döndürür. */
        getBurulasDuyurular(requestOptions?: RequestOptions<any[]>): Promise<any[]> {
            return client.get<any[]>("bbbAcikVeri_Burulas/bbbus/bbbusduyurulistesi", undefined, requestOptions);
        },
    };
}
