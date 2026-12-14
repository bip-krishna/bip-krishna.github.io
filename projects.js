const owner = "bip-krishna";
const backend = "https://portfolio-ai-backend-nine-woad.vercel.app";
const github = "https://api.github.com";
const profile = "https://github.com/" + owner;
const cacheKey = "portfolio-github-v3";
const cacheDuration = 30 * 60 * 1000;
const featured = new Map();
const readmes = new Map();
const analyses = new Map();
let repos = [];
let session;
const modal = $("#project-modal");
const messages = $("#chat-messages");
const input = $("#chat-input");
const submit = $("#chat-submit");

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
async function json(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error(response.status);
  return response.json();
}
function projectLink(link, name, title) {
  link.setAttribute("aria-haspopup", "dialog");
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    openProject(name, title, "readme");
  });
}
for (const card of document.querySelectorAll(".project")) {
  const link = card.querySelector("h3 a");
  const name = new URL(link.href).pathname.split("/").pop();
  const title = link.firstChild.textContent.trim();
  featured.set(name.toLowerCase(), title);
  projectLink(link, name, title);
  const ask = element("button", "Code Chat");
  ask.className = "ask";
  ask.setAttribute("aria-label", "Code Chat about " + title);
  ask.setAttribute("aria-haspopup", "dialog");
  ask.onclick = () => openProject(name, title, "chat");
  card.lastElementChild.append(ask);
}

function month(value) {
  return value ? new Date(value).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "";
}
function renderRepos(data, status) {
  repos = data;
  $("#status").textContent = status;
  // Keep featured work, profile repositories and past roles out of the automatic list.
  const excluded = /agent[\s._-]*mind|wiki|opencode|tathva/i;
  const list = repos.filter(
    (r) =>
      !featured.has(r.name.toLowerCase()) &&
      r.name !== owner &&
      !r.name.endsWith(".github.io") &&
      !excluded.test(r.name + " " + (r.description || "")),
  );
  const more = $("#more");
  more.hidden = list.length <= 5;
  function draw(expanded) {
    more.setAttribute("aria-expanded", String(expanded));
    more.textContent = expanded ? "Show less ↑" : "Show more ↓";
    $("#repos").replaceChildren(
      ...list.slice(0, expanded ? list.length : 5).map((repo) => {
        const row = element("a", repo.name + " ↗");
        row.className = "repo";
        row.href = profile + "/" + repo.name;
        row.append(element("span", repo.language || ""), element("small", month(repo.updated_at)));
        projectLink(row, repo.name, repo.name);
        return row;
      }),
    );
  }
  draw(false);
  more.onclick = () => draw(more.getAttribute("aria-expanded") !== "true");
  if (session) updateStats(session.name);
}
function renderProfile(user) {
  if (!user) return;
  const tip = $("#profile");
  const avatar = new Image(30, 30);
  avatar.alt = "";
  avatar.src = user.avatar_url;
  const stars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
  tip.replaceChildren(avatar, "@" + owner + " · " + user.followers + " followers · " + stars + " stars");
  tip.hidden = false;
}
async function sync() {
  let cached;
  try {
    cached = JSON.parse(sessionStorage.getItem(cacheKey));
  } catch {}
  if (cached?.repos?.length && Date.now() - cached.time < cacheDuration) {
    renderRepos(cached.repos, "Recently updated · GitHub");
    renderProfile(cached.user);
    return;
  }
  const url = github + "/users/" + owner;
  try {
    const user = json(url, AbortSignal.timeout(8000)).catch(() => null);
    const data = await json(
      url + "/repos?per_page=100&sort=updated&direction=desc",
      AbortSignal.timeout(8000),
    );
    const items = data
      .filter((r) => !r.fork && !r.archived)
      .map(
        ({
          name,
          description,
          default_branch,
          language,
          homepage,
          stargazers_count,
          forks_count,
          updated_at,
          topics,
        }) => ({
          name,
          description,
          default_branch,
          language,
          homepage,
          stargazers_count,
          forks_count,
          updated_at,
          topics,
        }),
      );
    if (!items.length) throw Error("Empty repository list");
    renderRepos(items, "Recently updated · GitHub");
    const info = await user;
    const account = info && { avatar_url: info.avatar_url, followers: info.followers };
    renderProfile(account);
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({ repos: items, user: account, time: Date.now() }));
    } catch {}
  } catch {
    renderRepos(
      cached?.repos || [
        { name: "IC-KIT", language: "JavaScript" },
        { name: "Token-System", language: "HTML" },
        { name: "Repolens-AI", language: "TypeScript" },
      ],
      "Saved selection · GitHub sync unavailable",
    );
    renderProfile(cached?.user);
  }
}
sync();

