import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data", "cloudflare-release-preflight.json");
const API = "https://api.cloudflare.com/client/v4";
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
const TOKEN = process.env.CLOUDFLARE_PREFLIGHT_API_TOKEN;
const SERVICE_ID = process.env.CF_ACCESS_SERVICE_TOKEN_ID;
const SERVICE_SECRET = process.env.CF_ACCESS_SERVICE_TOKEN_SECRET;
const PROJECT = process.env.CLOUDFLARE_PAGES_PROJECT || "tokyodoll-gallery";
const EXPECTED_BRANCH = process.env.EXPECTED_PRODUCTION_BRANCH || "Main";
const CANDIDATE_BRANCH = process.env.GITHUB_REF_NAME || "";
const CANDIDATE_SHA = process.env.GITHUB_SHA || "";
const checks = [];
const evidence = {};

function add(id, status, expected, actual, detail = "") {
  checks.push({ id, status, expected, actual, detail });
}
function hostOf(value) {
  try {
    const raw = String(value || "").trim();
    if (!raw) return null;
    return new URL(raw.includes("://") ? raw : "https://" + raw).hostname.toLowerCase();
  } catch {
    return null;
  }
}
function domainCovered(host, pattern) {
  const candidate = hostOf(pattern);
  if (!candidate) return false;
  if (candidate.startsWith("*.")) {
    const suffix = candidate.slice(2);
    return host !== suffix && host.endsWith("." + suffix);
  }
  return host === candidate;
}
async function api(pathname) {
  const response = await fetch(API + pathname, {
    headers: { authorization: "Bearer " + TOKEN, accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(20000)
  });
  const payload = await response.json();
  if (!response.ok || payload.success !== true) {
    throw new Error("Cloudflare API " + response.status + ": " +
      JSON.stringify(payload.errors || payload.messages || payload).slice(0, 1000));
  }
  return payload.result;
}
async function writeReport(report) {
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(report, null, 2) + "\n", "utf8");
}
async function main() {
  if (!ACCOUNT || !TOKEN) {
    add("cloudflare-api-credentials", "NOT_TESTABLE",
      "CLOUDFLARE_ACCOUNT_ID and read-only CLOUDFLARE_PREFLIGHT_API_TOKEN configured",
      { account_id: Boolean(ACCOUNT), api_token: Boolean(TOKEN) });
    throw new Error("Cloudflare read-only API credentials are missing.");
  }

  const project = await api("/accounts/" + ACCOUNT + "/pages/projects/" + PROJECT);
  evidence.project = {
    name: project.name,
    production_branch: project.production_branch,
    source_type: project.source ? project.source.type : null,
    production_deployments_enabled: project.source && project.source.config
      ? project.source.config.production_deployments_enabled : null,
    preview_deployment_setting: project.source && project.source.config
      ? project.source.config.preview_deployment_setting : null,
    preview_branch_includes: project.source && project.source.config
      ? (project.source.config.preview_branch_includes || []) : [],
    domains: project.domains || [],
    subdomain: project.subdomain || null
  };

  add("production-branch-alignment",
    project.production_branch === EXPECTED_BRANCH ? "PASS" : "FAIL",
    EXPECTED_BRANCH, project.production_branch || null,
    "The configured Pages production branch must match the repository canonical branch.");

  const autoDeploy = project.source && project.source.config
    ? project.source.config.production_deployments_enabled : null;
  add("production-auto-deploy-control",
    autoDeploy === false ? "PASS" : autoDeploy === true ? "FAIL" : "NOT_TESTABLE",
    "automatic production deployments disabled until explicit MASTER-authorized deploy",
    autoDeploy === null ? "not exposed by API" : autoDeploy,
    "If enabled, a merge/push to the production branch can deploy without the manual release workflow.");

  const previewSetting = evidence.project.preview_deployment_setting;
  const previewIncludes = evidence.project.preview_branch_includes;
  const previewAllowed = previewSetting === "all" ||
    (previewSetting === "custom" && previewIncludes.some(pattern =>
      pattern === CANDIDATE_BRANCH ||
      (pattern.endsWith("/*") && CANDIDATE_BRANCH.startsWith(pattern.slice(0, -1)))
    ));
  add("candidate-preview-branch-enabled",
    previewAllowed ? "PASS" : previewSetting === "none" ? "FAIL" : "NOT_TESTABLE",
    "preview deployment enabled for " + CANDIDATE_BRANCH,
    { setting: previewSetting || null, includes: previewIncludes });

  const deployments = await api("/accounts/" + ACCOUNT + "/pages/projects/" + PROJECT + "/deployments?per_page=100&page=1");
  const candidateDeployment = (deployments || []).find(item => {
    const metadata = item.deployment_trigger && item.deployment_trigger.metadata
      ? item.deployment_trigger.metadata : {};
    return metadata.branch === CANDIDATE_BRANCH && metadata.commit_hash === CANDIDATE_SHA;
  });
  const deploymentReady = Boolean(candidateDeployment &&
    candidateDeployment.environment === "preview" &&
    candidateDeployment.latest_stage && candidateDeployment.latest_stage.status === "success");
  add("exact-candidate-preview-deployment",
    deploymentReady ? "PASS" : "NOT_TESTABLE",
    "successful preview for " + CANDIDATE_BRANCH + "@" + CANDIDATE_SHA,
    candidateDeployment ? {
      environment: candidateDeployment.environment,
      url: candidateDeployment.url,
      status: candidateDeployment.latest_stage ? candidateDeployment.latest_stage.status : null,
      commit: candidateDeployment.deployment_trigger.metadata.commit_hash
    } : "no matching deployment");

  const domains = [...new Set([
    ...(project.domains || []),
    project.subdomain,
    ...(candidateDeployment && candidateDeployment.aliases ? candidateDeployment.aliases : []),
    candidateDeployment ? candidateDeployment.url : null
  ].map(hostOf).filter(Boolean))];

  const apps = await api("/accounts/" + ACCOUNT + "/access/apps?per_page=1000&page=1");
  const accessResults = [];
  for (const host of domains) {
    const matchingApps = (apps || []).filter(app => {
      const destinations = (app.destinations || [])
        .filter(d => d.type === "public").map(d => d.uri);
      const legacy = app.self_hosted_domains || [];
      return [app.domain, ...destinations, ...legacy].some(pattern => domainCovered(host, pattern));
    });
    let secured = false;
    const matched = [];
    for (const app of matchingApps) {
      const policies = await api("/accounts/" + ACCOUNT + "/access/apps/" + app.id + "/policies?per_page=1000&page=1");
      const hasAllow = (policies || []).some(p => p.decision === "allow");
      const hasBypass = (policies || []).some(p => p.decision === "bypass");
      const hasPublicOverride = (app.destinations || []).some(d =>
        (d.overrides || []).some(o => o.behavior === "public"));
      if (hasAllow && !hasBypass && !hasPublicOverride) secured = true;
      matched.push({
        app_id: app.id,
        app_name: app.name,
        allow_policy: hasAllow,
        bypass_policy: hasBypass,
        public_override: hasPublicOverride
      });
    }
    accessResults.push({ host, secured, apps: matched });
  }
  evidence.access_coverage = accessResults;
  add("access-policy-covers-all-hostnames",
    domains.length > 0 && accessResults.every(x => x.secured) ? "PASS" : "FAIL",
    "every Pages/custom/preview hostname covered by an Access app with allow policy and no bypass/public override",
    accessResults);

  const anonymousResults = [];
  for (const host of domains) {
    let result;
    try {
      const response = await fetch("https://" + host + "/", {
        method: "GET",
        redirect: "manual",
        headers: { "user-agent": "MASTER-Cloudflare-Release-Preflight/1.0" },
        signal: AbortSignal.timeout(15000)
      });
      const location = response.headers.get("location") || "";
      const denied = [401, 403].includes(response.status) ||
        (response.status >= 300 && response.status < 400 &&
         /cdn-cgi\\/access\\/login|cloudflareaccess/i.test(location));
      result = { status: response.status, denied, location: location ? location.slice(0, 250) : null };
    } catch (error) {
      result = { error: String(error), denied: false };
    }
    anonymousResults.push({ host, ...result });
  }
  evidence.anonymous_denial = anonymousResults;
  add("anonymous-requests-denied",
    domains.length > 0 && anonymousResults.every(x => x.denied) ? "PASS" : "FAIL",
    "all unauthenticated host requests return Access login, 401 or 403",
    anonymousResults);

  if (SERVICE_ID && SERVICE_SECRET && candidateDeployment && candidateDeployment.url) {
    const response = await fetch(new URL("/", candidateDeployment.url), {
      method: "GET",
      redirect: "manual",
      headers: {
        "CF-Access-Client-Id": SERVICE_ID,
        "CF-Access-Client-Secret": SERVICE_SECRET,
        "user-agent": "MASTER-Cloudflare-Release-Preflight/1.0"
      },
      signal: AbortSignal.timeout(15000)
    });
    add("authenticated-service-token-smoke-test",
      response.status === 200 ? "PASS" : "FAIL",
      200, response.status,
      "This verifies a Cloudflare Access service-token session, not a human interactive session.");
  } else {
    add("authenticated-service-token-smoke-test", "NOT_TESTABLE",
      "CF_ACCESS_SERVICE_TOKEN_ID and CF_ACCESS_SERVICE_TOKEN_SECRET configured and exact preview deployed",
      { service_token: Boolean(SERVICE_ID && SERVICE_SECRET), preview: Boolean(candidateDeployment && candidateDeployment.url) });
  }

  add("iphone-safari-qa", "NOT_TESTABLE",
    "manual QA receipt for the exact candidate commit",
    "not provided",
    "A GitHub runner cannot prove behavior on the user's physical iPhone Safari browser.");

  const blocked = checks.filter(x => x.status !== "PASS");
  const report = {
    schema: "MASTER-CLOUDFLARE-RELEASE-PREFLIGHT-v1",
    candidate: { branch: CANDIDATE_BRANCH, commit: CANDIDATE_SHA },
    project: PROJECT,
    decision: blocked.length === 0 ? "PASS" : "BLOCKED",
    checks,
    evidence,
    blocked_count: blocked.length,
    generated_at: new Date().toISOString()
  };
  await writeReport(report);
  console.log(JSON.stringify({
    decision: report.decision,
    checks: checks.length,
    passed: checks.filter(x => x.status === "PASS").length,
    blocked: blocked.map(x => x.id),
    report: OUT
  }, null, 2));
  if (blocked.length) process.exitCode = 1;
}

main().catch(async error => {
  const report = {
    schema: "MASTER-CLOUDFLARE-RELEASE-PREFLIGHT-v1",
    candidate: { branch: CANDIDATE_BRANCH, commit: CANDIDATE_SHA },
    project: PROJECT,
    decision: "BLOCKED",
    checks: [...checks, {
      id: "preflight-execution", status: "FAIL",
      expected: "all Cloudflare preflight checks completed",
      actual: String(error)
    }],
    generated_at: new Date().toISOString()
  };
  await writeReport(report);
  console.error(error);
  process.exitCode = 1;
});
