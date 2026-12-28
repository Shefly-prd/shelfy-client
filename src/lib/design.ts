import type { CSSProperties } from 'react'
import { displayStoreName } from './storeName'

/** A shop's look and sections. The API checks the same shape: backend/src/lib/design.ts. */
export interface StoreDesign {
  template: string
  theme: Theme
  announcement: string
  sections: Section[]
  footer: { text: string; show_contact: boolean; links: { label: string; url: string }[] }
}

export interface Theme {
  accent: string
  background: string
  font: FontId
  corners: CornerId
}

export type SectionType =
  | 'hero'
  | 'products'
  | 'text'
  | 'image_text'
  | 'features'
  | 'gallery'
  | 'reviews'
  | 'faq'
  | 'contact'

/** Every section has every field; SECTION_INFO says which ones its type uses. */
export interface Section {
  id: string
  type: SectionType
  hidden: boolean
  layout: string
  heading: string
  text: string
  image: string
  button_label: string
  button_url: string
  items: SectionItem[]
}

export interface SectionItem {
  title: string
  text: string
  image: string
}

export const MAX_SECTIONS = 20
export const MAX_FOOTER_LINKS = 8

export type FontId = 'inter' | 'grotesk' | 'serif' | 'rounded'
export type CornerId = 'square' | 'soft' | 'round'

export const FONTS: Record<FontId, { label: string; family: string }> = {
  inter: { label: 'Clean', family: "'Inter', sans-serif" },
  grotesk: { label: 'Modern', family: "'Schibsted Grotesk', 'Inter', sans-serif" },
  serif: { label: 'Elegant', family: "'Playfair Display', Georgia, serif" },
  rounded: { label: 'Friendly', family: "'Nunito', 'Inter', sans-serif" },
}

export const CORNERS: Record<CornerId, { label: string; card: string; button: string }> = {
  square: { label: 'Square', card: '0px', button: '0px' },
  soft: { label: 'Soft', card: '16px', button: '16px' },
  round: { label: 'Round', card: '24px', button: '9999px' },
}

interface SectionInfo {
  label: string
  icon: string
  about: string
  layouts?: { value: string; label: string }[]
  /** Its button can go to a link of the seller's choice. */
  link?: boolean
  items?: { max: number }
}

export const SECTION_INFO: Record<SectionType, SectionInfo> = {
  hero: {
    label: 'Hero',
    icon: 'view_carousel',
    about: 'The big opening banner',
    layouts: [
      { value: 'center', label: 'Centred' },
      { value: 'split', label: 'Image beside text' },
      { value: 'cover', label: 'Full-width image' },
      { value: 'grid', label: 'Centred on a grid' },
      { value: 'tall', label: 'Tall image beside text' },
    ],
    link: true,
  },
  products: {
    label: 'Products',
    icon: 'sell',
    about: 'Everything you sell',
    layouts: [
      { value: 'compact', label: 'Small cards' },
      { value: 'large', label: 'Large cards' },
      { value: 'framed', label: 'Cards in a frame' },
      { value: 'clean', label: 'Pictures first' },
    ],
  },
  text: {
    label: 'Text',
    icon: 'notes',
    about: 'Any information you want to add',
    layouts: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Centred' },
    ],
  },
  image_text: {
    label: 'Image with text',
    icon: 'art_track',
    about: 'Tell your story next to a picture',
    layouts: [
      { value: 'image-left', label: 'Image on the left' },
      { value: 'image-right', label: 'Image on the right' },
    ],
    link: true,
  },
  // '' is what these sections were saved with before they had a choice of layout.
  features: {
    label: 'Highlights',
    icon: 'star',
    about: 'Short reasons to buy from you',
    layouts: [
      { value: '', label: 'Cards' },
      { value: 'framed', label: 'Numbered, in a frame' },
    ],
    items: { max: 6 },
  },
  gallery: { label: 'Gallery', icon: 'photo_library', about: 'A grid of pictures', items: { max: 12 } },
  reviews: { label: 'Reviews', icon: 'reviews', about: 'What your customers say', items: { max: 12 } },
  faq: {
    label: 'Questions',
    icon: 'help',
    about: 'Answers to common questions',
    layouts: [
      { value: '', label: 'Cards' },
      { value: 'framed', label: 'In a frame' },
    ],
    items: { max: 12 },
  },
  contact: {
    label: 'Contact',
    icon: 'chat',
    about: 'A WhatsApp button and your details',
    layouts: [
      { value: '', label: 'Card' },
      { value: 'grid', label: 'On a grid' },
    ],
  },
}

