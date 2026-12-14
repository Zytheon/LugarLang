import { lazy, Suspense, useEffect, useState } from 'react'
import './App.css'

import { getContent } from './services/contentService'
import type { ContentBundle, Place } from './types/content'

import PlaceDetails from './pages/PlaceDetails'
import HeroBillboard from './components/HeroBillboard'
import PlaceRow from './components/PlaceRow'

type CurrentPage = 'discover' | 'map' | 'ride'

// Category rows with fewer places than this are hidden.
// Raise it (for example to 3) once you have more content.
const MIN_ROW_PLACES = 1

// Maximum number of featured places the hero rotates through.
const MAX_HERO_PLACES = 5

const MapPage = lazy(() => import('./pages/MapPage'))

function App() {
    const [content, setContent] = useState<ContentBundle | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [selectedPlace, setSelectedPlace] =
        useState<Place | null>(null)

    const [currentPage, setCurrentPage] =
        useState<CurrentPage>('discover')

    const [scrolled, setScrolled] = useState(false)
    const [heroIndex, setHeroIndex] = useState(0)

    const [selectedRegionName, setSelectedRegionName] =
        useState('Northern Mindanao')

    const [regionMenuOpen, setRegionMenuOpen] = useState(false)

    // Load content from the LugarLang API
    useEffect(() => {
        async function loadContent() {
            try {
                setLoading(true)
                setError(null)

                const data = await getContent()
                setContent(data)
            } catch (err) {
                console.error('LugarLang content error:', err)

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Unable to load LugarLang content.'
                )
            } finally {
                setLoading(false)
            }
        }

        loadContent()
    }, [])

    // Make the top bar solid once the page has scrolled
    useEffect(() => {
        function handleScroll() {
            setScrolled(window.scrollY > 40)
        }

        handleScroll()
        window.addEventListener('scroll', handleScroll, { passive: true })

        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    // Get the selected region
    const selectedRegion =
        content?.regions.find(
            region => region.name === selectedRegionName
        ) ?? content?.regions[0]

    // Only regions that have at least one place can be chosen
    const allPlaces = content?.places ?? []

    const availableRegions =
        content?.regions.filter(region =>
            allPlaces.some(place => place.region === region.name)
        ) ?? []

    // Get places belonging to the selected region
    const regionPlaces = content?.places.filter(
        place => place.region === selectedRegion?.name
    ) ?? []

    // Get featured places
    const featuredPlaces = regionPlaces
        .filter(place => place.isFeatured)
        .sort((a, b) => a.featuredOrder - b.featuredOrder)

    // Get enabled categories
    const enabledCategories = content?.categories
        .filter(category => category.isEnabled)
        .sort((a, b) => a.displayOrder - b.displayOrder) ?? []

    // The banner rotates through up to 5 featured places, photos first
    const featuredWithPhotos = featuredPlaces.filter(
        place => place.photos?.[0] || place.imageUrl
    )

    const heroPlaces = (
        featuredWithPhotos.length > 0 ? featuredWithPhotos : featuredPlaces
    ).slice(0, MAX_HERO_PLACES)

    const activeHeroIndex =
        heroPlaces.length > 0 ? heroIndex % heroPlaces.length : 0

    // Featured places that are not already in the banner
    const moreFeaturedPlaces = featuredPlaces.filter(
        place => !heroPlaces.includes(place)
    )

    // Rotate the hero every 8 seconds
    useEffect(() => {
        if (heroPlaces.length < 2) return

        const timer = window.setInterval(() => {
            setHeroIndex(index => index + 1)
        }, 8000)

        return () => window.clearInterval(timer)
    }, [heroPlaces.length, heroIndex])

    // One row per category
    const categoryRows = enabledCategories
        .map(category => ({
            category,
            places: regionPlaces.filter(
                place => place.categoryId === category.id
            ),
        }))
        .filter(row => row.places.length >= MIN_ROW_PLACES)

    const isDiscover = !selectedPlace

    // Open a place's details
    function openPlace(place: Place) {
        setSelectedPlace(place)
    }

    // Switch to another region
    function chooseRegion(name: string) {
        setSelectedRegionName(name)
        setRegionMenuOpen(false)
        setHeroIndex(0)
    }

    return (
        <div className="app discover-theme">

            <div
                className={`page-background ${selectedPlace ? 'page-background-dim' : ''}`}
                style={
                    selectedRegion?.photo
                        ? {
                            backgroundImage: `linear-gradient(rgba(13, 23, 34, 0.4), rgba(13, 23, 34, 0.75)), url("${selectedRegion.photo}")`,
                        }
                        : undefined
                }
            />

            {/* Header */}
            <header
                className={`topbar ${isDiscover ? 'topbar-overlay' : ''} ${scrolled ? 'scrolled' : ''}`}
            >
                <div className="brand">
                    <span className="brand-icon">L</span>
                    <span>LugarLang</span>
                </div>

                <div className="topbar-right">
                    {isDiscover && (
                        <div className="region-pill">
                            📍 {selectedRegion?.name ?? 'Philippines'}
                        </div>
                    )}

                    <button className="account-button">
                        Sign in
                    </button>
                </div>
            </header>

            <main
                className={`main-content ${isDiscover ? 'main-content-full' : ''}`}
            >

                {/* Place Details */}
                {selectedPlace ? (

                    <PlaceDetails
                        place={selectedPlace}
                        onBack={() => setSelectedPlace(null)}
                    />

                ) : (

                    /* Discover and Map */
                    <div
                        className={`discover ${!content ? 'discover-no-hero' : ''}`}
                    >

                        {/* Welcome screen */}
                        <section className="welcome-screen">
                            <h1>
                                Welcome to {selectedRegion?.name ?? 'Northern Mindanao'}
                            </h1>

                            <p>
                                Discover places, experiences, and local services.
                            </p>

                            <div className="welcome-region">
                                <button
                                    type="button"
                                    className="welcome-region-button"
                                    aria-expanded={regionMenuOpen}
                                    onClick={() =>
                                        setRegionMenuOpen(open => !open)
                                    }
                                >
                                        See other regions
                                </button>

                                {regionMenuOpen && (
                                    <div className="welcome-region-menu">
                                        {availableRegions.map(region => (
                                            <button
                                                key={region.name}
                                                type="button"
                                                className={
                                                    region.name === selectedRegion?.name
                                                        ? 'active'
                                                        : ''
                                                }
                                                onClick={() =>
                                                    chooseRegion(region.name)
                                                }
                                            >
                                                {region.name}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* Hero billboard */}
                        {content && (
                            <HeroBillboard
                                regionName={selectedRegion?.name ?? 'Philippines'}
                                places={heroPlaces}
                                activeIndex={activeHeroIndex}
                                onSelectIndex={setHeroIndex}
                                onViewDetails={openPlace}
                            />
                        )}

                        {/* Two-panel switcher */}
                        <div className="discover-rows discover-switcher-wrap">
                            <div className="discover-tabs">
                                <button
                                    type="button"
                                    className={currentPage === 'discover' ? 'active' : ''}
                                    onClick={() => setCurrentPage('discover')}
                                >
                                    ◎ Discover
                                </button>

                                <button
                                    type="button"
                                    className={currentPage === 'map' ? 'active' : ''}
                                    onClick={() => setCurrentPage('map')}
                                >
                                    🗺 Map
                                </button>
                                <button
                                    type="button"
                                    className={currentPage === 'ride' ? 'active' : ''}
                                    onClick={() => setCurrentPage('ride')}
                                >
                                    🚗 Ride
                                </button>
                            </div>
                        </div>

                        {currentPage === 'map' ? (

                            /* MAP PANEL */
                            <div className="discover-rows">
                                <div className="map-panel">
                                        <Suspense
                                            fallback={
                                                <div className="content-message">
                                                    Loading map...
                                                </div>
                                            }
                                        >
                                            <MapPage
                                                places={regionPlaces}
                                                onSelectPlace={openPlace}
                                            />
                                        </Suspense>
                                </div>
                            </div>

                            ) : currentPage === 'ride' ? (

                                /* RIDE HAILING PANEL */
                                <div className="discover-rows">
                                    <section className="ride-section">
                                        <h2>Ride Hailing</h2>

                                        <p>
                                            Find available transportation services in your area.
                                        </p>
                                    </section>
                                </div>

                            ) : (

                                /* DISCOVER PANEL */
                            <div className="discover-rows">

                                {/* Loading state */}
                                {loading && (
                                    <p className="content-message">
                                        Loading LugarLang content...
                                    </p>
                                )}

                                {/* Error state */}
                                {error && (
                                    <div className="content-message error-message">
                                        <p>
                                            We couldn't load the latest LugarLang content.
                                        </p>

                                        <p>{error}</p>
                                    </div>
                                )}

                                {/* Category cards */}
                                {content && categoryRows.length > 0 && (
                                    <section className="place-row">
                                        <div className="place-row-heading">
                                            <h2>Explore by category</h2>
                                        </div>

                                        <div className="info-card-grid">
                                            {categoryRows.map(row => {
                                                const firstWithPhoto = row.places.find(
                                                    place => place.photos?.[0] || place.imageUrl
                                                )

                                                const cardPhoto =
                                                    firstWithPhoto?.photos?.[0] ||
                                                    firstWithPhoto?.imageUrl

                                                return (
                                                    <button
                                                        key={row.category.id}
                                                        type="button"
                                                        className="info-card"
                                                        style={
                                                            cardPhoto
                                                                ? { backgroundImage: `url("${cardPhoto}")` }
                                                                : undefined
                                                        }
                                                        onClick={() =>
                                                            document
                                                                .getElementById(`category-${row.category.id}`)
                                                                ?.scrollIntoView({
                                                                    behavior: 'smooth',
                                                                    block: 'start',
                                                                })
                                                        }
                                                    >
                                                        <span className="info-card-shade" />

                                                        <span className="info-card-title">
                                                            {row.category.name}
                                                        </span>
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </section>
                                )}

                                {/* Featured row */}
                                {content && moreFeaturedPlaces.length > 0 && (
                                    <PlaceRow
                                        title={`More featured in ${selectedRegion?.name ?? 'the region'}`}
                                        places={moreFeaturedPlaces}
                                        onSelectPlace={openPlace}
                                    />
                                )}

                                {/* One row per category */}
                                {content && categoryRows.map(row => (
                                    <div
                                        key={row.category.id}
                                        id={`category-${row.category.id}`}
                                    >
                                        <PlaceRow
                                            title={row.category.name}
                                            places={row.places}
                                            onSelectPlace={openPlace}
                                        />
                                    </div>
                                ))}


                            </div>
                        )}
                    </div>
                )}

            </main>
        </div>
    )
}

export default App