import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'

const CartContext = createContext(null)

const STORAGE_KEY = 'freco-cart'

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const { product, quantity } = action
      const existing = state.items.find((i) => i.id === product.id)
      if (existing) {
        const capped = Math.min(existing.quantity + quantity, product.stock)
        return {
          items: state.items.map((i) =>
            i.id === product.id ? { ...i, quantity: capped } : i,
          ),
        }
      }
      return {
        items: [
          ...state.items,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            category: product.category,
            stock: product.stock,
            quantity: Math.min(quantity, product.stock),
          },
        ],
      }
    }
    case 'SET_QUANTITY': {
      const quantity = Math.max(1, action.quantity)
      return {
        items: state.items.map((i) =>
          i.id === action.id
            ? { ...i, quantity: Math.min(quantity, i.stock) }
            : i,
        ),
      }
    }
    case 'REMOVE':
      return { items: state.items.filter((i) => i.id !== action.id) }
    case 'CLEAR':
      return { items: [] }
    case 'REPLACE':
      return { items: Array.isArray(action.items) ? action.items : [] }
    default:
      return state
  }
}

export function CartProvider({ children }) {
  // Start empty so the pre-rendered (server) HTML and the first client render
  // match — this keeps hydration clean. The saved cart is loaded after mount.
  const [state, dispatch] = useReducer(cartReducer, { items: [] })
  const hydrated = useRef(false)

  // Load the persisted cart once, after mount (declared before the persist
  // effect so it runs first on the initial commit).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const items = JSON.parse(raw)
        if (Array.isArray(items) && items.length) {
          dispatch({ type: 'REPLACE', items })
        }
      }
    } catch {
      // ignore corrupt / unavailable storage
    }
  }, [])

  // Persist on change, but skip the initial (pre-hydration) commit so we don't
  // overwrite the saved cart with the empty starting state.
  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true
      return
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items))
    } catch {
      // storage may be unavailable (private mode) — safe to ignore
    }
  }, [state.items])

  const value = useMemo(() => {
    const totalItems = state.items.reduce((sum, i) => sum + i.quantity, 0)
    const subtotal = state.items.reduce((sum, i) => sum + i.price * i.quantity, 0)
    return {
      items: state.items,
      totalItems,
      subtotal,
      addToCart: (product, quantity = 1) =>
        dispatch({ type: 'ADD', product, quantity }),
      setQuantity: (id, quantity) =>
        dispatch({ type: 'SET_QUANTITY', id, quantity }),
      removeFromCart: (id) => dispatch({ type: 'REMOVE', id }),
      clearCart: () => dispatch({ type: 'CLEAR' }),
    }
  }, [state.items])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within a CartProvider')
  return ctx
}
