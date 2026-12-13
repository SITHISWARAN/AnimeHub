import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const globalCache = globalThis.__animehubMongoose || {
  conn: null,
  promise: null,
};

globalThis.__animehubMongoose = globalCache;

export class DatabaseNotConfiguredError extends Error {
  constructor(message = 'MongoDB connection URI is not configured in environment variables.') {
    super(message);
    this.name = 'DatabaseNotConfiguredError';
    this.statusCode = 503;
    this.code = 'DATABASE_NOT_CONFIGURED';
  }
}

export function isDatabaseConfigured() {
  return Boolean(env.mongodbUri);
}

export function getDatabaseStatus() {
  const configured = isDatabaseConfigured();
  const stateCode = mongoose.connection.readyState;

  return {
    configured,
    state: configured ? READY_STATES[stateCode] || 'unknown' : 'unconfigured',
  };
}

export async function connectToDatabase() {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }

  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(env.mongodbUri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      })
      .then((mongooseInstance) => mongooseInstance)
      .catch((error) => {
        globalCache.promise = null;
        throw error;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}
