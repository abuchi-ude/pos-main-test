'use client'

interface CategorySidebarProps {
  categories: string[]
  selectedCategory: string
  onSelectCategory: (category: string) => void
}

export default function CategorySidebar({
  categories,
  selectedCategory,
  onSelectCategory,
}: CategorySidebarProps) {
  return (
    <aside className="w-28 shrink-0 flex flex-col gap-2 p-3 bg-pos-panel overflow-y-auto">
      {categories.map((category) => {
        const isActive = category === selectedCategory
        return (
          <button
            key={category}
            onClick={() => onSelectCategory(category)}
            className={`
              w-full py-6 px-2 rounded-xl text-sm font-semibold text-center
              transition-colors duration-150 cursor-pointer
              ${isActive
                ? 'bg-pos-active-cat text-white'
                : 'bg-pos-card text-pos-secondary hover:bg-pos-input hover:text-pos-primary'
              }
            `}
          >
            {category}
          </button>
        )
      })}
    </aside>
  )
}
