import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchHomeAnime } from '../api/anime.js';
import { getUserSafeErrorMessage } from '../api/client.js';
import { fetchProducts } from '../api/store.js';
import { AnimeShowcaseStage } from '../components/home/AnimeShowcaseStage.jsx';
import { BoutiqueShowcaseSection } from '../components/home/BoutiqueShowcaseSection.jsx';
import { CinematicHero } from '../components/home/CinematicHero.jsx';
import { GenreCollageSection } from '../components/home/GenreCollageSection.jsx';
import { GenreExplorerStrip } from '../components/home/GenreExplorerStrip.jsx';

export function HomePage() {
  const [showcase, setShowcase] = useState(null);
  const [animeLoading, setAnimeLoading] = useState(true);
  const [animeError, setAnimeError] = useState(null);

  const [storeProducts, setStoreProducts] = useState([]);
  const [storeTotalCount, setStoreTotalCount] = useState(0);
  const [storeLoading, setStoreLoading] = useState(true);
  const [storeError, setStoreError] = useState(null);

  const loadAnimeShowcase = useCallback((signal) => {
    setAnimeLoading(true);
    setAnimeError(null);

    fetchHomeAnime({ signal })
      .then((data) => {
        setShowcase(data);
        setAnimeLoading(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') {
          return;
        }
        setShowcase(null);
        setAnimeError(
          getUserSafeErrorMessage(
            err,
            'Live anime listings from AniList are temporarily unavailable.'
          )
        );
        setAnimeLoading(false);
      });
  }, []);

  const loadStoreShowcase = useCallback((signal) => {
    setStoreLoading(true);
    setStoreError(null);

    fetchProducts({ sort: 'featured', limit: 7 }, { signal })
      .then((data) => {
        setStoreProducts(Array.isArray(data?.items) ? data.items : []);
        setStoreTotalCount(data?.pagination?.totalItems ?? 0);
        setStoreLoading(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') {
          return;
        }
        setStoreError(
          getUserSafeErrorMessage(err, 'Unable to load demonstration merchandise right now.')
        );
        setStoreLoading(false);
      });
  }, []);

  useEffect(() => {
    const animeController = new AbortController();
    const storeController = new AbortController();
    let active = true;

    Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      loadAnimeShowcase(animeController.signal);
      loadStoreShowcase(storeController.signal);
    });

    return () => {
      active = false;
      animeController.abort();
      storeController.abort();
    };
  }, [loadAnimeShowcase, loadStoreShowcase]);

  const featuredList = useMemo(() => showcase?.featured || [], [showcase]);
  const airingList = useMemo(() => showcase?.airing || [], [showcase]);
  const popularList = useMemo(() => showcase?.popular || [], [showcase]);

  const genreCollagePool = useMemo(() => {
    const combined = [...featuredList, ...popularList, ...airingList];
    const seen = new Set();
    const unique = [];
    for (const item of combined) {
      if (item && item.posterUrl && !seen.has(item.id)) {
        seen.add(item.id);
        unique.push(item);
      }
    }
    return unique;
  }, [featuredList, popularList, airingList]);

  return (
    <div>
      {/* 1. Multi-Layer Cinematic Iconic Anime Universe Hero (100% external-API independent) */}
      <CinematicHero featuredAnime={featuredList} />

      {/* 2. Interactive Expanding 6-Panel Currently Airing Showcase */}
      <GenreCollageSection
        airingAnime={airingList}
        showcaseAnime={genreCollagePool}
        loading={animeLoading}
      />

      {/* 3. Kinetic Cinema Marquee + Drag-to-Explore Broadcast Reel & Most Popular Rankings */}
      <AnimeShowcaseStage
        airingList={airingList}
        popularList={popularList}
        loading={animeLoading}
        error={animeError}
        onRetry={() => loadAnimeShowcase()}
      />

      {/* 4. Compact Visual Genre Explorer */}
      <GenreExplorerStrip showcaseAnime={genreCollagePool} />

      {/* 5. Tokyo Collector Boutique Unveil + Asymmetric Live MongoDB Merchandise Gallery */}
      <BoutiqueShowcaseSection
        products={storeProducts}
        totalCount={storeTotalCount}
        loading={storeLoading}
        error={storeError}
        onRetry={() => loadStoreShowcase()}
      />
    </div>
  );
}
