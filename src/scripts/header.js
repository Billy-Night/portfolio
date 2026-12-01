// Header: the full-screen menu and its button, the language switch, and the smaller header after scrolling.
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

window.addEventListener('scroll', () => {
  if (window.scrollY > navHeight) {
    header.classList.add('small-nav')
    bar.classList.add('nav--rounded')
  } else {
    header.classList.remove('small-nav')
    bar.classList.remove('nav--rounded')
  }
})
