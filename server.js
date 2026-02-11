"use strict";

const http = require("http");
const { URL } = require("url");
const { KhgtCalendarApi } = require("./khgt-api");

const PORT = Number(process.env.PORT || 3000);
const api = KhgtCalendarApi.fromCsvFile();

function writeJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(payload));
}

function badRequest(res, message) {
  writeJson(res, 400, {
    ok: false,
    error: message,
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const date = url.searchParams.get("date");

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end();
    return;
  }

  if (req.method !== "GET") {
    writeJson(res, 405, { ok: false, error: "Method not allowed." });
    return;
  }

  if (url.pathname === "/api/range") {
    writeJson(res, 200, { ok: true, range: api.range });
    return;
  }

  if (url.pathname === "/api/dayofyear") {
    if (!date) {
      badRequest(res, "Gunakan query ?date=YYYY-MM-DD");
      return;
    }

    try {
      const result = api.dayOfYear(date);
      writeJson(res, 200, {
        ok: true,
        input: date,
        dayOfYear: result,
      });
    } catch (error) {
      badRequest(res, error.message);
    }
    return;
  }

  if (url.pathname === "/api/khgt") {
    if (!date) {
      badRequest(res, "Gunakan query ?date=YYYY-MM-DD");
      return;
    }

    try {
      const result = api.getKhgtHijriByGregorian(date);
      writeJson(res, 200, { ok: true, data: result });
    } catch (error) {
      badRequest(res, error.message);
    }
    return;
  }

  writeJson(res, 200, {
    ok: true,
    message: "KHGT API aktif.",
    usage: {
      range: "/api/range",
      dayOfYear: "/api/dayofyear?date=2026-02-11",
      khgtByGregorian: "/api/khgt?date=2026-02-11",
    },
  });
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`KHGT API berjalan di http://localhost:${PORT}`);
});

