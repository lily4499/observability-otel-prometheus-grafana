const express = require("express");
const { randomUUID } = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

// Correlation ID middleware
app.use((req, res, next) => {
  const correlationId = randomUUID();
  req.correlationId = correlationId;
  res.setHeader("X-Correlation-Id", correlationId);
  console.log(`[REQUEST] ${req.method} ${req.url} cid=${correlationId}`);
  next();
});

// Health endpoint
app.get("/health", (req, res) => {
  console.log(`[HEALTH] cid=${req.correlationId} status=ok`);
  res.json({ status: "ok", service: "observability-demo-service" });
});

// Simulated DB call
// SIMULATED PROBLEM: make every "DB call" very slow so latency alerts can fire
function fakeDbCall() {
  return new Promise((resolve) => {
    const delayMs = 2500; // 2.5 seconds fixed delay (was 100–500ms)
    setTimeout(() => resolve(delayMs), delayMs);
  });
}

app.get("/api/items", async (req, res) => {
  const cid = req.correlationId;
  console.log(`[API] /api/items start cid=${cid}`);

  // SIMULATED PROBLEM: randomly return 500 errors so error-rate alerts can fire
  const shouldError = Math.random() < 0.3; // ~30% of requests
  if (shouldError) {
    console.error(`[API] /api/items simulated error cid=${cid}`);
    return res.status(500).json({
      error: "simulated_error",
      message: "This is a controlled test error to trigger alerts.",
      correlationId: cid
    });
  }

  try {
    const delay = await fakeDbCall();
    console.log(`[API] /api/items dbDelay=${delay}ms cid=${cid}`);
    res.json({
      items: [
        { id: 1, name: "Item A" },
        { id: 2, name: "Item B" }
      ],
      dbDelayMs: delay,
      correlationId: cid
    });
    console.log(`[API] /api/items success cid=${cid}`);
  } catch (err) {
    console.error(`[API] /api/items error cid=${cid}`, err);
    res.status(500).json({
      error: "internal_error",
      correlationId: cid
    });
  }
});

app.listen(PORT, () => {
  console.log(`observability-demo-service listening on port ${PORT}`);
});





// const express = require("express");
// const { randomUUID } = require("crypto");

// const app = express();
// const PORT = process.env.PORT || 3000;

// // Correlation ID middleware
// app.use((req, res, next) => {
//   const correlationId = randomUUID();
//   req.correlationId = correlationId;
//   res.setHeader("X-Correlation-Id", correlationId);
//   console.log(`[REQUEST] ${req.method} ${req.url} cid=${correlationId}`);
//   next();
// });

// // Health endpoint
// app.get("/health", (req, res) => {
//   console.log(`[HEALTH] cid=${req.correlationId} status=ok`);
//   res.json({ status: "ok", service: "observability-demo-service" });
// });

// // Simulated DB call
// function fakeDbCall() {
//   return new Promise((resolve) => {
//     const delayMs = Math.floor(Math.random() * 400) + 100; // 100–500ms
//     setTimeout(() => resolve(delayMs), delayMs);
//   });
// }

// app.get("/api/items", async (req, res) => {
//   const cid = req.correlationId;
//   console.log(`[API] /api/items start cid=${cid}`);
//   try {
//     const delay = await fakeDbCall();
//     console.log(`[API] /api/items dbDelay=${delay}ms cid=${cid}`);
//     res.json({
//       items: [
//         { id: 1, name: "Item A" },
//         { id: 2, name: "Item B" }
//       ],
//       dbDelayMs: delay
//     });
//     console.log(`[API] /api/items success cid=${cid}`);
//   } catch (err) {
//     console.error(`[API] /api/items error cid=${cid}`, err);
//     res.status(500).json({ error: "internal_error" });
//   }
// });

// app.listen(PORT, () => {
//   console.log(`observability-demo-service listening on port ${PORT}`);
// });
