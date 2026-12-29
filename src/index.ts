import { BursaClient, BursaClientOptions } from "./client.js";
import { CacheProvider } from "./common/cache/memoryCache.js";
import { belediye } from "./endpoints/belediye.js";
import { buski } from "./endpoints/buski.js";
import { cbs } from "./endpoints/cbs.js";
import { ckan } from "./endpoints/ckan.js";
import { istirakler } from "./endpoints/istirakler.js";
import { turizm } from "./endpoints/turizm.js";

export class BursaAPI {
    private readonly client: BursaClient;

    public readonly ckan;
    public readonly buski;
    public readonly belediye;
    public readonly turizm;
    public readonly cbs;
    public readonly istirakler;

    constructor(baseUrlOrOptions?: string | BursaClientOptions) {
        this.client = new BursaClient(baseUrlOrOptions);

        this.ckan = ckan(this.client);
        this.buski = buski(this.client);
        this.belediye = belediye(this.client);
        this.turizm = turizm(this.client);
        this.cbs = cbs(this.client);
        this.istirakler = istirakler(this.client);
    }

    get cache(): CacheProvider | undefined {
        return this.client.cache;
    }

    clearCache(): void {
        this.client.clearCache();
    }
}

export {
    BursaClient,
    BursaClientOptions,
    BursaLogger,
    RequestOptions,
    QueryParams,
    FetchLike,
    BrowserTransportMode,
    CacheMode,
    BursaRequestContext,
    BursaResponseContext,
    BursaErrorContext,
    BursaInterceptors,
    CsvRequestOptions,
} from "./client.js";
export { MemoryCache, MemoryCacheOptions, CacheProvider } from "./common/cache/memoryCache.js";
export {
    BursaError,
    ApiError,
    TimeoutError,
    NetworkError,
    AbortError,
    ValidationError,
    isAbortError,
} from "./common/errors/index.js";
export {
    RetryConfig,
    DEFAULT_RETRY_CONFIG,
    executeWithRetry,
    parseRetryAfter,
    calculateBackoff,
    isRetryableError,
} from "./common/retry/retryMiddleware.js";
export {
    checkApiHealth,
    checkEndpointHealth,
    detectSchemaDrift,
    DEFAULT_HEALTH_PROBES,
    HealthProbe,
    HealthReport,
    EndpointHealthResult,
    HealthStatus,
    HealthCheckOptions,
    SchemaDriftResult,
} from "./common/monitoring/healthCheck.js";
export {
    createMockClient,
    MockRoute,
    MockRouteMatcher,
    MockRouteResponse,
    MockClientResult,
} from "./common/testing/mockClient.js";
export {
    paginatePackages,
    paginateDatastore,
    collectPages,
    PaginatePackagesOptions,
    PaginateDatastoreOptions,
} from "./common/utils/pagination.js";
export { streamCSVRows, streamDatastoreNDJSON, StreamCsvOptions } from "./common/utils/streaming.js";
export {
    createObjectValidator,
    createArrayValidator,
    assertObject,
    assertArray,
    isPlainObject,
    ResponseValidator,
    FieldType,
    FieldRule,
    ObjectSchema,
} from "./common/utils/validation.js";
export { parseCsvLine, parseCsvRow, parseCsvRecords, coerceCsvCell, CsvParseOptions } from "./common/utils/csv.js";
export {
    toGeoJSON,
    toGeoJSONFeature,
    extractCoordinates,
    normalizeCoordinate,
    GeoJSONFeatureCollection,
    GeoJSONFeature,
    GeoJSONPoint,
    GeoJSONPosition,
} from "./common/utils/geojson.js";
export { CKANQueryBuilder } from "./endpoints/ckanQueryBuilder.js";
export * from "./endpoints/ckan.js";
export * from "./endpoints/buski.js";
export * from "./endpoints/belediye.js";
export * from "./endpoints/turizm.js";
export * from "./endpoints/cbs.js";
export * from "./endpoints/istirakler.js";
export { PACKAGE_VERSION } from "./version.js";
