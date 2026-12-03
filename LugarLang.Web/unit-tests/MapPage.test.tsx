import { fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import MapPage from '../src/pages/MapPage'
import { planRoutes } from '../src/services/contentService'
import type { RouteJourney, RoutePlanResponse } from '../src/types/routing'
import { testContent } from '../tests/fixtures/content'

vi.mock('../src/components/LugarMap', () => ({
    default: ({
        places,
        onFocusPlace,
        onSelectPlace,
    }: {
        places: typeof testContent.places
        onFocusPlace: (place: typeof testContent.places[number]) => void
        onSelectPlace: (place: typeof testContent.places[number]) => void
    }) => (
        <div data-testid="mock-lugar-map">
            {places.map(place => (
                <div key={place.id}>
                    <button
                        type="button"
                        onClick={() => onFocusPlace(place)}
                    >
                        Focus {place.name}
                    </button>
                    <button
                        type="button"
                        onClick={() => onSelectPlace(place)}
                    >
                        Map details {place.name}
                    </button>
                </div>
            ))}
        </div>
    ),
}))

vi.mock('../src/services/contentService', () => ({
    planRoutes: vi.fn(),
}))

const onSelectPlace = vi.fn()

const testJourney: RouteJourney = {
    journeyNumber: 1,
    numberOfRides: 1,
    numberOfTransfers: 0,
    totalWalkingDistanceMeters: 250,
    totalRideDistanceMeters: 1000,
    totalTravelDistanceMeters: 1250,
    legs: [],
    walkingSegments: [],
}

const secondJourney: RouteJourney = {
    ...testJourney,
    journeyNumber: 2,
    numberOfRides: 2,
    numberOfTransfers: 1,
    totalWalkingDistanceMeters: 1200,
    totalRideDistanceMeters: 3000,
    totalTravelDistanceMeters: 4200,
}

const successfulRouteResponse: RoutePlanResponse = {
    journeyCount: 1,
    journeys: [testJourney],
}

describe('MapPage', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(planRoutes).mockResolvedValue(successfulRouteResponse)
    })

    it('renders the map and route planner', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        expect(screen.getByTestId('mock-lugar-map')).toBeInTheDocument()
        expect(screen.getByLabelText('Destination')).toBeInTheDocument()
    })

    it('uses the initial destination when one is provided', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
                initialDestinationId="cucina-higala"
            />
        )

        expect(screen.getByLabelText('Destination')).toHaveValue(
            'cucina-higala'
        )
    })

    it('starts without a selected destination by default', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        expect(screen.getByLabelText('Destination')).toHaveValue('')
    })



    it('filters places by search term', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Search places'), {
            target: { value: 'Cucina' },
        })

        expect(screen.getByText('Cucina Higala')).toBeInTheDocument()
        expect(screen.queryByText('Test Food Place')).not.toBeInTheDocument()
        expect(screen.queryByText('Test Office')).not.toBeInTheDocument()

        expect(
            document.querySelector('.map-place-count strong')
        ).toHaveTextContent('1')
    })

    it('searches place details without case sensitivity', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Search places'), {
            target: { value: 'MISAMIS' },
        })

        expect(screen.getAllByText('Cucina Higala')).toHaveLength(1)
        expect(screen.getByText('Test Food Place')).toBeInTheDocument()
        expect(screen.getByText('Test Office')).toBeInTheDocument()
    })

    it('filters places by category', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(
            screen.getByLabelText('Filter places by category'),
            { target: { value: 'Offices' } }
        )

        expect(screen.getByText('Test Office')).toBeInTheDocument()
        expect(screen.queryByText('Cucina Higala')).not.toBeInTheDocument()
        expect(screen.queryByText('Test Food Place')).not.toBeInTheDocument()
    })

    it('shows an empty state and clears filters when no places match', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Search places'), {
            target: { value: 'No matching place' },
        })

        expect(screen.getByText('No places found')).toBeInTheDocument()
        expect(screen.getByText('No places to display')).toBeInTheDocument()

        fireEvent.click(screen.getAllByRole('button', {
            name: 'Clear filters',
        })[0])

        expect(screen.getByText('Cucina Higala')).toBeInTheDocument()
        expect(screen.getByText('Test Food Place')).toBeInTheDocument()
        expect(screen.getByText('Test Office')).toBeInTheDocument()
    })

    it('displays place photos and missing-location fallbacks', () => {
        const places = testContent.places.map((place, index) => {
            if (index === 0) {
                return {
                    ...place,
                    photos: ['https://example.com/cucina.jpg'],
                }
            }

            if (index === 1) {
                return {
                    ...place,
                    city: '',
                    province: '',
                }
            }

            return place
        })

        render(
            <MapPage
                places={places}
                onSelectPlace={onSelectPlace}
            />
        )

        expect(
            screen.getByRole('img', { name: 'Cucina Higala' })
        ).toHaveAttribute('src', 'https://example.com/cucina.jpg')

        expect(screen.getByText('Location not specified')).toBeInTheDocument()
    })

    it('marks a place as focused when selected from the results', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        const placeCard = screen
            .getByRole('heading', { name: 'Cucina Higala' })
            .closest('article')

        expect(placeCard).not.toBeNull()

        const placeButton = placeCard?.querySelector<HTMLButtonElement>(
            '.map-result-main'
        )

        expect(placeButton).not.toBeNull()

        fireEvent.click(placeButton as HTMLButtonElement)

        expect(placeButton).toHaveAttribute('aria-pressed', 'true')
        expect(
            within(placeCard as HTMLElement).getByText('Selected')
        ).toBeInTheDocument()
    })

    it('focuses a place selected from the map', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.click(screen.getByRole('button', {
            name: 'Focus Test Office',
        }))

        const placeCard = screen
            .getByRole('heading', { name: 'Test Office' })
            .closest('article')

        expect(placeCard).not.toBeNull()

        const placeButton = placeCard?.querySelector<HTMLButtonElement>(
            '.map-result-main'
        )

        expect(placeButton).not.toBeNull()
        expect(placeButton).toHaveAttribute('aria-pressed', 'true')
    })

    it('opens place details when selected from the results', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        const placeCard = screen
            .getByRole('heading', { name: 'Cucina Higala' })
            .closest('article')

        expect(placeCard).not.toBeNull()

        fireEvent.click(
            within(placeCard as HTMLElement).getByRole('button', {
                name: 'View details →',
            })
        )

        expect(onSelectPlace).toHaveBeenCalledWith(testContent.places[0])
    })

    it('opens place details when selected from the map', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.click(screen.getByRole('button', {
            name: 'Map details Test Office',
        }))

        expect(onSelectPlace).toHaveBeenCalledWith(testContent.places[2])
    })

    it('disables route planning until different places are selected', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        const findRoutesButton = screen.getByRole('button', {
            name: 'Find routes',
        })

        expect(findRoutesButton).toBeDisabled()

        fireEvent.change(screen.getByLabelText('Starting point'), {
            target: { value: 'cucina-higala' },
        })

        expect(findRoutesButton).toBeDisabled()

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'cucina-higala' },
        })

        expect(findRoutesButton).toBeDisabled()

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-office' },
        })

        expect(findRoutesButton).toBeEnabled()
    })

    it('plans a journey and displays its distance information', async () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Starting point'), {
            target: { value: 'cucina-higala' },
        })

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-office' },
        })

        fireEvent.click(screen.getByRole('button', {
            name: 'Find routes',
        }))

        expect(await screen.findByText('Available journeys')).toBeInTheDocument()

        expect(planRoutes).toHaveBeenCalledWith({
            fromLatitude: testContent.places[0].latitude,
            fromLongitude: testContent.places[0].longitude,
            toLatitude: testContent.places[2].latitude,
            toLongitude: testContent.places[2].longitude,
            maximumWalkingDistanceMeters: 500,
        })

        expect(screen.getByText('1 journey found')).toBeInTheDocument()
        expect(screen.getByText('Walk: 250 m')).toBeInTheDocument()
        expect(screen.getByText('Ride: 1.00 km')).toBeInTheDocument()
        expect(screen.getByText('Total distance: 1.25 km')).toBeInTheDocument()
    })

    it('disables route planning while a request is pending', async () => {
        let resolvePlan!: (response: RoutePlanResponse) => void

        const pendingRequest = new Promise<RoutePlanResponse>(resolve => {
            resolvePlan = resolve
        })

        vi.mocked(planRoutes).mockReturnValue(pendingRequest)

        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Starting point'), {
            target: { value: 'cucina-higala' },
        })

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-office' },
        })

        fireEvent.click(screen.getByRole('button', {
            name: 'Find routes',
        }))

        const findRoutesButton = screen.getByRole('button', {
            name: 'Finding routes...',
        })

        expect(findRoutesButton).toBeDisabled()

        resolvePlan(successfulRouteResponse)

        expect(
            await screen.findByText('Available journeys')
        ).toBeInTheDocument()
    })

    it('displays an error when route planning fails', async () => {
        vi.mocked(planRoutes).mockRejectedValue(
            new Error('Route service unavailable')
        )

        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Starting point'), {
            target: { value: 'cucina-higala' },
        })

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-office' },
        })

        fireEvent.click(screen.getByRole('button', {
            name: 'Find routes',
        }))

        expect(
            await screen.findByText('Route service unavailable')
        ).toBeInTheDocument()

        expect(
            screen.queryByText('Available journeys')
        ).not.toBeInTheDocument()
    })

    it('displays the fallback error for a non-Error rejection', async () => {
        vi.mocked(planRoutes).mockRejectedValue('unexpected failure')

        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Starting point'), {
            target: { value: 'cucina-higala' },
        })

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-office' },
        })

        fireEvent.click(screen.getByRole('button', {
            name: 'Find routes',
        }))

        expect(
            await screen.findByText('Unable to plan this journey.')
        ).toBeInTheDocument()
    })

    it('displays a message when the route response contains no journeys', async () => {
        vi.mocked(planRoutes).mockResolvedValue({
            journeyCount: 0,
            journeys: [],
        })

        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Starting point'), {
            target: { value: 'cucina-higala' },
        })

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-office' },
        })

        fireEvent.click(screen.getByRole('button', {
            name: 'Find routes',
        }))

        expect(
            await screen.findByText(/No journeys were found/)
        ).toBeInTheDocument()
    })

    it('allows the user to select between journey results', async () => {
        vi.mocked(planRoutes).mockResolvedValue({
            journeyCount: 2,
            journeys: [testJourney, secondJourney],
        })

        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Starting point'), {
            target: { value: 'cucina-higala' },
        })

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-office' },
        })

        fireEvent.click(screen.getByRole('button', {
            name: 'Find routes',
        }))

        expect(await screen.findByText('2 journeys found')).toBeInTheDocument()

        const secondJourneyButton = screen.getByRole('button', {
            name: /Journey 2/,
        })

        fireEvent.click(secondJourneyButton)

        expect(secondJourneyButton).toHaveAttribute('aria-pressed', 'true')
        expect(secondJourneyButton).toHaveTextContent('2 rides')
        expect(secondJourneyButton).toHaveTextContent('1 transfer')
        expect(secondJourneyButton).toHaveTextContent('Walk: 1.20 km')
    })

    it('clears route results when the user changes a route endpoint', async () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Starting point'), {
            target: { value: 'cucina-higala' },
        })

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-office' },
        })

        fireEvent.click(screen.getByRole('button', {
            name: 'Find routes',
        }))

        expect(await screen.findByText('Available journeys')).toBeInTheDocument()

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-food-place' },
        })

        expect(
            screen.queryByText('Available journeys')
        ).not.toBeInTheDocument()
    })

    it('clears route results when the Clear button is clicked', async () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.change(screen.getByLabelText('Starting point'), {
            target: { value: 'cucina-higala' },
        })

        fireEvent.change(screen.getByLabelText('Destination'), {
            target: { value: 'test-office' },
        })

        fireEvent.click(screen.getByRole('button', {
            name: 'Find routes',
        }))

        expect(await screen.findByText('Available journeys')).toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', {
            name: 'Clear',
        }))

        await waitFor(() => {
            expect(
                screen.queryByText('Available journeys')
            ).not.toBeInTheDocument()
        })
    })

    it('minimizes and restores the route planner', () => {
        render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        fireEvent.click(screen.getByRole('button', {
            name: 'Minimize planner',
        }))

        expect(
            screen.getByRole('button', {
                name: 'Restore journey planner',
            })
        ).toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', {
            name: 'Restore journey planner',
        }))

        expect(
            screen.getByRole('button', {
                name: 'Minimize planner',
            })
        ).toBeInTheDocument()
    })


    it('moves the route planner when its header is dragged', () => {
        const { container } = render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        const host = container.querySelector(
            '.route-planner-host'
        ) as HTMLElement

        const panel = container.querySelector(
            '.route-planner-floating'
        ) as HTMLElement

        const header = container.querySelector(
            '.route-planner-floating-header'
        ) as HTMLElement

        vi.spyOn(host, 'getBoundingClientRect').mockReturnValue({
            left: 0,
            top: 0,
            right: 1000,
            bottom: 800,
            width: 1000,
            height: 800,
            x: 0,
            y: 0,
            toJSON: () => ({}),
        })

        vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue({
            left: 500,
            top: 150,
            right: 800,
            bottom: 350,
            width: 300,
            height: 200,
            x: 500,
            y: 150,
            toJSON: () => ({}),
        })

        Object.defineProperty(panel, 'offsetWidth', {
            configurable: true,
            value: 300,
        })

        Object.defineProperty(panel, 'offsetHeight', {
            configurable: true,
            value: 200,
        })

        fireEvent.pointerDown(header, {
            button: 0,
            pointerId: 1,
            clientX: 100,
            clientY: 100,
        })

        expect(panel.style.right).toBe('200px')
        expect(panel.style.top).toBe('150px')

        fireEvent.pointerMove(window, {
            pointerId: 1,
            clientX: 150,
            clientY: 130,
        })

        expect(panel.style.right).toBe('150px')
        expect(panel.style.top).toBe('180px')

        fireEvent.pointerUp(window, {
            pointerId: 1,
        })
    })

    it('ignores pointer movements from a different pointer', () => {
        const { container } = render(
            <MapPage
                places={testContent.places}
                onSelectPlace={onSelectPlace}
            />
        )

        const host = container.querySelector(
            '.route-planner-host'
        ) as HTMLElement

        const panel = container.querySelector(
            '.route-planner-floating'
        ) as HTMLElement

        const header = container.querySelector(
            '.route-planner-floating-header'
        ) as HTMLElement

        vi.spyOn(host, 'getBoundingClientRect').mockReturnValue({
            left: 0,
            top: 0,
            right: 1000,
            bottom: 800,
            width: 1000,
            height: 800,
            x: 0,
            y: 0,
            toJSON: () => ({}),
        })

        vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue({
            left: 500,
            top: 150,
            right: 800,
            bottom: 350,
            width: 300,
            height: 200,
            x: 500,
            y: 150,
            toJSON: () => ({}),
        })

        fireEvent.pointerDown(header, {
            button: 0,
            pointerId: 1,
            clientX: 100,
            clientY: 100,
        })

        fireEvent.pointerMove(window, {
            pointerId: 2,
            clientX: 200,
            clientY: 200,
        })

        expect(panel.style.right).toBe('200px')
        expect(panel.style.top).toBe('150px')

        fireEvent.pointerUp(window, {
            pointerId: 1,
        })
    })

})
