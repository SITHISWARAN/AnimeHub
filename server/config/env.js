import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV === 'production' ? 'production' : 'development';
const parsedPort = Number.parseInt(process.env.PORT || '3000', 10);
const appUrl = (process.env.APP_URL || '').trim();

// Detect explicit embedded preview mode strictly from server-owned configuration
// (never from untrusted incoming request headers).
const explicitPreviewFlag = (process.env.EMBEDDED_PREVIEW_COOKIES || '').trim().toLowerCase();
const isAiStudioPreviewHost = /^https:\/\/ais-(dev|pre)-[^/]+\.run\.app\/?$/i.test(appUrl);
const useEmbeddedPreviewCookies =
  explicitPreviewFlag === 'true' ||
  (explicitPreviewFlag !== 'false' && nodeEnv !== 'production' && isAiStudioPreviewHost);

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  useEmbeddedPreviewCookies,
  port: Number.isNaN(parsedPort) ? 3000 : parsedPort,
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim(),
  clientUrl: (process.env.CLIENT_URL || '').trim(),
  appUrl,
  anilistApiUrl: (process.env.ANILIST_API_URL || 'https://graphql.anilist.co').trim(),
  cookieOptions: useEmbeddedPreviewCookies
    ? {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        partitioned: true,
        path: '/',
      }
    : {
        httpOnly: true,
        secure: nodeEnv === 'production',
        sameSite: 'lax',
        path: '/',
      },
};
