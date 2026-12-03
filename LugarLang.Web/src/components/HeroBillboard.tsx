import type { Place } from '../types/content'

interface HeroBillboardProps {
    regionName: string
    places: Place[]
    activeIndex: number
    onSelectIndex: (index: number) => void
    onViewDetails: (place: Place) => void
}

function HeroBillboard({
    places,
    activeIndex,
    onSelectIndex,
    onViewDetails,
}: HeroBillboardProps) {
    const place = places[activeIndex]

    const photo = place?.photos?.[0] || place?.imageUrl

    return (
        <section className="region-hero">
            <div className="region-hero-inner">

                {place && (
                    <div className="hero-billboard">
                        {photo && (
                            <img
                                key={place.id}
                                className="hero-billboard-photo"
                                src={photo}
                                alt=""
                                loading="eager"
                                fetchPriority="high"
                                decoding="async"
                            />
                        )}

                        <div className="hero-billboard-shade" />

                        <div className="hero-billboard-content">
                            <p className="hero-billboard-eyebrow">
                                {['Featured', place.category, place.city]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>

                            <div className="hero-billboard-actions">
                                {places.length > 1 && (
                                    <div className="hero-dots">
                                        {places.map((item, index) => (
                                            <button
                                                key={item.id}
                                                type="button"
                                                className={
                                                    index === activeIndex
                                                        ? 'active'
                                                        : ''
                                                }
                                                aria-label={`Show ${item.name}`}
                                                onClick={() => onSelectIndex(index)}
                                            />
                                        ))}
                                    </div>
                                )}

                                <button
                                    type="button"
                                    className="hero-button"
                                    onClick={() => onViewDetails(place)}
                                >
                                    View details
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    )
}

export default HeroBillboard
