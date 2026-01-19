import express from "express";

const app = express();
app.use(express.json());

app.get("/ping", (_req, res) => {
  res.json({ ok: true, service: "backend-demo" });
});

app.all("/*", (req, res) => {
  res.json({
    ok: true,
    method: req.method,
    path: req.path,
    message: "backend-demo response"
  });
});

const port = Number(process.env.BACKEND_PORT || 4001);
app.listen(port, () => {
  console.log(`backend demo listening on ${port}`);
});
