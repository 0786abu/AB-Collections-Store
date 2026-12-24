import mongoose from 'mongoose';
import User from '../models/User';
import dns from 'dns';
dns.setServers(["1.1.1.1","8.8.8.8"])

const database = globalThis as typeof globalThis & {
  databaseConnection?: Promise<typeof mongoose>;
};

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required');

  if (!database.databaseConnection) {
    database.databaseConnection = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10,
      })
      .then(async (connection) => {
        await User.init();
        return connection;
      })
      .catch((error: unknown) => {
        database.databaseConnection = undefined;
        throw error;
      });
  }

  return database.databaseConnection;
}