const tabs = [...modal.querySelectorAll('[role="tab"]')];
function selectTab(tab) {
  for (const item of tabs) {
    const active = tab === item;
    item.setAttribute("aria-selected", String(active));
    item.tabIndex = active ? 0 : -1;
    document.getElementById(item.getAttribute("aria-controls")).hidden = !active;
  }
}
tabs.forEach((tab, i) => {
  tab.onclick = () => selectTab(tab);
  tab.onkeydown = (event) => {
    const target = {
      ArrowLeft: (i + tabs.length - 1) % tabs.length,
      ArrowRight: (i + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    selectTab(tabs[target]);
    tabs[target].focus();
  };
});

function updateStats(name) {
  const repo = repos.find((r) => r.name === name);
  $("#stats").textContent = repo?.updated_at
    ? repo.stargazers_count + " stars · " + repo.forks_count + " forks · " + month(repo.updated_at)
    : "";
  const demo = $("#demo");
  demo.hidden = !/^https?:\/\//i.test(repo?.homepage);
  if (!demo.hidden) demo.href = repo.homepage;
  $("#repo-description").textContent = repo?.description || "";
  $("#topics").textContent = repo?.topics?.join(" · ") || repo?.language || "";
}
function renderMarkdown(container, text, repo) {
  if (!window.markdownit) {
    container.replaceChildren(element("pre", text));
    return;
  }
  // Do not allow raw HTML from README files or chat replies.
  const md = window.markdownit({ html: false, breaks: true });
  if (!repo) md.disable("image");
  container.innerHTML = md.render(text);
  if (repo) {
    const branch = repos.find((r) => r.name === repo)?.default_branch || "HEAD";
    for (const node of container.querySelectorAll("img,a")) {
      const attr = node.tagName === "IMG" ? "src" : "href";
      const path = node.getAttribute(attr);
      if (!path || /^[a-z]+:/i.test(path)) continue;
      if (path.startsWith("#")) {
        node.setAttribute(attr, profile + "/" + repo + path);
        continue;
      }
      const base =
        attr === "src"
          ? "https://raw.githubusercontent.com/" + owner + "/" + repo + "/"
          : profile + "/" + repo + "/blob/";
      const url = new URL(path, base + branch + "/");
      if (url.protocol === "https:") node.setAttribute(attr, url.href);
    }
  }
  for (const link of container.querySelectorAll("a")) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
}
async function loadReadme({ name, signal }) {
  const target = $("#modal-readme");
  target.textContent = "Loading README…";
  try {
    if (!readmes.has(name)) {
      const response = await fetch(github + "/repos/" + owner + "/" + name + "/readme", {
        signal,
        headers: { Accept: "application/vnd.github.raw+json" },
      });
      if (!response.ok) throw Error(response.status);
      readmes.set(name, await response.text());
    }
    if (!signal.aborted) renderMarkdown(target, readmes.get(name), name);
  } catch {
    if (!signal.aborted)
      target.textContent = "README unavailable. View the repository on GitHub for details.";
  }
}
function fileTree(nodes) {
  const list = document.createElement("ul");
  for (const node of nodes) {
    const row = document.createElement("li");
    if (node.type === "folder" || node.type === "dir") {
      const folder = document.createElement("details");
      folder.append(element("summary", node.name), fileTree(node.children || []));
      row.append(folder);
    } else row.textContent = node.name;
    list.append(row);
  }
  return list;
}
async function analyze(current) {
  const target = $("#modal-file-tree");
  const summary = $("#ai-summary");
  summary.hidden = true;
  target.textContent = "Reading the project structure…";
  try {
    const cached = analyses.get(current.name);
    const { success, data } =
      cached && Date.now() - cached.time < cacheDuration
        ? cached
        : await json(
            backend + "/api/analyze?owner=" + owner + "&repo=" + current.name,
            AbortSignal.any([current.signal, AbortSignal.timeout(30000)]),
          );
    if (current.signal.aborted) return;
    if (!success || !data) throw Error("Analysis unavailable");
    if (data.summary && data.tree && cached?.data !== data)
      analyses.set(current.name, { success, data, time: Date.now() });
    current.summary = data.summary || "";
    const s = current.summary;
    const overview =
      typeof s === "string"
        ? s
        : [s.overview, s.architecture, Array.isArray(s.techStack) ? s.techStack.join(", ") : s.techStack]
            .filter(Boolean)
            .join("\n\n");
    if (overview) {
      renderMarkdown(summary.querySelector("div"), overview);
      summary.hidden = false;
    }
    if (!data.tree?.length) throw Error("No tree");
    current.treeStr = JSON.stringify(data.tree.slice(0, 50));
    target.replaceChildren(fileTree(data.tree));
  } catch {
    if (!current.signal.aborted)
      target.textContent = "Project structure unavailable. You can still browse the code on GitHub.";
  }
}
function message(role, text) {
  const node = element("div", text);
  node.className = "chat-message " + role;
  messages.append(node);
  messages.scrollTop = messages.scrollHeight;
  return node;
}
function openProject(name, title, tab) {
  session?.controller.abort();
  const controller = new AbortController();
  session = { name, controller, signal: controller.signal, history: [], treeStr: "", summary: "" };
  $("#project-name").textContent = title;
  $("#repository").href = profile + "/" + name;
  updateStats(name);
  input.value = "";
  submit.disabled = false;
  messages.replaceChildren();
  message("assistant", "What would you like to know about " + title + "?");
  selectTab($("#tab-" + tab));
  modal.showModal();
  for (const panel of modal.querySelectorAll('[role="tabpanel"]')) panel.scrollTop = 0;
  if (tab === "chat") input.focus();
  loadReadme(session);
  session.analysis = analyze(session);
}
modal.onclose = () => {
  session?.controller.abort();
  session = null;
};
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  });
}