/** These touch the header and both edges of the screen, so nothing is added around them. */
export const isFullWidthHero = ({ type, layout }: Pick<Section, 'type' | 'layout'>) =>
  type === 'hero' && (layout === 'cover' || layout === 'grid')

/** Items worth showing: a half-filled one stays off the shop. */
export function filledItems(section: Section) {
  return section.items.filter((item) => {
    if (section.type === 'gallery') return item.image
    if (section.type === 'faq') return item.title.trim() && item.text.trim()
    if (section.type === 'reviews') return item.text.trim()
    return item.title.trim() || item.text.trim()
  })
}

/** Empty sections stay off the shop, so a template never shows shoppers a blank block. */
export function isEmptySection(section: Section, hasWhatsApp: boolean) {
  switch (section.type) {
    case 'products':
      return false
    case 'hero':
      return !section.heading.trim() && !section.text.trim() && !section.image
    case 'text':
      return !section.text.trim()
    case 'image_text':
      return !section.text.trim() && !section.image
    case 'contact':
      return !section.text.trim() && !hasWhatsApp
    default:
      return filledItems(section).length === 0
  }
}

export function newSection(type: SectionType, values: Partial<Section> = {}): Section {
  return {
    id: `${type.replace('_', '-')}-${Math.random().toString(36).slice(2, 10)}`,
    type,
    hidden: false,
    layout: SECTION_INFO[type].layouts?.[0].value ?? '',
    heading: '',
    text: '',
    image: '',
    button_label: '',
    button_url: '',
    items: SECTION_INFO[type].items ? [newItem()] : [],
    ...values,
  }
}

export const newItem = (): SectionItem => ({ title: '', text: '', image: '' })

// --- templates -------------------------------------------------------------------
// Starting text goes live if the seller saves it as is, so it must be true of every shop: no delivery
// promises, discounts or invented reviews.

interface Template {
  id: string
  name: string
  about: string
  theme: Theme
  announcement?: (shop: string) => string
  sections: (shop: string) => [SectionType, Partial<Section>?][]
}

const HIGHLIGHTS: SectionItem[] = [
  { title: 'Easy to order', text: 'Add what you like to your cart and check out in a few steps.', image: '' },
  { title: 'Open any time', text: 'Browse and order online, day or night.', image: '' },
  { title: 'Talk to us', text: 'Have a question? Message us before you buy.', image: '' },
]
const QUESTIONS: SectionItem[] = [
  {
    title: 'How do I place an order?',
    text: 'Add products to your cart, open the cart, fill in your details and place your order.',
    image: '',
  },
]

