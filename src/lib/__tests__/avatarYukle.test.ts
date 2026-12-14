/** @jest-environment jsdom */
import { avatarYukle } from '../hesap'

let gonderilen: File
beforeEach(() => {
    global.fetch = jest.fn((_: string, o: { body: FormData }) => {
        gonderilen = o.body.get('file') as File
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ imageUrl: 'u' }) })
    }) as unknown as typeof fetch
})

const dosya = (bayt: number, tur = 'image/jpeg') => new File([new Uint8Array(bayt)], 'f.jpg', { type: tur })

it('2 MB üstü telefon fotoğrafını küçültüp JPEG gönderir', async () => {
    const ciz = jest.fn()
    const kapat = jest.fn()
    global.createImageBitmap = jest.fn(() => Promise.resolve({ width: 4032, height: 3024, close: kapat })) as unknown as typeof createImageBitmap
    const boyutlar: number[] = []
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: ciz } as never)
    jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, cb) {
        boyutlar.push(this.width, this.height)
        cb(new Blob([new Uint8Array(1000)], { type: 'image/jpeg' }))
    })
    expect(await avatarYukle(dosya(3 * 1024 * 1024))).toBe('u')
    expect(boyutlar).toEqual([1024, 768])
    expect(gonderilen.type).toBe('image/jpeg')
    expect(gonderilen.size).toBe(1000)
    expect(kapat).toHaveBeenCalled()
})

it('küçük dosya olduğu gibi gider', async () => {
    const kucuk = dosya(1000, 'image/png')
    await avatarYukle(kucuk)
    expect(gonderilen.type).toBe('image/png')
    expect(gonderilen.size).toBe(1000)
})

it('küçültülemezse özgün dosya gönderilir (sunucu reddeder, hata görünür)', async () => {
    global.createImageBitmap = jest.fn(() => Promise.reject(new Error('x'))) as unknown as typeof createImageBitmap
    await avatarYukle(dosya(3 * 1024 * 1024))
    expect(gonderilen.size).toBe(3 * 1024 * 1024)
})
