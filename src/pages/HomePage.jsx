import { useEffect, useReducer, useCallback } from "react";
import { useApp } from "../context/AppContext";
import ProductCard from "../components/ProductCard";
import ProductDetail from "../components/ProductDetail";
import * as api from "../api";

const CATEGORIES = [
  "All",
  "Electronics",
  "Clothing",
  "Books",
  "Home & Living",
  "Sports",
  "Beauty",
  "Food & Drink",
];

const init = {
  products: [],
  recs: [],
  loading: true,
  recLoading: true,
  page: 1,
  category: "All",
  search: "",
  minPrice: "",
  maxPrice: "",
  sortOrder: "desc",
  detailProduct: null, // full product object shown in ProductDetail modal
  detailIsAdmin: false,
};

function homeR(s, a) {
  switch (a.type) {
    case "SET":
      return { ...s, [a.k]: a.v };
    case "SET_MULTI":
      return { ...s, ...a.data };
    default:
      return s;
  }
}

export default function HomePage() {
  const { state: appState } = useApp();
  const { user } = appState; // token NOT passed to public product calls
  const [s, d] = useReducer(homeR, init);

  // ── Fetch products — PUBLIC, no token ────────────────────────────────────
  // Uses pub axios instance (no Authorization header)
  // Matches backend: getAllProducts, getProductsByCategory, searchProducts
  // — all have NO protect middleware
  const fetchProducts = useCallback(async () => {
    d({ type: "SET", k: "loading", v: true });
    let res;
    try {
      if (s.search || s.minPrice || s.maxPrice) {
        // searchProducts uses pub instance with query params
        res = await api.searchProducts({
          query: s.search || undefined,
          minprice: s.minPrice || undefined,
          maxprice: s.maxPrice || undefined,
          sortorder: s.sortOrder,
          page: s.page,
        });
      } else if (s.category !== "All") {
        res = await api.getByCategory(s.category, s.page);
      } else {
        res = await api.getProducts(s.page);
      }
      d({
        type: "SET_MULTI",
        data: { products: res.products || [], loading: false },
      });
    } catch {
      d({ type: "SET_MULTI", data: { products: [], loading: false } });
    }
  }, [s.search, s.minPrice, s.maxPrice, s.sortOrder, s.category, s.page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(
      () => d({ type: "SET_MULTI", data: { page: 1 } }),
      420,
    );
    return () => clearTimeout(t);
  }, [s.search]);

  // ── Recommendations — FastAPI, public ────────────────────────────────────
  // /recommend/:userId  → personalised (for logged-in users)
  // /popular            → trending (for guests)
  // useEffect(() => {
  //   d({ type: 'SET', k: 'recLoading', v: true })
  //   const p = user?.id ? api.getRecommendations(user.id) : api.getPopular()
  //   p.then(res  => d({ type: 'SET_MULTI', data: { recs: res.products || [], recLoading: false } }))
  //    .catch(()  => d({ type: 'SET_MULTI', data: { recs: [],              recLoading: false } }))
  // }, [user?.id])

  function setFilter(k, v) {
    d({ type: "SET_MULTI", data: { [k]: v, page: 1 } });
  }

  return (
    <main style={{ paddingTop: 88, minHeight: "100vh" }}>
      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section
        style={{
          padding: "48px 40px 40px",
          background:
            "linear-gradient(135deg, rgba(232,255,71,0.05) 0%, transparent 60%)",
          borderBottom: "1px solid var(--border)",
          marginBottom: 40,
        }}
      >
        <p
          style={{
            fontSize: 12,
            letterSpacing: 4,
            color: "var(--accent)",
            textTransform: "uppercase",
            marginBottom: 10,
          }}
        >
          {user
            ? `Welcome back, ${user.name?.split(" ")[0]}`
            : "Browse freely — login only when you buy or view details"}
        </p>
        <h1
          style={{
            fontFamily: "'Bebas Neue'",
            fontSize: "clamp(52px,7vw,96px)",
            lineHeight: 0.9,
            letterSpacing: 2,
            marginBottom: 32,
          }}
        >
          SHOP THE
          <br />
          <span style={{ color: "var(--accent)" }}>FUTURE</span>
        </h1>

        {/* Search + filters — no auth required */}
        <div
          style={{ display: "flex", gap: 10, flexWrap: "wrap", maxWidth: 860 }}
        >
          <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
            <span
              style={{
                position: "absolute",
                left: 14,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--muted)",
                fontSize: 15,
              }}
            >
              ⌕
            </span>
            <input
              value={s.search}
              onChange={(e) =>
                d({ type: "SET", k: "search", v: e.target.value })
              }
              placeholder="Search products…"
              style={{ ...inp, paddingLeft: 38, width: "100%" }}
            />
          </div>
          <input
            type="number"
            placeholder="Min ₹"
            value={s.minPrice}
            onChange={(e) => setFilter("minPrice", e.target.value)}
            style={{ ...inp, width: 100 }}
            min={0}
          />
          <input
            type="number"
            placeholder="Max ₹"
            value={s.maxPrice}
            onChange={(e) => setFilter("maxPrice", e.target.value)}
            style={{ ...inp, width: 100 }}
            min={0}
          />
          <select
            value={s.sortOrder}
            onChange={(e) => setFilter("sortOrder", e.target.value)}
            style={{ ...inp, width: 160, cursor: "pointer" }}
          >
            <option value="desc">Price: High → Low</option>
            <option value="asc">Price: Low → High</option>
          </select>
        </div>
      </section>

      <div style={{ padding: "0 40px 60px" }}>
        {/* ── Category tabs — no auth ────────────────────────────────────── */}
        <div
          style={{
            display: "flex",
            gap: 8,
            overflowX: "auto",
            paddingBottom: 4,
            marginBottom: 36,
          }}
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter("category", cat)}
              style={{
                padding: "8px 18px",
                borderRadius: 20,
                flexShrink: 0,
                cursor: "pointer",
                background: s.category === cat ? "var(--accent)" : "var(--bg2)",
                color: s.category === cat ? "#0c0c0e" : "var(--muted)",
                fontWeight: s.category === cat ? 700 : 400,
                fontSize: 13,
                border: s.category === cat ? "none" : "1px solid var(--border)",
                transition: "all var(--transition)",
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* ── Recommendations ───────────────────────────────────────────── 
        {!s.recLoading && s.recs.length > 0 && (
          <section style={{ marginBottom: 52 }}>
            <SectionTitle>{user ? '✦ Recommended for You' : '✦ Trending Now'}</SectionTitle>
            <div style={grid}>
              {s.recs.map(p => (
                <ProductCard
                  key={p._id}
                  product={p}
                  onClick={fullProduct => d({ type: 'SET', k: 'detail', v: fullProduct })}
                />
              ))}
            </div>
          </section>
        )}*/}
        {/* ── All products ───────────────────────────────────────────────── */}
        <section>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 20,
            }}
          >
            <SectionTitle>
              {s.search
                ? `Results for "${s.search}"`
                : s.category !== "All"
                  ? s.category
                  : "All Products"}
            </SectionTitle>
            {!s.loading && (
              <span style={{ fontSize: 12, color: "var(--muted)" }}>
                {s.products.length} item{s.products.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>

          {s.loading ? (
            <div style={grid}>
              {Array(8)
                .fill(0)
                .map((_, i) => (
                  <div
                    key={i}
                    style={{
                      height: 320,
                      borderRadius: 14,
                      background: "var(--bg2)",
                      border: "1px solid var(--border)",
                      animation: "pulse 1.5s ease infinite",
                      animationDelay: `${i * 0.08}s`,
                    }}
                  />
                ))}
              <style>{`@keyframes pulse{0%,100%{opacity:.4}50%{opacity:.8}}`}</style>
            </div>
          ) : s.products.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "80px 0",
                color: "var(--muted)",
              }}
            >
              <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
              <p style={{ fontSize: 16 }}>No products found</p>
            </div>
          ) : (
            <div style={grid}>
              {s.products.map((p) => (
                <ProductCard
                  key={p._id}
                  product={p}
                  onClick={(fullProduct, isAdmin) =>
                    d({
                      type: "SET_MULTI",
                      data: {
                        detailProduct: fullProduct,
                        detailIsAdmin: isAdmin,
                      },
                    })
                  }
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {!s.loading && s.products.length > 0 && (
            <div
              style={{
                display: "flex",
                gap: 10,
                justifyContent: "center",
                marginTop: 40,
                alignItems: "center",
              }}
            >
              <button
                onClick={() =>
                  d({ type: "SET_MULTI", data: { page: s.page - 1 } })
                }
                disabled={s.page === 1}
                style={{ ...pBtn, opacity: s.page === 1 ? 0.4 : 1 }}
              >
                ← Prev
              </button>
              <span
                style={{
                  fontFamily: "'Bebas Neue'",
                  fontSize: 20,
                  color: "var(--accent)",
                  letterSpacing: 2,
                  minWidth: 60,
                  textAlign: "center",
                }}
              >
                {s.page}
              </span>
              <button
                onClick={() =>
                  d({ type: "SET_MULTI", data: { page: s.page + 1 } })
                }
                disabled={s.products.length < 20}
                style={{ ...pBtn, opacity: s.products.length < 20 ? 0.4 : 1 }}
              >
                Next →
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Product detail modal — opens only for logged-in users */}
      {s.detailProduct && (
        <ProductDetail
          product={s.detailProduct}
          isAdmin={s.detailIsAdmin}
          onClose={() =>
            d({
              type: "SET_MULTI",
              data: { detailProduct: null, detailIsAdmin: false },
            })
          }
        />
      )}
    </main>
  );
}

function SectionTitle({ children }) {
  return (
    <h2
      style={{
        fontFamily: "'Bebas Neue'",
        fontSize: 28,
        letterSpacing: 2,
        color: "var(--text)",
        marginBottom: 20,
      }}
    >
      {children}
    </h2>
  );
}

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
  gap: 20,
};

const inp = {
  padding: "11px 14px",
  background: "var(--bg2)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  color: "var(--text)",
  fontSize: 13,
  outline: "none",
  transition: "border var(--transition)",
};

const pBtn = {
  padding: "10px 24px",
  borderRadius: 10,
  background: "var(--bg2)",
  border: "1px solid var(--border)",
  color: "var(--muted)",
  cursor: "pointer",
  fontSize: 13,
  fontWeight: 600,
  transition: "all var(--transition)",
};
