/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MasaustuTelefon } from './MasaustuTelefon'

it('MasaustuTelefon iki kolu da DOM\'a basar', () => {
    const { container } = render(<MasaustuTelefon masaustu={<p>MAS</p>} telefon={<p>TEL</p>} />)
    expect(screen.getByText('MAS')).toBeInTheDocument()
    expect(screen.getByText('TEL')).toBeInTheDocument()
    expect(container.querySelector('[data-masaustu] p')).toHaveTextContent('MAS')
    expect(container.querySelector('[data-telefon] p')).toHaveTextContent('TEL')
})
