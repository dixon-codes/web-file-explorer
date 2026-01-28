const express = require("express");
const fs = require("fs");
const path = require("path");
const mime = require("mime-types");

const app = express();
const ROOT = "C:/"; // 😈 full C:\

// prevent escaping C:\
function safePath(rel) {
  const resolved = path.resolve(ROOT, rel || "");
  if (!resolved.startsWith(path.resolve(ROOT))) return null;
  return resolved;
}

function readDirSafe(dirPath) {
  try {
    return fs.readdirSync(dirPath, { withFileTypes: true });
  } catch (e) {
    return null;
  }
}

app.get("/", (req, res) => {
  res.redirect("/explore");
});

// 👇 EXPRESS 5 GOD ROUTE (regex-based)
app.get(/^\/explore(?:\/(.*))?$/, (req, res) => {
  req.params = req.params || {};
  req.params.path = req.params[0] || "";
  handleExplore(req, res);
});

function handleExplore(req, res) {
  const relPath = req.params.path || "";
  const fullPath = safePath(relPath);

  if (!fullPath) return res.send("⛔ Invalid path");

  try {
    const stat = fs.statSync(fullPath);

    // file → serve
    if (stat.isFile()) {
      const type = mime.lookup(fullPath) || "application/octet-stream";
      res.setHeader("Content-Type", type);
      return res.sendFile(fullPath);
    }

    // directory → list
    const items = readDirSafe(fullPath);
    if (!items) return res.send("⛔ Access denied (Windows blocked it)");

    const parent = path.dirname(relPath);

    let html = `
    <html>
    <head>
      <title>C:\\ Explorer 😈</title>
      <style>
        body { font-family: monospace; background:#0b0b0b; color:#00ff9c; padding:20px; }
        a { color:#00c3ff; text-decoration:none; }
        a:hover { text-decoration:underline; }
        .folder { color:#ffd700; }
        .file { color:#00ff9c; }
      </style>
    </head>
    <body>
      <h2>📂 C:\\${relPath}</h2>
    `;

    if (relPath) {
      html += `<p><a href="/explore/${parent}">⬅️ Back</a></p>`;
    }

    html += "<ul>";

    for (const item of items) {
      const name = item.name;
      const itemPath = path.join(relPath, name).replace(/\\/g, "/");

      if (item.isDirectory()) {
        html += `<li class="folder">📁 <a href="/explore/${itemPath}">${name}</a></li>`;
      } else {
        html += `<li class="file">📄 <a href="/explore/${itemPath}">${name}</a></li>`;
      }
    }

    html += "</ul></body></html>";

    res.send(html);

  } catch (e) {
    res.send(`⛔ Cannot access: ${fullPath}`);
  }
}

app.listen(3000, () => {
  console.log("🔥 GOD MODE C:\\ SERVER RUNNING → http://localhost:3000");
});
