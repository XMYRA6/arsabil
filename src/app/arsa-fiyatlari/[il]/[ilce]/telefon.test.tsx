/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { IlTelefon, type IlTelefonVeri } from '../IlTelefon'

const veri: IlTelefonVeri = {
    ad: 'Güneşli', medyan: 17900, emsal: 24, degisim3a: null, noktalar: [],
    geri: '/arsa-fiyatlari/izmir/urla',
    liste: { baslik: 'Diğer mahalleler', bosBaslik: 'Yok', bosMetin: 'Yok' },
    ilceler: [{ ad: 'İskele', href: '/arsa-fiyatlari/izmir/urla/iskele', medyan: 19000, emsal: 8 }],
    bilgiler: [{ ad: 'Taşkın (Q100)', deger: 'Alan dışında', alt: 'Düşük risk' }],
    demografi: { baslik: 'Demografi', metin: 'Nüfus artıyor.' },
}

it('ilçe ve mahalle için geri yolu, liste başlığı, risk ve demografi gösterilir', () => {
    render(<IlTelefon veri={veri} />)
    expect(screen.getByRole('link', { name: 'Geri' })).toHaveAttribute('href', '/arsa-fiyatlari/izmir/urla')
    expect(screen.getByRole('heading', { name: 'Diğer mahalleler' })).toBeInTheDocument()
    expect(screen.getByText('Taşkın (Q100)')).toBeInTheDocument()
    expect(screen.getByText('Alan dışında')).toBeInTheDocument()
    expect(screen.getByText('Nüfus artıyor.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Arsanın değerini öğren' })).toHaveAttribute('href', '/deger')
})
