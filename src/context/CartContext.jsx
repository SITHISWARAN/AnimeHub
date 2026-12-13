import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  addCartItem,
  fetchCart,
  mergeGuestCart,
  removeCartItem,
  updateCartItem,
} from '../api/cart.js';
import { lookupProductsByIds } from '../api/store.js';
import { useAuth } from './AuthContext.jsx';

const GUEST_CART_KEY = 'animehub-guest-cart';
const MAX_ITEM_QUANTITY = 20;

const EMPTY_CART = {
  items: [],
  itemCount: 0,
  totalPaise: 0,
  adjusted: false,
};

const CartContext = createContext(null);

function readGuestCartEntries() {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.productId === 'string' &&
          /^[a-f\d]{24}$/i.test(item.productId) &&
          Number.isInteger(item.quantity) &&
          item.quantity >= 1 &&
          item.quantity <= MAX_ITEM_QUANTITY
      )
      .slice(0, 25);
  } catch {
    return [];
  }
}

function writeGuestCartEntries(entries) {
  try {
    if (!entries || entries.length === 0) {
      window.localStorage.removeItem(GUEST_CART_KEY);
    } else {
      window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
    }
  } catch {
    // Ignore storage quota or private mode failures
  }
}

async function hydrateGuestCartFromServer(entries, { signal } = {}) {
  if (!entries.length) {
    return { cart: EMPTY_CART, normalizedEntries: [] };
  }

  const productIds = entries.map((entry) => entry.productId);
  const { items: products } = await lookupProductsByIds(productIds, { signal });
  const productMap = new Map(products.map((product) => [product.id, product]));

  const normalizedEntries = [];
  const hydratedItems = [];
  let itemCount = 0;
  let totalPaise = 0;
  let adjusted = false;

  for (const entry of entries) {
    const product = productMap.get(entry.productId);
    if (!product || product.stock <= 0) {
      adjusted = true;
      continue;
    }

    const clampedQty = Math.min(entry.quantity, product.stock, MAX_ITEM_QUANTITY);
    if (clampedQty <= 0) {
      adjusted = true;
      continue;
    }

    if (clampedQty !== entry.quantity) {
      adjusted = true;
    }

    normalizedEntries.push({ productId: product.id, quantity: clampedQty });

    const lineTotalPaise = product.pricePaise * clampedQty;
    itemCount += clampedQty;
    totalPaise += lineTotalPaise;

    hydratedItems.push({
      productId: product.id,
      title: product.title,
      slug: product.slug,
      category: product.category,
      animeSeries: product.animeSeries,
      imageUrl: product.imageUrl,
      pricePaise: product.pricePaise,
      stock: product.stock,
      quantity: clampedQty,
      lineTotalPaise,
    });
  }

  return {
    cart: {
      items: hydratedItems,
      itemCount,
      totalPaise,
      adjusted,
    },
    normalizedEntries,
  };
}

