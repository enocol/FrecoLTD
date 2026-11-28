// Square webhook — the reliable way to learn about paid orders.
//
// Square calls this endpoint when a payment completes, so it fires even if the
// customer closes the tab before returning to the site. It verifies Square's
// HMAC-SHA256 signature on the RAW request body, then emails an order
// notification to the business (and a confirmation to the customer) via Resend.
//
// Subscribe this URL in the Square Developer Dashboard (Webhooks) to the events
// `payment.created` and `payment.updated`.
//
// Environment variables (set in Netlify → Site settings → Environment variables):
//   SQUARE_ACCESS_TOKEN          – access token (to look the order up)
//   SQUARE_WEBHOOK_SIGNATURE_KEY – signature key from the webhook subscription
//   SQUARE_WEBHOOK_URL           – the EXACT notification URL you registered
//   SQUARE_ENVIRONMENT           – 'production' (default) or 'sandbox'
//   RESEND_API_KEY               – API key from resend.com (email sending)
//   ORDER_EMAIL_FROM             – verified sender, e.g. "Freco Limited <orders@frecolimited.co.uk>"
//   ORDER_NOTIFICATION_EMAIL     – where order alerts go (defaults below)

const crypto = require('crypto')

const DEFAULT_MERCHANT_EMAIL = 'support@frecolimited.co.uk'
const DEFAULT_FROM = 'Freco Limited <onboarding@resend.dev>'
const SQUARE_VERSION = process.env.SQUARE_VERSION || '2023-10-18'

function squareBase() {
  return process.env.SQUARE_ENVIRONMENT === 'sandbox'
    ? 'https://connect.squareupsandbox.com'
    : 'https://connect.squareup.com'
}

exports.handler = async (event) => {
  const token = process.env.SQUARE_ACCESS_TOKEN
  const signatureKey = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY
  if (!token || !signatureKey) {
    console.error('Webhook not configured: missing SQUARE_ACCESS_TOKEN or SQUARE_WEBHOOK_SIGNATURE_KEY.')
    return { statusCode: 500, body: 'Webhook not configured.' }
  }

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body || '', 'base64').toString('utf8')
    : event.body || ''
  const signature =
    event.headers['x-square-hmacsha256-signature'] ||
    event.headers['X-Square-HmacSha256-Signature']
  const notificationUrl = process.env.SQUARE_WEBHOOK_URL || reconstructUrl(event)

  if (!verifySignature(rawBody, signature, signatureKey, notificationUrl)) {
    console.error('Square webhook signature verification failed.')
    return { statusCode: 400, body: 'Signature verification failed.' }
  }

  let body
  try {
    body = JSON.parse(rawBody)
  } catch {
    return { statusCode: 400, body: 'Bad payload.' }
  }

  const type = body.type
  const payment = body.data && body.data.object && body.data.object.payment

  if (
    (type === 'payment.created' || type === 'payment.updated') &&
    payment &&
    payment.status === 'COMPLETED'
  ) {
    try {
      const order = payment.order_id ? await retrieveOrder(payment.order_id, token) : null
      await sendOrderEmails(order, payment)
    } catch (err) {
      // Log and still return 200: the payment succeeded and the order is safe
      // in the Square Dashboard. A non-200 would make Square retry.
      console.error('Order notification failed:', err && err.message)
    }
  }

  return { statusCode: 200, body: JSON.stringify({ received: true }) }
}

function reconstructUrl(event) {
  const proto = event.headers['x-forwarded-proto'] || 'https'
  const host = event.headers['x-forwarded-host'] || event.headers.host
  const path = event.path || '/.netlify/functions/square-webhook'
  return `${proto}://${host}${path}`
}

