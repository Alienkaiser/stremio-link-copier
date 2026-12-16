
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use((req, res, next) => {
  console.log("INCOMING REQUEST:", req.method, req.url);

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});
app.use(express.static("public"));

const TORRENTIO = "https://torrentio.strem.fun";

function isValidType(type) {
  return type === "movie" || type === "series";
}

function makeMagnet(stream) {
  if (stream.url && stream.url.startsWith("magnet:")) {
    return stream.url;
  }

  if (!stream.infoHash) {
    return null;
  }

  const params = new URLSearchParams();
  params.set("xt", "urn:btih:" + stream.infoHash);

  if (stream.title) {
    params.set("dn", stream.title.split("\n")[0]);
  }

  if (Array.isArray(stream.sources)) {
    for (const source of stream.sources) {
      let tracker = source;

      if (tracker.startsWith("tracker:")) {
        tracker = tracker.substring(8);
      }

      if (
        tracker.startsWith("udp://") ||
        tracker.startsWith("http://") ||
        tracker.startsWith("https://")
      ) {
        params.append("tr", tracker);
      }
    }
  }

  return "magnet:?" + params.toString();
}

function extractLinks(streams) {
  const links = [];
  const seen = new Set();

  for (const stream of streams) {
    let link = null;

    if (stream.url) {
      if (
        stream.url.startsWith("magnet:") ||
        stream.url.startsWith("http://") ||
        stream.url.startsWith("https://")
      ) {
        link = stream.url;
      }
    }

    if (!link) {
      link = makeMagnet(stream);
    }

    if (link && !seen.has(link)) {
      seen.add(link);

      links.push({
        name: stream.name || "Torrentio",
        title: stream.title || "Stream link",
        url: link
      });
    }
  }

  return links;
}

async function getTorrentioStreams(type, id) {
  if (!isValidType(type)) {
    throw new Error("Unsupported media type");
  }

  const safeId = encodeURIComponent(id);

  const response = await fetch(
    TORRENTIO + "/stream/" + type + "/" + safeId + ".json"
  );

  if (!response.ok) {
    throw new Error("Torrentio returned HTTP " + response.status);
  }

  const data = await response.json();

  return Array.isArray(data.streams) ? data.streams : [];
}

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "Stremio Link Copier"
  });
});

app.get("/manifest.json", (req, res) => {
  res.json({
    id: "community.stremio.linkcopier",
    version: "1.0.0",
    name: "Link Copier",
    description: "Copy links returned by Torrentio",
    resources: ["stream"],
    types: ["movie", "series"],
    idPrefixes: ["tt", "kitsu"]
  });
});

app.get("/stream/:type/:id.json", async (req, res) => {
  try {
    const type = req.params.type;
    const id = req.params.id;

    if (!isValidType(type)) {
      return res.status(400).json({ streams: [] });
    }

    const streams = await getTorrentioStreams(type, id);

    const baseUrl =
      req.protocol + "://" + req.get("host");

    const copierUrl =
      baseUrl +
      "/?type=" +
      encodeURIComponent(type) +
      "&id=" +
      encodeURIComponent(id);

    const copierStream = {
      name: "LINK COPIER",
      title: "Open Link Copier to view and copy available links",
      externalUrl: copierUrl
    };

    res.json({
      streams: [copierStream, ...streams]
    });
  } catch (error) {
    console.error("Stream error:", error.message);
    res.status(500).json({ streams: [] });
  }
});

app.get("/api/links", async (req, res) => {
  try {
    const type = req.query.type;
    const id = req.query.id;

    if (!type || !id || !isValidType(type)) {
      return res.status(400).json({
        error: "Please provide a valid type and ID."
      });
    }

    const streams = await getTorrentioStreams(type, id);
    const links = extractLinks(streams);

    res.json({
      type,
      id,
      count: links.length,
      links
    });
  } catch (error) {
    console.error("Link error:", error.message);

    res.status(500).json({
      error: "Could not retrieve links from Torrentio.",
      details: error.message
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Stremio Link Copier running on port " + PORT);
});