export function CartProvider({ children }) {
  const { isAuthenticated, authLoading, user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState(null);
  const mergingRef = useRef(false);
  const prevUserIdRef = useRef(null);

  const loadCart = useCallback(
    async ({ signal } = {}) => {
      if (authLoading) {
        return;
      }

      setCartLoading(true);
      setCartError(null);

      try {
        if (isAuthenticated) {
          const guestEntries = readGuestCartEntries();
          if (guestEntries.length > 0 && !mergingRef.current) {
            mergingRef.current = true;
            try {
              const merged = await mergeGuestCart(guestEntries);
              // Clear guest cart strictly after confirmed server merge
              writeGuestCartEntries([]);
              setCart(merged);
              return;
            } catch (mergeErr) {
              // Preserve guest cart entries if merge fails so user data is never lost
              setCartError(mergeErr?.message || 'Unable to sync guest cart right now.');
            } finally {
              mergingRef.current = false;
            }
          }

          const serverCart = await fetchCart({ signal });
          setCart(serverCart);
        } else {
          const guestEntries = readGuestCartEntries();
          if (guestEntries.length === 0) {
            setCart(EMPTY_CART);
          } else {
            const { cart: hydrated, normalizedEntries } = await hydrateGuestCartFromServer(
              guestEntries,
              { signal }
            );
            if (hydrated.adjusted) {
              writeGuestCartEntries(normalizedEntries);
            }
            setCart(hydrated);
          }
        }
      } catch (err) {
        if (err?.name === 'AbortError') {
          return;
        }
        setCartError(err?.message || 'Unable to load shopping cart.');
      } finally {
        setCartLoading(false);
      }
    },
    [authLoading, isAuthenticated]
  );

  useEffect(() => {
    if (authLoading) {
      return undefined;
    }

    const currentUserId = isAuthenticated ? user?.id || null : null;
    let active = true;
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      if (prevUserIdRef.current !== currentUserId) {
        prevUserIdRef.current = currentUserId;
        setCart(EMPTY_CART);
      }
      loadCart({ signal: controller.signal });
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [authLoading, isAuthenticated, user?.id, loadCart]);

  const addItem = useCallback(
    async (productId, quantity = 1) => {
      setCartError(null);

      if (isAuthenticated) {
        const updated = await addCartItem(productId, quantity);
        setCart(updated);
        return updated;
      }

      const entries = readGuestCartEntries();
      const existing = entries.find((entry) => entry.productId === productId);
      const { items: products } = await lookupProductsByIds([productId]);
      const product = products[0];

      if (!product) {
        throw new Error('Merchandise item was not found.');
      }
      if (product.stock <= 0) {
        throw new Error('This item is currently out of stock.');
      }

      const maxAllowed = Math.min(product.stock, MAX_ITEM_QUANTITY);
      const desiredQty = (existing ? existing.quantity : 0) + quantity;
      if (desiredQty > maxAllowed) {
        throw new Error(
          `Only ${maxAllowed} unit${maxAllowed === 1 ? '' : 's'} can be held in your cart right now.`
        );
      }

      const nextEntries = existing
        ? entries.map((entry) =>
            entry.productId === productId ? { ...entry, quantity: desiredQty } : entry
          )
        : [...entries, { productId, quantity: desiredQty }];

      writeGuestCartEntries(nextEntries);
      const { cart: hydrated, normalizedEntries } = await hydrateGuestCartFromServer(nextEntries);
      writeGuestCartEntries(normalizedEntries);
      setCart(hydrated);
      return hydrated;
    },
    [isAuthenticated]
  );

  const updateQuantity = useCallback(
    async (productId, quantity) => {
      setCartError(null);

      if (isAuthenticated) {
        const updated = await updateCartItem(productId, quantity);
        setCart(updated);
        return updated;
      }

      const entries = readGuestCartEntries();
      let nextEntries;

      if (quantity <= 0) {
        nextEntries = entries.filter((entry) => entry.productId !== productId);
      } else {
        const { items: products } = await lookupProductsByIds([productId]);
        const product = products[0];
        if (!product || product.stock <= 0) {
          nextEntries = entries.filter((entry) => entry.productId !== productId);
          writeGuestCartEntries(nextEntries);
          const { cart: hydrated } = await hydrateGuestCartFromServer(nextEntries);
          setCart(hydrated);
          throw new Error('This item is no longer in stock.');
        }

        const maxAllowed = Math.min(product.stock, MAX_ITEM_QUANTITY);
        if (quantity > maxAllowed) {
          throw new Error(`Only ${maxAllowed} unit${maxAllowed === 1 ? '' : 's'} available.`);
        }

        nextEntries = entries.map((entry) =>
          entry.productId === productId ? { ...entry, quantity } : entry
        );
      }

      writeGuestCartEntries(nextEntries);
      const { cart: hydrated, normalizedEntries } = await hydrateGuestCartFromServer(nextEntries);
      writeGuestCartEntries(normalizedEntries);
      setCart(hydrated);
      return hydrated;
    },
    [isAuthenticated]
  );

  const removeItem = useCallback(
    async (productId) => {
      setCartError(null);

      if (isAuthenticated) {
        const updated = await removeCartItem(productId);
        setCart(updated);
        return updated;
      }

      const nextEntries = readGuestCartEntries().filter((entry) => entry.productId !== productId);
      writeGuestCartEntries(nextEntries);
      const { cart: hydrated } = await hydrateGuestCartFromServer(nextEntries);
      setCart(hydrated);
      return hydrated;
    },
    [isAuthenticated]
  );

  const setCartDirect = useCallback((nextCart) => {
    if (nextCart) {
      setCart(nextCart);
    }
  }, []);

  const value = useMemo(
    () => ({
      cart,
      items: cart.items,
      itemCount: cart.itemCount,
      totalPaise: cart.totalPaise,
      cartLoading,
      cartError,
      addItem,
      updateQuantity,
      removeItem,
      refreshCart: loadCart,
      setCartDirect,
    }),
    [cart, cartLoading, cartError, addItem, updateQuantity, removeItem, loadCart, setCartDirect]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider.');
  }
  return ctx;
}
