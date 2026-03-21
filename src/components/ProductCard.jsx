import { useState } from "react";
import { useApp } from "../context/AppContext";
import * as api from "../api";

const IMG_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function ProductCard({ product, onClick }) {
  const { state, dispatch, toast, refreshCart } = useApp();
  const [adding, setAdding] = useState(false);

  const imgSrc = product.image
    ? `${IMG_BASE}/${product.image.replace(/\\/g, "/")}`
    : null;
  const outOfStock = product.stock === 0;
  const isAdmin = state.user?.role === "admin";

  // ── View product (click card) ────────────────────────────────────────────
  // Requires login so we can call GET /product/single/:id (protect middleware)
  // which logs a "view" interaction for the recommendation engine
  function handleCardClick() {
    if (!state.token) {
      // Not logged in → open auth modal, remember this product._id
      dispatch({ type: "OPEN_AUTH", mode: "login", pendingId: product._id });
      return;
    }
    // Logged in → call protected route (logs view interaction), open detail modal
    api
      .getProductById(product._id)
      .then((res) => onClick?.(res.product || product, isAdmin))
      .catch(() => onClick?.(product, isAdmin)); // fallback to card data on network error
  }

  // ── Add to cart ──────────────────────────────────────────────────────────
  // Also requires login
  async function handleAddToCart(e) {
    e.stopPropagation(); // don't trigger card click / view interaction
    if (!state.token) {
      dispatch({ type: "OPEN_AUTH", mode: "login", pendingId: product._id });
      return;
    }
    if (isAdmin) {
      toast("Admins cannot add items to cart.", "info");
      return;
    }
    setAdding(true);
    try {
      const res = await api.addToCart({ productId: product._id, quantity: 1 });
      if (res.msg?.toLowerCase().includes("success") || res.cart) {
        await refreshCart();
        dispatch({ type: "OPEN_CART" });
        toast("Added to cart!", "success");
      } else {
        toast(res.msg || "Could not add to cart", "error");
      }
    } catch (err) {
      toast(err?.response?.data?.msg || "Could not add to cart", "error");
    }
    setAdding(false);
  }

  return (
    <article
      onClick={handleCardClick}
      style={{
        background: "var(--bg2)",
        border: "1px solid var(--border)",
        borderRadius: "var(--card-r)",
        overflow: "hidden",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        transition:
          "transform var(--transition), border-color var(--transition), box-shadow var(--transition)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.borderColor = "rgba(232,255,71,0.3)";
        e.currentTarget.style.boxShadow = "0 16px 48px rgba(0,0,0,0.4)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "";
        e.currentTarget.style.borderColor = "var(--border)";
        e.currentTarget.style.boxShadow = "";
      }}
    >
      {/* Image area */}
      <div
        style={{
          height: 200,
          background: "var(--bg3)",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={product.name}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ fontSize: 48 }}>🛍️</span>
        )}

        {/* Out of stock overlay */}
        {outOfStock && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(12,12,14,0.75)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                color: "var(--danger)",
                fontWeight: 700,
                fontSize: 13,
                border: "1px solid var(--danger)",
                borderRadius: 6,
                padding: "4px 12px",
              }}
            >
              Out of stock
            </span>
          </div>
        )}

        {/* Login-required badge for guests */}
        {!state.token && (
          <span
            style={{
              position: "absolute",
              top: 10,
              right: 10,
              background: "rgba(12,12,14,0.88)",
              border: "1px solid var(--border)",
              borderRadius: 20,
              padding: "3px 9px",
              fontSize: 11,
              color: "var(--muted)",
              backdropFilter: "blur(4px)",
            }}
          >
            🔒 Login to view
          </span>
        )}

        {/* Category pill */}
        <span
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            background: "rgba(12,12,14,0.85)",
            border: "1px solid var(--border)",
            borderRadius: 20,
            padding: "3px 10px",
            fontSize: 11,
            color: "var(--muted)",
            backdropFilter: "blur(4px)",
          }}
        >
          {product.category}
        </span>
      </div>

      {/* Text info */}
      <div
        style={{
          padding: "16px 16px 12px",
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <h3
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: "var(--text)",
            lineHeight: 1.4,
            flex: 1,
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 2,
            overflow: "hidden",
          }}
        >
          {product.name}
        </h3>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontFamily: "'Bebas Neue'",
              fontSize: 22,
              color: "var(--accent)",
              letterSpacing: 1,
            }}
          >
            ₹{Number(product.price).toLocaleString("en-IN")}
          </span>
          <span style={{ fontSize: 11, color: "var(--muted)" }}>
            Stock: {product.stock}
          </span>
        </div>

        {!isAdmin && (
          <button
            onClick={handleAddToCart}
            disabled={outOfStock || adding}
            style={{
              width: "100%",
              padding: "10px",
              borderRadius: 8,
              border: "none",
              background: outOfStock
                ? "var(--bg3)"
                : adding
                  ? "rgba(232,255,71,0.5)"
                  : "var(--accent)",
              color: outOfStock ? "var(--muted)" : "#0c0c0e",
              fontWeight: 700,
              fontSize: 13,
              cursor: outOfStock || adding ? "not-allowed" : "pointer",
              transition: "background var(--transition)",
            }}
          >
            {adding ? "Adding…" : outOfStock ? "Out of Stock" : "+ Add to Cart"}
          </button>
        )}
      </div>
    </article>
  );
}
