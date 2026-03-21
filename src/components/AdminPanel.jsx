import { useReducer, useEffect, useState } from "react";
import { useApp } from "../context/AppContext";
import * as api from "../api";

const IMG_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const emptyForm = { name: "", category: "", price: "", stock: "", image: null };

function formR(s, a) {
  switch (a.type) {
    case "SET":
      return { ...s, [a.k]: a.v };
    case "RESET":
      return { ...emptyForm };
    case "LOAD":
      return { ...a.data, image: null };
    default:
      return s;
  }
}

export default function AdminPanel() {
  const { state, dispatch, toast } = useApp();
  const { adminOpen, pendingEditProduct } = state;

  const [view, setView] = useState("list"); // 'list' | 'add' | 'edit'
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, fd] = useReducer(formR, emptyForm);

  useEffect(() => {
    if (adminOpen) fetchProducts();
  }, [adminOpen, page]);

  useEffect(() => {
    if (!adminOpen || !pendingEditProduct) return;
    startEdit(pendingEditProduct);
    dispatch({ type: "CLEAR_PENDING_EDIT" });
  }, [adminOpen, pendingEditProduct]);

  // Uses pub axios for listing (no protect on GET /all/:page)
  async function fetchProducts() {
    try {
      const res = await api.getProducts(page);
      if (res.products) setProducts(res.products);
    } catch (err) {
      toast(err?.response?.data?.msg || "Failed to load products", "error");
    }
  }

  function startEdit(p) {
    setEditing(p);
    fd({
      type: "LOAD",
      data: {
        name: p.name,
        category: p.category,
        price: p.price,
        stock: p.stock,
      },
    });
    setView("edit");
  }

  // create/update/delete use priv axios (token auto-attached, admin protect in backend)
  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("category", form.category);
      formData.append("price", form.price);
      formData.append("stock", form.stock);
      if (form.image) formData.append("image", form.image);

      const res =
        view === "add"
          ? await api.createProduct(formData)
          : await api.updateProduct(editing._id, formData);

      if (res.product) {
        toast(
          view === "add" ? "Product added!" : "Product updated!",
          "success",
        );
        fd({ type: "RESET" });
        setView("list");
        fetchProducts();
      } else {
        toast(res.msg || "Save failed", "error");
      }
    } catch (err) {
      toast(err?.response?.data?.msg || "Save failed", "error");
    }
    setSaving(false);
  }

  async function handleDelete(id) {
    if (!confirm("Delete this product?")) return;
    try {
      const res = await api.deleteProduct(id);
      toast(res.msg || "Deleted", "success");
      fetchProducts();
    } catch (err) {
      toast(err?.response?.data?.msg || "Delete failed", "error");
    }
  }

  if (!adminOpen) return null;

  return (
    <>
      <div
        onClick={() => dispatch({ type: "TOGGLE_ADMIN" })}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 280,
          background: "rgba(0,0,0,0.8)",
          backdropFilter: "blur(6px)",
        }}
      />

      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%,-50%)",
          zIndex: 290,
          width: "95vw",
          maxWidth: 960,
          maxHeight: "90vh",
          background: "var(--bg2)",
          border: "1px solid var(--border)",
          borderRadius: 20,
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 40px 100px rgba(0,0,0,0.8)",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "20px 28px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <span
            style={{
              fontFamily: "'Bebas Neue'",
              fontSize: 26,
              color: "var(--accent2)",
              letterSpacing: 2,
            }}
          >
            ADMIN PANEL
          </span>
          <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
            {["list", "add"].map((v) => (
              <button
                key={v}
                onClick={() => {
                  setView(v);
                  if (v === "add") fd({ type: "RESET" });
                }}
                style={{
                  padding: "7px 18px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                  background:
                    view === v ? "rgba(255,107,53,0.1)" : "transparent",
                  color: view === v ? "var(--accent2)" : "var(--muted)",
                  border:
                    view === v
                      ? "1px solid var(--accent2)"
                      : "1px solid var(--border)",
                }}
              >
                {v === "list" ? "All Products" : "+ Add Product"}
              </button>
            ))}
          </div>
          <button
            onClick={() => dispatch({ type: "TOGGLE_ADMIN" })}
            style={iconBtn}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
          {/* Form (add or edit) */}
          {(view === "add" || view === "edit") && (
            <form
              onSubmit={handleSave}
              style={{
                maxWidth: 480,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>
                {view === "add" ? "New Product" : `Editing: ${editing?.name}`}
              </h3>
              {[
                { k: "name", l: "Product Name", t: "text", req: true },
                { k: "category", l: "Category", t: "text", req: true },
                { k: "price", l: "Price (₹)", t: "number", req: true },
                { k: "stock", l: "Stock", t: "number", req: true },
              ].map(({ k, l, t, req }) => (
                <div key={k}>
                  <label style={lbl}>{l}</label>
                  <input
                    type={t}
                    required={req}
                    value={form[k]}
                    min={t === "number" ? 0 : undefined}
                    onChange={(e) => fd({ type: "SET", k, v: e.target.value })}
                    style={inp}
                  />
                </div>
              ))}
              <div>
                <label style={lbl}>
                  Image {view === "edit" && "(leave blank to keep existing)"}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    fd({ type: "SET", k: "image", v: e.target.files[0] })
                  }
                  style={{ ...inp, padding: "8px 12px", cursor: "pointer" }}
                />
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setView("list")}
                  style={ghostBtn}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ ...accentBtn, opacity: saving ? 0.7 : 1 }}
                >
                  {saving
                    ? "Saving…"
                    : view === "add"
                      ? "Add Product"
                      : "Update Product"}
                </button>
              </div>
            </form>
          )}

          {/* Product grid */}
          {view === "list" && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))",
                  gap: 16,
                }}
              >
                {products.map((p) => {
                  const imgSrc = p.image
                    ? `${IMG_BASE}/${p.image.replace(/\\/g, "/")}`
                    : null;
                  return (
                    <div
                      key={p._id}
                      style={{
                        background: "var(--bg3)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: 130,
                          background: "var(--bg2)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          overflow: "hidden",
                        }}
                      >
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={p.name}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <span style={{ fontSize: 36 }}>📦</span>
                        )}
                      </div>
                      <div style={{ padding: "12px 14px" }}>
                        <p
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            marginBottom: 2,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {p.name}
                        </p>
                        <p
                          style={{
                            fontSize: 11,
                            color: "var(--muted)",
                            marginBottom: 6,
                          }}
                        >
                          {p.category} · Stock: {p.stock}
                        </p>
                        <p
                          style={{
                            fontFamily: "'Bebas Neue'",
                            fontSize: 18,
                            color: "var(--accent)",
                            marginBottom: 10,
                          }}
                        >
                          ₹{Number(p.price).toLocaleString("en-IN")}
                        </p>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => startEdit(p)} style={editBtn}>
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(p._id)}
                            style={deleteBtn}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  justifyContent: "center",
                  marginTop: 24,
                  alignItems: "center",
                }}
              >
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{ ...pBtn, opacity: page === 1 ? 0.4 : 1 }}
                >
                  ← Prev
                </button>
                <span style={{ fontSize: 13, color: "var(--muted)" }}>
                  Page {page}
                </span>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={products.length < 20}
                  style={{ ...pBtn, opacity: products.length < 20 ? 0.4 : 1 }}
                >
                  Next →
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

