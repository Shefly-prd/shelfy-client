import type { Target } from '../components/storefront/edit'
import { newItem, Section, SECTION_INFO, StoreDesign } from './design'

/** Changes the seller makes by clicking in the preview. */
export type DesignEdit =
  | { do: 'set'; at: Target; value: string }
  | { do: 'move'; id: string; by: 1 | -1 }
  | { do: 'toggle'; id: string }
  | { do: 'remove'; id: string }
  | { do: 'add-item'; id: string }
  | { do: 'remove-item'; id: string; index: number }

const inSection = (design: StoreDesign, id: string, change: (section: Section) => Section): StoreDesign => ({
  ...design,
  sections: design.sections.map((s) => (s.id === id ? change(s) : s)),
})

export function applyEdit(design: StoreDesign, edit: DesignEdit): StoreDesign {
  switch (edit.do) {
    case 'set': {
      const { at, value } = edit
      if (at.area === 'announcement') return { ...design, announcement: value }
      if (at.area === 'footer') return { ...design, footer: { ...design.footer, text: value } }
      if (at.area === 'section') return inSection(design, at.id, (s) => ({ ...s, [at.field]: value }))
      return inSection(design, at.id, (s) => ({
        ...s,
        items: s.items.map((item, i) => (i === at.index ? { ...item, [at.field]: value } : item)),
      }))
    }
    case 'move': {
      const from = design.sections.findIndex((s) => s.id === edit.id)
      const to = from + edit.by
      if (from < 0 || to < 0 || to >= design.sections.length) return design
      const sections = [...design.sections]
      ;[sections[from], sections[to]] = [sections[to], sections[from]]
      return { ...design, sections }
    }
    // Without its products, a shop couldn't sell anything.
    case 'toggle':
      return inSection(design, edit.id, (s) => (s.type === 'products' ? s : { ...s, hidden: !s.hidden }))
    case 'remove':
      return { ...design, sections: design.sections.filter((s) => s.id !== edit.id || s.type === 'products') }
    case 'add-item':
      return inSection(design, edit.id, (s) =>
        s.items.length < (SECTION_INFO[s.type].items?.max ?? 0) ? { ...s, items: [...s.items, newItem()] } : s,
      )
    case 'remove-item':
      return inSection(design, edit.id, (s) => ({ ...s, items: s.items.filter((_, i) => i !== edit.index) }))
  }
}
