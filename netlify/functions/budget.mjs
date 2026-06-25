import { getStore } from "@netlify/blobs";

const STORE_NAME = "ghost-fund-hq";

const jsonHeaders = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store"
};

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: jsonHeaders
  });
}

function safeKey(rawKey = "") {
  return String(rawKey)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 48);
}

function starterData(key) {
  return {
    key,
    owner: "Sol",
    planName: "Project GHOST",
    goalName: "2026 GHOST E-Teru",
    target: 2199,
    jobRate: 330,
    reserveTarget: 100,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    jobs: [],
    boosts: [],
    wishlist: [
      { id: crypto.randomUUID(), name: "Bike day snacks", cost: 10, done: false },
      { id: crypto.randomUUID(), name: "First ride photos/video", cost: 0, done: false },
      { id: crypto.randomUUID(), name: "Register Bosch app / bike", cost: 0, done: false }
    ],
    notes: "Charge safe. Ride legal at 14. Earn it with websites."
  };
}

function clampMoney(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n * 100) / 100);
}

function cleanJob(job) {
  return {
    id: String(job.id || crypto.randomUUID()),
    title: String(job.title || "Website job").slice(0, 80),
    client: String(job.client || "").slice(0, 80),
    amount: clampMoney(job.amount, 330),
    status: ["lead", "building", "sent", "paid"].includes(job.status) ? job.status : "lead",
    date: String(job.date || new Date().toISOString().slice(0, 10)).slice(0, 10),
    notes: String(job.notes || "").slice(0, 240)
  };
}

function cleanBoost(boost) {
  return {
    id: String(boost.id || crypto.randomUUID()),
    title: String(boost.title || "Boost").slice(0, 80),
    amount: clampMoney(boost.amount, 0),
    date: String(boost.date || new Date().toISOString().slice(0, 10)).slice(0, 10)
  };
}

function cleanWishlist(item) {
  return {
    id: String(item.id || crypto.randomUUID()),
    name: String(item.name || "Wishlist item").slice(0, 80),
    cost: clampMoney(item.cost, 0),
    done: Boolean(item.done)
  };
}

function cleanBudget(body, key) {
  const current = starterData(key);

  return {
    ...current,
    key,
    owner: String(body.owner || current.owner).slice(0, 40),
    planName: String(body.planName || current.planName).slice(0, 60),
    goalName: String(body.goalName || current.goalName).slice(0, 70),
    target: clampMoney(body.target, current.target),
    jobRate: clampMoney(body.jobRate, current.jobRate),
    reserveTarget: clampMoney(body.reserveTarget, current.reserveTarget),
    createdAt: String(body.createdAt || current.createdAt),
    updatedAt: new Date().toISOString(),
    jobs: Array.isArray(body.jobs) ? body.jobs.slice(0, 100).map(cleanJob) : [],
    boosts: Array.isArray(body.boosts) ? body.boosts.slice(0, 100).map(cleanBoost) : [],
    wishlist: Array.isArray(body.wishlist) ? body.wishlist.slice(0, 50).map(cleanWishlist) : current.wishlist,
    notes: String(body.notes || "").slice(0, 1000)
  };
}

export default async (req) => {
  try {
    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-methods": "GET, PUT, OPTIONS",
          "access-control-allow-headers": "content-type",
          ...jsonHeaders
        }
      });
    }

    const url = new URL(req.url);
    const key = safeKey(url.searchParams.get("key"));

    if (!key || key.length < 4) {
      return reply({
        error: "Missing or weak sync code. Use at least 4 letters/numbers."
      }, 400);
    }

    const store = getStore({
      name: STORE_NAME,
      consistency: "strong"
    });

    const blobKey = `profiles/${key}.json`;

    if (req.method === "GET") {
      const existing = await store.get(blobKey, {
        type: "json",
        consistency: "strong"
      });

      return reply(existing || starterData(key));
    }

    if (req.method === "PUT") {
      const body = await req.json();
      const cleaned = cleanBudget(body, key);
      await store.setJSON(blobKey, cleaned, {
        metadata: {
          updatedAt: cleaned.updatedAt,
          owner: cleaned.owner
        }
      });

      return reply({
        ok: true,
        savedAt: cleaned.updatedAt,
        budget: cleaned
      });
    }

    return reply({ error: "Method not allowed. Use GET or PUT." }, 405);
  } catch (error) {
    return reply({
      error: "Budget save failed.",
      details: error.message
    }, 500);
  }
};

export const config = {
  path: "/api/budget"
};
