// ==UserScript==
// @name        Fetch Commentary
// @author      Sibyl
// @version     0.5
// @icon        https://cdn.jsdelivr.net/gh/notsibyl/danbooru@main/danbooru.svg
// @namespace   https://danbooru.donmai.us/forum_posts?search[creator_id]=817128&search[topic_id]=8502
// @homepageURL https://github.com/notsibyl/danbooru
// @downloadURL https://raw.githubusercontent.com/notsibyl/danbooru/refs/heads/main/src/fetch-commentary.user.js
// @updateURL   https://raw.githubusercontent.com/notsibyl/danbooru/refs/heads/main/src/fetch-commentary.user.js
// @match       *://*.donmai.us/posts/*
// @match       *://*.donmai.us/uploads/*
// @run-at      document-end
// @grant       GM_xmlhttpRequest
// ==/UserScript==

const apiProviders = {
  Default: "",
  Cosbooru: "https://cos.lycore.co",
  AIBooru: "https://aibooru.online"
  // You can add commentary fetch API providers here
  // Localbooru: "http://localhost:3000"
};

const apiCredentials = {
  // Commit #28642be: sources: make /source page login only.
  // Add the account name and API key for providers that require authentication.
  // Cosbooru: { login: "username", apiKey: "your-api-key" }
};

const createElement = (tag, props = {}) => {
  const el = document.createElement(tag);
  const { style, dataset, ..._props } = props;
  Object.assign(el, _props);
  Object.assign(el.dataset, dataset);
  if (typeof style === "string") el.style.cssText = style;
  else Object.assign(el.style, style);
  return el;
};

const GM_fetch = (url, options = {}) => {
  options.data = options.body;
  delete options.body;
  return new Promise((resolve, reject) => {
    GM_xmlhttpRequest({
      url,
      method: "GET",
      ...options,
      onload: response => resolve(response),
      onerror: error => reject(error)
    });
  });
};

