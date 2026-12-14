import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import App from '../src/App'
import { getContent } from '../src/services/contentService'
import type { ContentBundle } from '../src/types/content'
import { testContent } from '../tests/fixtures/content'

vi.mock('../src/services/contentService', () => ({
    getContent: vi.fn(),
}))

vi.mock('../src/pages/PlaceDetails', () => ({
    default: ({
        place,
        onBack,
    }: {
        place: { name: string }
        onBack: () => void
    }) => (
        <section>
            <h1>{place.name}</h1>
            <button type="button" onClick={onBack}>
                Back to Discover
            </button>
        </section>
    ),
}))

vi.mock('../src/pages/MapPage', () => ({
    default: () => <div data-testid="mock-map-page">Mock map</div>,
}))

vi.mock('../src/components/HeroBillboard', () => ({
    default: ({
        places,
        onViewDetails,
    }: {
        places: typeof testContent.places
        onViewDetails: (place: typeof testContent.places[number]) => void
    }) => (
        <section>
            <p>Mock hero billboard</p>
            {places[0] && (
                <button
                    type="button"
                    onClick={() => onViewDetails(places[0])}
                >
                    Open featured place
                </button>
            )}
        </section>
    ),
}))

vi.mock('../src/components/PlaceRow', () => ({
    default: ({
        title,
        places,
        onSelectPlace,
    }: {
        title: string
        places: typeof testContent.places
        onSelectPlace: (place: typeof testContent.places[number]) => void
    }) => (
        <section>
            <h2>{title}</h2>
            {places.map(place => (
                <button
                    key={place.id}
                    type="button"
                    onClick={() => onSelectPlace(place)}
                >
                    {place.name}
                </button>
            ))}
        </section>
    ),
}))

const appContent: ContentBundle = {
    ...testContent,
    regions: [
        ...testContent.regions,
        { name: 'Central Visayas', photo: '' },
    ],
    places: [
        ...testContent.places.map((place, index) => ({
            ...place,
            isFeatured: index === 0,
            featuredOrder: index + 1,
        })),
        {
            ...testContent.places[2],
            id: 'central-visayas-office',
            name: 'Central Visayas Office',
            region: 'Central Visayas',
        },
    ],
}

describe('App', () => {
    beforeEach(() => {
        vi.mocked(getContent).mockResolvedValue(appContent)
    })

    it('displays the loading message while content is being fetched', () => {
        vi.mocked(getContent).mockReturnValue(new Promise(() => { }))

        render(<App />)

        expect(
            screen.getByText('Loading LugarLang content...')
        ).toBeInTheDocument()
    })

    it('loads and displays the selected region and its places', async () => {
        render(<App />)

        expect(
            await screen.findByRole('heading', {
                name: 'Welcome to Northern Mindanao',
            })
        ).toBeInTheDocument()

        expect(screen.getByText('Cucina Higala')).toBeInTheDocument()
        expect(screen.getByText('Test Food Place')).toBeInTheDocument()
        expect(getContent).toHaveBeenCalledTimes(1)
    })

    it('displays an error when content loading fails', async () => {
        const consoleError = vi
            .spyOn(console, 'error')
            .mockImplementation(() => { })

        vi.mocked(getContent).mockRejectedValue(
            new Error('Unable to connect to the API')
        )

        render(<App />)

        expect(
            await screen.findByText(
                "We couldn't load the latest LugarLang content."
            )
        ).toBeInTheDocument()

        expect(
            screen.getByText('Unable to connect to the API')
        ).toBeInTheDocument()

        consoleError.mockRestore()
    })

    it('switches between Discover, Map, and Ride tabs', async () => {
        render(<App />)

        await screen.findByRole('heading', {
            name: 'Welcome to Northern Mindanao',
        })

        fireEvent.click(screen.getByRole('button', { name: /Map/ }))

        expect(
            await screen.findByTestId('mock-map-page')
        ).toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: /Ride/ }))

        expect(
            screen.getByRole('heading', { name: 'Ride Hailing' })
        ).toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: /Discover/ }))

        expect(
            screen.getByRole('heading', {
                name: 'Welcome to Northern Mindanao',
            })
        ).toBeInTheDocument()
    })

    it('allows the user to switch to another available region', async () => {
        render(<App />)

        await screen.findByRole('heading', {
            name: 'Welcome to Northern Mindanao',
        })

        fireEvent.click(
            screen.getByRole('button', { name: 'See other regions' })
        )

        fireEvent.click(
            screen.getByRole('button', { name: 'Central Visayas' })
        )

        expect(
            screen.getByRole('heading', {
                name: 'Welcome to Central Visayas',
            })
        ).toBeInTheDocument()

        expect(
            screen.getByRole('button', { name: 'Central Visayas Office' })
        ).toBeInTheDocument()
    })

    it('opens and closes place details', async () => {
        render(<App />)

        await screen.findByRole('heading', {
            name: 'Welcome to Northern Mindanao',
        })

        fireEvent.click(
            screen.getByRole('button', { name: 'Open featured place' })
        )

        expect(
            screen.getByRole('heading', { name: 'Cucina Higala' })
        ).toBeInTheDocument()

        fireEvent.click(
            screen.getByRole('button', { name: 'Back to Discover' })
        )

        expect(
            screen.getByRole('heading', {
                name: 'Welcome to Northern Mindanao',
            })
        ).toBeInTheDocument()
    })
})
