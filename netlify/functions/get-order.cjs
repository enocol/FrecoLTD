// Retrieves a Square order so the confirmation page can show a receipt.
//
// Square redirects the buyer back to /order-confirmation?orderId=... after
// payment. The page passes that id here; we look the order up with the secret
// access token (never exposed to the browser) and return a sanitized receipt.
//
// Environment variables:
//   SQUARE_ACCESS_TOKEN – access token from the Square Developer Dashboard
//   SQUARE_ENVIRONMENT  – 'production' (default) or 'sandbox'
//   SQUARE_VERSION      – optional Square-Version date (defaults below)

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

exports.handler = async (event) => {
  const token = process.env.SQUARE_ACCESS_TOKEN
  if (!token) {
    return json(503, { error: 'Online payment is not configured yet.' })
  }

  const q = event.queryStringParameters || {}
  const orderId = q.order_id || q.orderId
  if (!orderId) {
    return json(400, { error: 'Missing order reference.' })
  }

  const res = await fetch(`${squareBase()}/v2/orders/${encodeURIComponent(orderId)}`, {
    headers: {
      'Square-Version': SQUARE_VERSION,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.order) {
    return json(404, { error: 'We couldn’t find that order.' })
  }

  const order = data.order
  const total = (order.total_money && order.total_money.amount) || 0
  const tendered = (order.tenders || []).reduce(
    (sum, t) => sum + ((t.amount_money && t.amount_money.amount) || 0),
    0,
  )
  const paid = order.state === 'COMPLETED' || (total > 0 && tendered >= total)

  const meta = order.metadata || {}
  const fulfilment = meta.fulfilment === 'collection' ? 'collection' : 'delivery'
  const shippingAmount = Number(
    meta.shipping_minor != null
      ? meta.shipping_minor
      : (order.total_service_charge_money && order.total_service_charge_money.amount) || 0,
  )

  const recipient =
    (order.fulfillments &&
      order.fulfillments[0] &&
      order.fulfillments[0].shipment_details &&
      order.fulfillments[0].shipment_details.recipient) ||
    null
  const addr = (recipient && recipient.address) || null

  const items = (order.line_items || []).map((li) => ({
    name: li.name || 'Item',
    quantity: Number(li.quantity || '1'),
    amountTotal: (li.total_money && li.total_money.amount) || 0,
  }))

  return json(200, {
    paid,
    reference: 'FRC-' + String(order.id || '').slice(-8).toUpperCase(),
    email: (recipient && recipient.email_address) || null,
    name: (recipient && recipient.display_name) || null,
    amountTotal: total,
    shippingAmount,
    currency: (order.total_money && order.total_money.currency) || 'GBP',
    fulfilment,
    address: addr
      ? {
          line1: addr.address_line_1 || '',
          line2: addr.address_line_2 || '',
          city: addr.locality || '',
          postal_code: addr.postal_code || '',
        }
      : null,
    items,
  })
}
