import { Link } from 'react-router-dom'
import { BUSINESS, COLLECTION_POINT } from '../utils/format.js'

export default function About() {
  return (
    <div className="container section">
      <h1 className="page-title">About Freco Limited</h1>
      <p className="page-subtitle">
        A UK importer of quality JDM engines and transmissions — inspected,
        tested, warranted and delivered across the country.
      </p>

      <div className="legal panel">
        <h2>Who we are</h2>
        <p>
          Freco Limited is a UK-registered motor business importing and
          supplying used JDM engines and transmissions to drivers, garages and
          trade customers. Whether you’re replacing a tired engine or sourcing a
          transmission swap, our aim is to make quality imported units easy to
          find, fairly priced and quick to deliver.
        </p>

        <h2>What we sell</h2>
        <ul>
          <li>
            <strong>JDM engines</strong> — imported, inspected and tested units
            from Subaru, Honda, Toyota, Nissan and more.
          </li>
          <li>
            <strong>Transmissions</strong> — automatic, CVT and manual units,
            with matching differentials where listed.
          </li>
          <li>
            <strong>Engine &amp; transmission swaps</strong> — complete packages
            for popular JDM applications.
          </li>
          <li>
            <strong>Fitment support</strong> — we confirm the match to your
            vehicle before you order.
          </li>
        </ul>

        <h2>Why buy from us</h2>
        <ul>
          <li>
            <strong>Tested stock</strong> — engines and major components are
            inspected and tested before they’re sold.
          </li>
          <li>
            <strong>Warranty on every order</strong> — see our{' '}
            <Link to="/warranty">warranty policy</Link> for length and
            conditions.
          </li>
          <li>
            <strong>UK delivery</strong> — fast shipping across mainland UK, with
            free delivery over £1,000 and free click &amp; collect. See{' '}
            <Link to="/delivery">shipping &amp; delivery</Link>.
          </li>
          <li>
            <strong>Secure checkout</strong> — pay safely by card; your card
            details never touch our servers.
          </li>
        </ul>

        <h2>Collection in person</h2>
        <p>Prefer to collect? You can pick your order up from our depot:</p>
        <p>
          <strong>{COLLECTION_POINT.name}</strong>
          <br />
          {COLLECTION_POINT.line1}
          <br />
          {COLLECTION_POINT.line2}
          <br />
          {COLLECTION_POINT.city}, {COLLECTION_POINT.postcode}
          <br />
          🕒 {COLLECTION_POINT.hours}
        </p>

        <h2>Company details</h2>
        <p>
          {BUSINESS.legalName} is registered in {BUSINESS.placeOfRegistration}{' '}
          (company no. {BUSINESS.companyNumber}). Registered office:{' '}
          {BUSINESS.registeredOffice}.
        </p>
        <p>
          Email{' '}
          <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> · Phone{' '}
          <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>
        </p>

        <p className="legal__foot">
          <Link to="/shop" className="btn btn--primary btn--lg">
            Shop all products
          </Link>{' '}
          <Link to="/contact" className="btn btn--ghost btn--lg">
            Contact us
          </Link>
        </p>
      </div>
    </div>
  )
}
