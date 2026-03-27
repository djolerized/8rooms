import {
  Motorcycle,
  Moped,
  Jeep,
  Lightning,
  BaseballHelmet,
  TShirt,
  Boot,
  Tire,
  Wrench,
  Bag,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'

const CATEGORY_ICON_MAP: Record<string, Icon> = {
  motocikli: Motorcycle,
  skuteri: Moped,
  kvadovi: Jeep,
  'elektricna-vozila': Lightning,
  kacige: BaseballHelmet,
  odeca: TShirt,
  obuca: Boot,
  gume: Tire,
  delovi: Wrench,
  oprema: Bag,
}

export function CategoryIcon({
  slug,
  size = 24,
  active = false,
  className = '',
}: {
  slug: string
  size?: number
  active?: boolean
  className?: string
}) {
  const Icon = CATEGORY_ICON_MAP[slug]
  if (!Icon) return null
  return (
    <Icon
      size={size}
      weight={active ? 'fill' : 'regular'}
      className={className}
    />
  )
}
