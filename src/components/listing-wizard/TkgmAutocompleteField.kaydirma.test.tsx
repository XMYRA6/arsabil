/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { TkgmAutocompleteField } from './TkgmAutocompleteField'

it('öneri listesinin kendisi kaydırılınca kapanmaz; sayfa kaydırılınca kapanır', () => {
    render(<TkgmAutocompleteField id="il" label="İl" items={[{ id: 1, text: 'Adana' }]} value="" onInputChange={() => {}} onSelect={() => {}} />)
    fireEvent.focus(screen.getByRole('combobox'))
    fireEvent.scroll(screen.getByRole('listbox'))
    expect(screen.queryByRole('listbox')).not.toBeNull()
    fireEvent.scroll(window)
    expect(screen.queryByRole('listbox')).toBeNull()
})
