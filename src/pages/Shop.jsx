import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import products from '../data/products.json'
import ProductCard from '../components/ProductCard.jsx'

const CATEGORIES = ['All', 'Engines', 'Transmissions', 'Parts']
const PER_PAGE = 24

// Windowed page numbers: 1 … n-1 n n+1 … total
function pageWindow(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const out = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) out.push('…')
  for (let i = start; i <= end; i++) out.push(i)
  if (end < total - 1) out.push('…')
  out.push(total)
  return out
}

const SORTS = {
  featured: 'Default sorting',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  rating: 'Top rated',
}

// Makes present in the catalogue, most stock first.
const MAKES = (() => {
  const counts = {}
  for (const p of products) counts[p.brand] = (counts[p.brand] || 0) + 1
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])
})()

const catCount = (c) =>
  c === 'All' ? products.length : products.filter((p) => p.category === c).length
const makeCount = (m) => products.filter((p) => p.brand === m).length

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeCategory = searchParams.get('category') || 'All'
  const activeMake = searchParams.get('make') || ''
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [sort, setSort] = useState('featured')
  const [page, setPage] = useState(1)

  // Keep the search box in sync when arriving via a ?q= link (navbar / hero).
  useEffect(() => {
    setQuery(searchParams.get('q') || '')
  }, [searchParams])

  // Reset to the first page whenever the filters or sort change.
  useEffect(() => {
    setPage(1)
  }, [activeCategory, activeMake, query, sort])

  const setParam = (key, value) => {
    const sp = new URLSearchParams(searchParams)
    if (value && value !== 'All') sp.set(key, value)
    else sp.delete(key)
    setSearchParams(sp, { replace: true })
  }

  const clearAll = () => {
    setQuery('')
    setSearchParams({}, { replace: true })
  }

  const visible = useMemo(() => {
    let list = products.slice()
    if (activeCategory !== 'All') list = list.filter((p) => p.category === activeCategory)
    if (activeMake) list = list.filter((p) => p.brand === activeMake)

    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          String(p.sku).toLowerCase().includes(q),
      )
    }

    switch (sort) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price)
        break
      case 'price-desc':
        list.sort((a, b) => b.price - a.price)
        break
      case 'rating':
        list.sort((a, b) => b.rating - a.rating)
        break
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured))
    }
    return list
  }, [activeCategory, activeMake, query, sort])

  const hasFilters = activeCategory !== 'All' || activeMake || query.trim()

  const totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE))
  const current = Math.min(page, totalPages)
  const pageItems = visible.slice((current - 1) * PER_PAGE, current * PER_PAGE)
  const rangeStart = visible.length === 0 ? 0 : (current - 1) * PER_PAGE + 1
  const rangeEnd = Math.min(current * PER_PAGE, visible.length)
  const goTo = (n) => {
    setPage(Math.min(Math.max(1, n), totalPages))
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="container section">
      <nav className="breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span className="breadcrumb__current">Shop</span>
      </nav>

      <header className="shop__head">
        <p className="sec-eyebrow">Freco Limited</p>
        <h1 className="page-title">Shop</h1>
      </header>

      <div className="shoplayout">
        <aside className="shopfilters" aria-label="Filters">
          <h2 className="shopfilters__title">Filter products</h2>

          <div className="shopfilters__group">
            <h3>Find by model</h3>
            <input
              type="search"
              className="input"
              placeholder="Model, engine code or SKU"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search products"
            />
          </div>

          <div className="shopfilters__group">
            <h3>Category</h3>
            <ul className="filterlist">
              {CATEGORIES.map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    className={`filterlist__item ${
                      activeCategory === c ? 'is-active' : ''
                    }`}
                    onClick={() => setParam('category', c)}
                  >
                    <span>{c === 'All' ? 'All products' : c}</span>
                    <span className="filterlist__count">{catCount(c)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="shopfilters__group">
            <h3>Make</h3>
            <ul className="filterlist">
              <li>
                <button
                  type="button"
                  className={`filterlist__item ${!activeMake ? 'is-active' : ''}`}
                  onClick={() => setParam('make', '')}
                >
                  <span>All makes</span>
                  <span className="filterlist__count">{products.length}</span>
                </button>
              </li>
              {MAKES.map((m) => (
                <li key={m}>
                  <button
                    type="button"
                    className={`filterlist__item ${
                      activeMake === m ? 'is-active' : ''
                    }`}
                    onClick={() => setParam('make', m)}
                  >
                    <span>{m}</span>
                    <span className="filterlist__count">{makeCount(m)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="shopmain">
          <div className="shopmain__bar">
            <span className="shopmain__count">
              {visible.length === 0
                ? 'No products'
                : `Showing ${rangeStart}–${rangeEnd} of ${visible.length} products`}
            </span>
            <select
              className="input shopmain__sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
            >
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <div className="shopchips">
              {activeCategory !== 'All' && (
                <button
                  type="button"
                  className="shopchip"
                  onClick={() => setParam('category', 'All')}
                >
                  Category: {activeCategory} <span aria-hidden="true">✕</span>
                </button>
              )}
              {activeMake && (
                <button
                  type="button"
                  className="shopchip"
                  onClick={() => setParam('make', '')}
                >
                  Make: {activeMake} <span aria-hidden="true">✕</span>
                </button>
              )}
              {query.trim() && (
                <button
                  type="button"
                  className="shopchip"
                  onClick={() => setQuery('')}
                >
                  Search: {query.trim()} <span aria-hidden="true">✕</span>
                </button>
              )}
              <button type="button" className="shopclear" onClick={clearAll}>
                Clear all
              </button>
            </div>
          )}

          {visible.length === 0 ? (
            <div className="empty">
              <p>No products match your filters.</p>
              <button type="button" className="btn btn--soft" onClick={clearAll}>
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid">
                {pageItems.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="pagination" aria-label="Shop pages">
                  <button
                    type="button"
                    className="pagination__btn"
                    disabled={current === 1}
                    onClick={() => goTo(current - 1)}
                  >
                    ← Prev
                  </button>
                  {pageWindow(current, totalPages).map((n, i) =>
                    n === '…' ? (
                      <span key={`gap-${i}`} className="pagination__gap">
                        …
                      </span>
                    ) : (
                      <button
                        key={n}
                        type="button"
                        className={`pagination__btn ${n === current ? 'is-active' : ''}`}
                        onClick={() => goTo(n)}
                      >
                        {n}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    className="pagination__btn"
                    disabled={current === totalPages}
                    onClick={() => goTo(current + 1)}
                  >
                    Next →
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
