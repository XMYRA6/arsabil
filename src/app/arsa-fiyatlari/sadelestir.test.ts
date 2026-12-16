import { sadelestir } from './sadelestir'

it('sadelestir İzmir/IZMİR/izmir/Izmir aynı sonucu verir', () => {
    const hepsi = ['İzmir', 'IZMİR', 'izmir', 'Izmir'].map(sadelestir)
    expect(new Set(hepsi).size).toBe(1)
    expect(sadelestir('Şanlıurfa')).toBe('sanliurfa')
})