const FC = {
  currentProvider: "",
  providerOrigin(provider = this.currentProvider || "Default") {
    const origin = apiProviders[provider];
    if (origin === undefined) throw new Error(`Unknown API provider: ${provider}.`);
    return origin || window.location.origin;
  },
  authHeaders(provider) {
    const credentials = apiCredentials[provider];
    if (!credentials || (!credentials.login && !credentials.apiKey)) return {};
    const { login, apiKey } = credentials;
    if (!login || !apiKey) throw new Error(`Both login and API key are required for ${provider}.`);
    return { Authorization: `Basic ${btoa(`${login}:${apiKey}`)}` };
  },
  addMenu() {
    const typeSelect = document.getElementById("commentary_source_type");
    const select = createElement("select");
    for (let op in apiProviders) select.add(new Option(op, op));
    select.selectedIndex = 0;
    typeSelect.after("  via  ", select);
    typeSelect.value === "Post" && select.classList.add("hidden");
    $(typeSelect).change(() => select.classList.toggle("hidden"));
    $(select).change(e => (this.currentProvider = e.target.value));
  },
  replaceFunction() {
    Danbooru.ArtistCommentary.from_source = async (source, provider, ref) => {
      const providerName = provider || this.currentProvider || "Default";
      const origin = this.providerOrigin(providerName);
      let url = `${origin}/source.json?url=${encodeURIComponent(source)}`;
      if (ref) url += "&ref=" + encodeURIComponent(ref);
      const response = await GM_fetch(url, {
        responseType: "json",
        headers: this.authHeaders(providerName)
      });
      const data = response.response?.artist_commentary;
      return {
        original_title: data?.dtext_title || "",
        original_description: data?.dtext_description || "",
        source: source
      };
    };
  },
  init() {
    this.addMenu();
    this.replaceFunction();
  },
  initialSourceUrl: $("#post_source").val(),
  initialSourceRef: $("#post_referer_url").val(),
  fetchCommentaryOnly: false,
  async fetchSourceData(e) {
    e.preventDefault();
    const sourceUrl = $("#post_source").val().trim();
    const ref = this.initialSourceUrl === sourceUrl ? this.initialSourceRef : null;
    if (/^https?:\/\//.test(sourceUrl)) {
      $(".source-data>:not(svg)").addClass("hidden");
      $(".source-data").addClass("loading");
      try {
        if (this.fetchCommentaryOnly) {
          const resp = await Danbooru.ArtistCommentary.from_source(sourceUrl, e.target.dataset.provider, ref);
          console.log(resp);
          $("#post_artist_commentary_original_title").val(resp.original_title);
          $(".post_artist_commentary_original_description .dtext-editor").get(0).editor.dtext = resp.original_description;
        } else {
          const providerName = e.target.dataset.provider || this.currentProvider || "Default";
          const origin = this.providerOrigin(providerName);
          let url = `${origin}/source.js?url=${encodeURIComponent(sourceUrl)}`;
          if (ref) url += "&ref=" + encodeURIComponent(ref);
          const resp = await GM_fetch(url, {
            headers: {
              "X-Requested-With": "XMLHttpRequest",
              ...this.authHeaders(providerName)
            }
          });
          console.log(resp.responseText);
          const scriptEl = document.createElement("script");
          scriptEl.nonce = Danbooru.Utility.meta("csp-nonce");
          scriptEl.textContent = resp.responseText;
          document.head.appendChild(scriptEl);
          scriptEl.remove();
        }
      } catch (e) {
        Danbooru.Notice.error("Fetching data failed.");
        console.error(e);
      }
      $(".source-data>:not(svg)").removeClass("hidden");
      $(".source-data").removeClass("loading");
    }
  },
  patchSourceDataElement(div) {
    if (div.dataset.patched) return;
    div.dataset.patched = "1";
    const a = div.querySelector("a:first-child");
    a.classList.remove("source-data-fetch");
    a.classList.add("data-fetch-switch");
    a.textContent = this.fetchCommentaryOnly ? "Fetch commentary only" : "Fetch source data";
    let nodes = [];
    for (let i in apiProviders) {
      const span = createElement("span", { textContent: nodes.length > 0 ? " | " : "  [" });
      const ap = createElement("a", { classList: "source-data-fetch-userjs", textContent: i, href: "#", dataset: { provider: i } });
      nodes.push(span, ap);
    }
    a.after(...nodes, createElement("span", { textContent: "]" }));
  },
  initSourceTab() {
    this.replaceFunction();
    let sourceTab = document.querySelector(".tab-panels>.source-tab"),
      sourceDataDiv = sourceTab.querySelector(".source-data");
    if (!sourceDataDiv) {
      let a = createElement("a", { classList: "data-fetch-switch", textContent: "Fetch source data" });
      sourceDataDiv = createElement("div", { classList: "source-data card-outlined p-4 mt-4 mb-4" });
      sourceDataDiv.append(a);
      sourceTab.prepend(sourceDataDiv);
    }
    this.patchSourceDataElement(sourceDataDiv);
    $(document).on("click.danbooru", ".data-fetch-switch", e => {
      e.preventDefault();
      this.fetchCommentaryOnly = !this.fetchCommentaryOnly;
      e.target.textContent = this.fetchCommentaryOnly ? "Fetch commentary only" : "Fetch source data";
    });
    $(document).off("click.danbooru", ".source-data-fetch");
    $(document).on("click.danbooru", ".source-data-fetch-userjs", this.fetchSourceData.bind(this));

    const observer = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(node => node.classList?.contains("source-data") && this.patchSourceDataElement(node))));
    observer.observe(sourceTab, { childList: true, subtree: false });
  }
};

const dataset = document.body.dataset;
if ((dataset.controller === "uploads" || dataset.controller === "upload-media-assets") && dataset.action === "show") FC.initSourceTab();
else
  (cb => {
    if (Danbooru.CurrentUser.data("level") > 35) cb();
    else
      setTimeout(() => {
        if (typeof __bph_loaded === "boolean") {
          if (__bph_loaded) cb();
          else window.addEventListener("BannedContentLoaded", cb);
        } else cb();
      });
  })(() => {
    if (dataset.controller === "posts" && dataset.action === "show") FC.init();
  });
