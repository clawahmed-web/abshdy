import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/verify-ollama.mjs", import.meta.url));

async function withServer(handler, action) {
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    await action("http://127.0.0.1:" + server.address().port);
  } finally {
    server.closeAllConnections?.();
    await new Promise(resolve => server.close(resolve));
  }
}

function runCheck(url, model = "") {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script], {
      env: { ...process.env, OLLAMA_URL: url, OLLAMA_MODEL: model },
      stdio: ["ignore", "pipe", "pipe"]
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", chunk => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk; });
    child.once("error", reject);
    child.once("close", code => {
      const result = { code, stdout, stderr };
      if (code === 0) resolve(result);
      else reject(Object.assign(new Error(stderr.trim()), result));
    });
  });
}

test("local Ollama smoke check validates an installed model and sends only a fixed prompt", async () => {
  let chatPayload;
  await withServer((req, res) => {
    if (req.url === "/api/tags") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ models: [{ name: "qwen3:4b", size: 2500000000 }] }));
      return;
    }
    if (req.url === "/api/chat") {
      let body = "";
      req.setEncoding("utf8");
      req.on("data", chunk => { body += chunk; });
      req.on("end", () => {
        chatPayload = JSON.parse(body);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: { content: "ABSDHY_LOCAL_SMOKE_OK" } }));
      });
      return;
    }
    res.writeHead(404).end();
  }, async url => {
    const result = await runCheck(url, "qwen3:4b");
    assert.equal(result.code, 0);
    assert.match(result.stdout, /PASS local Ollama chat: qwen3:4b/);
    assert.equal(chatPayload.model, "qwen3:4b");
    assert.equal(chatPayload.stream, false);
    assert.match(chatPayload.messages[0].content, /ABSDHY_LOCAL_SMOKE_OK/);
  });
});

test("local Ollama smoke check explains missing models", async () => {
  await withServer((req, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ models: [] }));
  }, async url => {
    await assert.rejects(runCheck(url), error => {
      assert.match(error.stderr, /No model is installed in local Ollama/);
      assert.match(error.stderr, /qwen3:4b/);
      return true;
    });
  });
});

test("local Ollama smoke check refuses non-loopback services before fetching", async () => {
  await assert.rejects(runCheck("https://example.com"), error => {
    assert.match(error.stderr, /must point to this computer's loopback/);
    assert.match(error.stderr, /No remote service is contacted/);
    return true;
  });
});