export const TEMPLATES: Template[] = [
  // Shops that never saved a design show this one, so changing it changes them.
  {
    id: 'classic',
    name: 'Classic',
    about: 'Simple and quick: straight to your products',
    theme: { accent: '#16181d', background: '#f1f2f4', font: 'inter', corners: 'soft' },
    sections: () => [['products', { heading: 'Products' }]],
  },
  {
    id: 'studio',
    name: 'Studio',
    about: 'Crisp and modern, for any kind of shop',
    theme: { accent: '#1665d8', background: '#f9f9f9', font: 'inter', corners: 'soft' },
    sections: (shop) => [
      ['hero', { layout: 'grid', heading: `Welcome to ${shop}`, text: 'Browse what we have and order in a few steps.', button_label: 'Shop now' }],
      ['products', { layout: 'framed', heading: 'Our products' }],
      ['features', { layout: 'framed', heading: 'Why shop with us', items: HIGHLIGHTS }],
      ['reviews', { heading: 'What customers say' }],
      ['faq', { layout: 'framed', heading: 'Questions, answered', items: QUESTIONS }],
      ['contact', { layout: 'grid', heading: 'Talk to us' }],
    ],
  },
  {
    id: 'boutique',
    name: 'Boutique',
    about: 'Warm and elegant, for fashion and beauty',
    theme: { accent: '#5b3a29', background: '#faf6f0', font: 'serif', corners: 'square' },
    sections: (shop) => [
      ['hero', { layout: 'tall', heading: `Welcome to ${shop}`, text: 'Pieces picked with care. Take a look around.', button_label: 'Shop the collection' }],
      ['products', { layout: 'clean', heading: 'The collection' }],
      ['image_text', { layout: 'image-right', heading: 'Our story' }],
      ['reviews', { heading: 'Kind words' }],
      ['contact', { heading: 'Get in touch' }],
    ],
  },
  {
    id: 'bold',
    name: 'Bold',
    about: 'Dark and loud, for streetwear and gadgets',
    theme: { accent: '#facc15', background: '#111111', font: 'grotesk', corners: 'square' },
    sections: (shop) => [
      ['hero', { layout: 'cover', heading: shop, text: 'See what we have in store.', button_label: 'Shop now' }],
      ['products', { layout: 'clean', heading: 'Shop all' }],
      ['features', { layout: 'framed', heading: 'Why shop here', items: HIGHLIGHTS }],
      ['faq', { layout: 'framed', heading: 'Questions', items: QUESTIONS }],
    ],
  },
  {
    id: 'fresh',
    name: 'Fresh',
    about: 'Light and friendly, for food and natural goods',
    theme: { accent: '#15803d', background: '#f3faf4', font: 'rounded', corners: 'round' },
    sections: (shop) => [
      ['hero', { layout: 'grid', heading: `Hello from ${shop}`, text: 'Good things, chosen for you.', button_label: 'Start shopping' }],
      ['products', { layout: 'large', heading: 'Our products' }],
      ['features', { heading: 'Good to know', items: HIGHLIGHTS }],
      ['gallery', { heading: 'Gallery' }],
      ['contact', { layout: 'grid', heading: 'Say hello' }],
    ],
  },
  {
    id: 'market',
    name: 'Market',
    about: 'Bright and organised, for shops with many products',
    theme: { accent: '#1d4ed8', background: '#ffffff', font: 'inter', corners: 'soft' },
    announcement: (shop) => `Welcome to ${shop}`,
    sections: () => [
      ['hero', { layout: 'split', heading: 'Find what you need', text: 'Browse our products and order online.', button_label: 'See products' }],
      ['products', { layout: 'framed', heading: 'All products' }],
      ['features', { layout: 'framed', heading: '', items: HIGHLIGHTS }],
      ['faq', { layout: 'framed', heading: 'Common questions', items: QUESTIONS }],
      ['contact', { heading: 'Need help?' }],
    ],
  },
]

export function buildTemplate(id: string, storeName: string): StoreDesign {
  const template = TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]
  const shop = displayStoreName(storeName).slice(0, 80)
  return {
    template: template.id,
    theme: { ...template.theme },
    announcement: template.announcement?.(shop) ?? '',
    // Fixed ids, so an untouched template can be recognised later.
    sections: template.sections(shop).map(([type, values], index) => {
      const section = newSection(type, { ...values, id: `${template.id}-${index + 1}` })
      return { ...section, items: section.items.map((item) => ({ ...item })) }
    }),
    footer: { text: '', show_contact: true, links: [] },
  }
}

/** The template's look on the seller's own sections. */
export function restyle(current: StoreDesign, id: string, storeName: string): StoreDesign {
  const next = buildTemplate(id, storeName)
  return {
    ...current,
    template: next.template,
    theme: next.theme,
    sections: current.sections.map((section) => ({
      ...section,
      layout: next.sections.find((s) => s.type === section.type)?.layout ?? section.layout,
    })),
  }
}

