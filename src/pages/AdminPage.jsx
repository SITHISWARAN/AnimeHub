import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Check,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  createAdminProduct,
  deleteOrDeactivateAdminProduct,
  fetchAdminOrders,
  fetchAdminProducts,
  fetchAdminSummary,
  updateAdminOrderStatus,
  updateAdminProduct,
} from '../api/admin.js';
import { getUserSafeErrorMessage } from '../api/client.js';
import { ProductImage } from '../components/store/ProductImage.jsx';
import { Button, Container, SectionHeader, StatePanel } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatInrFromPaise, rupeesToPaise } from '../utils/currency.js';

const CATEGORIES = ['Figures', 'Artbooks', 'Apparel', 'Soundtracks', 'Accessories'];
const ORDER_STATUSES = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const EMPTY_FORM = {
  title: '',
  slug: '',
  category: 'Figures',
  animeSeries: '',
  malId: '',
  priceRupees: '',
  stock: '10',
  imageUrl: '/images/merch/kurogane-ronin-scale-figure.jpg',
  description: '',
  featured: false,
  isActive: true,
};

function formatDate(iso) {
  if (!iso) {
    return '';
  }
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function AdminPage() {
  const { user, isAuthenticated, isAdmin, authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState('products');
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [allowedTransitions, setAllowedTransitions] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [pendingStatusByOrder, setPendingStatusByOrder] = useState({});
  const [busyOrderId, setBusyOrderId] = useState(null);

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [formFieldErrors, setFormFieldErrors] = useState({});
  const [savingProduct, setSavingProduct] = useState(false);

  const [busyProductId, setBusyProductId] = useState(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);

  const loadDashboard = useCallback(
    async ({ signal } = {}) => {
      if (authLoading || !isAuthenticated || !isAdmin) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const [summaryData, productsData, ordersData] = await Promise.all([
          fetchAdminSummary({ signal }),
          fetchAdminProducts({}, { signal }),
          fetchAdminOrders({ status: orderStatusFilter || undefined }, { signal }),
        ]);

        setSummary(summaryData);
        setProducts(Array.isArray(productsData?.items) ? productsData.items : []);
        setOrders(Array.isArray(ordersData?.orders) ? ordersData.orders : []);
        setAllowedTransitions(ordersData?.allowedTransitions || {});
      } catch (err) {
        if (err?.name === 'AbortError') {
          return;
        }
        setError(getUserSafeErrorMessage(err, 'Unable to load admin dashboard right now.'));
      } finally {
        setLoading(false);
      }
    },
    [authLoading, isAuthenticated, isAdmin, orderStatusFilter]
  );

  useEffect(() => {
    if (authLoading) {
      return undefined;
    }
    const controller = new AbortController();
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        loadDashboard({ signal: controller.signal });
      }
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [authLoading, loadDashboard]);

  const openCreateForm = () => {
    setEditingProductId(null);
    setFormState(EMPTY_FORM);
    setFormError(null);
    setFormFieldErrors({});
    setShowProductForm(true);
  };

  const openEditForm = (product) => {
    setEditingProductId(product.id);
    setFormState({
      title: product.title,
      slug: product.slug,
      category: product.category,
      animeSeries: product.animeSeries,
      malId: product.malId ? String(product.malId) : '',
      priceRupees: (product.pricePaise / 100).toFixed(2),
      stock: String(product.stock),
      imageUrl: product.imageUrl,
      description: product.description,
      featured: Boolean(product.featured),
      isActive: Boolean(product.isActive),
    });
    setFormError(null);
    setFormFieldErrors({});
    setShowProductForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeProductForm = () => {
    setShowProductForm(false);
    setEditingProductId(null);
    setFormError(null);
    setFormFieldErrors({});
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();
    setFormError(null);
    setFormFieldErrors({});

    const parsedRupees = Number(formState.priceRupees);
    if (!Number.isFinite(parsedRupees) || parsedRupees < 1) {
      setFormFieldErrors({ pricePaise: 'Enter a valid price of at least ₹1.00.' });
      return;
    }

    const parsedStock = Number.parseInt(formState.stock, 10);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setFormFieldErrors({ stock: 'Stock must be a whole number of 0 or greater.' });
      return;
    }

    let parsedMalId = null;
    if (formState.malId.trim() !== '') {
      const n = Number.parseInt(formState.malId.trim(), 10);
      if (!Number.isInteger(n) || n < 1) {
        setFormFieldErrors({ malId: 'MAL ID must be a positive integer or left blank.' });
        return;
      }
      parsedMalId = n;
    }

    const payload = {
      title: formState.title.trim(),
      category: formState.category,
      animeSeries: formState.animeSeries.trim(),
      malId: parsedMalId,
      pricePaise: rupeesToPaise(parsedRupees),
      stock: parsedStock,
      imageUrl: formState.imageUrl.trim(),
      description: formState.description.trim(),
      featured: Boolean(formState.featured),
      isActive: Boolean(formState.isActive),
    };

    if (formState.slug.trim()) {
      payload.slug = formState.slug.trim().toLowerCase();
    }

    setSavingProduct(true);
    setNotice(null);
    try {
      if (editingProductId) {
        await updateAdminProduct(editingProductId, payload);
        setNotice({ type: 'success', message: `Updated “${payload.title}”.` });
      } else {
        await createAdminProduct(payload);
        setNotice({ type: 'success', message: `Created “${payload.title}”.` });
      }
      closeProductForm();
      await loadDashboard();
    } catch (err) {
      setFormError(getUserSafeErrorMessage(err, 'Unable to save product right now.'));
      if (err?.details?.fields) {
        setFormFieldErrors(err.details.fields);
      }
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (product) => {
    setBusyProductId(product.id);
    setNotice(null);
    try {
      await updateAdminProduct(product.id, { isActive: !product.isActive });
      setNotice({
        type: 'success',
        message: product.isActive
          ? `Deactivated “${product.title}” from the storefront.`
          : `Reactivated “${product.title}” on the storefront.`,
      });
      await loadDashboard();
    } catch (err) {
      setNotice({
        type: 'error',
        message: getUserSafeErrorMessage(err, 'Unable to update product availability.'),
      });
    } finally {
      setBusyProductId(null);
    }
  };

  const handleRemoveOrDeactivate = async (product) => {
    setBusyProductId(product.id);
    setNotice(null);
    try {
      const result = await deleteOrDeactivateAdminProduct(product.id);
      setConfirmRemoveId(null);
      setNotice({
        type: 'success',
        message:
          result?.message ||
          (result?.action === 'deactivated'
            ? `Deactivated “${product.title}”.`
            : `Deleted “${product.title}”.`),
      });
      await loadDashboard();
    } catch (err) {
      setNotice({
        type: 'error',
        message: getUserSafeErrorMessage(err, 'Unable to archive or delete product.'),
      });
    } finally {
      setBusyProductId(null);
    }
  };

  const handleUpdateOrderStatus = async (order) => {
    const nextStatus = pendingStatusByOrder[order.id];
    if (!nextStatus || nextStatus === order.status) {
      return;
    }

    setBusyOrderId(order.id);
    setNotice(null);
    try {
      await updateAdminOrderStatus(order.id, nextStatus);
      setPendingStatusByOrder((prev) => {
        const copy = { ...prev };
        delete copy[order.id];
        return copy;
      });
      setNotice({
        type: 'success',
        message: `Order ${order.orderNumber} updated to ${nextStatus}.`,
      });
      await loadDashboard();
    } catch (err) {
      setNotice({
        type: 'error',
        message: getUserSafeErrorMessage(err, 'Unable to update order status.'),
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  if (authLoading) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="h-48 border border-[var(--border-hairline)] bg-[var(--bg-surface)] animate-pulse" />
      </Container>
    );
  }

  if (!isAuthenticated) {
    return (
      <Container className="py-12 sm:py-16">
        <StatePanel
          variant="empty"
          title="Administrator sign-in required"
          description="Sign in with a designated administrator account to access AnimeHub catalog and demonstration order management."
          action={
            <Link
              to="/login"
              state={{ from: '/admin' }}
              className="inline-flex min-h-11 items-center bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              Sign in
            </Link>
          }
        />
      </Container>
    );
  }

  if (!isAdmin) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="max-w-2xl space-y-6 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger)]"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <p className="font-mono text-xs text-[var(--text-muted)]">
                403 · Protected Administration
              </p>
              <h1 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                Administrator privileges are required
              </h1>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Your account ({user?.email}) has standard member permissions. Public registration
                never grants admin access.
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <p className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
              How to promote a designated account in MongoDB Atlas:
            </p>
            <ol className="list-decimal space-y-1 pl-4">
              <li>Open MongoDB Atlas → Browse Collections → `animehub.users`.</li>
              <li>Locate your registered user document by email.</li>
              <li>
                Edit the <code className="font-mono">role</code> field from{' '}
                <code className="font-mono">&quot;user&quot;</code> to{' '}
                <code className="font-mono">&quot;admin&quot;</code> and save.
              </li>
              <li>Refresh this page — backend middleware verifies your role directly from MongoDB.</li>
            </ol>
          </div>
        </div>
      </Container>
    );
  }

  const metrics = summary
    ? [
        {
          label: 'Active Products',
          value: `${summary.activeProducts} / ${summary.totalProducts}`,
          sub: `${summary.inactiveProducts} inactive`,
        },
        {
          label: 'Low Stock (≤ 5)',
          value: String(summary.lowStockProducts),
          sub: 'active catalog items',
        },
        {
          label: 'Demo Orders',
          value: String(summary.totalOrders),
          sub: `${summary.ordersByStatus?.Placed || 0} placed`,
        },
        {
          label: 'Simulated Revenue',
          value: formatInrFromPaise(summary.totalSimulatedRevenuePaise || 0),
          sub: 'non-cancelled demo orders',
        },
        {
          label: 'Registered Members',
          value: String(summary.totalUsers),
          sub: 'MongoDB user records',
        },
        {
          label: 'Anime Reviews',
          value: String(summary.totalReviews),
          sub: 'published community reviews',
        },
      ]
    : [];

  return (
    <Container className="py-12 sm:py-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          eyebrow="Protected Administration · Role Enforced"
          title="Admin Dashboard"
          description="Manage demonstration catalog inventory, INR pricing, storefront availability, and simulated order statuses backed directly by MongoDB Atlas."
        />

        <div className="flex items-center gap-3 shrink-0">
          <Button variant="secondary" size="sm" onClick={() => loadDashboard()} disabled={loading}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          {activeTab === 'products' ? (
            <Button size="sm" onClick={openCreateForm}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Product
            </Button>
          ) : null}
        </div>
      </div>

      {notice ? (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`mt-6 flex items-center justify-between gap-4 border px-5 py-3.5 text-xs ${
            notice.type === 'error'
              ? 'border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
          }`}
        >
          <span>{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="mt-8">
          <StatePanel
            variant="error"
            title="Unable to load admin data"
            description={error}
            action={
              <Button variant="secondary" onClick={() => loadDashboard()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {summary ? (
            <dl className="grid grid-cols-2 gap-px border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-3 lg:grid-cols-6">
              {metrics.map((metric) => (
                <div key={metric.label} className="bg-[var(--bg-surface)] px-4 py-4">
                  <dt className="font-mono text-[11px] text-[var(--text-muted)]">{metric.label}</dt>
                  <dd className="mt-1.5 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                    {metric.value}
                  </dd>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{metric.sub}</p>
                </div>
              ))}
            </dl>
          ) : null}

          <div
            role="tablist"
            aria-label="Admin sections"
            className="flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] pb-4"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'products'}
              onClick={() => setActiveTab('products')}
              className={`min-h-10 border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'products'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Products ({products.length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'orders'}
              onClick={() => setActiveTab('orders')}
              className={`min-h-10 border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'orders'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Demonstration Orders ({orders.length})
            </button>
          </div>

          {activeTab === 'products' ? (
            <div className="space-y-8">
              {showProductForm ? (
                <form
                  onSubmit={handleSaveProduct}
                  noValidate
                  className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6"
                >
                  <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
                    <div>
                      <p className="font-mono text-xs text-[var(--text-muted)]">
                        {editingProductId ? 'Edit Merchandise Record' : 'New Merchandise Record'}
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-semibold text-[var(--text-primary)]">
                        {editingProductId ? 'Update Product Details' : 'Create Demonstration Product'}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={closeProductForm}
                      aria-label="Close product form"
                      className="inline-flex h-9 w-9 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label htmlFor="admin-title" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Product Title
                      </label>
                      <input
                        id="admin-title"
                        type="text"
                        required
                        maxLength={120}
                        value={formState.title}
                        onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                        className="w-full min-h-10 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)]"
                      />
                      {formFieldErrors.title ? (
                        <p className="text-xs text-[var(--danger)]">{formFieldErrors.title}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="admin-category" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Category
                      </label>
                      <select
                        id="admin-category"
                        value={formState.category}
                        onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
                        className="w-full min-h-10 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)]"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      {formFieldErrors.category ? (
                        <p className="text-xs text-[var(--danger)]">{formFieldErrors.category}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="admin-series" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Anime Series
                      </label>
                      <input
                        id="admin-series"
                        type="text"
                        required
                        maxLength={120}
                        value={formState.animeSeries}
                        onChange={(e) => setFormState((s) => ({ ...s, animeSeries: e.target.value }))}
                        className="w-full min-h-10 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)]"
                      />
                      {formFieldErrors.animeSeries ? (
                        <p className="text-xs text-[var(--danger)]">{formFieldErrors.animeSeries}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="admin-price" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Price (INR ₹)
                      </label>
                      <input
                        id="admin-price"
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        value={formState.priceRupees}
                        onChange={(e) => setFormState((s) => ({ ...s, priceRupees: e.target.value }))}
                        className="w-full min-h-10 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-mono text-[var(--text-primary)] focus:border-[var(--accent)]"
                      />
                      {formFieldErrors.pricePaise ? (
                        <p className="text-xs text-[var(--danger)]">{formFieldErrors.pricePaise}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="admin-stock" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Stock Quantity
                      </label>
                      <input
                        id="admin-stock"
                        type="number"
                        min="0"
                        max="10000"
                        required
                        value={formState.stock}
                        onChange={(e) => setFormState((s) => ({ ...s, stock: e.target.value }))}
                        className="w-full min-h-10 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-mono text-[var(--text-primary)] focus:border-[var(--accent)]"
                      />
                      {formFieldErrors.stock ? (
                        <p className="text-xs text-[var(--danger)]">{formFieldErrors.stock}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="admin-slug" className="block text-xs font-semibold text-[var(--text-primary)]">
                        URL Slug <span className="font-normal text-[var(--text-muted)]">(optional)</span>
                      </label>
                      <input
                        id="admin-slug"
                        type="text"
                        maxLength={140}
                        placeholder="auto-generated-from-title"
                        value={formState.slug}
                        onChange={(e) => setFormState((s) => ({ ...s, slug: e.target.value }))}
                        className="w-full min-h-10 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-mono text-[var(--text-primary)] focus:border-[var(--accent)]"
                      />
                      {formFieldErrors.slug ? (
                        <p className="text-xs text-[var(--danger)]">{formFieldErrors.slug}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="admin-malid" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Related MAL ID <span className="font-normal text-[var(--text-muted)]">(optional)</span>
                      </label>
                      <input
                        id="admin-malid"
                        type="number"
                        min="1"
                        value={formState.malId}
                        onChange={(e) => setFormState((s) => ({ ...s, malId: e.target.value }))}
                        className="w-full min-h-10 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-mono text-[var(--text-primary)] focus:border-[var(--accent)]"
                      />
                      {formFieldErrors.malId ? (
                        <p className="text-xs text-[var(--danger)]">{formFieldErrors.malId}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="admin-image" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Image Path (/images/merch/... or HTTPS)
                      </label>
                      <input
                        id="admin-image"
                        type="text"
                        required
                        value={formState.imageUrl}
                        onChange={(e) => setFormState((s) => ({ ...s, imageUrl: e.target.value }))}
                        className="w-full min-h-10 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-mono text-[var(--text-primary)] focus:border-[var(--accent)]"
                      />
                      {formFieldErrors.imageUrl ? (
                        <p className="text-xs text-[var(--danger)]">{formFieldErrors.imageUrl}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                      <label htmlFor="admin-desc" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Description
                      </label>
                      <textarea
                        id="admin-desc"
                        rows={3}
                        required
                        maxLength={1500}
                        value={formState.description}
                        onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                        className="w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)]"
                      />
                      {formFieldErrors.description ? (
                        <p className="text-xs text-[var(--danger)]">{formFieldErrors.description}</p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-6 sm:col-span-2 lg:col-span-3">
                      <label className="inline-flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formState.featured}
                          onChange={(e) => setFormState((s) => ({ ...s, featured: e.target.checked }))}
                        />
                        Featured on homepage &amp; storefront
                      </label>

                      <label className="inline-flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formState.isActive}
                          onChange={(e) => setFormState((s) => ({ ...s, isActive: e.target.checked }))}
                        />
                        Active (visible in public store)
                      </label>
                    </div>
                  </div>

                  {formError ? (
                    <p
                      role="alert"
                      className="border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]"
                    >
                      {formError}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-3">
                    <Button type="submit" disabled={savingProduct}>
                      {savingProduct
                        ? 'Saving…'
                        : editingProductId
                          ? 'Save Product Changes'
                          : 'Create Product'}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={savingProduct}
                      onClick={closeProductForm}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : null}

              {loading ? (
                <div className="space-y-3 animate-pulse">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-24 border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    />
                  ))}
                </div>
              ) : products.length === 0 ? (
                <StatePanel
                  variant="empty"
                  title="No products found"
                  description="Create your first demonstration merchandise item using the Add Product button."
                />
              ) : (
                <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  {products.map((product) => {
                    const isBusy = busyProductId === product.id;
                    const referenced = product.referencedOrderCount > 0;

                    return (
                      <div
                        key={product.id}
                        className="grid gap-4 p-4 sm:grid-cols-12 sm:items-center"
                      >
                        <div className="flex items-center gap-4 sm:col-span-5">
                          <div className="w-16 shrink-0 border border-[var(--border-hairline)]">
                            <ProductImage
                              src={product.imageUrl}
                              slug={product.slug}
                              alt={product.title}
                              title={product.title}
                              aspectClass="aspect-[4/3]"
                            />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                              {product.title}
                            </p>
                            <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                              {product.category} · {product.animeSeries}
                              {referenced ? ` · ${product.referencedOrderCount} order(s)` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 sm:col-span-3">
                          <div>
                            <p className="font-mono text-[10px] text-[var(--text-muted)]">Price</p>
                            <p className="font-mono text-xs font-medium text-[var(--text-primary)] tabular-nums">
                              {formatInrFromPaise(product.pricePaise)}
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-[10px] text-[var(--text-muted)]">Stock</p>
                            <p
                              className={`font-mono text-xs font-medium tabular-nums ${
                                product.stock <= 5
                                  ? 'text-[var(--danger)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {product.stock}
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-[10px] text-[var(--text-muted)]">Status</p>
                            <p
                              className={`font-mono text-xs ${
                                product.isActive
                                  ? 'text-[var(--text-primary)]'
                                  : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {product.isActive ? 'Active' : 'Inactive'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:col-span-4 sm:justify-end">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => openEditForm(product)}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>

                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleToggleProductActive(product)}
                          >
                            {product.isActive ? 'Deactivate' : 'Activate'}
                          </Button>

                          {confirmRemoveId === product.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleRemoveOrDeactivate(product)}
                                className="text-xs font-semibold text-[var(--danger)] underline underline-offset-4 cursor-pointer"
                              >
                                {referenced ? 'Confirm deactivate' : 'Confirm delete'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmRemoveId(null)}
                                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmRemoveId(product.id)}
                              title={
                                referenced
                                  ? 'Deactivate product (referenced by existing orders)'
                                  : 'Delete unreferenced product'
                              }
                              aria-label={
                                referenced
                                  ? `Deactivate ${product.title}`
                                  : `Delete ${product.title}`
                              }
                              className="inline-flex h-9 w-9 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)] cursor-pointer disabled:opacity-40"
                            >
                              {referenced ? (
                                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrderStatusFilter('')}
                  className={`min-h-9 border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    !orderStatusFilter
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  All Statuses
                </button>
                {ORDER_STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderStatusFilter(status)}
                    className={`min-h-9 border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      orderStatusFilter === status
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="space-y-3 animate-pulse">
                  {[0, 1].map((i) => (
                    <div
                      key={i}
                      className="h-32 border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <StatePanel
                  variant="empty"
                  title="No demonstration orders match this filter"
                  description="Orders placed through simulated checkout appear here for status management."
                />
              ) : (
                <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  {orders.map((order) => {
                    const nextOptions = allowedTransitions[order.status] || [];
                    const selectedStatus = pendingStatusByOrder[order.id] ?? order.status;
                    const isTerminal = nextOptions.length === 0;
                    const isBusy = busyOrderId === order.id;

                    return (
                      <div key={order.id} className="space-y-4 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-1">
                            <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                              {order.orderNumber}{' '}
                              <span className="font-normal text-xs text-[var(--text-muted)]">
                                · {formatDate(order.createdAt)}
                              </span>
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {order.customer?.name || 'Member'} ({order.customer?.email || '—'}) ·{' '}
                              {order.paymentStatus}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                              {formatInrFromPaise(order.totalPaise)}
                            </span>

                            <div className="flex items-center gap-2">
                              <label htmlFor={`status-${order.id}`} className="sr-only">
                                Update status for {order.orderNumber}
                              </label>
                              <select
                                id={`status-${order.id}`}
                                disabled={isTerminal || isBusy}
                                value={selectedStatus}
                                onChange={(e) =>
                                  setPendingStatusByOrder((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                className="min-h-9 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-mono text-[var(--text-primary)] disabled:opacity-60"
                              >
                                <option value={order.status}>{order.status}</option>
                                {nextOptions.map((st) => (
                                  <option key={st} value={st}>
                                    → {st}
                                  </option>
                                ))}
                              </select>

                              {!isTerminal ? (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  disabled={isBusy || selectedStatus === order.status}
                                  onClick={() => handleUpdateOrderStatus(order)}
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  {isBusy ? 'Saving…' : 'Update'}
                                </Button>
                              ) : (
                                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                  Final
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-secondary)]">
                          {order.items.map((item) => (
                            <span
                              key={`${order.id}-${item.productId}-${item.titleSnapshot}`}
                              className="mr-4 inline-block font-mono"
                            >
                              {item.quantity}× {item.titleSnapshot} (
                              {formatInrFromPaise(item.pricePaiseSnapshot)})
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Container>
  );
}
