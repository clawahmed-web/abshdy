import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const config = await readFile(new URL("../deploy/nginx/abshdy.conf.example", import.meta.url), "utf8");
test("HTTP redirects to HTTPS and TLS uses modern protocol versions", () => {
  assert.match(config, /listen 80;[\s\S]*return 308 https:\/\/\$host\$request_uri;/);
  assert.match(config, /listen 443 ssl;/);
  assert.match(config, /ssl_protocols TLSv1\.2 TLSv1\.3;/);
});
test("the app upstream remains loopback-only", () => {
  assert.match(config, /proxy_pass http:\/\/127\.0\.0\.1:8787;/);
  assert.doesNotMatch(config, /listen\s+8787\b/);
  assert.doesNotMatch(config, /proxy_pass\s+https?:\/\/(?:0\.0\.0\.0|\*|[^;]*:11434)\b/);
});
test("forwarding headers are overwritten, not trusted from client input", () => {
  assert.match(config, /proxy_set_header X-Forwarded-Proto https;/);
  assert.match(config, /proxy_set_header X-Forwarded-For \$remote_addr;/);
  assert.match(config, /proxy_set_header X-Real-IP \$remote_addr;/);
  assert.doesNotMatch(config, /proxy_set_header X-Forwarded-Proto \$http_/);
  assert.doesNotMatch(config, /proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;/);
});
test("stream responses are not buffered", () => {
  assert.match(config, /proxy_buffering off;/);
  assert.match(config, /proxy_read_timeout 190s;/);
});
