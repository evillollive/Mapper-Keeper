/** Favorites for stamps and materials. One button acts on the chosen item, so the list itself holds only
    things to pick; a small star marks the ones already saved. */
function Star({ filled }: { filled: boolean }) {
  return <svg className="ui-icon" width="1.25em" height="1.25em" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" />
  </svg>;
}

export function FavoriteMark() {
  return <span className="favorite-mark"><Star filled /></span>;
}

export function FavoriteToggle({ name, on, onToggle, compact = false }: { name: string; on: boolean; onToggle: () => void; compact?: boolean }) {
  return <button type="button" className="asset-favorite" aria-label={`Favorite ${name}`} title={on ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={on} onClick={onToggle}>
    <Star filled={on} />{!compact && (on ? 'Favorited' : 'Favorite')}
  </button>;
}

export function FavoritesFilter({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return <button type="button" className="favorites-filter" aria-label={label} title={label} aria-pressed={on} onClick={onToggle}>
    <Star filled={on} />Favorites
  </button>;
}
