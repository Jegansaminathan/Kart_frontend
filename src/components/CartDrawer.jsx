import { useState } from 'react'
import { useApp } from '../context/AppContext'
import * as api from '../api'

const IMG_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function CartDrawer() {
  const { state, dispatch, toast, refreshCart } = useApp()
  const { cart, cartOpen } = state
  const [checkingOut, setCheckingOut] = useState(false)
  const [orderForm,   setOrderForm]   = useState({ shippingAddress: '', paymentMethod: 'COD' })
  const [placing,     setPlacing]     = useState(false)

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  // All cart actions use priv axios instance (token auto-attached)
  async function changeQty(productId, qty) {
    try {
      if (qty < 1) {
        await api.removeFromCart({ productId })
      } else {
        await api.updateCartItem({ productId, quantity: qty })
      }
      await refreshCart()
    } catch (err) {
      toast(err?.response?.data?.msg || 'Update failed', 'error')
    }
  }

  async function remove(productId) {
    try {
      await api.removeFromCart({ productId })
      await refreshCart()
      toast('Item removed', 'info')
    } catch (err) {
      toast(err?.response?.data?.msg || 'Remove failed', 'error')
    }
  }
  async function clear() {
    try {
      await api.clearCart()
      await refreshCart()
      toast('Cart cleared', 'info')
    } catch (err) {
      toast(err?.response?.data?.msg || 'Clear failed', 'error')
    }
  } 

  async function placeOrder() {
    if (!orderForm.shippingAddress.trim()) {
      toast('Enter a shipping address', 'error')
      return
    }
    setPlacing(true)
    try {
      const res = await api.createOrder(orderForm)
      if (res.order) {
        dispatch({ type: 'SET_CART', cart: [] })
        dispatch({ type: 'CLOSE_CART' })
        setCheckingOut(false)
        toast('Order placed! 🎉', 'success')
      } else {
        toast(res.msg || 'Order failed', 'error')
      }
    } catch (err) {
      toast(err?.response?.data?.msg || 'Order failed', 'error')
    }
    setPlacing(false)
  }

  return (
    <>
      {cartOpen && (
        <div
          onClick={() => dispatch({ type: 'CLOSE_CART' })}
          style={{ position: 'fixed', inset: 0, zIndex: 180, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
        />
      )}

      <aside style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 190,
        width: 420, maxWidth: '100vw',
        background: 'var(--bg2)', borderLeft: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        transform: cartOpen ? 'translateX(0)' : 'translateX(100%)',
        transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1)',
        boxShadow: '-20px 0 60px rgba(0,0,0,0.5)',
      }}>
        {/* Header */}
        <div style={{ padding: '80px 14px 10px 14px', borderBottom: '0.5px solid var(--border)', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',flex:0.5 }}>
          <h2 style={{ fontFamily: "'Bebas Neue'", fontSize: 26, letterSpacing: 2, color: 'var(--accent)' }}>
            CART {cart.length > 0 && `(${cart.length})`}
          </h2>
          <button onClick={() => dispatch({ type: 'CLOSE_CART' })} style={iconBtn}>✕</button>
        </div>

        {/* Items */}
        <div style={{ flex: 6, overflowY: 'auto', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 12}}>
          {cart.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, color: 'var(--muted)', paddingTop: 80 }}>
              <span style={{ fontSize: 48 }}>🛒</span>
              <p style={{ fontSize: 15 }}>Your cart is empty</p>
            </div>
          ) : cart.map(item => {
            const imgSrc = item.image ? `${IMG_BASE}/${item.image.replace(/\\/g, '/')}` : null
            return (
              <div key={item.product} style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 12, padding: 14, display: 'flex', gap: 14, alignItems: 'center' }}>
                <div style={{ width: 56, height: 56, borderRadius: 8, background: 'var(--bg2)', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {imgSrc ? <img src={imgSrc} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span>📦</span>}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.name || 'Product'}
                  </p>
                  <p style={{ fontFamily: "'Bebas Neue'", fontSize: 16, color: 'var(--accent)', letterSpacing: 1 }}>
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </p>
                </div>
                {/* Qty controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <QBtn onClick={() => changeQty(item.product, item.quantity - 1)}>−</QBtn>
                  <span style={{ fontSize: 13, minWidth: 18, textAlign: 'center' }}>{item.quantity}</span>
                  <QBtn onClick={() => changeQty(item.product, item.quantity + 1)} disabled={item.quantity >= item.avastock}>+</QBtn>
                </div>
                <button onClick={() => remove(item.product)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 16, flexShrink: 0 }}>🗑</button>
              </div>
            )
          })}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border)',flex:1, display: 'flex', flexDirection: 'column' }}>
            <button onClick={() => clear()} style={{ ...ghostBtn, fontSize: 13, padding: '4px 8px', marginBottom: 10 }}>
              Clear Cart
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ color: 'var(--muted)', fontSize: 14 }}>Total</span>
              <span style={{ fontFamily: "'Bebas Neue'", fontSize: 24, color: 'var(--accent)', letterSpacing: 1 }}>
                ₹{total.toLocaleString('en-IN')}
              </span>
            </div>

            {!checkingOut ? (
              <button onClick={() => setCheckingOut(true)} style={accentBtn}>
                Proceed to Checkout →
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <textarea
                  placeholder="Shipping Address *"
                  value={orderForm.shippingAddress}
                  onChange={e => setOrderForm(f => ({ ...f, shippingAddress: e.target.value }))}
                  rows={3}
                  style={{ ...inputSt, resize: 'none' }}
                />
                <select
                  value={orderForm.paymentMethod}
                  onChange={e => setOrderForm(f => ({ ...f, paymentMethod: e.target.value }))}
                  style={inputSt}
                >
                  <option>COD</option>
                  <option>UPI</option>
                  <option>Card</option>
                </select>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={() => setCheckingOut(false)} style={ghostBtn}>Back</button>
                  <button onClick={placeOrder} disabled={placing} style={{ ...accentBtn, flex: 2, opacity: placing ? 0.7 : 1 }}>
                    {placing ? 'Placing…' : 'Place Order'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  )
}

function QBtn({ children, onClick, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      width: 26, height: 26, background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 6, color: disabled ? 'var(--muted)' : 'var(--text)',
      cursor: disabled ? 'not-allowed' : 'pointer', fontSize: 15,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>{children}</button>
  )
}

const iconBtn   = { background: 'var(--bg3)', border: '1px solid var(--border)', color: 'var(--muted)', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }
const accentBtn = { width: '100%', padding: '13px', borderRadius: 10, border: 'none', background: 'var(--accent)', color: '#0c0c0e', fontWeight: 700, fontSize: 14, cursor: 'pointer' }
const ghostBtn  = { flex: 1, padding: '12px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', fontSize: 13 }
const inputSt   = { width: '100%', padding: '10px 12px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 13, outline: 'none' }