const cleanUrl = (url: string) => {
  const value = url.trim()
  return value && !/^[a-z][a-z\d+.-]*:/i.test(value) ? `https://${value}` : value
}

/** What gets saved: trimmed, links completed, blank rows dropped. Also gives designs one shape to compare. */
export function cleanDesign(design: StoreDesign): StoreDesign {
  return {
    template: design.template,
    theme: {
      accent: design.theme.accent.toLowerCase(),
      background: design.theme.background.toLowerCase(),
      font: design.theme.font,
      corners: design.theme.corners,
    },
    announcement: design.announcement.trim(),
    sections: design.sections.map((s) => ({
      id: s.id,
      type: s.type,
      hidden: s.hidden,
      layout: s.layout,
      heading: s.heading.trim(),
      text: s.text.trim(),
      image: s.image,
      button_label: s.button_label.trim(),
      button_url: cleanUrl(s.button_url),
      items: s.items
        .map((i) => ({ title: i.title.trim(), text: i.text.trim(), image: i.image }))
        .filter((i) => i.title || i.text || i.image),
    })),
    footer: {
      text: design.footer.text.trim(),
      show_contact: design.footer.show_contact,
      links: design.footer.links
        .map((l) => ({ label: l.label.trim(), url: cleanUrl(l.url) }))
        .filter((l) => l.label || l.url),
    },
  }
}

export const sameDesign = (a: StoreDesign, b: StoreDesign) =>
  JSON.stringify(cleanDesign(a)) === JSON.stringify(cleanDesign(b))

/** Only https links are shown, whatever was saved. */
export const safeUrl = (url: string) => (/^https:\/\//i.test(url) ? url : '')

// --- colours ---------------------------------------------------------------------

const DARK_TEXT = '#111317'
const LIGHT_TEXT = '#ffffff'

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0)

const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Text colour that reads best on `hex`, so sellers can't pick an unreadable pair. */
const textOn = (hex: string) => (luminance(hex) > 0.18 ? DARK_TEXT : LIGHT_TEXT)

/** `amount` of `b` mixed into `a`. */
const mix = (a: string, b: string, amount: number) => {
  const to = rgb(b)
  return `#${rgb(a)
    .map((v, i) => Math.round(v + (to[i] - v) * amount).toString(16).padStart(2, '0'))
    .join('')}`
}

/** The accent mixed into the background, as strongly as text on it stays easy to read. */
const tintOf = (background: string, accent: string, text: string) => {
  for (let amount = 0.4; amount > 0; amount -= 0.05) {
    const tint = mix(background, accent, amount)
    const [light, dark] = [luminance(tint), luminance(text)].sort((a, b) => b - a)
    if ((light + 0.05) / (dark + 0.05) >= 5.5) return tint
  }
  return background
}

/** CSS variables used by the storefront components. */
export function themeStyle({ accent, background, font, corners }: Theme): CSSProperties {
  const text = textOn(background)
  const surface = text === DARK_TEXT ? '#ffffff' : mix(background, LIGHT_TEXT, 0.08)
  const corner = CORNERS[corners] ?? CORNERS.soft
  const { family } = FONTS[font] ?? FONTS.inter
  return {
    '--sf-bg': background,
    '--sf-text': text,
    '--sf-muted': mix(text, background, 0.3),
    '--sf-surface': surface,
    '--sf-border': mix(surface, text, 0.12),
    '--sf-tint': tintOf(background, accent, text),
    '--sf-line': `rgba(${rgb(text === DARK_TEXT ? LIGHT_TEXT : text).join(', ')}, ${text === DARK_TEXT ? 0.55 : 0.08})`,
    '--sf-accent': accent,
    '--sf-on-accent': textOn(accent),
    '--sf-radius': corner.card,
    '--sf-button-radius': corner.button,
    '--sf-heading-font': family,
    // The serif is for headings only: its figures make prices hard to read.
    fontFamily: font === 'serif' ? FONTS.inter.family : family,
  } as CSSProperties
}
