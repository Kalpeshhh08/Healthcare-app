const test = require("node:test");
const assert = require("node:assert/strict");
const { getMongoDBUrl } = require("../connect");

const originalMongoUrl = process.env.MONGODB_URL;
const originalMongo = process.env.MONGODB;

test.after(() => {
  if (originalMongoUrl === undefined) delete process.env.MONGODB_URL;
  else process.env.MONGODB_URL = originalMongoUrl;

  if (originalMongo === undefined) delete process.env.MONGODB;
  else process.env.MONGODB = originalMongo;
});

test("prefers the Atlas URL when both Mongo environment variables are set", () => {
  process.env.MONGODB_URL = "mongodb+srv://atlas.example/app";
  process.env.MONGODB = "mongodb://localhost:27017/legacy";

  assert.equal(getMongoDBUrl(), "mongodb+srv://atlas.example/app");
});

test("accepts the legacy MONGODB variable when MONGODB_URL is absent", () => {
  delete process.env.MONGODB_URL;
  process.env.MONGODB = "mongodb+srv://atlas.example/app";

  assert.equal(getMongoDBUrl(), "mongodb+srv://atlas.example/app");
});

test("does not silently fall back to a local database when Mongo is unconfigured", () => {
  delete process.env.MONGODB_URL;
  delete process.env.MONGODB;

  assert.throws(getMongoDBUrl, /MONGODB_URL must be configured/);
});
