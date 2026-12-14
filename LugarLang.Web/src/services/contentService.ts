
import type { ContentBundle, ContentVersion } from "../types/content";

import type {
    RoutePlanRequest,
    RoutePlanResponse,
} from "../types/routing";

const API_BASE_URL = "https://lugarlang-api.onrender.com";

const PHOTO_ORIGIN = "https://lugarlang-api.onrender.com";
const PHOTO_BASE_URL =
    "https://lugarlang-photo-cache.fernandicokenrich.workers.dev";

// Use the local API while developing the web app.
// Use the deployed Render API in production.
const ROUTING_API_BASE_URL = import.meta.env.DEV
    ? "http://localhost:5092"
    : API_BASE_URL;

function rewritePhotoUrl(photoUrl: string): string {
    try {
        const url = new URL(photoUrl);

        if (
            url.origin !== PHOTO_ORIGIN ||
            !url.pathname.startsWith("/photos/")
        ) {
            return photoUrl;
        }

        return `${PHOTO_BASE_URL}${url.pathname}${url.search}${url.hash}`;
    } catch {
        return photoUrl;
    }
}

function rewriteContentPhotoUrls(bundle: ContentBundle): ContentBundle {
    return {
        ...bundle,
        places: bundle.places.map(place => ({
            ...place,
            imageUrl: place.imageUrl
                ? rewritePhotoUrl(place.imageUrl)
                : null,
            photos: place.photos.map(rewritePhotoUrl),
        })),
        regions: bundle.regions.map(region => ({
            ...region,
            photo: rewritePhotoUrl(region.photo),
        })),
    };
}

export async function getContent(): Promise<ContentBundle> {
    const response = await fetch(`${API_BASE_URL}/api/content`);

    if (!response.ok) {
        throw new Error(
            `Failed to retrieve LugarLang content: HTTP ${response.status}`
        );
    }

    const bundle = await response.json() as ContentBundle;

    return rewriteContentPhotoUrls(bundle);
}

export async function getContentVersion(): Promise<ContentVersion> {
    const response = await fetch(`${API_BASE_URL}/api/content/version`);

    if (!response.ok) {
        throw new Error(
            `Failed to retrieve LugarLang content version: HTTP ${response.status}`
        );
    }

    return response.json() as Promise<ContentVersion>;
}

export async function planRoutes(
    request: RoutePlanRequest
): Promise<RoutePlanResponse> {
    const response = await fetch(
        `${ROUTING_API_BASE_URL}/api/routes/plan`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(request),
        }
    );

    if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
            `Route planning failed: HTTP ${response.status}. ${errorText}`
        );
    }

    return response.json() as Promise<RoutePlanResponse>;
}
