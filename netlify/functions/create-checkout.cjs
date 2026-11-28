// Creates a Square hosted Checkout (Payment Link) and returns its payment URL.
//
// Hosted checkout: the browser only sends product IDs + quantities;
// prices are rebuilt here from our own catalogue (products.json), so amounts can
// never be tampered with. The customer pays on Square's hosted page — card data
// never touches our site.
//
// Environment variables (set in Netlify → Site settings → Environment variables):
//   SQUARE_ACCESS_TOKEN   – access token from the Square Developer Dashboard
//   SQUARE_LOCATION_ID    – the location that takes the order (GBP location)
//   SQUARE_ENVIRONMENT    – 'production' (default) or 'sandbox'
//   SQUARE_VERSION        – optional Square-Version date (defaults below)

const crypto = require('crypto')
const products = require('../../src/data/products.json')

// Keep in sync with src/utils/format.js
const FREE_DELIVERY_THRESHOLD = 1000
const DELIVERY_FEE = 24.99

const SQUARE_VERSION = process.env.SQUARE_VERSION || '2023-10-18'

const json = (statusCode, data) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

function squareBase() {
  return process.env.SQUARE_ENVIRONMENT === 'sandbox'
    ? 'https://connect.squareupsandbox.com'
    : 'https://connect.squareup.com'
}

async function squareFetch(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(squareBase() + path, {
    method,
    headers: {
      'Square-Version': SQUARE_VERSION,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed.' })
  }

  const token = process.env.SQUARE_ACCESS_TOKEN
  const locationId = process.env.SQUARE_LOCATION_ID
  if (!token || !locationId) {
    return json(503, {
      error: 'Online payment is not configured yet. Please contact us to order.',
    })
  }

  let payload
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body || '', 'base64').toString('utf8')
      : event.body || '{}'
    payload = JSON.parse(raw)
  } catch {
    return json(400, { error: 'Invalid request.' })
  }

  const { items, fulfilment } = payload || {}
  if (!Array.isArray(items) || items.length === 0) {
    return json(400, { error: 'Your basket is empty.' })
  }

  const byId = new Map(products.map((p) => [p.id, p]))
  const line_items = []
  let subtotal = 0

  for (const item of items) {
    const product = byId.get(item && item.id)
    if (!product) {
      return json(400, { error: 'Sorry, a product in your basket is no longer available.' })
    }
    const stockCap = Number.isFinite(product.stock) ? product.stock : 99
    const quantity = Math.max(1, Math.min(parseInt(item.quantity, 10) || 1, stockCap))
    subtotal += product.price * quantity

    line_items.push({
      name: product.name,
      quantity: String(quantity),
      base_price_money: {
        amount: Math.round(product.price * 100),
        currency: 'GBP',
      },
    })
  }

  const isDelivery = fulfilment !== 'collection'
  const deliveryFee = isDelivery && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0
  const shippingMinor = Math.round(deliveryFee * 100)

  const origin =
    event.headers.origin ||
    (event.headers.host ? `https://${event.headers.host}` : '')

  const body = {
    idempotency_key: crypto.randomUUID(),
    order: {
      location_id: locationId,
      line_items,
      metadata: {
        fulfilment: isDelivery ? 'delivery' : 'collection',
        shipping_minor: String(shippingMinor),
      },
    },
    checkout_options: {
      redirect_url: `${origin}/order-confirmation`,
      ask_for_shipping_address: isDelivery,
      merchant_support_email: 'support@frecolimited.co.uk',
    },
  }

  if (isDelivery && shippingMinor > 0) {
    body.checkout_options.shipping_fee = {
      name: 'UK delivery',
      charge: { amount: shippingMinor, currency: 'GBP' },
    }
  }

  const { ok, data } = await squareFetch('/v2/online-checkout/payment-links', {
    method: 'POST',
    token,
    body,
  })

  if (!ok || !data.payment_link || !data.payment_link.url) {
    console.error('Square payment link error:', JSON.stringify(data.errors || data))
    return json(502, { error: 'We couldn’t start the payment. Please try again.' })
  }

  return json(200, { url: data.payment_link.url })
}
