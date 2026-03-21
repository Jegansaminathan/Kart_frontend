import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
} from "react";
import * as api from "../api";

// ─── INITIAL STATE ──────────────────────────────────────────────────────────
const init = {
  token: localStorage.getItem("kart_token") || null,
  user: JSON.parse(localStorage.getItem("kart_user") || "null"),
  cart: [],
  cartOpen: false,
  authModal: null, // null | 'login' | 'register'
  adminOpen: false,
  pendingProductId: null, // product._id waiting to be added after login
  pendingEditProduct: null, // product object to edit in admin panel
  toast: null, // { msg, type }
};

// ─── REDUCER ────────────────────────────────────────────────────────────────
function reducer(state, action) {
  switch (action.type) {
    case "SET_AUTH":
      return {
        ...state,
        token: action.token,
        user: action.user,
        authModal: null,
      };
    case "LOGOUT":
      return { ...state, token: null, user: null, cart: [], cartOpen: false };
    case "SET_CART":
      return { ...state, cart: action.cart };
    case "OPEN_CART":
      return { ...state, cartOpen: true };
    case "CLOSE_CART":
      return { ...state, cartOpen: false };
    case "OPEN_AUTH":
      return {
        ...state,
        authModal: action.mode,
        // only overwrite pendingProductId if a new one is provided
        pendingProductId: action.pendingId ?? state.pendingProductId,
      };
    case "CLOSE_AUTH":
      return { ...state, authModal: null, pendingProductId: null };
    case "TOGGLE_ADMIN":
      return { ...state, adminOpen: !state.adminOpen };
    case "TOAST":
      return {
        ...state,
        toast: { msg: action.msg, type: action.toastType || "info" },
      };
    case "SET_PENDING_EDIT":
      return { ...state, pendingEditProduct: action.product };
    case "CLEAR_PENDING_EDIT":
      return { ...state, pendingEditProduct: null };
    case "CLEAR_TOAST":
      return { ...state, toast: null };
    default:
      return state;
  }
}

// ─── CONTEXT ────────────────────────────────────────────────────────────────
const Ctx = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, init);

  // ── Sync token/user to localStorage so priv axios picks them up ───────────
  useEffect(() => {
    if (state.token) {
      localStorage.setItem("kart_token", state.token);
      localStorage.setItem("kart_user", JSON.stringify(state.user));
    } else {
      localStorage.removeItem("kart_token");
      localStorage.removeItem("kart_user");
    }
  }, [state.token, state.user]);

  // ── Auto-clear toast after 3.2s ───────────────────────────────────────────
  useEffect(() => {
    if (!state.toast) return;
    const t = setTimeout(() => dispatch({ type: "CLEAR_TOAST" }), 3200);
    return () => clearTimeout(t);
  }, [state.toast]);

  // ── Load cart from server when user logs in ───────────────────────────────
  // priv axios instance reads token from localStorage automatically
  useEffect(() => {
    if (!state.token) return;
    api
      .getCart()
      .then((res) => {
        if (res.items) dispatch({ type: "SET_CART", cart: res.items });
      })
      .catch(() => {});
  }, [state.token]);

  // ── Handle pending product — add to cart after login ──────────────────────
  // When a guest clicks "Add to Cart" or clicks a product card, we save the
  // product._id as pendingProductId. After login this effect fires and adds it.
  useEffect(() => {
    if (!state.token || !state.pendingProductId) return;
    // admins are not allowed to add items; skip the API call
    if (state.user?.role === "admin") {
      dispatch({ type: "CLOSE_AUTH" });
      dispatch({
        type: "TOAST",
        msg: "Admins cannot add products to cart.",
        toastType: "info",
      });
      return;
    }

    api
      .addToCart({ productId: state.pendingProductId, quantity: 1 })
      .then(async () => {
        const res = await api.getCart();
        if (res.items) dispatch({ type: "SET_CART", cart: res.items });
        dispatch({ type: "CLOSE_AUTH" });
        dispatch({ type: "OPEN_CART" });
        dispatch({
          type: "TOAST",
          msg: "Item added to cart!",
          toastType: "success",
        });
      })
      .catch(() => {
        // Even if add-to-cart fails, still close modal cleanly
        dispatch({ type: "CLOSE_AUTH" });
      });
  }, [state.token, state.pendingProductId, state.user?.role]);

  const toast = useCallback((msg, toastType = "info") => {
    dispatch({ type: "TOAST", msg, toastType });
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await api.getCart();
      if (res.items) dispatch({ type: "SET_CART", cart: res.items });
    } catch (_) {}
  }, []);

  return (
    <Ctx.Provider value={{ state, dispatch, toast, refreshCart }}>
      {children}
    </Ctx.Provider>
  );
}

export const useApp = () => useContext(Ctx);
