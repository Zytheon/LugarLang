import { useRef } from 'react'
import type { Place } from '../types/content'

interface PlaceRowProps {
    title: string
    places: Place[]
    onSelectPlace: (place: Place) => void
}

function PlaceRow({ title, places, onSelectPlace }: PlaceRowProps) {
    const trackRef = useRef<HTMLDivElement>(null)

    function scrollRow(direction: 1 | -1) {
        const track = trackRef.current

        if (!track) return

        track.scrollBy({
            left: direction * track.clientWidth * 0.8,
            behavior: 'smooth',
        })
    }

    return (
        <section className="place-row">
            <div className="place-row-heading">
                <h2>{title}</h2>

                <div className="place-row-arrows">
                    <button
                        type="button"
                        aria-label={`Scroll ${title} left`}
                        onClick={() => scrollRow(-1)}
                    >
                        ‹
                    </button>

                    <button
                        type="button"
                        aria-label={`Scroll ${title} right`}
                        onClick={() => scrollRow(1)}
                    >
                        ›
                    </button>
                </div>
            </div>

            <div className="place-row-track" ref={trackRef}>
                {places.map(place => {
                    const photo = place.photos?.[0] || place.imageUrl

                    return (
                        <button
                            key={place.id}
                            type="button"
                            className="place-tile"
                            onClick={() => onSelectPlace(place)}
                        >
                            {photo ? (
                                <img
                                    src={photo}
                                    alt={place.name}
                                    loading="lazy"
                                />
                            ) : (
                                <span className="place-tile-placeholder">
                                    📍
                                </span>
                            )}

                            <span className="place-tile-info">
                                <strong>{place.name}</strong>

                                <small>
                                    {[place.category, place.city]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </small>
                            </span>
                        </button>
                    )
                })}
            </div>
        </section>
    )
}

export default PlaceRow