const lbl = {
  display: "block",
  fontSize: 12,
  color: "var(--muted)",
  marginBottom: 6,
  fontWeight: 500,
};
const inp = {
  width: "100%",
  padding: "10px 14px",
  background: "var(--bg3)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  color: "var(--text)",
  fontSize: 13,
  outline: "none",
};
const iconBtn = {
  background: "var(--bg3)",
  border: "1px solid var(--border)",
  color: "var(--muted)",
  borderRadius: 8,
  width: 32,
  height: 32,
  cursor: "pointer",
  fontSize: 14,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};
const ghostBtn = {
  flex: 1,
  padding: "11px",
  borderRadius: 8,
  border: "1px solid var(--border)",
  background: "transparent",
  color: "var(--muted)",
  cursor: "pointer",
  fontSize: 13,
};
const accentBtn = {
  flex: 2,
  padding: "11px",
  borderRadius: 8,
  border: "none",
  background: "var(--accent)",
  color: "#0c0c0e",
  fontWeight: 700,
  fontSize: 13,
  cursor: "pointer",
};
const pBtn = {
  padding: "8px 18px",
  borderRadius: 8,
  background: "var(--bg3)",
  border: "1px solid var(--border)",
  color: "var(--muted)",
  cursor: "pointer",
  fontSize: 13,
};
const editBtn = {
  flex: 1,
  padding: "6px",
  borderRadius: 6,
  background: "rgba(232,255,71,0.1)",
  border: "1px solid rgba(232,255,71,0.2)",
  color: "var(--accent)",
  cursor: "pointer",
  fontSize: 12,
  fontWeight: 600,
};
const deleteBtn = {
  flex: 1,
  padding: "6px",
  borderRadius: 6,
  background: "rgba(255,68,68,0.1)",
  border: "1px solid rgba(255,68,68,0.2)",
  color: "var(--danger)",
  cursor: "pointer",
  fontSize: 12,
  fontWeight: 600,
};
