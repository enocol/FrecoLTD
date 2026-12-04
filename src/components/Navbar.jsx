import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { BUSINESS } from '../utils/format.js'
import products from '../data/products.json'

// Build the Shop mega-menu data from the catalogue, so it stays in sync.
const makesFor = (category) => {
  const makes = []
  for (const p of products.filter((x) => x.category === category)) {
    const found = makes.find((m) => m.brand === p.brand)
    if (found) found.count += 1
    else makes.push({ brand: p.brand, count: 1 })
  }
  return makes.sort((a, b) => b.count - a.count)
}
const ENGINE_MAKES = makesFor('Engines')
const TRANS_MAKES = makesFor('Transmissions')
const ENGINE_COUNT = products.filter((p) => p.category === 'Engines').length
const TRANS_COUNT = products.filter((p) => p.category === 'Transmissions').length

export default function Navbar() {
  const { totalItems } = useCart()
  const [open, setOpen] = useState(false)
  const [shopClosed, setShopClosed] = useState(false)
  const [q, setQ] = useState('')
  const { pathname } = useLocation()
  const navigate = useNavigate()

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  const submitSearch = (e) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop')
    setQ('')
  }

  const makeLink = (category, brand) =>
    `/shop?category=${encodeURIComponent(category)}&q=${encodeURIComponent(brand)}`

  return (
    <>
      <div className="announce">
        <div className="announce__inner">
          <span>
            <strong>Free UK delivery</strong> on orders over £1,000
          </span>
          <span className="announce__sep" aria-hidden="true">
            ·
          </span>
          <span>90-day warranty on every engine &amp; transmission</span>
        </div>
      </div>

      <header className="navbar">
        <div className="container navbar__inner">
          <Link
            to="/"
            className="brand"
            aria-label="Freco Limited home"
            onClick={() => setOpen(false)}
          >
            <img
              className="brand__mark"
              src="/brand/freco-emblem.svg"
              alt=""
              aria-hidden="true"
              width="38"
              height="38"
            />
            <span className="brand__text">
              Freco<span className="brand__accent">Limited</span>
            </span>
          </Link>

          <nav className="navbar__links" aria-label="Primary">
            <NavLink to="/" end className="navlink">
              Home
            </NavLink>

            <div
              className={`navitem--menu ${shopClosed ? 'is-closed' : ''}`}
              onMouseLeave={() => setShopClosed(false)}
              onClick={(e) => {
                // Close the dropdown as soon as any link inside it is clicked;
                // it re-opens on the next hover (see onMouseLeave above).
                if (e.target.closest('a')) setShopClosed(true)
              }}
            >
              <NavLink to="/shop" className="navlink navlink--menu">
                Shop{' '}
                <span className="caret" aria-hidden="true">
                  ▾
                </span>
              </NavLink>

              <div className="megamenu" role="menu" aria-label="Shop">
                <div className="megamenu__cols">
                  <div className="megamenu__col">
                    <Link to="/shop?category=Engines" className="megamenu__head">
                      Engines <span>{ENGINE_COUNT}</span>
                    </Link>
                    {ENGINE_MAKES.map((m) => (
                      <Link key={m.brand} to={makeLink('Engines', m.brand)}>
                        {m.brand} engines <span>{m.count}</span>
                      </Link>
                    ))}
                  </div>

                  <div className="megamenu__col">
                    <Link
                      to="/shop?category=Transmissions"
                      className="megamenu__head"
                    >
                      Transmissions <span>{TRANS_COUNT}</span>
                    </Link>
                    {TRANS_MAKES.map((m) => (
                      <Link key={m.brand} to={makeLink('Transmissions', m.brand)}>
                        {m.brand} transmissions <span>{m.count}</span>
                      </Link>
                    ))}
                  </div>

                  <div className="megamenu__promo">
                    <p className="megamenu__kicker">Before you order</p>
                    <p>
                      Send your VIN and original engine or transmission code and
                      we’ll confirm fitment with you.
                    </p>
                    <Link to="/contact" className="btn btn--primary btn--sm">
                      Fitment assistance
                    </Link>
                    <Link to="/shop" className="megamenu__all">
                      Browse all products ↗
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <NavLink to="/about" className="navlink">
              About
            </NavLink>
            <NavLink to="/contact" className="navlink">
              Contact
            </NavLink>
          </nav>

          <div className="navbar__search">
            <form onSubmit={submitSearch} role="search">
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search engines, transmissions or SKU"
                aria-label="Search products"
              />
              <button type="submit" aria-label="Search">
                🔍
              </button>
            </form>
          </div>

          <div className="navbar__actions">
            <a
              href={BUSINESS.phoneHref}
              className="nav-icon"
              aria-label={`Call us on ${BUSINESS.phone}`}
            >
              📞
            </a>
            <Link
              to="/cart"
              className="nav-icon"
              aria-label={`Basket, ${totalItems} items`}
            >
              🛒
              {totalItems > 0 && (
                <span className="cart-button__badge">{totalItems}</span>
              )}
            </Link>

            <button
              type="button"
              className="navbar__toggle"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              <span className={`hamburger ${open ? 'is-open' : ''}`} aria-hidden="true">
                <span></span>
                <span></span>
                <span></span>
              </span>
            </button>
          </div>
        </div>

        <nav
          id="mobile-menu"
          className={`navbar__mobile ${open ? 'is-open' : ''}`}
          aria-label="Mobile"
        >
          <div className="container navbar__mobile-list">
            <NavLink to="/" end className="navbar__mobile-link" onClick={() => setOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/shop" className="navbar__mobile-link" onClick={() => setOpen(false)}>
              Shop — all products
            </NavLink>
            <NavLink
              to="/shop?category=Engines"
              className="navbar__mobile-link navbar__mobile-link--sub"
              onClick={() => setOpen(false)}
            >
              Engines
            </NavLink>
            <NavLink
              to="/shop?category=Transmissions"
              className="navbar__mobile-link navbar__mobile-link--sub"
              onClick={() => setOpen(false)}
            >
              Transmissions
            </NavLink>
            <NavLink to="/about" className="navbar__mobile-link" onClick={() => setOpen(false)}>
              About
            </NavLink>
            <NavLink to="/contact" className="navbar__mobile-link" onClick={() => setOpen(false)}>
              Contact
            </NavLink>
          </div>
        </nav>
      </header>
    </>
  )
}
