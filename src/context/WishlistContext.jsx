import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { lookupProductsByIds } from '../api/store.js';
import {
  addWishlistItem,
  fetchWishlist,
  mergeGuestWishlist,
  moveWishlistItemToCart,
  removeWishlistItem,
} from '../api/wishlist.js';
import { useAuth } from './AuthContext.jsx';
import { useCart } from './CartContext.jsx';

const GUEST_WISHLIST_KEY = 'animehub-guest-wishlist';
const MAX_GUEST_WISHLIST_ITEMS = 50;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

const EMPTY_WISHLIST = {
  items: [],
  productIds: [],
};

const WishlistContext = createContext(null);

function readGuestWishlistIds() {
  try {
    const raw = window.localStorage.getItem(GUEST_WISHLIST_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const unique = [];
    const seen = new Set();
    for (const entry of parsed) {
      if (typeof entry !== 'string') {
        continue;
      }
      const id = entry.trim();
      if (!OBJECT_ID_PATTERN.test(id) || seen.has(id)) {
        continue;
      }
      seen.add(id);
      unique.push(id);
      if (unique.length >= MAX_GUEST_WISHLIST_ITEMS) {
        break;
      }
    }
    return unique;
  } catch {
    return [];
  }
}

function writeGuestWishlistIds(ids) {
  try {
    if (!ids || ids.length === 0) {
      window.localStorage.removeItem(GUEST_WISHLIST_KEY);
    } else {
      window.localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(ids));
    }
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

async function hydrateGuestWishlistFromServer(ids, { signal } = {}) {
  if (!ids.length) {
    return { wishlist: EMPTY_WISHLIST, normalizedIds: [] };
  }

  const { items: products } = await lookupProductsByIds(ids, { signal });
  const productMap = new Map(products.map((product) => [product.id, product]));

  const normalizedIds = [];
  const hydratedItems = [];

  for (const id of ids) {
    const product = productMap.get(id);
    if (!product) {
      continue;
    }
    normalizedIds.push(product.id);
    hydratedItems.push({
      id: product.id,
      title: product.title,
      slug: product.slug,
      category: product.category,
      animeSeries: product.animeSeries,
      pricePaise: product.pricePaise,
      stock: product.stock,
      imageUrl: product.imageUrl,
    });
  }

  return {
    wishlist: {
      items: hydratedItems,
      productIds: normalizedIds,
    },
    normalizedIds,
  };
}

export function WishlistProvider({ children }) {
  const { isAuthenticated, authLoading, user } = useAuth();
  const { addItem: addCartItem, setCartDirect } = useCart();

  const [wishlist, setWishlist] = useState(EMPTY_WISHLIST);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [wishlistError, setWishlistError] = useState(null);

  const mergingRef = useRef(false);
  const wishlistRef = useRef(EMPTY_WISHLIST);
  const prevUserIdRef = useRef(null);

  const commitWishlist = useCallback((nextWishlist) => {
    wishlistRef.current = nextWishlist;
    setWishlist(nextWishlist);
  }, []);

  const loadWishlist = useCallback(
    async ({ signal } = {}) => {
      if (authLoading) {
        return;
      }

      setWishlistLoading(true);
      setWishlistError(null);

      try {
        if (isAuthenticated) {
          const guestIds = readGuestWishlistIds();
          if (guestIds.length > 0 && !mergingRef.current) {
            mergingRef.current = true;
            try {
              const merged = await mergeGuestWishlist(guestIds);
              // Clear guest wishlist ONLY after confirmed server merge success
              writeGuestWishlistIds([]);
              commitWishlist(merged);
              return;
            } catch (mergeError) {
              if (mergeError?.name === 'AbortError') {
                return;
              }
              // Preserve guest wishlist in localStorage if merge fails; still attempt to load server wishlist
              setWishlistError(
                mergeError?.message ||
                  'Could not merge saved guest wishlist items yet. Your local items were preserved.'
              );
              try {
                const serverFallback = await fetchWishlist({ signal });
                commitWishlist(serverFallback);
              } catch {
                // Keep existing state
              }
              return;
            } finally {
              mergingRef.current = false;
            }
          }

          const data = await fetchWishlist({ signal });
          commitWishlist(data);
        } else {
          const guestIds = readGuestWishlistIds();
          if (guestIds.length === 0) {
            commitWishlist(EMPTY_WISHLIST);
          } else {
            const { wishlist: hydrated, normalizedIds } = await hydrateGuestWishlistFromServer(
              guestIds,
              { signal }
            );
            if (normalizedIds.length !== guestIds.length) {
              writeGuestWishlistIds(normalizedIds);
            }
            commitWishlist(hydrated);
          }
        }
      } catch (err) {
        if (err?.name === 'AbortError') {
          return;
        }
        setWishlistError(err?.message || 'Unable to load wishlist.');
      } finally {
        setWishlistLoading(false);
      }
    },
    [authLoading, isAuthenticated, commitWishlist]
  );

  // Immediately clear in-memory wishlist on account switch or sign-out to prevent cross-account leakage
  useEffect(() => {
    if (authLoading) {
      return undefined;
    }

    let active = true;
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      const currentUserId = user?.id || null;
      if (prevUserIdRef.current !== currentUserId) {
        prevUserIdRef.current = currentUserId;
        commitWishlist(EMPTY_WISHLIST);
      }
      loadWishlist({ signal: controller.signal });
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [authLoading, isAuthenticated, user?.id, loadWishlist, commitWishlist]);

  const productIdSet = useMemo(() => new Set(wishlist.productIds), [wishlist.productIds]);

  const isWishlisted = useCallback(
    (productId) => productIdSet.has(productId),
    [productIdSet]
  );

  const toggleWishlist = useCallback(
    async (productId) => {
      if (typeof productId !== 'string' || !OBJECT_ID_PATTERN.test(productId)) {
        throw new Error('Invalid product selected.');
      }

      setWishlistError(null);
      const snapshot = wishlistRef.current;
      const alreadySaved = snapshot.productIds.includes(productId);

      // Optimistic state update for snappy heart feedback (rolled back cleanly on failure)
      const optimistic = alreadySaved
        ? {
            productIds: snapshot.productIds.filter((id) => id !== productId),
            items: snapshot.items.filter((item) => item.id !== productId),
          }
        : {
            productIds: [...snapshot.productIds, productId],
            items: snapshot.items,
          };
      commitWishlist(optimistic);

      if (isAuthenticated) {
        try {
          const next = alreadySaved
            ? await removeWishlistItem(productId)
            : await addWishlistItem(productId);
          commitWishlist(next);
          return { requiresAuth: false, saved: !alreadySaved, guest: false };
        } catch (err) {
          commitWishlist(snapshot);
          throw err;
        }
      }

      // Guest local wishlist with live MongoDB hydration
      try {
        const currentIds = readGuestWishlistIds();
        const nextIds = alreadySaved
          ? currentIds.filter((id) => id !== productId)
          : currentIds.includes(productId)
            ? currentIds
            : [...currentIds, productId].slice(0, MAX_GUEST_WISHLIST_ITEMS);

        if (!alreadySaved) {
          const { wishlist: hydrated, normalizedIds } = await hydrateGuestWishlistFromServer(
            nextIds
          );
          if (!normalizedIds.includes(productId)) {
            commitWishlist(snapshot);
            throw new Error('This merchandise item is currently unavailable.');
          }
          writeGuestWishlistIds(normalizedIds);
          commitWishlist(hydrated);
          return { requiresAuth: false, saved: true, guest: true };
        }

        writeGuestWishlistIds(nextIds);
        if (nextIds.length === 0) {
          commitWishlist(EMPTY_WISHLIST);
        } else {
          const { wishlist: hydrated, normalizedIds } = await hydrateGuestWishlistFromServer(
            nextIds
          );
          writeGuestWishlistIds(normalizedIds);
          commitWishlist(hydrated);
        }
        return { requiresAuth: false, saved: false, guest: true };
      } catch (err) {
        commitWishlist(snapshot);
        throw err;
      }
    },
    [isAuthenticated, commitWishlist]
  );

  const removeItem = useCallback(
    async (productId) => {
      setWishlistError(null);
      const snapshot = wishlistRef.current;
      const optimistic = {
        productIds: snapshot.productIds.filter((id) => id !== productId),
        items: snapshot.items.filter((item) => item.id !== productId),
      };
      commitWishlist(optimistic);

      if (isAuthenticated) {
        try {
          const next = await removeWishlistItem(productId);
          commitWishlist(next);
          return next;
        } catch (err) {
          commitWishlist(snapshot);
          throw err;
        }
      }

      try {
        const nextIds = readGuestWishlistIds().filter((id) => id !== productId);
        writeGuestWishlistIds(nextIds);
        if (nextIds.length === 0) {
          commitWishlist(EMPTY_WISHLIST);
          return EMPTY_WISHLIST;
        }
        const { wishlist: hydrated, normalizedIds } = await hydrateGuestWishlistFromServer(nextIds);
        writeGuestWishlistIds(normalizedIds);
        commitWishlist(hydrated);
        return hydrated;
      } catch (err) {
        commitWishlist(snapshot);
        throw err;
      }
    },
    [isAuthenticated, commitWishlist]
  );

  const moveToCart = useCallback(
    async (productId) => {
      setWishlistError(null);

      if (isAuthenticated) {
        const result = await moveWishlistItemToCart(productId);
        commitWishlist(result.wishlist);
        if (result.cart) {
          setCartDirect(result.cart);
        }
        return result;
      }

      // Guest flow: validate stock via CartContext.addItem first, remove from guest wishlist only if confirmed
      const updatedCart = await addCartItem(productId, 1);
      const nextIds = readGuestWishlistIds().filter((id) => id !== productId);
      writeGuestWishlistIds(nextIds);
      const { wishlist: hydrated, normalizedIds } =
        nextIds.length > 0
          ? await hydrateGuestWishlistFromServer(nextIds)
          : { wishlist: EMPTY_WISHLIST, normalizedIds: [] };
      writeGuestWishlistIds(normalizedIds);
      commitWishlist(hydrated);
      return { wishlist: hydrated, cart: updatedCart };
    },
    [isAuthenticated, commitWishlist, setCartDirect, addCartItem]
  );

  const value = useMemo(
    () => ({
      items: wishlist.items,
      productIds: wishlist.productIds,
      wishlistCount: wishlist.productIds.length,
      wishlistLoading,
      wishlistError,
      isGuestWishlist: !isAuthenticated,
      isWishlisted,
      toggleWishlist,
      removeItem,
      moveToCart,
      refreshWishlist: loadWishlist,
    }),
    [
      wishlist,
      wishlistLoading,
      wishlistError,
      isAuthenticated,
      isWishlisted,
      toggleWishlist,
      removeItem,
      moveToCart,
      loadWishlist,
    ]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider.');
  }
  return ctx;
}
