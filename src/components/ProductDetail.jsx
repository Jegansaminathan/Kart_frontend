import { useState } from "react";
import { useApp } from "../context/AppContext";
import * as api from "../api";

const IMG_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

// This modal only opens when user is already logged in
// (ProductCard enforces auth before calling getProductById and opening this)
export default function ProductDetail({ product, onClose, isAdmin = false }) {
  const { dispatch, toast, refreshCart } = useApp();
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  if (!product) return null;

  const imgSrc = product.image
    ? `${IMG_BASE}/${product.image.replace(/\\/g, "/")}`
    : null;
  const outOfStock = product.stock === 0;

  async function handleAdd() {
    setAdding(true);
    try {
      // priv axios instance auto-attaches token
      const res = await api.addToCart({
        productId: product._id,
        quantity: qty,
      });
      if (res.msg?.toLowerCase().includes("success") || res.cart) {
        await refreshCart();
        dispatch({ type: "OPEN_CART" });
        toast("Added to cart!", "success");
        onClose();
      } else {
        toast(res.msg || "Could not add", "error");
      }
    } catch (err) {
      toast(err?.response?.data?.msg || "Could not add to cart", "error");
    }
    setAdding(false);
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 250,
          background: "rgba(0,0,0,0.8)",
          backdropFilter: "blur(6px)",
        }}
      />

      {/* Modal */}
      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%,-50%)",
          zIndex: 260,
          background: "var(--bg2)",
          border: "1px solid var(--border)",
          borderRadius: 20,
          width: "100%",
          maxWidth: 740,
          display: "flex",
          overflow: "hidden",
          boxShadow: "0 40px 100px rgba(0,0,0,0.8)",
          maxHeight: "90vh",
        }}
      >
        {/* Image panel */}
        <div
          style={{
            width: 300,
            flexShrink: 0,
            background: "var(--bg3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={product.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <span style={{ fontSize: 64 }}>🛍️</span>
          )}
        </div>

        {/* Info panel */}
        <div
          style={{
            flex: 1,
            padding: "36px 32px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
            overflowY: "auto",
          }}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              position: "absolute",
              top: 14,
              right: 14,
              background: "var(--bg3)",
              border: "1px solid var(--border)",
              color: "var(--muted)",
              borderRadius: 8,
              width: 30,
              height: 30,
              cursor: "pointer",
              fontSize: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>

          {/* Category + name */}
          <div>
            <span
              style={{
                fontSize: 11,
                color: "var(--muted)",
                background: "var(--bg3)",
                border: "1px solid var(--border)",
                borderRadius: 20,
                padding: "3px 12px",
              }}
            >
              {product.category}
            </span>
            <h2
              style={{
                marginTop: 12,
                fontSize: 22,
                fontWeight: 700,
                lineHeight: 1.35,
              }}
            >
              {product.name}
            </h2>
          </div>

          {/* Price */}
          <div
            style={{
              fontFamily: "'Bebas Neue'",
              fontSize: 40,
              color: "var(--accent)",
              letterSpacing: 1,
            }}
          >
            ₹{Number(product.price).toLocaleString("en-IN")}
          </div>

          {/* Stock */}
          <div style={{ fontSize: 13, color: "var(--muted)" }}>
            Stock:{" "}
            <strong
              style={{ color: outOfStock ? "var(--danger)" : "var(--success)" }}
            >
              {outOfStock ? "Out of stock" : `${product.stock} available`}
            </strong>
          </div>

          {/* Quantity picker — only if in stock and non-admin */}
          {!outOfStock && !isAdmin && (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 13, color: "var(--muted)" }}>Qty</span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  style={qBtn}
                >
                  −
                </button>
                <span
                  style={{
                    background: "var(--bg3)",
                    width: 36,
                    height: 36,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  {qty}
                </span>
                <button
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  style={qBtn}
                >
                  +
                </button>
              </div>
            </div>
          )}

          {/* Add to cart */}
          {!isAdmin ? (
            <button
              onClick={handleAdd}
              disabled={outOfStock || adding}
              style={{
                padding: 14,
                borderRadius: 10,
                border: "none",
                marginTop: "auto",
                background: outOfStock ? "var(--bg3)" : "var(--accent)",
                color: outOfStock ? "var(--muted)" : "#0c0c0e",
                fontWeight: 700,
                fontSize: 15,
                cursor: outOfStock || adding ? "not-allowed" : "pointer",
              }}
            >
              {adding ? "Adding…" : outOfStock ? "Out of Stock" : "Add to Cart"}
            </button>
          ) : (
            <button
              onClick={() => {
                dispatch({ type: "SET_PENDING_EDIT", product });
                dispatch({ type: "TOGGLE_ADMIN" });
                dispatch({ type: "CLOSE_AUTH" });
                toast("Open Admin panel to edit this product", "info");
                onClose();
              }}
              style={{
                marginTop: "auto",
                padding: 14,
                borderRadius: 10,
                border: "none",
                background: "var(--accent)",
                color: "#0c0c0e",
                fontWeight: 700,
                fontSize: 15,
                cursor: "pointer",
              }}
            >
              Edit Product
            </button>
          )}
        </div>
      </div>
    </>
  );
}

const qBtn = {
  background: "transparent",
  border: "none",
  color: "var(--text)",
  width: 36,
  height: 36,
  cursor: "pointer",
  fontSize: 18,
  fontWeight: 600,
};
