import axios from 'axios'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const AI  = import.meta.env.VITE_AI_URL  || 'http://localhost:8000'

// ─── PUBLIC instance — no token, for open routes ────────────────────────────
const pub = axios.create({ baseURL: API })

// ─── PRIVATE instance — auto-attaches token from localStorage ───────────────
const priv = axios.create({ baseURL: API })

priv.interceptors.request.use(config => {
  const token = localStorage.getItem('kart_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Helper: unwrap axios response so callers just get res.data
const get  = (inst, url, cfg)       => inst.get(url, cfg).then(r => r.data)
const post = (inst, url, body, cfg) => inst.post(url, body, cfg).then(r => r.data)
const put  = (inst, url, body, cfg) => inst.put(url, body, cfg).then(r => r.data)
const del  = (inst, url, cfg)       => inst.delete(url, cfg).then(r => r.data)

// ─── AUTH ────────────────────────────────────────────────────────────────────
// Public — no token needed
export const loginUser    = body => post(pub, '/user/login',    body)
export const registerUser = body => post(pub, '/user/register', body)
// Protected
export const getMe        = ()   => get(priv, '/user/getuser')

// ─── PRODUCTS ────────────────────────────────────────────────────────────────
//
// PUBLIC — no protect middleware on these backend routes
// Landing page loads freely, no token required
//
export const getProducts    = page        => get(pub, `/product/all/${page}`)
export const getByCategory  = (cat, page) => get(pub, `/product/category/${cat}/${page}`)
export const searchProducts = params      => get(pub, '/product/search', { params })

//
// PROTECTED — protect middleware ON in backend
// Called ONLY after user is logged in; logs a "view" interaction
// so the recommendation engine knows what each user looked at
//
export const getProductById = id => get(priv, `/product/single/${id}`)

//
// ADMIN PROTECTED — protect middleware ON (admin role enforced in controller)
//
export const createProduct  = formData      => post(priv, '/product/add',         formData)
export const updateProduct  = (id, formData)=> put(priv,  `/product/update/${id}`, formData)
export const deleteProduct  = id            => del(priv,  `/product/delete/${id}`)

// ─── CART — all protected ────────────────────────────────────────────────────
export const getCart        = ()   => get(priv, '/cart/get')
export const addToCart      = body => post(priv, '/cart/add',    body)
export const removeFromCart = body => del(priv,  '/cart/remove', { data: body })
export const updateCartItem = body => put(priv,  '/cart/update', body)
export const clearCart      = ()   => put(priv,  '/cart/clear',  {})

// ─── ORDERS — all protected ──────────────────────────────────────────────────
export const createOrder = body => post(priv, '/order/create', body)
export const getOrders   = ()   => get(priv,  '/order/get')

// ─── RECOMMENDATIONS — FastAPI, public ───────────────────────────────────────
const ai = axios.create({ baseURL: AI })
export const getRecommendations = userId => ai.get(`/recommend/${userId}`).then(r => r.data)
export const getPopular         = ()     => ai.get('/popular').then(r => r.data)
