import React from 'react'
import { restaurantDetails } from './data'

// A broken page still tells how to order.
export class ErrorBoundary extends React.Component {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() {
    const { t, children } = this.props
    if (!this.state.broken) return children
    return <main className="page-section wrap page-broken">
      <h1>{t('brokenTitle')}</h1>
      <p>{t('orderByPhone')}: <a href={'tel:' + restaurantDetails.phoneDigits}>{restaurantDetails.phone}</a></p>
      <button type="button" className="button button-red" onClick={() => window.location.reload()}>{t('reload')}</button>
    </main>
  }
}
