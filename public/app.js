
const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);

if (q.get("type")) $("type").value = q.get("type");
if (q.get("id")) $("media").value = q.get("id");

let links = [];

async function copy(text) {
  if (!text) return false;

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();

    const success = document.execCommand("copy");
    area.remove();

    return success;
  }
}

// Convert magnet links into SPlayer-friendly format.
function cleanLink(value) {
  if (!value || typeof value !== "string") return "";

  if (!value.startsWith("magnet:")) return value;

  const params = new URLSearchParams(value.substring(7));
  const hash = params.get("xt");

  if (!hash) return value;

  // Keep the torrent hash and remove the display name.
  return "magnet:?xt=" + hash.replace(/%3A/gi, ":");
}

function render(items) {
  links = (Array.isArray(items) ? items : [])
    .map(item => ({
      name: item.name || item.label || "Torrentio",
      title: item.title || "Stream link",
      url: cleanLink(item.url || item.link || item.magnet || "")
    }))
    .filter(item => item.url.length > 0);

  $("list").replaceChildren();
  $("all").disabled = links.length === 0;

  $("status").textContent = links.length
    ? `${links.length} copyable links found.`
    : "No copyable links were returned.";

  links.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "item";

    const top = document.createElement("div");
    top.className = "itemtop";

    const name = document.createElement("strong");
    name.textContent = item.name;

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = `Link ${index + 1}`;

    top.append(name, tag);

    const title = document.createElement("div");
    title.textContent = item.title;

    const url = document.createElement("div");
    url.className = "link";
    url.textContent =
      item.url.length > 180
        ? item.url.substring(0, 180) + "..."
        : item.url;

    const button = document.createElement("button");
    button.textContent = "Copy link";

    button.onclick = async () => {
      button.disabled = true;
      button.textContent = await copy(item.url)
        ? "Copied!"
        : "Copy failed";
      button.disabled = false;
    };

    card.append(top, title, url, button);
    $("list").append(card);
  });
}

async function load() {
  const type = $("type").value;
  const id = $("media").value.trim();

  if (!id) {
    $("status").textContent = "Enter a media ID.";
    return;
  }

  $("load").disabled = true;
  $("load").textContent = "Searching...";
  $("status").textContent = "Contacting Torrentio...";

  try {
    const response = await fetch(
      `/api/links?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }

    render(data.links || []);
  } catch (error) {
    $("status").textContent =
      `Could not retrieve links: ${error.message}`;
  } finally {
    $("load").disabled = false;
    $("load").textContent = "Find links";
  }
}

$("load").onclick = load;

$("media").onkeydown = event => {
  if (event.key === "Enter") load();
};

$("all").onclick = async () => {
  const allLinks = links.map(item => item.url).filter(Boolean);

  if (!allLinks.length) return;

  $("all").disabled = true;
  $("all").textContent = await copy(allLinks.join("\n"))
    ? "Copied all!"
    : "Copy failed";
  $("all").disabled = false;
};

if (q.get("id")) load();
