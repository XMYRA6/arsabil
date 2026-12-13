/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent, createEvent } from '@testing-library/react'
import { BottomSheet } from './BottomSheet'

/** iOS kilidi: parmak hareketi yalnız gerçekten kaydırılabilen kutuda serbest kalmalı. */
function surukle(hedef: Element) {
    fireEvent.touchStart(hedef, { touches: [{ clientY: 300 }] })
    const olay = createEvent.touchMove(hedef, { touches: [{ clientY: 200 }], cancelable: true })
    fireEvent(hedef, olay)
    return olay.defaultPrevented
}
const uzun = (e: HTMLElement) => {
    Object.defineProperty(e, 'scrollHeight', { value: 500 })
    Object.defineProperty(e, 'clientHeight', { value: 200 })
}

it('data-kaydirilir işaretli iç kutu kaydırılabilir; işaretsiz yer kilitli kalır', () => {
    render(
        <BottomSheet open onClose={() => {}} title="x">
            <div data-testid="kart" data-kaydirilir><button type="button">aktar</button></div>
            <p>harita</p>
        </BottomSheet>,
    )
    uzun(screen.getByTestId('kart'))
    expect(surukle(screen.getByRole('button', { name: 'aktar' }))).toBe(false)
    expect(surukle(screen.getByText('harita'))).toBe(true)
})

it('body’ye taşınan işaretli liste de kaydırılabilir', () => {
    const liste = document.createElement('ul')
    liste.setAttribute('data-kaydirilir', '')
    document.body.appendChild(liste)
    uzun(liste)
    render(<BottomSheet open onClose={() => {}} title="x"><p>içerik</p></BottomSheet>)
    expect(surukle(liste)).toBe(false)
    liste.remove()
})
