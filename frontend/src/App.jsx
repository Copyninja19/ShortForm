import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Link2,
  LockKeyhole,
  LogOut,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Sun,
  Moon,
  Menu,
  Trash2,
  X,
} from "lucide-react";
import { buildChartGeometry } from "./chartGeometry.js";

const API = (import.meta.env.VITE_API_URL || "/api").replace(
  /\/$/,
  "",
);
const formatCount = (value) =>
  new Intl.NumberFormat().format(Number(value) || 0);
const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(value))
    : "—";
const shortUrl = (code) => `${window.location.origin}/s/${encodeURIComponent(code)}`;

const chartDate = (value) => {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
};

function ClickChart({ daily = [], range }) {
  const width = 600;
  const height = 160;
  const { max, points, path: line, bottom, left, right } = buildChartGeometry(daily, width, height);
  const labelEvery = range === "7" ? 1 : range === "30" ? 5 : Math.max(1, Math.ceil(points.length / 7));
  const labels = points.filter((_, index) => index % labelEvery === 0 || index === points.length - 1);
  const noClicks = points.length > 0 && points.every((point) => point.clicks === 0);

  return (
    <div className="click-chart-wrap">
      <div className="chart-art">
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" width="100%" height="160" style={{ display: "block" }} role="group" aria-label={`Daily clicks chart, vertical scale from 0 to ${max}`}>
          <defs>
            <linearGradient id="click-chart-gradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" style={{ stopColor: "var(--acc)" }} stopOpacity=".3" />
              <stop offset="100%" style={{ stopColor: "var(--acc)" }} stopOpacity="0" />
            </linearGradient>
          </defs>
          {points.length > 1 && <path className="chart-fill" d={`${line} L ${right} ${bottom} L ${left} ${bottom} Z`} />}
          {points.length > 0 && <path className="chart-line" d={line} />}
          {points.map((point) => (
            <g className="chart-point" key={point.day} tabIndex="0" role="img" aria-label={`${chartDate(point.day)}: ${formatCount(point.clicks)} clicks`}>
              <circle cx={point.x} cy={point.y} r="4" />
              <g className="chart-tooltip" transform={`translate(${Math.min(Math.max(point.x - 52, 0), width - 112)} ${Math.max(point.y - 40, 0)})`}>
                <rect width="112" height="30" rx="8" />
                <text x="56" y="19" textAnchor="middle">{chartDate(point.day)} · {formatCount(point.clicks)} clicks</text>
              </g>
            </g>
          ))}
        </svg>
      </div>
      <div className="chart-days" aria-hidden="true">
        {labels.map((point) => <span key={point.day}>{chartDate(point.day)}</span>)}
      </div>
      {noClicks && <p className="chart-empty">No clicks yet. Share a link to see activity here.</p>}
    </div>
  );
}

const EXPIRY_OPTIONS = [
  { label: "Forever", value: "never" },
  { label: "1 hour", value: "1h" },
  { label: "24 hours", value: "24h" },
  { label: "7 days", value: "7d" },
  { label: "30 days", value: "30d" },
];

