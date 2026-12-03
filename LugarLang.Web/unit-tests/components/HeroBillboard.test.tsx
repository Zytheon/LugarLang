
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import HeroBillboard from '../../src/components/HeroBillboard'
import { testContent } from '../../tests/fixtures/content'

describe('HeroBillboard', () => {
    const places = testContent.places
    const onSelectIndex = vi.fn()
    const onViewDetails = vi.fn()

    it('renders the active featured place', () => {
        render(
            <HeroBillboard
                regionName="Northern Mindanao"
                places = { places }
                activeIndex = { 0}
                onSelectIndex = { onSelectIndex }
                onViewDetails = { onViewDetails }
            />
        )

        expect(
            screen.getByText('Featured · Food · Cagayan de Oro')
        ).toBeInTheDocument()

        expect(
            screen.getByRole('button', { name: 'View details' })
        ).toBeInTheDocument()
    })

    it('calls onViewDetails with the active place', () => {
        render(
            <HeroBillboard
                regionName="Northern Mindanao"
                places = { places }
                activeIndex = { 0}
                onSelectIndex = { onSelectIndex }
                onViewDetails = { onViewDetails }
            />
        )

        fireEvent.click(
            screen.getByRole('button', { name: 'View details' })
        )

        expect(onViewDetails).toHaveBeenCalledWith(places[0])
    })

    it('calls onSelectIndex when a carousel dot is selected', () => {
        render(
            <HeroBillboard
                regionName="Northern Mindanao"
                places = { places }
                activeIndex = { 0}
                onSelectIndex = { onSelectIndex }
                onViewDetails = { onViewDetails }
            />
        )

        fireEvent.click(
            screen.getByRole('button', { name: 'Show Test Food Place' })
        )

        expect(onSelectIndex).toHaveBeenCalledWith(1)
    })

    it('marks the active carousel dot', () => {
        render(
            <HeroBillboard
                regionName="Northern Mindanao"
                places = { places }
                activeIndex = { 1}
                onSelectIndex = { onSelectIndex }
                onViewDetails = { onViewDetails }
            />
        )

        expect(
            screen.getByRole('button', { name: 'Show Test Food Place' })
        ).toHaveClass('active')
    })

    it('renders the featured image when available', () => {
        const placeWithPhoto = {
            ...places[0],
            photos: ['https://example.com/featured.jpg'],
        }

        render(
            <HeroBillboard
                regionName="Northern Mindanao"
                places = { [placeWithPhoto]}
                activeIndex = { 0}
                onSelectIndex = { onSelectIndex }
                onViewDetails = { onViewDetails }
            />
        )

        const image = document.querySelector('.hero-billboard-photo')

        expect(image).toHaveAttribute(
            'src',
            'https://example.com/featured.jpg'
        )

        expect(image).toHaveAttribute('loading', 'eager')
        expect(image).toHaveAttribute('fetchpriority', 'high')
    })

    it('does not render the billboard when there are no places', () => {
        render(
            <HeroBillboard
                regionName="Northern Mindanao"
                places = { []}
                activeIndex = { 0}
                onSelectIndex = { onSelectIndex }
                onViewDetails = { onViewDetails }
            />
        )

        expect(
            screen.queryByRole('button', { name: 'View details' })
        ).not.toBeInTheDocument()
    })

    it('does not render carousel dots when there is only one place', () => {
        render(
            <HeroBillboard
                regionName="Northern Mindanao"
                places = { [places[0]]}
                activeIndex = { 0}
                onSelectIndex = { onSelectIndex }
                onViewDetails = { onViewDetails }
            />
        )

        expect(
            screen.queryByRole('button', { name: 'Show Cucina Higala' })
        ).not.toBeInTheDocument()
    })
})
