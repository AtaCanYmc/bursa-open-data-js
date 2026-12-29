import { BursaClient, RequestOptions } from "../client.js";
import { GeoJSONFeatureCollection } from "../common/utils/geojson.js";

export function turizm(client: BursaClient) {
    return {
        getMuzeler(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acik_veri_turizm/muzeler", undefined, requestOptions);
        },
        getKutuphaneler(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acik_veri_turizm/kutuphaneler", undefined, requestOptions);
        },
        getParklar(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acik_veri_turizm/parklar", undefined, requestOptions);
        },
        getPlajlar(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acik_veri_turizm/plajlar", undefined, requestOptions);
        },
        getTarihiHamamlar(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acik_veri_turizm/tarihi_hamamlar", undefined, requestOptions);
        },
        getHanlarVeCarsilar(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/hanlar_ve_carsilar",
                undefined,
                requestOptions,
            );
        },
        getCamilerVeTurbeler(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/camiler_ve_turbeler",
                undefined,
                requestOptions,
            );
        },
        getTermalKaplicalar(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/termal_ilicalar_ve_kaplicalar",
                undefined,
                requestOptions,
            );
        },
        getLezzetDuraklari(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/bursanin_lezzet_duraklari",
                undefined,
                requestOptions,
            );
        },
        getUnescoMirasAlanlari(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/unesco_dunya_miras_alanlari",
                undefined,
                requestOptions,
            );
        },
        getSanalTurlar(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/360_derece_bursa_sanal_turlari",
                undefined,
                requestOptions,
            );
        },
        getKongreVeKulturMerkezleri(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/kongre_ve_kultur_merkezleri",
                undefined,
                requestOptions,
            );
        },
        getPiknikAlanlari(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acik_veri_turizm/piknik_alanlari", undefined, requestOptions);
        },
        getMaceraSporlari(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acik_veri_turizm/macera_sporlari", undefined, requestOptions);
        },
        getKiliseVeHavralar(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/kilise_ve_havralar",
                undefined,
                requestOptions,
            );
        },
        getArkeolojikAlanlar(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/arkeolojik_alanlar",
                undefined,
                requestOptions,
            );
        },
        getTiyatrolar(requestOptions?: RequestOptions<GeoJSONFeatureCollection>): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acik_veri_turizm/tiyatrolar", undefined, requestOptions);
        },
        getKaleVeKopruler(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>("acik_veri_turizm/kale_ve_kopruler", undefined, requestOptions);
        },
        getSimgeselEserler(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/sehrin_simgesel_ozellikleri",
                undefined,
                requestOptions,
            );
        },
        getUludagDogalGuzellikler(
            requestOptions?: RequestOptions<GeoJSONFeatureCollection>,
        ): Promise<GeoJSONFeatureCollection> {
            return client.get<GeoJSONFeatureCollection>(
                "acik_veri_turizm/uludag_dogal_guzellikler",
                undefined,
                requestOptions,
            );
        },
    };
}
