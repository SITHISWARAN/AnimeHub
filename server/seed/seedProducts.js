import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectToDatabase } from '../config/db.js';
import { Product } from '../models/Product.js';

export const SEED_PRODUCTS = [
  {
    title: 'Kurogane Ronin 1/7 Scale Collector Figure',
    slug: 'kurogane-ronin-scale-figure',
    description:
      'Hand-finished 1/7 scale PVC collector sculpture mounted on a weighted matte obsidian plinth. Crafted with layered indigo armor detailing and gallery-grade presentation.',
    category: 'Figures',
    animeSeries: 'Samurai Champloo',
    malId: 205,
    pricePaise: 499900,
    stock: 12,
    imageUrl: '/images/merch/kurogane-ronin-scale-figure.jpg',
    featured: true,
    isActive: true,
  },
  {
    title: 'Aegis Unit-04 Architectural Mecha Bust',
    slug: 'aegis-unit-04-mecha-bust',
    description:
      'Precision-molded matte charcoal and brushed titanium alloy mecha display bust set on a solid dark steel pedestal with a recessed vermilion optical visor accent.',
    category: 'Figures',
    animeSeries: 'Neon Genesis Evangelion',
    malId: 30,
    pricePaise: 549900,
    stock: 8,
    imageUrl: '/images/merch/aegis-unit-04-mecha-bust.jpg',
    featured: true,
    isActive: true,
  },
  {
    title: 'Northern Mage Matte Porcelain Desk Figure',
    slug: 'northern-mage-porcelain-figure',
    description:
      'Quietly proportioned 1/9 scale traveler mage collector sculpture finished in unglazed bisque-style matte tones on a turned solid oak circular base.',
    category: 'Figures',
    animeSeries: "Frieren: Beyond Journey's End",
    malId: 52991,
    pricePaise: 219900,
    stock: 15,
    imageUrl: '/images/merch/northern-mage-porcelain-figure.jpg',
    featured: false,
    isActive: true,
  },
  {
    title: 'Keyframes & Layouts: Hardcover Concept Artbook',
    slug: 'keyframes-layouts-concept-artbook',
    description:
      'Clothbound 240-page archival hardcover monograph collecting background paintings, architectural studies, and character layout sheets printed on heavyweight uncoated stock.',
    category: 'Artbooks',
    animeSeries: "Frieren: Beyond Journey's End",
    malId: 52991,
    pricePaise: 249900,
    stock: 18,
    imageUrl: '/images/merch/keyframes-layouts-concept-artbook.jpg',
    featured: true,
    isActive: true,
  },
  {
    title: 'Directing Motion: Storyboard Archive Vol. II',
    slug: 'directing-motion-storyboard-archive',
    description:
      'Smyth-sewn lay-flat edition reproducing original graphite continuity boards, camera pan notations, and red director timing annotations on 130 GSM ivory paper.',
    category: 'Artbooks',
    animeSeries: 'Monster',
    malId: 19,
    pricePaise: 279900,
    stock: 14,
    imageUrl: '/images/merch/directing-motion-storyboard-archive.jpg',
    featured: false,
    isActive: true,
  },
  {
    title: 'Shibuya Heavyweight Cotton Pullover Hoodie',
    slug: 'shibuya-heavyweight-cotton-hoodie',
    description:
      '460 GSM brushed charcoal Japanese loopwheel cotton pullover finished with understated vermilion geometric crest embroidery on the chest. Relaxed architectural drape.',
    category: 'Apparel',
    animeSeries: 'Jujutsu Kaisen',
    malId: 40748,
    pricePaise: 289900,
    stock: 20,
    imageUrl: '/images/merch/shibuya-heavyweight-cotton-hoodie.jpg',
    featured: true,
    isActive: true,
  },
  {
    title: 'Atelier Cel Heavyweight Supima Cotton Tee',
    slug: 'atelier-cel-supima-cotton-tee',
    description:
      'Structured 280 GSM natural ecru Japanese Supima jersey t-shirt featuring a micro crimson stitch mark at the chest and reinforced ribbed collar.',
    category: 'Apparel',
    animeSeries: 'Chainsaw Man',
    malId: 44511,
    pricePaise: 149900,
    stock: 26,
    imageUrl: '/images/merch/atelier-cel-supima-cotton-tee.jpg',
    featured: false,
    isActive: true,
  },
  {
    title: 'Original Orchestral Soundtrack — 180g Crimson Vinyl',
    slug: 'original-orchestral-soundtrack-vinyl',
    description:
      'Limited audiophile pressing on translucent deep crimson 180g vinyl housed in a matte debossed gatefold sleeve with printed liner notes and score diagrams.',
    category: 'Soundtracks',
    animeSeries: 'Cowboy Bebop',
    malId: 1,
    pricePaise: 349900,
    stock: 9,
    imageUrl: '/images/merch/original-orchestral-soundtrack-vinyl.jpg',
    featured: true,
    isActive: true,
  },
  {
    title: 'Midnight Jazz Sessions — Collector Cassette Edition',
    slug: 'midnight-jazz-ost-cassette',
    description:
      'High-bias chrome analog cassette in a translucent smoke shell with an embossed off-white and vermilion paperboard slipcase celebrating classic late-night anime jazz cues.',
    category: 'Soundtracks',
    animeSeries: 'Cowboy Bebop',
    malId: 1,
    pricePaise: 189900,
    stock: 16,
    imageUrl: '/images/merch/midnight-jazz-ost-cassette.jpg',
    featured: false,
    isActive: true,
  },
  {
    title: 'Folklore Crest Cloisonne Enamel Pin Trio',
    slug: 'folklore-crest-enamel-pin-trio',
    description:
      'Three precision-stamped brushed brass and vermilion cloisonne collector pins presented in a rigid charcoal foam-lined display box.',
    category: 'Accessories',
    animeSeries: 'Demon Slayer: Kimetsu no Yaiba',
    malId: 38000,
    pricePaise: 129900,
    stock: 28,
    imageUrl: '/images/merch/folklore-crest-enamel-pin-trio.jpg',
    featured: false,
    isActive: true,
  },
  {
    title: 'Ink & Wave Architectural Stitched Desk Mat',
    slug: 'ink-wave-architectural-desk-mat',
    description:
      'Extended 900x400mm woven cloth desk mat featuring monochrome architectural linework accented with subtle vermilion wave motifs and reinforced low-profile edge stitching.',
    category: 'Accessories',
    animeSeries: 'Fullmetal Alchemist: Brotherhood',
    malId: 5114,
    pricePaise: 169900,
    stock: 24,
    imageUrl: '/images/merch/ink-wave-architectural-desk-mat.jpg',
    featured: false,
    isActive: true,
  },
  {
    title: 'Kyoto Glaze Stoneware Studio Mug',
    slug: 'kyoto-glaze-studio-ceramic-mug',
    description:
      'Wheel-thrown stoneware mug finished in matte iron-charcoal glaze with a raw unglazed clay foot and fine vermilion rim detail. Ideal for long late-night watch sessions.',
    category: 'Accessories',
    animeSeries: 'Mushishi',
    malId: 457,
    pricePaise: 99900,
    stock: 22,
    imageUrl: '/images/merch/kyoto-glaze-studio-ceramic-mug.jpg',
    featured: false,
    isActive: true,
  },
];

export async function seedProducts() {
  await connectToDatabase();

  let insertedCount = 0;
  let migratedImageCount = 0;

  for (const item of SEED_PRODUCTS) {
    const upsertResult = await Product.updateOne(
      { slug: item.slug },
      { $setOnInsert: item },
      { upsert: true }
    );
    if (upsertResult.upsertedCount > 0) {
      insertedCount += 1;
      continue;
    }

    // Non-destructively upgrade legacy Phase 3 dev asset paths to stable /images/merch/* public paths
    const migrateResult = await Product.updateOne(
      { slug: item.slug, imageUrl: { $regex: '^/src/assets/images/' } },
      { $set: { imageUrl: item.imageUrl } }
    );
    if (migrateResult.modifiedCount > 0) {
      migratedImageCount += 1;
    }
  }

  const totalCount = await Product.countDocuments();
  return { insertedCount, migratedImageCount, totalCount };
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  seedProducts()
    .then((summary) => {
      console.log(
        `AnimeHub merchandise seed complete: ${summary.insertedCount} inserted, ${summary.migratedImageCount} legacy image paths normalized, ${summary.totalCount} total products.`
      );
      return mongoose.disconnect();
    })
    .catch(async (error) => {
      console.error('AnimeHub seed failed:', error.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
