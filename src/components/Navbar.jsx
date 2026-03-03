import { useApp } from '../context/AppContext'

export default function Navbar() {
  const { state, dispatch } = useApp()
  const { user, token, cart } = state
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0)
  const isAdmin = user?.role === 'admin'

  return (
    <header style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
      height: 64,
      background: 'rgba(12,12,14,0.92)',
      backdropFilter: 'blur(14px)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center',
      padding: '0 32px', gap: 16,
    }}>
      {/* Logo */}
      <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 32, letterSpacing: 3, color: 'var(--accent)', userSelect: 'none', flex: 1 }}>
        KART
      </span>

      {/* Admin badge + panel toggle */}
      {isAdmin && (
        <button onClick={() => dispatch({ type: 'TOGGLE_ADMIN' })} style={pill('#ff6b35')}>
          ⚙ Admin Panel
        </button>
      )}

      {/* Auth area */}
      {token && user ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>
            {isAdmin
              ? <span style={{ color: 'var(--accent2)', fontWeight: 600 }}>Admin</span>
              : <span>{user.name?.split(' ')[0]}</span>
            }
          </span>
          <button onClick={() => dispatch({ type: 'LOGOUT' })} style={ghostBtn}>
            Logout
          </button>
        </div>
      ) : (
        <button onClick={() => dispatch({ type: 'OPEN_AUTH', mode: 'login' })} style={pill('var(--accent)', '#0c0c0e')}>
          Login
        </button>
      )}

      {/* Cart */}
      {user?.role !=='admin' && user && <button onClick={() => dispatch({ type: 'OPEN_CART' })} style={{
        position: 'relative', background: 'var(--bg3)', border: '1px solid var(--border)',
        borderRadius: 10, color: 'var(--text)', cursor: 'pointer',
        width: 42, height: 42, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'background var(--transition)',
      }}
        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg3)'}
      >
        🛒
        {cartCount > 0 && (
          <span style={{
            position: 'absolute', top: -6, right: -6,
            background: 'var(--accent)', color: '#0c0c0e',
            fontSize: 10, fontWeight: 700,
            borderRadius: '50%', width: 18, height: 18,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {cartCount > 99 ? '99+' : cartCount}
          </span>
        )}
      </button>}
    </header>
  )
}

const pill = (bg, color = '#fff') => ({
  background: bg, color, border: 'none',
  borderRadius: 8, padding: '8px 18px',
  fontSize: 13, fontWeight: 600, cursor: 'pointer',
  transition: 'opacity var(--transition)',
  whiteSpace: 'nowrap',
})

const ghostBtn = {
  background: 'transparent', border: '1px solid var(--border)',
  color: 'var(--muted)', borderRadius: 8, padding: '6px 14px',
  fontSize: 13, cursor: 'pointer',
}
