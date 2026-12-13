import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { getUserSafeErrorMessage } from '../api/client.js';
import { placeSimulatedOrder } from '../api/orders.js';
import { ProductImage } from '../components/store/ProductImage.jsx';
import { Button, Container, SectionHeader, StatePanel } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatInrFromPaise } from '../utils/currency.js';

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ah_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `ah_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function formatOrderDate(iso) {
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

export function CheckoutPage() {
  const { user, isAuthenticated, authLoading } = useAuth();
  const { items, itemCount, totalPaise, cartLoading, cartError, refreshCart, setCartDirect } =
    useCart();

  const [fullName, setFullName] = useState('Aoi Takahashi (Demo)');
  const [addressLine, setAddressLine] = useState(
    '402 Atelier Gallery Lane, Indiranagar (Demo Address)'
  );
  const [city, setCity] = useState('Bengaluru');
  const [postalCode, setPostalCode] = useState('560038');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [wasReplay, setWasReplay] = useState(false);
  const [remainingCartCount, setRemainingCartCount] = useState(0);
  const submittingRef = useRef(false);

  // Tie idempotency key to the current checkout attempt's cart composition so retries/double-clicks
  // reuse the exact same key, while completing an order resets it so identical repeat orders succeed.
  const cartFingerprint = useMemo(
    () =>
      [...items]
        .sort((a, b) => a.productId.localeCompare(b.productId))
        .map((entry) => `${entry.productId}:${entry.quantity}`)
        .join('|'),
    [items]
  );
  const idempotencyRef = useRef({ fingerprint: '', key: createIdempotencyKey() });

  const resolveIdempotencyKey = () => {
    if (idempotencyRef.current.fingerprint !== cartFingerprint) {
      idempotencyRef.current = {
        fingerprint: cartFingerprint,
        key: createIdempotencyKey(),
      };
    }
    return idempotencyRef.current.key;
  };

  const handlePlaceOrder = async (event) => {
    event.preventDefault();
    if (submittingRef.current || submitting || items.length === 0) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});

    try {
      const idempotencyKey = resolveIdempotencyKey();
      const expectedItems = items.map((entry) => ({
        productId: entry.productId,
        quantity: entry.quantity,
      }));

      const result = await placeSimulatedOrder({
        idempotencyKey,
        expectedItems,
        deliveryDetails: {
          fullName: fullName.trim(),
          addressLine: addressLine.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
        },
      });

      const nextCart = result.cart || {
        items: [],
        itemCount: 0,
        totalPaise: 0,
        adjusted: false,
      };

      setConfirmedOrder(result.order);
      setWasReplay(Boolean(result.idempotentReplay));
      setRemainingCartCount(nextCart.itemCount || 0);
      setCartDirect(nextCart);
      // Generate a fresh key for any future separate purchase attempt (including identical items)
      idempotencyRef.current = { fingerprint: '', key: createIdempotencyKey() };
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        getUserSafeErrorMessage(
          err,
          'Unable to complete simulated checkout right now. Your cart has been preserved.'
        )
      );
      if (err?.details?.fields) {
        setFieldErrors(err.details.fields);
      }
      // Refresh cart silently if cart composition or stock changed on the server
      if (
        err?.code === 'CART_CHANGED' ||
        err?.code === 'INSUFFICIENT_STOCK' ||
        err?.code === 'PRODUCT_UNAVAILABLE'
      ) {
        refreshCart().catch(() => {});
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto max-w-3xl space-y-8">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10 space-y-6">
            <div className="flex items-start gap-4">
              <CheckCircle2
                className="mt-0.5 h-6 w-6 shrink-0 text-[var(--accent)]"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  Demonstration Order Confirmed · No Real Payment Processed
                </p>
                <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  Order {confirmedOrder.orderNumber}
                </h1>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Your simulated demonstration order has been persisted to MongoDB Atlas with
                  immutable item snapshots.
                  {wasReplay ? ' (Duplicate submission safely returned your existing order.)' : ''}
                  {remainingCartCount > 0
                    ? ` ${remainingCartCount} other item${remainingCartCount === 1 ? '' : 's'} added separately remain in your shopping cart.`
                    : ''}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-px border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-4">
              <div className="bg-[var(--bg-canvas)] px-4 py-3.5">
                <dt className="font-mono text-[11px] text-[var(--text-muted)]">Order Reference</dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {confirmedOrder.orderNumber}
                </dd>
              </div>
              <div className="bg-[var(--bg-canvas)] px-4 py-3.5">
                <dt className="font-mono text-[11px] text-[var(--text-muted)]">Order Status</dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {confirmedOrder.status}
                </dd>
              </div>
              <div className="bg-[var(--bg-canvas)] px-4 py-3.5">
                <dt className="font-mono text-[11px] text-[var(--text-muted)]">Payment</dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {confirmedOrder.paymentStatus}
                </dd>
              </div>
              <div className="bg-[var(--bg-canvas)] px-4 py-3.5">
                <dt className="font-mono text-[11px] text-[var(--text-muted)]">Total (INR)</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatInrFromPaise(confirmedOrder.totalPaise)}
                </dd>
              </div>
            </dl>

            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-6">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-mono">Purchased Items</span>
                <span className="font-mono">{formatOrderDate(confirmedOrder.createdAt)}</span>
              </div>

              <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)]">
                {confirmedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.titleSnapshot}`}
                    className="flex items-center justify-between gap-4 bg-[var(--bg-canvas)] px-4 py-3.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {item.titleSnapshot}
                      </p>
                      <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                        Qty {item.quantity} × {formatInrFromPaise(item.pricePaiseSnapshot)}
                      </p>
                    </div>
                    <p className="font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                      {formatInrFromPaise(item.lineTotalPaise)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-5 text-xs text-[var(--text-secondary)]">
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                Demonstration Delivery Details
              </p>
              <p className="mt-1">
                {confirmedOrder.deliveryDetails.fullName} ·{' '}
                {confirmedOrder.deliveryDetails.addressLine}, {confirmedOrder.deliveryDetails.city}{' '}
                {confirmedOrder.deliveryDetails.postalCode}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/orders"
                className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
              >
                View Order History
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/store"
                className="inline-flex min-h-11 items-center border border-[var(--border-strong)] px-6 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                Continue Browsing Store
              </Link>
            </div>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-12 sm:py-16">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to shopping cart
        </Link>
        <p className="font-mono text-xs text-[var(--text-muted)]">
          Simulated Demo Checkout · No Real Charges
        </p>
      </div>

      <SectionHeader
        eyebrow="Demonstration Checkout · INR"
        title="Confirm Simulated Order"
        description="Review your demonstration cart, confirm fictional delivery details, and place a persistent MongoDB order with server-calculated INR totals."
      />

      <div className="mt-10">
        {authLoading || cartLoading ? (
          <div className="grid gap-8 lg:grid-cols-12 animate-pulse" aria-label="Loading checkout">
            <div className="h-80 border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-7" />
            <div className="h-80 border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-5" />
          </div>
        ) : !isAuthenticated ? (
          <StatePanel
            variant="empty"
            title="Sign in to complete simulated checkout"
            description="Authentication is required before placing a demonstration order. Any items in your guest cart will merge automatically when you sign in."
            action={
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/login"
                  state={{ from: '/checkout' }}
                  className="inline-flex min-h-11 items-center bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  state={{ from: '/checkout' }}
                  className="inline-flex min-h-11 items-center border border-[var(--border-strong)] px-5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  Create account
                </Link>
              </div>
            }
          />
        ) : cartError ? (
          <StatePanel
            variant="error"
            title="Unable to load your cart for checkout"
            description={cartError}
            action={
              <Button variant="secondary" onClick={() => refreshCart()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            }
          />
        ) : items.length === 0 ? (
          <StatePanel
            variant="empty"
            title="Your cart is empty"
            description="Add at least one demonstration item from the storefront before checking out."
            action={
              <Link
                to="/store"
                className="inline-flex min-h-10 items-center gap-2 bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Browse Storefront
              </Link>
            }
          />
        ) : (
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <form
              onSubmit={handlePlaceOrder}
              noValidate
              className="space-y-8 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:col-span-7"
            >
              <div className="space-y-2 border-b border-[var(--border-hairline)] pb-5">
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  Step 01 · Fictional Demonstration Delivery Details
                </p>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Demonstration Recipient Information
                </h2>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Prefilled with fictional studio values for portfolio testing. Please do not enter
                  real personal home addresses. Signed in as{' '}
                  <span className="font-medium text-[var(--text-primary)]">{user?.email}</span>.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="checkout-full-name"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Recipient Name (Demo)
                  </label>
                  <input
                    id="checkout-full-name"
                    type="text"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={submitting}
                    className="w-full min-h-11 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)]"
                  />
                  {fieldErrors.fullName ? (
                    <p className="text-xs text-[var(--danger)]">{fieldErrors.fullName}</p>
                  ) : null}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Street Address (Demo)
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    maxLength={200}
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    disabled={submitting}
                    className="w-full min-h-11 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)]"
                  />
                  {fieldErrors.addressLine ? (
                    <p className="text-xs text-[var(--danger)]">{fieldErrors.addressLine}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="checkout-city"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    City (Demo)
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    maxLength={80}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    disabled={submitting}
                    className="w-full min-h-11 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)]"
                  />
                  {fieldErrors.city ? (
                    <p className="text-xs text-[var(--danger)]">{fieldErrors.city}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="checkout-postal"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Postal Code (Demo)
                  </label>
                  <input
                    id="checkout-postal"
                    type="text"
                    required
                    maxLength={20}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    disabled={submitting}
                    className="w-full min-h-11 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-mono text-[var(--text-primary)] focus:border-[var(--accent)]"
                  />
                  {fieldErrors.postalCode ? (
                    <p className="text-xs text-[var(--danger)]">{fieldErrors.postalCode}</p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-6">
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  Step 02 · Simulated Payment Confirmation
                </p>
                <div className="flex items-start gap-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                  <ShieldCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Simulated Demo Payment
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      This portfolio storefront never collects card numbers, UPI IDs, banking
                      credentials, or real payments. Submitting creates a persistent MongoDB
                      demonstration order and atomically updates catalog stock.
                    </p>
                  </div>
                </div>
              </div>

              {submitError ? (
                <div
                  role="alert"
                  className="border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3.5 text-xs leading-relaxed text-[var(--danger)] space-y-2"
                >
                  <p>{submitError}</p>
                  <Link
                    to="/cart"
                    className="inline-block font-semibold underline underline-offset-4"
                  >
                    Review cart quantities
                  </Link>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-6">
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Idempotent submission · Server INR verification
                </span>

                <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto min-h-12">
                  {submitting
                    ? 'Placing Simulated Order…'
                    : `Place Simulated Order (${formatInrFromPaise(totalPaise)})`}
                </Button>
              </div>
            </form>

            <aside className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-6 lg:col-span-5">
              <div>
                <p className="font-mono text-xs text-[var(--text-muted)]">Order Summary</p>
                <h2 className="mt-1 font-display text-lg font-semibold text-[var(--text-primary)]">
                  {itemCount} {itemCount === 1 ? 'Item' : 'Items'} in Bag
                </h2>
              </div>

              <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                {items.map((item) => (
                  <div key={item.productId} className="flex items-center gap-4 py-4">
                    <div className="w-20 shrink-0 border border-[var(--border-hairline)]">
                      <ProductImage
                        src={item.imageUrl}
                        slug={item.slug}
                        alt={item.title}
                        title={item.title}
                        aspectClass="aspect-[4/3]"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                        Qty {item.quantity} × {formatInrFromPaise(item.pricePaise)}
                      </p>
                    </div>
                    <p className="font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                      {formatInrFromPaise(item.lineTotalPaise)}
                    </p>
                  </div>
                ))}
              </div>

              <dl className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--text-secondary)]">Merchandise Subtotal</dt>
                  <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                    {formatInrFromPaise(totalPaise)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--text-secondary)]">Demonstration Delivery</dt>
                  <dd className="font-mono text-xs text-[var(--text-muted)]">Included (Demo)</dd>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-base font-semibold">
                  <dt className="text-[var(--text-primary)]">Authoritative Total</dt>
                  <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                    {formatInrFromPaise(totalPaise)}
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        )}
      </div>
    </Container>
  );
}
