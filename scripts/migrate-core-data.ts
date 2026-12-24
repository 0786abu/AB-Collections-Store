import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../src/backend/models/User';
import Product from '../src/backend/models/Product';
import Catalog from '../src/backend/models/Catalog';
import { getAuthRedis, redisPrefix } from '../src/backend/config/redis';
import { beginProductWrite, finishProductWrite } from '../src/backend/utils/productCache';
import { lockCategoryWrite, unlockCategoryWrite } from '../src/backend/utils/categoryLock';

async function migrate() {
  const sourceUri = process.env.SOURCE_MONGODB_URI;
  const targetUri = process.env.MONGODB_URI;
  if (!sourceUri || !targetUri || sourceUri === targetUri)
    throw new Error('Separate SOURCE_MONGODB_URI and MONGODB_URI are required.');
  const source = new mongoose.mongo.MongoClient(sourceUri, {
    serverSelectionTimeoutMS: 15000,
    maxPoolSize: 2,
  });
  const target = new mongoose.mongo.MongoClient(targetUri, {
    serverSelectionTimeoutMS: 15000,
    maxPoolSize: 2,
  });
  const models = [User, Product, Catalog];
  const collections = ['users', 'products', 'catalogs'] as const;
  let guard: string | null = null;
  let lock: string | null = null;
  const redis = getAuthRedis();
  try {
    await source.connect();
    await target.connect();
    const oldDatabase = source.db();
    const database = target.db();
    const sourceHello = await oldDatabase.admin().command({ hello: 1 });
    const targetHello = await database.admin().command({ hello: 1 });
    const sameServers = source.options.hosts.some((host) =>
      target.options.hosts.some((other) => other.toString() === host.toString()),
    );
    if (
      oldDatabase.databaseName === database.databaseName &&
      (sameServers || (sourceHello.setName && sourceHello.setName === targetHello.setName))
    )
      throw new Error('Source and destination must be different databases.');
    if (!targetHello.setName && targetHello.msg !== 'isdbgrid')
      throw new Error('Destination requires replica-set transactions.');

    const records: Record<string, mongoose.mongo.Document[]> = {};
    const counts: Record<string, number> = {};
    for (const name of collections) {
      records[name] = await oldDatabase
        .collection(name)
        .find()
        .sort({ _id: 1 })
        .limit(100001)
        .toArray();
      if (records[name].length > 100000)
        throw new Error('Collection exceeds this migration size limit.');
      counts[name] = records[name].length;
      for (const document of records[name]) {
        const existing = await database.collection(name).findOne({ _id: document._id });
        if (existing)
          assert.deepStrictEqual(
            existing,
            document,
            'Destination record differs; no existing record will be overwritten.',
          );
      }
    }
    if (!counts.users || !counts.products || !counts.catalogs)
      throw new Error('Source core data is incomplete.');
    const productIds = new Set(records.products.map((document) => document._id.toString()));
    for (const product of records.products) {
      if (product.partnerProduct && !productIds.has(product.partnerProduct.toString()))
        throw new Error('A partner product reference is missing from the source.');
      if (
        !records.catalogs.some(
          (entry) => entry.type === 'category' && entry.name === product.category,
        ) ||
        !records.catalogs.some((entry) => entry.type === 'brand' && entry.name === product.brand)
      )
        throw new Error('A product category or brand is missing from the source catalog.');
    }
    console.log(
      JSON.stringify({
        mode: process.argv.includes('--apply') ? 'apply' : 'preview',
        sourceDatabase: oldDatabase.databaseName,
        destinationDatabase: database.databaseName,
        records: counts,
      }),
    );
    if (!process.argv.includes('--apply')) return;

    lock = await lockCategoryWrite();
    if (!lock) throw new Error('Catalog write in progress. Retry after it finishes.');
    guard = await beginProductWrite();
    for (const model of models) {
      const name = model.collection.collectionName;
      for (const [keys, options] of model.schema.indexes())
        await database.collection(name).createIndex(
          Object.entries(keys).map(([field, direction]): [string, 1 | -1] => {
            if (direction !== 1 && direction !== -1)
              throw new Error('Unsupported migration index.');
            return [field, direction];
          }),
          {
            unique: Array.isArray(options.unique) ? options.unique[0] : options.unique,
            sparse: options.sparse,
          },
        );
    }
    const untouchedBefore: Record<string, number> = {};
    for (const name of ['carts', 'orders', 'coupons', 'categories'])
      untouchedBefore[name] = await database.collection(name).countDocuments();
    const session = target.startSession();
    const inserted: Record<string, number> = {};
    try {
      await session.withTransaction(
        async () => {
          for (const name of collections) {
            inserted[name] = 0;
            for (const document of records[name]) {
              const existing = await database
                .collection(name)
                .findOne({ _id: document._id }, { session });
              if (existing) {
                assert.deepStrictEqual(
                  existing,
                  document,
                  'Destination changed; migration rolled back.',
                );
                continue;
              }
              await database.collection(name).insertOne(document, { session });
              inserted[name]++;
            }
            const copied = await database
              .collection(name)
              .find({ _id: { $in: records[name].map((document) => document._id) } }, { session })
              .sort({ _id: 1 })
              .toArray();
            assert.deepStrictEqual(copied, records[name], 'Destination verification failed.');
            const currentSource = await oldDatabase
              .collection(name)
              .find()
              .sort({ _id: 1 })
              .toArray();
            assert.deepStrictEqual(
              currentSource,
              records[name],
              'Source changed during migration; retry.',
            );
          }
        },
        {
          readConcern: { level: 'snapshot' },
          writeConcern: { w: 'majority' },
          readPreference: 'primary',
        },
      );
    } finally {
      await session.endSession();
    }
    for (const document of records.users) {
      let cursor = '0';
      do {
        const result = await redis.scan(
          cursor,
          'MATCH',
          `${redisPrefix}:profile:${document._id}:*`,
          'COUNT',
          100,
        );
        cursor = result[0];
        if (result[1].length) await redis.del(...result[1]);
      } while (cursor !== '0');
    }
    for (const name of collections) {
      const copied = await database
        .collection(name)
        .find({ _id: { $in: records[name].map((document) => document._id) } })
        .sort({ _id: 1 })
        .toArray();
      assert.deepStrictEqual(copied, records[name], 'Post-commit verification failed.');
    }
    for (const name of Object.keys(untouchedBefore))
      assert.equal(await database.collection(name).countDocuments(), untouchedBefore[name]);
    console.log(
      JSON.stringify({
        verified: true,
        inserted,
        catalogGroups: Object.fromEntries(
          ['category', 'brand', 'attribute'].map((type) => [
            type,
            records.catalogs.filter((entry) => entry.type === type).length,
          ]),
        ),
        excludedCollectionsUnchanged: untouchedBefore,
      }),
    );
  } finally {
    if (guard) await finishProductWrite(guard);
    if (lock) await unlockCategoryWrite(lock);
    await source.close();
    await target.close();
    await redis.quit();
  }
}
migrate().catch((error: unknown) => {
  console.error('Core data migration stopped.', {
    type: error instanceof Error ? error.name : 'UnknownError',
    code: error && typeof error === 'object' && 'code' in error ? error.code : undefined,
  });
  process.exitCode = 1;
});
