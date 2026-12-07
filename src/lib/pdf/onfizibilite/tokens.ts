// Arazi kimliği — Ön Fizibilite PDF'inde YALNIZ bu renkler kullanılır.
export const RENK = {
  zemin: '#f4f1ea',
  kart: '#ffffff',
  cizgi: '#ddd6c6',
  yumusak: '#ece7dc',
  murekkep: '#2f3b34',
  ikincil: '#565e55',
  altin: '#b07d12', // çubuk / şerit
  altinYazi: '#7a4f00',
  altinYumusak: '#f6e7c4',
  kiremit: '#9a3412',
  kiremitYumusak: '#fde2cf',
  koyuZemin: '#2f3b34',
  koyuYazi: '#f4f1ea',
} as const

// Tip ölçeği (pt). Gövde ≥ 9, etiket ≥ 7.
export const TIP = {
  etiket: 7.5,
  kucuk: 9,
  govde: 10,
  kartDeger: 15,
  sayfaBasligi: 17,
  kapakBaslik: 21,
  buyuk: 34,
} as const

export const SAYFA_SAYISI = 5
