const assert = require("node:assert/strict");
const test = require("node:test");

const originalEnv = {
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL,
  nodeEnv: process.env.NODE_ENV,
};

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "deployment-test-secret";
}

const { createApp } = require("../index");

test.after(() => {
  if (originalEnv.jwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalEnv.jwtSecret;

  if (originalEnv.clientUrl === undefined) delete process.env.CLIENT_URL;
  else process.env.CLIENT_URL = originalEnv.clientUrl;

  if (originalEnv.nodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalEnv.nodeEnv;
});

async function withServer(app, callback) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    await callback(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

test("health endpoint responds and CORS origins follow environment", async () => {
  process.env.NODE_ENV = "development";
  process.env.CLIENT_URL = "https://healthcare.example";
  const developmentApp = createApp();

  await withServer(developmentApp, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health`, {
      headers: { Origin: "http://localhost:5173" },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
    assert.equal(
      response.headers.get("access-control-allow-origin"),
      "http://localhost:5173"
    );
  });

  process.env.NODE_ENV = "production";
  const productionApp = createApp();

  await withServer(productionApp, async (baseUrl) => {
    const allowed = await fetch(`${baseUrl}/health`, {
      headers: { Origin: "https://healthcare.example" },
    });
    assert.equal(allowed.headers.get("access-control-allow-origin"), "https://healthcare.example");

    const disallowed = await fetch(`${baseUrl}/health`, {
      headers: { Origin: "http://localhost:5173" },
    });
    assert.equal(disallowed.headers.get("access-control-allow-origin"), null);
  });
});
