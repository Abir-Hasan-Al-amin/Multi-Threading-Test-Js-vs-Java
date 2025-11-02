const { execSync } = require("child_process");
const fs = require("fs");

const endpoints = [
  {
    name: "node-non-block",
    path: "/nonblock",
    target: "http://localhost:3000",
  },
  { name: "node-block", path: "/block", target: "http://localhost:3000" },
  {
    name: "java-non-block",
    path: "/nonblock",
    target: "http://localhost:8080",
  },
  { name: "java-block", path: "/block", target: "http://localhost:8080" },
];

const ORIGINAL_YML = `config:
  target: "{{ target }}"
  phases:
    - duration: 10
      arrivalRate: 10

  processor: "./processor.js"

  ensure:
    maxErrorRate: 1
    p95: 30000

scenarios:
  - name: "CPU Intensive Test"
    flow:
      - get:
          url: "/__DYNAMIC_PATH__"
          beforeRequest: "setHeaders"
`;

const injectDynamicUrl = (path, target) => {
  return ORIGINAL_YML.replace("/__DYNAMIC_PATH__", path).replace(
    "{{ target }}",
    target
  );
};

const runTest = (config) => {
  const configYml = injectDynamicUrl(config.path, config.target);
  const configFile = `${config.name}-config.yml`;
  const outputFile = `${config.name}-report.json`;

  fs.writeFileSync(configFile, configYml);

  console.log(`\n🚀 Running: ${config.name} (${config.target}${config.path})`);

  try {
    execSync(`artillery run --output ${outputFile} ${configFile}`, {
      stdio: "inherit",
      timeout: 300000,
    });
    return outputFile;
  } catch (error) {
    console.error(`❌ Test ${config.name} failed: ${error.message}`);
    return null;
  }
};

const parseReport = (file) => {
  if (!file || !fs.existsSync(file)) {
    return {
      system: file ? file.replace("-report.json", "") : "N/A",
      avgLatency: "N/A",
      p95Latency: "N/A",
      successRate: "0%",
      requests: 0,
      errors: 0,
      error: "Test failed or file missing",
    };
  }

  try {
    const data = JSON.parse(fs.readFileSync(file, "utf-8"));
    const agg = data.aggregate || {};
    const counters = agg.counters || {};
    const summaries = agg.summaries || {};

    const totalRequests = counters["http.requests"] || 0;
    const successCount = counters["http.codes.200"] || 0;
    const errors = counters["vusers.failed"] || 0;

    const latencySummary = summaries["http.response_time"] || {};
    const avgLatency = latencySummary.mean
      ? `${Math.round(latencySummary.mean)} ms`
      : "N/A";
    const p95Latency = latencySummary.p95
      ? `${Math.round(latencySummary.p95)} ms`
      : "N/A";

    return {
      system: file.replace("-report.json", ""),
      avgLatency,
      p95Latency,
      successRate:
        totalRequests > 0
          ? `${((successCount / totalRequests) * 100).toFixed(1)}%`
          : "0%",
      requests: totalRequests,
      errors,
    };
  } catch (e) {
    return {
      system: file.replace("-report.json", ""),
      avgLatency: "N/A",
      p95Latency: "N/A",
      successRate: "0%",
      requests: 0,
      errors: 0,
      error: "Report parse error",
    };
  }
};

(async () => {
  const results = [];

  for (const config of endpoints) {
    const reportFile = runTest(config);
    results.push(parseReport(reportFile));

    await new Promise((res) => setTimeout(res, 20000)); // Cooldown between tests
    console.log("--------------------------------------------------");
  }

  console.log("\n📊 Benchmark Results:");
  console.table(results);

  // Cleanup temp YAML config files
  endpoints.forEach((config) => {
    try {
      fs.unlinkSync(`${config.name}-config.yml`);
    } catch {}
  });
})();