function LifetimeDropdown({ value, onChange, allowKeep = false }) {
  const [open, setOpen] = useState(false);
  const options = allowKeep
    ? [{ label: "Keep current", value: "" }, ...EXPIRY_OPTIONS]
    : EXPIRY_OPTIONS;
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(
      0,
      options.findIndex((item) => item.value === value),
    ),
  );
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const selected = options.find((item) => item.value === value) || options[0];

  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onEscape = (event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex(
        (current) => (current + direction + options.length) % options.length,
      );
      setOpen(true);
    } else if ((event.key === "Enter" || event.key === " ") && open) {
      event.preventDefault();
      onChange(options[activeIndex].value);
      setOpen(false);
      triggerRef.current?.focus();
    } else if (
      event.key === "Enter" ||
      event.key === " " ||
      event.key === "ArrowDown"
    ) {
      event.preventDefault();
      setActiveIndex(
        Math.max(
          0,
          options.findIndex((item) => item.value === value),
        ),
      );
      setOpen(true);
    }
  }

  return (
    <div className={`lifetime-dropdown ${open ? "is-open" : ""}`} ref={rootRef}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button
        ref={triggerRef}
        type="button"
        className="lifetime-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => {
          if (!open) setActiveIndex(Math.max(0, options.findIndex((item) => item.value === value)));
          setOpen((current) => !current);
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="lifetime-muted">Expires</span>
        <strong>{selected.label}</strong>
        <ChevronDown
          className={open ? "is-rotated" : ""}
          size={16}
          aria-hidden="true"
        />
      </button>
      {open && (
        <ul ref={listRef} id={listId} className="lifetime-menu" role="listbox" aria-label="Link lifetime"
          tabIndex={-1} aria-activedescendant={`${listId}-${activeIndex}`} onKeyDown={handleKeyDown}>
          {options.map((option, index) => (
            <li key={option.value || "keep-current"}>
              <button
                type="button"
                role="option"
                id={`${listId}-${index}`}
                tabIndex={-1}
                aria-selected={option.value === value}
                className={`lifetime-option ${option.value === value ? "is-selected" : ""} ${activeIndex === index ? "is-active" : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  onChange(option.value);
                  setActiveIndex(index);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                {option.label}
                {option.value === value && (
                  <Check size={16} aria-hidden="true" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

async function api(path, options = {}) {
  let response;
  const requestId = Symbol();
  const waking = window.setTimeout(() => {
    window.dispatchEvent(new CustomEvent("api-waking", { detail: requestId }));
  }, 3000);
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (options.signal?.aborted) abort();
  options.signal?.addEventListener("abort", abort, { once: true });
  let timedOut = false;
  const timeout = window.setTimeout(() => { timedOut = true; abort(); }, 45000);
  try {
    response = await fetch(`${API}${path.replace(/^\/api(?=\/|$)/, "")}`, {
      credentials: "include",
      ...options,
      signal: controller.signal,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (timedOut) throw new Error("The server took too long to respond. Please try again.");
    if (error.name === "AbortError") throw error;
    throw new Error(
      `Could not reach the API at ${API}. Check that the backend is running and allows this frontend origin.`,
    );
  } finally {
    window.clearTimeout(waking);
    window.clearTimeout(timeout);
    options.signal?.removeEventListener("abort", abort);
    window.dispatchEvent(new CustomEvent("api-finished", { detail: requestId }));
  }
  let data = {};
  try {
    data = await response.json();
  } catch {
    /* Empty responses are valid for some routes. */
  }
  if (!response.ok) {
    const details = data.errors?.map((item) => item.message).join(" ");
    const error = new Error(
      details || data.message || `Request failed (${response.status})`,
    );
    error.status = response.status;
    throw error;
  }
  return data;
}

function Brand() {
  return (
    <a className="brand" href="#home" aria-label="Shortform home">
      <span className="brand-mark">
        <i />
        <i />
      </span>
      <span>
        shortform<span className="brand-period">.</span>
      </span>
    </a>
  );
}

function Sidebar({ user, view, setView, onAuth, onSignOut, totalLinks }) {
  const nav = [
    {
      id: "home",
      icon: <span className="nav-icon">⌂</span>,
      label: "Overview",
    },
    {
      id: "links",
      icon: <Link2 size={16} strokeWidth={1.7} />,
      label: "My links",
    },
    {
      id: "analytics",
      icon: <BarChart3 size={16} strokeWidth={1.7} />,
      label: "Analytics",
    },
  ];
  return (
    <aside className="sidebar">
      <Brand />
      <div className="workspace-label">YOUR WORKSPACE</div>
      <nav className="nav-links" aria-label="Main navigation">
        {nav.map((item) => (
          <button
            key={item.id}
            className={`nav-link ${view === item.id ? "is-active" : ""}`}
            onClick={() => setView(item.id)}
          >
            {item.icon}
            {item.label}
            {item.id === "links" && (
              <span className="nav-count">
                {user ? formatCount(totalLinks) : "—"}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-note">
          <Sparkles size={16} className="note-spark" />
          <p>
            Good links make
            <br />
            good things travel.
          </p>
          <span className="note-caption">KEEP IT SHORT.</span>
        </div>
        {user && (
          <>
            <div className="user-chip">
              <span className="avatar">
                {user.name?.trim().charAt(0).toUpperCase() || "S"}
              </span>
              <span className="user-meta">
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </span>
              <button
                className="user-menu"
                onClick={onSignOut}
                aria-label="Sign out"
              >
                <LogOut size={14} />
              </button>
            </div>
            <button className="signout-link" onClick={onSignOut}>
              ↪ &nbsp; Sign out
            </button>
          </>
        )}
        <div className="sidebar-foot">
          <span className="status-dot" />
          MADE FOR THE INTERNET<span className="foot-version">SF—01</span>
        </div>
      </div>
      {!user && (
        <button className="sidebar-signin" onClick={() => onAuth("login")}>
          Sign in <ArrowUpRight size={14} />
        </button>
      )}
    </aside>
  );
}

function AuthModal({ mode, setMode, onClose, onSuccess }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const register = mode === "register";

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (register)
        await api("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
          }),
        });
      const result = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      onSuccess(
        result.user,
        register ? "Your space is ready." : "Welcome back.",
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-shade"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="auth-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <button className="dialog-close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
        <div className="dialog-kicker">SHORTFORM / YOUR ACCOUNT</div>
        <div className="auth-head">
          <ArrowUpRight className="auth-mark" size={30} />
          <h2 id="auth-title">
            {register ? (
              <>
                Make a little
                <br />
                <em>space.</em>
              </>
            ) : (
              <>
                Welcome
                <br />
                <em>back.</em>
              </>
            )}
          </h2>
          <p>
            {register
              ? "A home for the links you want to keep."
              : "Sign in to pick up right where you left off."}
          </p>
        </div>
        <div className="auth-switch">
          <button
            className={!register ? "auth-mode is-current" : "auth-mode"}
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
          >
            Sign in
          </button>
          <button
            className={register ? "auth-mode is-current" : "auth-mode"}
            onClick={() => {
              setMode("register");
              setMessage("");
            }}
          >
            Create account
          </button>
        </div>
        <form onSubmit={submit}>
          {register && (
            <label className="auth-field">
              <span>YOUR NAME</span>
              <input
                autoComplete="name"
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>
          )}
          <label className="auth-field">
            <span>EMAIL ADDRESS</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="auth-field">
            <span>PASSWORD</span>
            <div className="password-input-wrap">
              <input
                type="password"
                autoComplete={register ? "new-password" : "current-password"}
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              {!register && (
                <button
                  type="button"
                  className="forgot-link"
                  onClick={() =>
                    setMessage("Password reset is not available yet.")
                  }
                >
                  Forgot?
                </button>
              )}
            </div>
          </label>
          <button
            className="button button-primary auth-submit"
            type="submit"
            disabled={busy}
          >
            {busy ? "One moment…" : register ? "Create account" : "Sign in"}{" "}
            <ArrowUpRight size={16} />
          </button>
          {message && (
            <p className="inline-message" role="alert">
              {message}
            </p>
          )}
        </form>
        <div className="dialog-foot">
          YOUR LINKS. YOUR SPACE.<span>SF—01</span>
        </div>
      </section>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [wakingRequests, setWakingRequests] = useState(() => new Set());
  const [view, setViewState] = useState(() =>
    ["home", "links", "analytics"].includes(location.hash.slice(1))
      ? location.hash.slice(1)
      : "home",
  );
  const [modal, setModal] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState({ total_links: 0, total_clicks: 0 });
  const [chartRange, setChartRange] = useState("7");
  const [topLinks, setTopLinks] = useState([]);
  const [links, setLinks] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [status, setStatus] = useState("all");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [createUrl, setCreateUrl] = useState("");
  const [alias, setAlias] = useState("");
  const [lifetime, setLifetime] = useState("never");
  const [created, setCreated] = useState(null);
  const [createMessage, setCreateMessage] = useState("");
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState("");
  const [editLink, setEditLink] = useState(null);
  const [editUrl, setEditUrl] = useState("");
  const [editLifetime, setEditLifetime] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const [detail, setDetail] = useState(null);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("shortform-theme") || "light",
  );
  const [today] = useState(() =>
    new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
      .format(new Date())
      .toUpperCase(),
  );

  function setView(nextView) {
    setMenuOpen(false);
    setViewState(nextView);
    if (window.location.hash !== `#${nextView}`)
      window.location.hash = nextView;
  }

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }

  useEffect(() => {
    const start = (event) => setWakingRequests((current) => new Set(current).add(event.detail));
    const finish = (event) => setWakingRequests((current) => {
      if (!current.has(event.detail)) return current;
      const next = new Set(current);
      next.delete(event.detail);
      return next;
    });
    window.addEventListener("api-waking", start);
    window.addEventListener("api-finished", finish);
    return () => {
      window.removeEventListener("api-waking", start);
      window.removeEventListener("api-finished", finish);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("shortform-theme", theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 45000);
    api("/api/auth/me", { signal: controller.signal })
      .then((result) => { if (active) setUser(result.user); })
      .catch((error) => {
        if (active) {
          setUser(null);
          if (error.status !== 401 && error.status !== 404) {
            setSessionError("The API could not be reached. You can still browse the app.");
          }
        }
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setSessionLoading(false);
      });
    return () => { active = false; window.clearTimeout(timeout); controller.abort(); };
  }, [sessionAttempt]);

  useEffect(() => {
    const syncView = () => {
      const nextView = window.location.hash.slice(1);
      if (["home", "links", "analytics"].includes(nextView))
        setViewState(nextView);
    };
    window.addEventListener("hashchange", syncView);
    return () => window.removeEventListener("hashchange", syncView);
  }, []);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    Promise.all([
      api(`/api/analytics/overview?range=${chartRange}`, { signal: controller.signal }),
      api("/api/analytics/top-links", { signal: controller.signal }),
    ])
      .then(([overview, top]) => {
        if (controller.signal.aborted) return;
        setStats(overview);
        setTopLinks(top);
      })
      .catch((error) => { if (error.name !== "AbortError") notify(error.message); });
    return () => controller.abort();
  }, [user, created, view, chartRange]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setSearch(searchDraft.trim()), 240);
    return () => window.clearTimeout(timeout);
  }, [searchDraft]);

  useEffect(() => {
    if (!user || view !== "links") return;
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      limit: "10",
      search,
      status,
    });
    api(`/api/urls/my-urls?${query}`, { signal: controller.signal })
      .then((result) => {
        setLinks(result.urls);
        setPagination(result.pagination);
      })
      .catch((error) => {
        if (error.name !== "AbortError") notify(error.message);
      });
    return () => controller.abort();
  }, [user, view, page, search, status, created]);

  async function createShortLink(event) {
    event.preventDefault();
    setCreating(true);
    setCreated(null);
    setCreateMessage("");
    try {
      const data = await api("/api/urls", {
        method: "POST",
        body: JSON.stringify({
          originalUrl: createUrl.trim(),
          ...(alias.trim() ? { customAlias: alias.trim() } : {}),
          expiresIn: lifetime,
        }),
      });
      const url = data.shortUrl?.startsWith("http")
        ? data.shortUrl
        : shortUrl(data.shortCode);
      setCreated(url);
      setCreateMessage(
        user ? "Saved to your collection." : "Your short link is ready.",
      );
      setCreateUrl("");
      setAlias("");
    } catch (error) {
      setCreateMessage(error.message);
    } finally {
      setCreating(false);
    }
  }

  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const field = document.createElement("textarea");
      field.value = value;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    notify("Copied to clipboard.");
  }

  async function signOut() {
    try {
      await api("/api/auth/logout", { method: "POST" });
      setUser(null);
      setView("home");
      notify("Signed out. See you soon.");
    } catch (error) {
      notify(error.message);
    }
  }

  function requestSignOut() {
    setModal("signout");
  }

  async function openEdit(code) {
    setEditLink(code);
    setEditUrl("");
    setEditLifetime("");
    setEditMessage("");
    setModal("edit");
    try {
      const data = await api(`/api/analytics/link/${encodeURIComponent(code)}`);
      setEditUrl(data.original_url);
    } catch (error) {
      setEditMessage(error.message);
    }
  }

  async function saveEdit(event) {
    event.preventDefault();
    const changes = {
      originalUrl: editUrl.trim(),
      ...(editLifetime ? { expiresIn: editLifetime } : {}),
    };
    try {
      await api(`/api/urls/${encodeURIComponent(editLink)}`, {
        method: "PATCH",
        body: JSON.stringify(changes),
      });
      setModal(null);
      notify("Link updated.");
      const [overview, top] = await Promise.all([
        api(`/api/analytics/overview?range=${chartRange}`),
        api("/api/analytics/top-links"),
      ]);
      setStats(overview);
      setTopLinks(top);
      if (view === "links") {
        const query = new URLSearchParams({
          page: String(page),
          limit: "10",
          search,
          status,
        });
        const result = await api(`/api/urls/my-urls?${query}`);
        setLinks(result.urls);
        setPagination(result.pagination);
      }
    } catch (error) {
      setEditMessage(error.message);
    }
  }

  async function deleteLink(code) {
    if (!window.confirm(`Delete ${shortUrl(code)}? This cannot be undone.`))
      return;
    try {
      await api(`/api/urls/${encodeURIComponent(code)}`, { method: "DELETE" });
      notify("Link deleted.");
      const [overview, top] = await Promise.all([
        api(`/api/analytics/overview?range=${chartRange}`),
        api("/api/analytics/top-links"),
      ]);
      setStats(overview);
      setTopLinks(top);
      if (view === "links") {
        const nextPage = links.length === 1 && page > 1 ? page - 1 : page;
        if (nextPage !== page) setPage(nextPage);
        const query = new URLSearchParams({
          page: String(nextPage),
          limit: "10",
          search,
          status,
        });
        const result = await api(`/api/urls/my-urls?${query}`);
        setLinks(result.urls);
        setPagination(result.pagination);
      }
    } catch (error) {
      notify(error.message);
    }
  }

  async function openDetail(code) {
    setView("analytics");
    setDetail({ loading: true });
    try {
      setDetail(await api(`/api/analytics/link/${encodeURIComponent(code)}`));
    } catch (error) {
      setDetail({ error: error.message });
    }
  }

  const pageTitle =
    view === "home" ? "Overview" : view === "links" ? "My links" : "Analytics";
  const activeLinks = links.map((link) => ({
    ...link,
    expired: link.expires_at && new Date(link.expires_at) <= new Date(),
  }));

  if (sessionLoading) {
    return <div className="session-loading" role="status">
      {wakingRequests.size ? "Waking up the server…" : "Loading your session…"}
    </div>;
  }

  return (
    <div className="app-shell min-h-screen">
      <main className="main-content min-h-screen">
        {wakingRequests.size > 0 && <div className="session-notice" role="status">Waking up the server…</div>}
        <header className="design-header">
          <Brand />
          <nav className="design-nav" aria-label="Main navigation">
            {[
              ["home", "Overview"],
              ["links", "My links"],
              ["analytics", "Analytics"],
            ].map(([id, label]) => (
              <button
                key={id}
                className={view === id ? "selected" : ""}
                onClick={() => setView(id)}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="design-account">
            <button
              className="theme-toggle"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label="Toggle color theme"
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button className="mobile-menu-toggle" aria-label="Toggle navigation menu" aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            {user ? (
              <button className="design-signin" onClick={requestSignOut}>
                <span className="account-name">{user.name}</span>
                <span className="account-signout">· Sign out</span>
              </button>
            ) : (
              <>
                <button
                  className="design-signin"
                  onClick={() => setModal("login")}
                >
                  Sign in
                </button>
                <button
                  className="button design-cta"
                  onClick={() => setModal("register")}
                >
                  Get started
                </button>
              </>
            )}
          </div>
          {menuOpen && <nav id="mobile-navigation" className="mobile-navigation" aria-label="Mobile navigation">
            {[["home", "Overview"], ["links", "My links"], ["analytics", "Analytics"]].map(([id, label]) =>
              <button key={id} onClick={() => setView(id)}>{label}</button>)}
            {!user && <button onClick={() => { setMenuOpen(false); setModal("login"); }}>Sign in</button>}
            {!user && <button onClick={() => { setMenuOpen(false); setModal("register"); }}>Create account</button>}
            {user && <button onClick={() => { setMenuOpen(false); requestSignOut(); }}>Sign out</button>}
          </nav>}
        </header>
        {sessionError && <div className="session-notice" role="status">
          <span>{sessionError}</span>
          <button onClick={() => {
            setSessionError("");
            setSessionLoading(true);
            setSessionAttempt((attempt) => attempt + 1);
          }}>Retry connection</button>
        </div>}

        {view === "home" && (
          <section key={view} className="page-view page-view-enter">
            <div className="welcome-row design-hero">
              <div>
                <div className="hero-badge">
                  <span>NEW</span> Click analytics, now built in
                </div>
                <h1>
                  Make <em>room</em>
                  <br />
                  for what matters.
                </h1>
                <p className="intro-copy">
                  A clean, considered place for every link you need to share.
                  Short, trackable, yours.
                </p>
              </div>
            </div>
            <section
              className="create-card design-create rounded-sm shadow-sm"
              aria-labelledby="create-title"
            >
              <form onSubmit={createShortLink}>
                <div className="url-input-wrap">
                  <Link2 size={20} className="input-glyph" />
                  <input
                    id="original-url"
                    type="url"
                    inputMode="url"
                    placeholder="Paste your long link here..."
                    maxLength={2048}
                    value={createUrl}
                    onChange={(event) => setCreateUrl(event.target.value)}
                    required
                  />
                  <button
                    className="button button-primary"
                    type="submit"
                    disabled={creating}
                  >
                    {creating ? "Making your link…" : "Shorten link"}{" "}
                    <ArrowUpRight size={16} />
                  </button>
                </div>
                <div className="form-options">
                  <label className="option-field">
                    <span className="alias-wrap">
                      <span>shortform.app /</span>
                      <input
                        placeholder="your-name"
                        minLength={3}
                        maxLength={30}
                        pattern="[A-Za-z0-9_-]+"
                        value={alias}
                        onChange={(event) => setAlias(event.target.value)}
                      />
                    </span>
                  </label>
                  <LifetimeDropdown value={lifetime} onChange={setLifetime} />
                  <div className="option-help">No account needed to start</div>
                  <button
                    className="qr-option"
                    type="button"
                    disabled
                    aria-label="QR code, coming soon"
                  >
                    QR code <span className="coming-soon">Coming soon</span>
                  </button>
                </div>
              </form>
              {created && (
                <div className="result-panel">
                  <span className="result-label">READY TO GO ↗</span>
                  <a
                    className="result-url"
                    href={created}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {created}
                  </a>
                  <button className="result-copy" onClick={() => copy(created)}>
                    <Copy size={13} /> Copy link
                  </button>
                </div>
              )}
              {createMessage && (
                <p
                  className={
                    created ? "inline-message success" : "inline-message"
                  }
                  role="status"
                >
                  {createMessage}
                </p>
              )}
            </section>
            {user ? (
              <section className="design-dashboard">
                <div className="design-dashboard-head">
                  <div>
                    <span className="section-index">YOUR WORKSPACE</span>
                    <h2>Everything, at a glance</h2>
                  </div>
                  <div className="range-tabs">
                    <button className={chartRange === "7" ? "active" : ""} onClick={() => setChartRange("7")}>Last 7 days</button>
                    <button className={chartRange === "30" ? "active" : ""} onClick={() => setChartRange("30")}>30 days</button>
                    <button className={chartRange === "all" ? "active" : ""} onClick={() => setChartRange("all")}>All time</button>
                  </div>
                </div>
                <div className="stats-column">
                  <div className="stats-grid">
                    <article className="stat-card stat-card-chart">
                      <span className="stat-label">TOTAL CLICKS</span>
                      <strong>{formatCount(stats.total_clicks)}</strong>
                      <ClickChart daily={stats.daily || []} range={chartRange} />
                    </article>
                    <article className="stat-card stat-card-accent">
                      <span className="stat-label">ACTIVE LINKS</span>
                      <strong>{formatCount(stats.total_links)}</strong>
                      <div className="usage">
                        <span />
                      </div>
                      <p>
                        {formatCount(stats.total_links)} links in your workspace
                      </p>
                    </article>
                  </div>
                  <div className="design-bottom-grid">
                    <div className="design-top-links">
                      <div className="section-heading">
                        <span className="stat-label">TOP LINKS</span>
                        <button
                          className="text-action"
                          onClick={() => setView("links")}
                        >
                          View all →
                        </button>
                      </div>
                      {topLinks.length ? (
                        topLinks.map((link) => (
                          <button
                            className="top-link-row"
                            key={link.short_code}
                            data-initial={link.short_code
                              .charAt(0)
                              .toUpperCase()}
                            onClick={() => openDetail(link.short_code)}
                          >
                            <span className="top-link-title">
                              {shortUrl(link.short_code)}
                            </span>
                            <span className="top-link-sub">
                              {link.original_url}
                            </span>
                            <span className="top-link-clicks">
                              {formatCount(link.click_count)}{" "}
                              <small>clicks</small>
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="empty-state">
                          No links yet. Create your first one above.
                        </div>
                      )}
                    </div>
                    <div className="qr-card">
                      <span className="stat-label">SHARE ANYWHERE</span>
                      <div className="fake-qr" aria-hidden="true">
                        ▦
                      </div>
                      <h3>Every link gets a QR code, free.</h3>
                      <button
                        className="text-action"
                        onClick={() =>
                          notify("Create a link first to get its QR code.")
                        }
                      >
                        Download QR →
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            ) : (
              <section className="guest-note">
                <ArrowDownRight size={21} className="guest-symbol" />
                <div>
                  <strong>Keep your links close.</strong>
                  <p>
                    Sign in to see your link library, track clicks, and make
                    changes whenever you need.
                  </p>
                </div>
                <button
                  className="text-action"
                  onClick={() => setModal("register")}
                >
                  Make an account <ArrowUpRight size={14} />
                </button>
              </section>
            )}
            <section className="design-banner">
              <div>
                <h2>Keep your links close.</h2>
                <p>
                  Sign in to see your library, track clicks, and edit anytime.
                </p>
              </div>
              <button
                className="banner-button"
                onClick={() => setModal(user ? "login" : "register")}
              >
                {user ? "Your links" : "Make an account"}{" "}
                <ArrowRight size={18} />
              </button>
            </section>
            <footer className="page-footer">
              <span>
                © {new Date().getFullYear()} Shortform. Made for the internet.
              </span>
              <span>Privacy　 Terms　 Status</span>
            </footer>
          </section>
        )}

        {view === "links" && (
          <section key={view} className="page-view page-view-enter secondary-view">
            <div className="view-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line" /> YOUR COLLECTION
                </div>
                <h1>
                  All the places
                  <br />
                  you <em>point to.</em>
                </h1>
              </div>
              <button
                className="button button-dark"
                onClick={() => {
                  setView("home");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <Plus size={16} /> New link
              </button>
            </div>
            <div className="library-toolbar">
              <label className="search-field">
                <Search size={16} />
                <input
                  type="search"
                  placeholder="Find a link or destination"
                  value={searchDraft}
                  onChange={(event) => {
                    setSearchDraft(event.target.value);
                    setPage(1);
                  }}
                />
              </label>
              <div className="filter-tabs">
                {["all", "active", "expired"].map((filter) => (
                  <button
                    key={filter}
                    className={`filter-tab ${status === filter ? "is-selected" : ""}`}
                    onClick={() => {
                      setStatus(filter);
                      setPage(1);
                    }}
                  >
                    {filter[0].toUpperCase() + filter.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>SHORT LINK</th>
                    <th>DESTINATION</th>
                    <th>CLICKS</th>
                    <th>UNIQUE VISITORS</th>
                    <th>CREATED</th>
                    <th>STATUS</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {!user ? (
                    <tr>
                      <td colSpan="7" className="empty-state">
                        Sign in to see your links.
                      </td>
                    </tr>
                  ) : activeLinks.length ? (
                    activeLinks.map((link) => (
                      <tr key={link.short_code}>
                        <td className="link-short-cell">
                          <a
                            className="table-link"
                            href={shortUrl(link.short_code)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {shortUrl(link.short_code)}
                          </a>
                        </td>
                        <td
                          className="destination-cell"
                          title={link.original_url}
                        >
                          {link.original_url}
                        </td>
                        <td data-label="Clicks">{formatCount(link.click_count)}</td>
                        <td data-label="Unique visitors">{formatCount(link.unique_visitors)}</td>
                        <td data-label="Created">{formatDate(link.created_at)}</td>
                        <td>
                          <span
                            className={`status-pill ${link.expired ? "expired" : ""}`}
                          >
                            {link.expired ? "Expired" : "Active"}
                          </span>
                        </td>
                        <td className="row-actions">
                          <button
                            className="icon-button"
                            onClick={() => openEdit(link.short_code)}
                            aria-label="Edit link"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="icon-button"
                            onClick={() => deleteLink(link.short_code)}
                            aria-label="Delete link"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="empty-state">
                        No links found. Make one from the overview.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {pagination.total > 10 && (
              <div className="pagination">
                <button
                  className="page-button"
                  disabled={!pagination.hasPreviousPage}
                  onClick={() => setPage(page - 1)}
                >
                  <ArrowLeft size={14} />
                </button>
                <span>
                  PAGE {pagination.page} / {pagination.totalPages}
                </span>
                <button
                  className="page-button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage(page + 1)}
                >
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
          </section>
        )}

        {view === "analytics" && (
          <section key={view} className="page-view page-view-enter secondary-view">
            <div className="view-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line" /> THE NUMBERS, SIMPLY
                </div>
                <h1>
                  See where
                  <br />
                  they <em>take you.</em>
                </h1>
              </div>
              <span className="report-date">
                {new Intl.DateTimeFormat(undefined, {
                  month: "long",
                  year: "numeric",
                })
                  .format(new Date())
                  .toUpperCase()}{" "}
                / YOUR LINK REPORT
              </span>
            </div>
            {!user ? (
              <div className="analytics-locked">
                <div className="analytics-preview" aria-hidden="true">
                  <div className="analytics-summary">
                    <article className="analytics-total">
                      <span className="stat-label">TOTAL CLICKS</span>
                      <strong>12,480</strong>
                      <span>Across all your links</span>
                    </article>
                    <article className="analytics-total analytics-total-light">
                      <span className="stat-label">ACTIVE LINKS</span>
                      <strong>48</strong>
                      <span>Links in your workspace</span>
                    </article>
                  </div>
                  <div className="locked-preview-chart" />
                  <div className="locked-preview-list">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <div className="analytics-lock-card">
                  <span className="lock-icon">
                    <LockKeyhole size={22} />
                  </span>
                  <h2>Sign in to see how your links are travelling</h2>
                  <p>Your click totals, top links, and activity live here.</p>
                  <div className="lock-actions">
                    <button
                      className="button button-primary"
                      onClick={() => setModal("login")}
                    >
                      Sign in <ArrowUpRight size={16} />
                    </button>
                    <button
                      className="button button-quiet"
                      onClick={() => setModal("register")}
                    >
                      Create account
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="analytics-summary">
                  <article className="analytics-total">
                    <span className="stat-label">ALL LINKS</span>
                    <strong>{formatCount(stats.total_links)}</strong>
                    <span>in your collection</span>
                  </article>
                  <article className="analytics-total analytics-total-light">
                    <span className="stat-label">TOTAL CLICKS</span>
                    <strong>{formatCount(stats.total_clicks)}</strong>
                    <span>across every link</span>
                  </article>
                  <article className="analytics-total analytics-total-light">
                    <span className="stat-label">UNIQUE VISITORS</span>
                    <strong>{formatCount(stats.unique_visitors)}</strong>
                    <span>estimated browsers since tracking began</span>
                  </article>
                </div>
                <div className="analytics-lower">
                  <div>
                    <div className="section-heading">
                      <div>
                        <span className="section-index">
                          THE MOST TRAVELLED
                        </span>
                        <h2>Top five links</h2>
                      </div>
                    </div>
                    <div className="ranked-links">
                      {topLinks.length ? (
                        topLinks.map((link, index) => (
                          <button
                            className="ranked-row"
                            key={link.short_code}
                            onClick={() => openDetail(link.short_code)}
                          >
                            <span className="rank-number">0{index + 1}</span>
                            <span>
                              <span className="rank-name">
                                {shortUrl(link.short_code)}
                              </span>
                              <span className="rank-destination">
                                {link.original_url}
                              </span>
                            </span>
                            <span className="rank-clicks">
                              {formatCount(link.click_count)}{" "}
                              <small>clicks</small>
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="empty-state">
                          Share a link to see it travel.
                        </div>
                      )}
                    </div>
                  </div>
                  <aside className="analytics-aside">
                    <Sparkles size={19} className="aside-mark" />
                    <h3>
                      Every click
                      <br />
                      goes somewhere.
                    </h3>
                    <p>
                      These numbers add up the visits your links have received
                      so far.
                    </p>
                    <span className="aside-foot">
                      GOOD TO KNOW · CLICK COUNTS MAY TAKE A MOMENT TO UPDATE
                    </span>
                  </aside>
                </div>
                {detail && (
                  <div className="detail-panel">
                    {detail.loading ? (
                      "Loading link details…"
                    ) : detail.error ? (
                      detail.error
                    ) : (
                      <>
                        <div className="section-index">
                          LINK REPORT / {detail.short_code}
                        </div>
                        <div className="detail-grid">
                          <div>
                            <strong>{shortUrl(detail.short_code)}</strong>
                            <p>{detail.original_url}</p>
                          </div>
                          <div>
                            <span className="stat-label">CLICKS</span>
                            <strong>{formatCount(detail.click_count)}</strong>
                          </div>
                          <div>
                            <span className="stat-label">UNIQUE VISITORS</span>
                            <strong>{formatCount(detail.unique_visitors)}</strong>
                          </div>
                          <div>
                            <span className="stat-label">CREATED</span>
                            <strong>{formatDate(detail.created_at)}</strong>
                          </div>
                          <div>
                            <span className="stat-label">EXPIRES</span>
                            <strong>
                              {detail.expires_at
                                ? formatDate(detail.expires_at)
                                : "Never"}
                            </strong>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>

      {modal === "login" || modal === "register" ? (
        <AuthModal
          mode={modal}
          setMode={setModal}
          onClose={() => setModal(null)}
          onSuccess={(nextUser, message) => {
            setUser(nextUser);
            setModal(null);
            setView("home");
            window.scrollTo({ top: 0, behavior: "smooth" });
            notify(message);
          }}
        />
      ) : null}
      {modal === "signout" && (
        <div className="modal-shade" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setModal(null);
        }}>
          <section className="signout-dialog" role="dialog" aria-modal="true" aria-labelledby="signout-title">
            <div className="dialog-kicker">SHORTFORM / YOUR ACCOUNT</div>
            <h2 id="signout-title">Sign out?</h2>
            <p>You can sign back in any time to manage your links.</p>
            <div className="signout-actions">
              <button className="button button-quiet" onClick={() => setModal(null)}>Stay signed in</button>
              <button className="button button-primary" onClick={signOut}>Sign out <LogOut size={16} /></button>
            </div>
          </section>
        </div>
      )}
      {modal === "edit" && (
        <div
          className="modal-shade"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <section
            className="edit-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-title"
          >
            <button
              className="dialog-close"
              onClick={() => setModal(null)}
              aria-label="Close"
            >
              <X size={20} />
            </button>
            <div className="dialog-kicker">SHORTFORM / EDIT LINK</div>
            <h2 id="edit-title">
              Change its
              <br />
              <em>destination.</em>
            </h2>
            <form onSubmit={saveEdit}>
              <label className="auth-field">
                <span>DESTINATION URL</span>
                <input
                  type="url"
                  required
                  maxLength={2048}
                  value={editUrl}
                  onChange={(event) => setEditUrl(event.target.value)}
                />
              </label>
              <label className="auth-field">
                <span>LINK LIFETIME</span>
                <LifetimeDropdown
                  value={editLifetime}
                  onChange={setEditLifetime}
                  allowKeep
                />
              </label>
              <button
                className="button button-primary auth-submit"
                type="submit"
              >
                Save changes <ArrowUpRight size={16} />
              </button>
              {editMessage && <p className="inline-message">{editMessage}</p>}
            </form>
          </section>
        </div>
      )}
      <div className={`toast ${toast ? "is-visible" : ""}`} role="status">
        {toast}
      </div>
    </div>
  );
}

export default App;
