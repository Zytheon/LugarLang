import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import PlaceRow from '../../src/components/PlaceRow'
import { testContent } from '../../tests/fixtures/content'

describe('PlaceRow', () => {
    const places = testContent.places
    const onSelectPlace = vi.fn()

    it('renders the heading and place information', () => {
        render(
            <PlaceRow
                title="Featured Places"
                places = { places }
                onSelectPlace = { onSelectPlace }
            />
        )

        expect(
            screen.getByRole('heading', { name: 'Featured Places' })
        ).toBeInTheDocument()

        expect(
            screen.getByRole('button', { name: /Cucina Higala/ })
        ).toBeInTheDocument()

        expect(
            screen.getAllByText('Food · Cagayan de Oro')
        ).toHaveLength(2)
    })

    it('calls onSelectPlace when a place is selected', () => {
        render(
            <PlaceRow
                title="Food"
                places = { places }
                onSelectPlace = { onSelectPlace }
            />
        )

        fireEvent.click(
            screen.getByRole('button', { name: /Cucina Higala/ })
        )

        expect(onSelectPlace).toHaveBeenCalledWith(places[0])
    })

    it('displays a photo when a place has one', () => {
        const placeWithPhoto = {
            ...places[0],
            photos: ['https://example.com/cucina.jpg'],
        }

        render(
            <PlaceRow
                title="Food"
                places = { [placeWithPhoto]}
                onSelectPlace = { onSelectPlace }
            />
        )

        expect(
            screen.getByRole('img', { name: 'Cucina Higala' })
        ).toHaveAttribute(
            'src',
            'https://example.com/cucina.jpg'
        )
    })

    it('scrolls the place row in both directions', () => {
        render(
            <PlaceRow
                title="Food"
                places = { places }
                onSelectPlace = { onSelectPlace }
            />
        )

        const track = document.querySelector('.place-row-track')

        expect(track).not.toBeNull()

        const scrollBy = vi.fn()

        Object.defineProperty(track, 'clientWidth', {
            configurable: true,
            value: 500,
        })

        Object.defineProperty(track, 'scrollBy', {
            configurable: true,
            value: scrollBy,
        })

        fireEvent.click(
            screen.getByRole('button', { name: 'Scroll Food right' })
        )

        expect(scrollBy).toHaveBeenCalledWith({
            left: 400,
            behavior: 'smooth',
        })

        fireEvent.click(
            screen.getByRole('button', { name: 'Scroll Food left' })
        )

        expect(scrollBy).toHaveBeenLastCalledWith({
            left: -400,
            behavior: 'smooth',
        })
    })
})
