/** @jest-environment jsdom */
import fs from 'fs'
import path from 'path'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import { ProsePage } from './ProsePage'
import ContactPage from '@/app/contact/page'

const back = jest.fn()
const push = jest.fn()
jest.mock('next/navigation', () => ({ useRouter: () => ({ back, push }) }))

it('başlık + içerik render eder', () => {
  render(
    <ProsePage title="İletişim">
      <p>Bize ulaşın.</p>
    </ProsePage>,
  )
  expect(screen.getByRole('heading', { name: 'İletişim' })).toBeInTheDocument()
  expect(screen.getByText('Bize ulaşın.')).toBeInTheDocument()
})

it('updated verilmezse "Son güncelleme" satırı görünmez', () => {
  render(
    <ProsePage title="X">
      <p>y</p>
    </ProsePage>,
  )
  expect(screen.queryByText(/Son güncelleme/)).not.toBeInTheDocument()
})

it('updated + draftNotice görünür', () => {
  render(
    <ProsePage title="X" updated="1 Eylül 2026" draftNotice="Bu bir taslaktır.">
      <p>y</p>
    </ProsePage>,
  )
  expect(screen.getByText(/Son güncelleme: 1 Eylül 2026/)).toBeInTheDocument()
  expect(screen.getByText('Bu bir taslaktır.')).toBeInTheDocument()
})

it('her h2 ve ardındaki metin tek bölümde, ilk h2 öncesi ayrı kartta', () => {
  const { container } = render(
    <ProsePage title="X">
      <p>giriş</p>
      <h2>Bir</h2>
      <p>a</p>
      <p>b</p>
      <h2>İki</h2>
      <p>c</p>
    </ProsePage>,
  )
  const bolumler = container.querySelectorAll('section')
  expect(bolumler).toHaveLength(3)
  expect(bolumler[0]).toHaveTextContent('giriş')
  expect(bolumler[1]).toHaveTextContent('Birab')
  expect(bolumler[2]).toHaveTextContent('İkic')
})

it('İletişim: Gelen Kutusu bölümü telefonda gizli işaretli, metni duruyor', () => {
  render(<ContactPage />)
  const bolum = screen.getByRole('heading', { name: 'Hesabınız varsa' }).closest('section')!
  expect(bolum.className).toContain('telefondaGizli')
  expect(bolum).toHaveTextContent('Gelen Kutusu')
})

it('geri düğmesi geçmiş yoksa ana sayfaya gider', () => {
  render(<ProsePage title="X"><p>y</p></ProsePage>)
  fireEvent.click(screen.getByRole('button', { name: 'Geri' }))
  expect(push).toHaveBeenCalledWith('/')
  expect(back).not.toHaveBeenCalled()
})

it('CSS: masaüstünde sarmalayıcılar yok gibi, telefonda kart', () => {
  const css = fs.readFileSync(path.join(__dirname, 'ProsePage.module.css'), 'utf8')
  const [masaustu, tel] = css.split('@media (max-width: 768px)')
  expect(masaustu).toMatch(/\.bolum,\s*\.kart\s*\{[^}]*display:\s*contents/)
  expect(masaustu).toMatch(/\.geri\s*\{[^}]*display:\s*none/)
  expect(tel).toMatch(/\.kart\s*\{[^}]*display:\s*block/)
  expect(tel).toMatch(/\.telefondaGizli\s*\{[^}]*display:\s*none/)
  expect(tel).toMatch(/data-theme='dark'/)
})
