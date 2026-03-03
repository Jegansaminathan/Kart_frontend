import { useReducer } from "react";
import { useApp } from "../context/AppContext";
import * as api from "../api";

const fields = {
  login: [
    { name: "email", label: "Email", type: "email", required: true },
    { name: "password", label: "Password", type: "password", required: true },
  ],
  register: [
    { name: "name", label: "Full Name", type: "text", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "password", label: "Password", type: "password", required: true },
    {
      name: "gender",
      label: "Gender",
      type: "select",
      required: true,
      options: ["male", "female", "other"],
    },
    {
      name: "location",
      label: "Location (optional)",
      type: "text",
      required: false,
    },
  ],
};

const formInit = {
  name: "",
  email: "",
  password: "",
  gender: "male",
  location: "",
  loading: false,
  error: "",
};

function formR(s, a) {
  switch (a.type) {
    case "SET":
      return { ...s, [a.k]: a.v };
    case "LOADING":
      return { ...s, loading: true, error: "" };
    case "ERROR":
      return { ...s, loading: false, error: a.msg };
    case "RESET":
      return { ...formInit };
    default:
      return s;
  }
}

export default function AuthModal() {
  const { state, dispatch, toast } = useApp();
  const mode = state.authModal; // 'login' | 'register'
  const [form, fd] = useReducer(formR, formInit);

  if (!mode) return null;

  const switchMode = () => {
    fd({ type: "RESET" });
    dispatch({
      type: "OPEN_AUTH",
      mode: mode === "login" ? "register" : "login",
    });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    fd({ type: "LOADING" });

    try {
      let token;

      if (mode === "login") {
        const res = await api.loginUser({
          email: form.email,
          password: form.password,
        });
        if (!res.token)
          return fd({ type: "ERROR", msg: res.msg || "Login failed" });
        token = res.token;
      } else {
        const reg = await api.registerUser({
          name: form.name,
          email: form.email,
          password: form.password,
          gender: form.gender,
          location: form.location,
        });
        if (reg.msg !== "User registered successfully")
          return fd({ type: "ERROR", msg: reg.msg || "Registration failed" });
        // Auto-login after register
        const lr = await api.loginUser({
          email: form.email,
          password: form.password,
        });
        if (!lr.token)
          return fd({
            type: "ERROR",
            msg: "Registered! Please login manually.",
          });
        token = lr.token;
      }

      // Decode JWT payload to get user info (id, name, email, role)
      const user = JSON.parse(atob(token.split(".")[1]));

      dispatch({ type: "SET_AUTH", token, user });
      // show welcome toast; tailor for admins and respect pendingId context
      let welcomeMsg = "Welcome back";
      if (user.role === "admin") {
        welcomeMsg = "Welcome back admin!";
      }
      toast(welcomeMsg + " 👋", "success");

      fd({ type: "RESET" });
    } catch (err) {
      fd({
        type: "ERROR",
        msg: err?.response?.data?.msg || "Something went wrong",
      });
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={() => dispatch({ type: "CLOSE_AUTH" })}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 300,
          background: "rgba(0,0,0,0.75)",
          backdropFilter: "blur(6px)",
        }}
      />

      {/* Card */}
      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%,-50%)",
          zIndex: 310,
          background: "var(--bg2)",
          border: "1px solid var(--border)",
          borderRadius: 20,
          padding: "40px 36px",
          width: "100%",
          maxWidth: 440,
          boxShadow: "0 40px 100px rgba(0,0,0,0.7)",
        }}
      >
        {/* Close */}
        <button
          onClick={() => dispatch({ type: "CLOSE_AUTH" })}
          style={{
            position: "absolute",
            top: 16,
            right: 16,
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

        {/* Title */}
        <div style={{ marginBottom: 28 }}>
          <h2
            style={{
              fontFamily: "'Bebas Neue'",
              fontSize: 36,
              letterSpacing: 2,
              color: "var(--accent)",
              marginBottom: 4,
            }}
          >
            {mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}
          </h2>
          {/* Hint when triggered by add-to-cart / view-product */}
          {state.pendingProductId && (
            <p
              style={{
                fontSize: 13,
                color: "var(--accent2)",
                background: "rgba(255,107,53,0.1)",
                borderRadius: 8,
                padding: "8px 12px",
                border: "1px solid rgba(255,107,53,0.2)",
              }}
            >
              Sign in to continue with your action
            </p>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: 14 }}
        >
          {fields[mode].map((f) => (
            <div key={f.name}>
              <label
                style={{
                  fontSize: 12,
                  color: "var(--muted)",
                  marginBottom: 6,
                  display: "block",
                  fontWeight: 500,
                }}
              >
                {f.label}
              </label>
              {f.type === "select" ? (
                <select
                  value={form[f.name]}
                  onChange={(e) =>
                    fd({ type: "SET", k: f.name, v: e.target.value })
                  }
                  style={inputSt}
                >
                  {f.options.map((o) => (
                    <option key={o} value={o}>
                      {o.charAt(0).toUpperCase() + o.slice(1)}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type}
                  required={f.required}
                  value={form[f.name]}
                  onChange={(e) =>
                    fd({ type: "SET", k: f.name, v: e.target.value })
                  }
                  style={inputSt}
                />
              )}
            </div>
          ))}

          {form.error && (
            <p
              style={{
                fontSize: 13,
                color: "var(--danger)",
                background: "rgba(255,68,68,0.08)",
                borderRadius: 8,
                padding: "8px 12px",
                border: "1px solid rgba(255,68,68,0.2)",
              }}
            >
              {form.error}
            </p>
          )}

          <button
            type="submit"
            disabled={form.loading}
            style={{
              marginTop: 6,
              padding: "14px",
              borderRadius: 10,
              border: "none",
              background: "var(--accent)",
              color: "#0c0c0e",
              fontWeight: 700,
              fontSize: 15,
              cursor: form.loading ? "not-allowed" : "pointer",
              opacity: form.loading ? 0.7 : 1,
            }}
          >
            {form.loading
              ? "Please wait…"
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        <p
          style={{
            marginTop: 20,
            textAlign: "center",
            fontSize: 14,
            color: "var(--muted)",
          }}
        >
          {mode === "login"
            ? "Don't have an account? "
            : "Already have an account? "}
          <button
            onClick={switchMode}
            style={{
              background: "none",
              border: "none",
              color: "var(--accent)",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            {mode === "login" ? "Register" : "Login"}
          </button>
        </p>
      </div>
    </>
  );
}

const inputSt = {
  width: "100%",
  padding: "11px 14px",
  background: "var(--bg3)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  color: "var(--text)",
  fontSize: 14,
  outline: "none",
};
