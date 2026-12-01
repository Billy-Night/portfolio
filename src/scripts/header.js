// Header: the full-screen menu and its button, the logo's morph, the language switch, and the smaller header after scrolling.
// Used by src/components/Header.astro.

import { gsap } from 'gsap'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
// Optional scramble effect on the menu links. To remove it, delete this line and menuLetters.js.
import './menuLetters.js'

gsap.registerPlugin(MorphSVGPlugin)

const header = document.querySelector('.header')
const navHeight = header.getBoundingClientRect().height
const bar = header.querySelector('.nav__list-full')
const menuBtn = header.querySelector('.menu-btn--hamburger')
const menu = header.querySelector('.menu')
// Everything the open menu covers
const pageContent = document.querySelectorAll('main, footer')

// The button's icon: the two lines of src/assets/art/hamburger-menu.svg morph
// into the two strokes of a cross, drawn on the same 220px canvas. Playing the
// timeline makes the cross; reversing it brings the lines back.
const iconLines = menuBtn.querySelectorAll('path')
const CROSS = ['M40 40L180 180', 'M40 180L180 40']
const iconMorph = gsap.timeline({
  paused: true,
  defaults: { duration: 0.35, ease: 'power2.inOut' },
})
iconLines.forEach((line, i) => iconMorph.to(line, { morphSVG: CROSS[i] }, 0))

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

// The logo: while the pointer or the keyboard is on it, the bird morphs into
// the N, and back when it leaves. The N is the shape in src/assets/art/N.512.svg,
// scaled from its 512px canvas to 520px and centred on the logo's 650px canvas
// (so if that file changes, this path must be worked out again). One stray
// point from the file's top edge is left out. The bird's eye is a separate
// small shape, which just fades out.
const LOGO_N =
  'M585 585H402.12L158.07 165.35H138.54C138.54 165.35 200.37 278.33 200.37 381.49V585H65V65.7H246.58L491.93 484.65H511.46C511.46 484.65 449.63 378.68 449.63 269.21V65.7H585Z'
const logoLink = header.querySelector('.nav__link')
const [birdBody, birdEye] = logoLink.querySelectorAll('.nav__logo path')
const logoMorph = gsap
  .timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
  .to(birdBody, { morphSVG: LOGO_N, duration: 0.5 }, 0)
  .to(birdEye, { opacity: 0, duration: 0.15 }, 0)

const showN = () => !reducedMotion.matches && logoMorph.play()
const showBird = () => logoMorph.reverse()
logoLink.addEventListener('mouseenter', showN)
logoLink.addEventListener('mouseleave', showBird)
logoLink.addEventListener('focus', () => logoLink.matches(':focus-visible') && showN())
logoLink.addEventListener('blur', showBird)

// Hovering the button empties each line and fills it again. The top line
// travels forwards (left to right) and the bottom one backwards, and the bottom
// one starts later and takes longer, so the two never move together.
// pathLength makes each line 1 unit long whatever its shape, so a dash of 1
// with a gap of 1 is the whole line, and the dash offset slides it out of view:
// towards -1 it leaves by the end of the line, towards 1 by the start.
// These are set as SVG attributes, not styles: GSAP rounds a style in px to a
// whole number, which would make the lines jump instead of slide.
const [topLine, bottomLine] = iconLines
const dashOffset = (value) => ({ attr: { 'stroke-dashoffset': value } })
iconLines.forEach((line) => {
  line.setAttribute('pathLength', '1')
  line.setAttribute('stroke-dasharray', '1 1')
  line.setAttribute('stroke-dashoffset', '0')
})

const iconHover = gsap
  .timeline({ paused: true })
  .to(topLine, { ...dashOffset(-1), duration: 0.3, ease: 'power2.in' }, 0)
  .fromTo(
    topLine,
    dashOffset(1),
    { ...dashOffset(0), duration: 0.45, ease: 'power2.out', immediateRender: false },
    0.3,
  )
  .to(bottomLine, { ...dashOffset(1), duration: 0.45, ease: 'power2.in' }, 0.1)
  .fromTo(
    bottomLine,
    dashOffset(-1),
    { ...dashOffset(0), duration: 0.6, ease: 'power2.out', immediateRender: false },
    0.55,
  )

// One full run per hover: moving off and on again mid-run does not restart it
menuBtn.addEventListener('mouseenter', () => {
  if (!reducedMotion.matches && !iconHover.isActive()) iconHover.restart()
})

let menuOpen = false

const setMenuOpen = (open) => {
  menuOpen = open
  // Header.astro's styles show the menu with this class
  menu.classList.toggle('menu--open', open)

  // The button tells screen readers whether the menu is open, and its label says
  // what pressing it will do. Both labels come from Header.astro.
  menuBtn.setAttribute('aria-expanded', String(open))
  menuBtn.setAttribute(
    'aria-label',
    open ? menuBtn.dataset.labelClose : menuBtn.dataset.labelOpen,
  )

  // With reduced motion the icon changes at once, without the morph
  if (reducedMotion.matches) iconMorph.pause(open ? iconMorph.duration() : 0)
  else if (open) iconMorph.play()
  else iconMorph.reverse()

  // While the menu is open the page behind it does not scroll, and the
  // keyboard and screen readers cannot reach it.
  document.documentElement.style.overflow = open ? 'hidden' : ''
  pageContent.forEach((el) => (el.inert = open))
}

menuBtn.addEventListener('click', () => setMenuOpen(!menuOpen))

// A link to a section of the current page does not load a new page, so the
// menu has to close itself.
menu.addEventListener('click', (e) => {
  if (e.target.closest('a')) setMenuOpen(false)
})

// The language switch opens and closes by itself (it is a <details> element).
// A click anywhere else closes it.
const langSwitch = header.querySelector('.lang')
document.addEventListener('click', (e) => {
  if (langSwitch.open && !langSwitch.contains(e.target)) langSwitch.open = false
})

// Escape closes the language list if it is open, otherwise the menu, and puts
// the keyboard focus back on the button that opened it
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  if (langSwitch.open) {
    langSwitch.open = false
    langSwitch.querySelector('summary').focus()
  } else if (menuOpen) {
    setMenuOpen(false)
    menuBtn.focus()
  }
})

// After scrolling past its own height, the header becomes a smaller floating
// bar (the styles are in Header.astro). It is checked once straight away too,
// for a page that opens already scrolled, such as a reload or a link to a section.
const updateFloating = () => {
  const floating = window.scrollY > navHeight
  header.classList.toggle('small-nav', floating)
  bar.classList.toggle('nav--rounded', floating)
}
window.addEventListener('scroll', updateFloating, { passive: true })
updateFloating()
