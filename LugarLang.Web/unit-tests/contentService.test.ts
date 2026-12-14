
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getContent } from "../src/services/contentService";
import type { ContentBundle } from "../src/types/content";

const WORKER_BASE =
    "https://lugarlang-photo-cache.fernandicokenrich.workers.dev";

const RENDER_PHOTO =
    "https://lugarlang-api.onrender.com/photos/example.jpg";

describe("getContent", () => {
    const fetchMock = vi.fn();

    const bundle: ContentBundle = {
        categories: [],
        places: [
            {
                id: "place-1",
                name: "Test Place",
                category: "Food",
                categoryId: "food",
                region: "Northern Mindanao",
                province: "Misamis Oriental",
                city: "Cagayan de Oro",
                latitude: 8.48,
                longitude: 124.64,
                imageUrl: RENDER_PHOTO,
                isFeatured: true,
                featuredOrder: 1,
                photos: [
                    RENDER_PHOTO,
                    "https://example.com/external-photo.jpg",
                ],
                contacts: {
                    facebook: null,
                    instagram: null,
                    whatsApp: null,
                    phoneNumber: null,
                },
                description: "Test description",
            },
        ],
        regions: [
            {
                name: "Northern Mindanao",
                photo: RENDER_PHOTO,
            },
        ],
    };

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal("fetch", fetchMock);

        fetchMock.mockResolvedValue({
            ok: true,
            json: async () => bundle,
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("fetches content from the Render API", async () => {
        await getContent();

        expect(fetchMock).toHaveBeenCalledWith(
            "https://lugarlang-api.onrender.com/api/content"
        );
    });

    it("rewrites place image URLs to the Cloudflare Worker", async () => {
        const result = await getContent();

        expect(result.places[0].imageUrl).toBe(
            `${WORKER_BASE}/photos/example.jpg`
        );

        expect(result.places[0].photos[0]).toBe(
            `${WORKER_BASE}/photos/example.jpg`
        );
    });

    it("preserves external image URLs", async () => {
        const result = await getContent();

        expect(result.places[0].photos[1]).toBe(
            "https://example.com/external-photo.jpg"
        );
    });

    it("preserves malformed photo URLs", async () => {
        const malformedUrl = "http://[";

        const bundleWithMalformedUrl: ContentBundle = {
            ...bundle,
            places: bundle.places.map(place => ({
                ...place,
                photos: [malformedUrl],
            })),
        };

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => bundleWithMalformedUrl,
        });

        const result = await getContent();

        expect(result.places[0].photos[0]).toBe(malformedUrl);
    });

    it("rewrites region photos", async () => {
        const result = await getContent();

        expect(result.regions[0].photo).toBe(
            `${WORKER_BASE}/photos/example.jpg`
        );
    });

    it("preserves null place image URLs", async () => {
        const bundleWithNullImage: ContentBundle = {
            ...bundle,
            places: bundle.places.map(place => ({
                ...place,
                imageUrl: null,
            })),
        };

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => bundleWithNullImage,
        });

        const result = await getContent();

        expect(result.places[0].imageUrl).toBeNull();
    });

    it("does not modify the original content bundle", async () => {
        const originalImageUrl = bundle.places[0].imageUrl;

        await getContent();

        expect(bundle.places[0].imageUrl).toBe(originalImageUrl);
    });

    it("throws when the content API returns an error", async () => {
        fetchMock.mockResolvedValueOnce({
            ok: false,
            status: 500,
        });

        await expect(getContent()).rejects.toThrow(
            "Failed to retrieve LugarLang content: HTTP 500"
        );
    });
});
