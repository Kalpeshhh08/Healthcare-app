const assert = require("node:assert/strict");
const test = require("node:test");
const express = require("express");
const aiRateLimiter = require("../middlewares/aiRateLimiter");

test("AI rate limit is shared across AI endpoints per user and skips doctor chat", async (t) => {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.user = { _id: req.get("x-user-id") };
    next();
  });
  app.post("/send", aiRateLimiter, (_req, res) => res.sendStatus(200));
  app.post("/analyze", aiRateLimiter, (_req, res) => res.sendStatus(200));

  const server = app.listen(0);
  t.after(() => new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  }));
  await new Promise((resolve) => server.once("listening", resolve));

  const { port } = server.address();
  const post = (path, userId, body) => fetch(`http://127.0.0.1:${port}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-user-id": userId,
    },
    body: JSON.stringify(body),
  });

  for (let request = 0; request < 10; request += 1) {
    assert.equal((await post("/send", "user-a", { text: "question" })).status, 200);
  }
  assert.equal((await post("/analyze", "user-a", {})).status, 429);
  assert.equal((await post("/send", "user-b", { text: "question" })).status, 200);
  assert.equal((await post("/send", "user-a", { text: "doctor message", doctorId: "doctor-id" })).status, 200);
  assert.equal((await post("/send", "user-a", { text: "another question" })).status, 429);
});