// Stream events may cross network chunks, including inside a UTF-8 character.
async function readAnswer(body, node) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "",
    answer = "";
  while (true) {
    const { done, value } = await reader.read();
    buffer += value || "";
    const lines = buffer.split("\n");
    buffer = done ? "" : lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const raw = line.slice(5).trim();
      if (!raw || raw === "[DONE]") continue;
      const event = JSON.parse(raw);
      if (event.error) throw Error(event.error);
      answer += event.content || "";
    }
    if (answer) {
      node.textContent = answer;
      messages.scrollTop = messages.scrollHeight;
    }
    if (done) break;
  }
  if (!answer) throw Error("Empty response");
  renderMarkdown(node, answer);
  messages.scrollTop = messages.scrollHeight;
  return answer;
}

$("#chat-form").onsubmit = async (event) => {
  event.preventDefault();
  const current = session;
  const question = input.value.trim();
  if (!question || submit.disabled || !current) return;
  submit.disabled = true;
  input.value = "";
  message("user", question);
  const reply = message("assistant", "Reading the code…");
  const prompt = { role: "user", content: question };
  try {
    await current.analysis;
    if (current.signal.aborted) return;
    const response = await fetch(backend + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.any([current.signal, AbortSignal.timeout(90000)]),
      body: JSON.stringify({
        repoName: current.name,
        messages: [...current.history, prompt],
        treeStr: current.treeStr,
        summary: current.summary,
      }),
    });
    if (!response.ok) throw Error(response.status);
    const answer = await readAnswer(response.body, reply);
    current.history.push(prompt, { role: "assistant", content: answer });
  } catch {
    reply.textContent = "Couldn’t load a reply. Please try again.";
    if (!input.value && current === session) input.value = question;
  } finally {
    if (current === session) {
      submit.disabled = false;
      if (!$("#chat-panel").hidden) input.focus();
    }
  }
};
