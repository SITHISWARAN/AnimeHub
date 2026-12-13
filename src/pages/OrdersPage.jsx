import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, RefreshCw, ShoppingBag } from 'lucide-react';
import { getUserSafeErrorMessage } from '../api/client.js';
import { fetchMyOrders } from '../api/orders.js';
import { ProductImage } from '../components/store/ProductImage.jsx';
import { Button, Container, SectionHeader, StatePanel } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatInrFromPaise } from '../utils/currency.js';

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

export function OrdersPage() {
  const { isAuthenticated, authLoading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOrders = useCallback(
    async ({ signal } = {}) => {
      if (authLoading) {
        return;
      }
      if (!isAuthenticated) {
        setOrders([]);
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const list = await fetchMyOrders({ signal });
        setOrders(list);
      } catch (err) {
        if (err?.name === 'AbortError') {
          return;
        }
        setError(getUserSafeErrorMessage(err, 'Unable to load your order history right now.'));
      } finally {
        setLoading(false);
      }
    },
    [authLoading, isAuthenticated]
  );

  useEffect(() => {
    if (authLoading) {
      return undefined;
    }
    const controller = new AbortController();
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        loadOrders({ signal: controller.signal });
      }
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [authLoading, isAuthenticated, loadOrders]);

  return (
    <Container className="py-12 sm:py-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          eyebrow="Order Archive · Demonstration Records"
          title="Order History"
          description="Persistent MongoDB demonstration orders linked exclusively to your AnimeHub account, showing immutable item snapshots and INR totals."
        />

        {isAuthenticated && orders.length > 0 ? (
          <Link
            to="/store"
            className="text-xs font-medium text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap"
          >
            Continue browsing store
          </Link>
        ) : null}
      </div>

      <div className="mt-10">
        {authLoading || loading ? (
          <div className="space-y-6 animate-pulse" aria-label="Loading order history">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-52 border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        ) : !isAuthenticated ? (
          <StatePanel
            variant="empty"
            title="Sign in to view your demonstration orders"
            description="Order history is private to each AnimeHub member account and persisted in MongoDB Atlas across sessions."
            action={
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/login"
                  state={{ from: '/orders' }}
                  className="inline-flex min-h-11 items-center bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  state={{ from: '/orders' }}
                  className="inline-flex min-h-11 items-center border border-[var(--border-strong)] px-5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  Create account
                </Link>
              </div>
            }
          />
        ) : error ? (
          <StatePanel
            variant="error"
            title="Unable to load order history"
            description={error}
            action={
              <Button variant="secondary" onClick={() => loadOrders()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            }
          />
        ) : orders.length === 0 ? (
          <StatePanel
            variant="empty"
            title="No demonstration orders yet"
            description="Items purchased through simulated checkout will appear here with permanent INR price snapshots and status updates."
            action={
              <Link
                to="/store"
                className="inline-flex min-h-10 items-center gap-2 bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Explore Storefront
              </Link>
            }
          />
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
              return (
                <article
                  key={order.id}
                  className="border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  <div className="grid gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-5 py-4 sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        Order Reference
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                        {order.orderNumber}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">Order Date</p>
                      <p className="mt-0.5 text-xs text-[var(--text-primary)]">
                        {formatOrderDate(order.createdAt)}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        Simulated Payment
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-[var(--text-primary)]">
                        {order.paymentStatus}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        Order Status
                      </p>
                      <p
                        className={`mt-0.5 font-mono text-xs font-semibold ${
                          order.status === 'Cancelled'
                            ? 'text-[var(--danger)]'
                            : 'text-[var(--accent)]'
                        }`}
                      >
                        {order.status}
                      </p>
                    </div>
                    <div className="lg:text-right">
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        Total ({totalUnits} {totalUnits === 1 ? 'unit' : 'units'})
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatInrFromPaise(order.totalPaise)}
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-[var(--border-hairline)] px-5">
                    {order.items.map((item) => (
                      <div
                        key={`${order.id}-${item.productId}-${item.titleSnapshot}`}
                        className="flex flex-wrap items-center gap-4 py-4"
                      >
                        <div className="w-20 shrink-0 border border-[var(--border-hairline)]">
                          <ProductImage
                            src={item.imageUrlSnapshot}
                            slug={item.slugSnapshot}
                            alt={item.titleSnapshot}
                            title={item.titleSnapshot}
                            aspectClass="aspect-[4/3]"
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          {item.slugSnapshot ? (
                            <Link
                              to={`/store/${item.slugSnapshot}`}
                              className="font-display text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                            >
                              {item.titleSnapshot}
                            </Link>
                          ) : (
                            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                              {item.titleSnapshot}
                            </p>
                          )}
                          <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                            Qty {item.quantity} × {formatInrFromPaise(item.pricePaiseSnapshot)}
                          </p>
                        </div>

                        <p className="font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums">
                          {formatInrFromPaise(item.lineTotalPaise)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-5 py-3 text-xs text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5" aria-hidden="true" />
                      Demonstration order · {order.deliveryDetails.fullName},{' '}
                      {order.deliveryDetails.city} {order.deliveryDetails.postalCode}
                    </span>
                    <span className="font-mono text-[11px]">{order.paymentMethod}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </Container>
  );
}