function verifySignature(rawBody, signature, key, url) {
  if (!signature || !url) return false
  const expected = crypto.createHmac('sha256', key).update(url + rawBody).digest('base64')
  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

async function retrieveOrder(orderId, token) {
  const res = await fetch(`${squareBase()}/v2/orders/${encodeURIComponent(orderId)}`, {
    headers: {
      'Square-Version': SQUARE_VERSION,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })
  const data = await res.json().catch(() => ({}))
  return data.order || null
}

async function sendOrderEmails(order, payment) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.warn('RESEND_API_KEY not set — skipping emails. Order is in the Square Dashboard.')
    return
  }

  const from = process.env.ORDER_EMAIL_FROM || DEFAULT_FROM
  const merchantTo = process.env.ORDER_NOTIFICATION_EMAIL || DEFAULT_MERCHANT_EMAIL

  const currency =
    (payment && payment.amount_money && payment.amount_money.currency) ||
    (order && order.total_money && order.total_money.currency) ||
    'GBP'
  const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency })
  const money = (minor) => gbp.format((minor || 0) / 100)

  const orderId = (order && order.id) || (payment && payment.order_id) || ''
  const reference = 'FRC-' + String(orderId).slice(-8).toUpperCase()
  const fulfilment = (order && order.metadata && order.metadata.fulfilment) || 'delivery'

  const recipient =
    (order &&
      order.fulfillments &&
      order.fulfillments[0] &&
      order.fulfillments[0].shipment_details &&
      order.fulfillments[0].shipment_details.recipient) ||
    {}
  const customerName = recipient.display_name || ''
  const customerEmail =
    recipient.email_address || (payment && payment.buyer_email_address) || ''
  const customerPhone = recipient.phone_number || ''

  const totalMinor =
    (order && order.total_money && order.total_money.amount) ||
    (payment && payment.amount_money && payment.amount_money.amount) ||
    0

  const lineItems = (order && order.line_items) || []
  const rows = lineItems
    .map(
      (li) =>
        `<tr><td style="padding:6px 0;">${escapeHtml(li.name || 'Item')}</td>` +
        `<td style="padding:6px 0;text-align:center;">×${escapeHtml(li.quantity || '1')}</td>` +
        `<td style="padding:6px 0;text-align:right;">${money(
          (li.total_money && li.total_money.amount) || 0,
        )}</td></tr>`,
    )
    .join('')

  const addr = recipient.address || null
  const addressBlock = addr
    ? [
        customerName,
        addr.address_line_1,
        addr.address_line_2,
        addr.locality,
        addr.postal_code,
        addr.country,
      ]
        .filter(Boolean)
        .map(escapeHtml)
        .join('<br>')
    : 'Collection in person'

  const summary = `
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      ${rows}
      <tr><td colspan="3" style="border-top:1px solid #e2e5ea;padding-top:8px;"></td></tr>
      <tr><td colspan="2" style="padding:2px 0;"><strong>Total paid</strong></td>
          <td style="padding:2px 0;text-align:right;"><strong>${money(totalMinor)}</strong></td></tr>
    </table>`

  // 1) Merchant notification.
  const merchantHtml = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#16181d;max-width:560px;">
      <h2 style="margin:0 0 4px;">New order ${escapeHtml(reference)}</h2>
      <p style="margin:0 0 16px;color:#6b7280;">${money(totalMinor)} · ${escapeHtml(
        fulfilment === 'collection' ? 'Collection' : 'Delivery',
      )}</p>
      ${summary}
      <h3 style="margin:20px 0 6px;">Customer</h3>
      <p style="margin:0;font-size:14px;line-height:1.6;">
        ${escapeHtml(customerName || '—')}<br>
        ${escapeHtml(customerEmail || '—')}<br>
        ${escapeHtml(customerPhone || '')}
      </p>
      <h3 style="margin:20px 0 6px;">${fulfilment === 'collection' ? 'Fulfilment' : 'Ship to'}</h3>
      <p style="margin:0;font-size:14px;line-height:1.6;">${addressBlock}</p>
    </div>`

  await resendSend(apiKey, {
    from,
    to: [merchantTo],
    reply_to: customerEmail || undefined,
    subject: `New order ${reference} — ${money(totalMinor)}`,
    html: merchantHtml,
  })

  // 2) Customer confirmation (best-effort).
  if (customerEmail) {
    const customerHtml = `
      <div style="font-family:Arial,Helvetica,sans-serif;color:#16181d;max-width:560px;">
        <h2 style="margin:0 0 4px;">Thank you for your order</h2>
        <p style="margin:0 0 16px;color:#6b7280;">Order reference <strong>${escapeHtml(
          reference,
        )}</strong></p>
        ${summary}
        <h3 style="margin:20px 0 6px;">${fulfilment === 'collection' ? 'Collection' : 'Delivery'}</h3>
        <p style="margin:0;font-size:14px;line-height:1.6;">${addressBlock}</p>
        <p style="margin:20px 0 0;font-size:14px;color:#6b7280;">
          Questions? Just reply to this email or contact Freco Limited.
        </p>
      </div>`

    try {
      await resendSend(apiKey, {
        from,
        to: [customerEmail],
        subject: `Your Freco Limited order ${reference}`,
        html: customerHtml,
      })
    } catch (err) {
      console.error('Customer email failed:', err && err.message)
    }
  }
}

async function resendSend(apiKey, payload) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Resend ${res.status}: ${detail}`)
  }
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
