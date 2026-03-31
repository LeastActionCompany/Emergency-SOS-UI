export function getApiInfo(_req, res) {
  res.json({
    name: "Guardian Diaper API",
    version: "1.0.0",
    basePath: "/api/v1",
    docs: "/docs",
    timestamp: new Date().toISOString(),
  });
}

export function getHealth(_req, res) {
  res.json({
    status: "ok",
    service: "guardian-diaper-node-api",
    timestamp: new Date().toISOString(),
  });
}
