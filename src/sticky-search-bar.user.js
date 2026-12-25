// ==UserScript==
// @name          Sticky Search Bar
// @author        Sibyl
// @version       1.94
// @icon          https://cdn.jsdelivr.net/gh/notsibyl/danbooru@main/danbooru.svg
// @namespace     https://danbooru.donmai.us/forum_posts?search[creator_id]=817128&search[topic_id]=8502
// @homepageURL   https://github.com/notsibyl/danbooru
// @downloadURL   https://raw.githubusercontent.com/notsibyl/danbooru/refs/heads/main/src/sticky-search-bar.user.js
// @updateURL     https://raw.githubusercontent.com/notsibyl/danbooru/refs/heads/main/src/sticky-search-bar.user.js
// @description   Makes the search bar stick to the top of the page.
// @match         *://*.donmai.us/*
// @exclude-match *://cdn.donmai.us/*
// @run-at        document-end
// ==/UserScript==

const useAcrylicBackground = true;
const alwaysShowSearchBar = true;

const acrylicConfig = `--ssb-blurry:10px;
--ssb-bgcolor:color-mix(in srgb,var(--body-background-color) 80%,transparent);
--ssb-main-menu-bgcolor:color-mix(in srgb,var(--responsive-menu-background-color) 80%,transparent);
--ssb-main-menu-current-bgcolor:color-mix(in srgb,var(--subnav-menu-background-color) 60%,transparent);
--ssb-submenu-bgcolor:color-mix(in srgb, var(--subnav-menu-background-color) 80%,transparent);`

const isMobile = window.matchMedia("(max-width: 660px)").matches;

const createElement = (tag, props = {}) => {
  const el = document.createElement(tag);
  const { style, dataset, ..._props } = props;
  Object.assign(el, _props);
  Object.assign(el.dataset, dataset);
  if (typeof style === "string") el.style.cssText = style;
  else Object.assign(el.style, style);
  return el;
};

const addStyle = css => document.head.appendChild(createElement("style", { textContent: css }));

function main() {
  let searchForm = document.getElementById("search-box-form"),
    searchInput,
    createdByMe = true;
  if (!searchForm && !alwaysShowSearchBar) return;
  if (searchForm) {
    createdByMe = false;
    searchInput = document.getElementById("tags");
  } else {
    searchForm = createElement("form", { id: "search-box-form", className: "flex", action: "/posts", "accept-charset": "UTF-8", method: "get" });
    searchInput = createElement("input", {
      type: "text",
      name: "tags",
      id: "tags",
      className: "flex-auto ui-autocomplete-input",
      autocapitalize: "none",
      autocomplete: "off",
      title: "Shortcut is q",
      dataset: {
        shortcut: "q",
        autocomplete: "tag-query"
      }
    });
    searchForm.append(searchInput);
    const iconUri = document.querySelector("a#close-notice-link use").href.baseVal.split("#")[0];
    searchForm.insertAdjacentHTML(
      "beforeend",
      `<button id="search-box-submit" type="submit"><svg class="icon svg-icon search-icon" viewBox="0 0 512 512"><use fill="currentColor" href="${iconUri}#search"></use></svg></button>`
    );
  }
  let header = document.getElementById("top"),
    div = createElement("div", { id: "search-header" });
  document.body.insertBefore(div, header);
  div.appendChild(searchForm);
  document.getElementById("app-name").remove();
  document.getElementById("search-box")?.remove();
  document.querySelector('#post-sections a[href="#search-box"]')?.remove();
  $(() => {
    if (createdByMe && !$(searchInput).autocomplete("instance")) new Danbooru.Autocomplete(searchInput, "tag_query");
    $(searchInput).autocomplete("option", "appendTo", "#search-header");
  });
  const acrylicCss = useAcrylicBackground
    ? `body{${acrylicConfig}& #search-header{backdrop-filter:blur(var(--ssb-blurry));background-color:var(--ssb-bgcolor)}@media screen and (width<=660px){& #top{background-color:#0000}& #main-menu{backdrop-filter:blur(var(--ssb-blurry));background-color:var(--ssb-main-menu-bgcolor);& .current{background-color:var(--ssb-main-menu-current-bgcolor)}}& #subnav-menu{backdrop-filter:blur(var(--ssb-blurry));background-color:var(--ssb-submenu-bgcolor)}}}` : "#search-header{background-color:var(--body-background-color)}";
  // Note box zIndex: 100
  addStyle(`body{height:unset;min-height:100%}#search-header{z-index:101;position:sticky;top:0}#search-box-form{width:50vw;min-width:180px;margin:0 30px;padding:.5rem 0;& input{height:26px}& button{border-left:none;border-radius:0;align-items:center;padding:2px 10px;display:inline-flex}}#app-name-header{display:none}#notice{top:calc(1rem + 26px)}#main-menu a{outline-offset:-1px}header#top{&,&>nav{margin-top:0!important}}@media screen and (width<=660px){header#top{z-index:101;position:sticky;top:calc(26px + 1.5rem);overflow:visible;&:before,&:after{display:none!important}&>div{margin:0;display:block;&>a{position:absolute;top:calc(-23.5px - 1rem);right:.5rem}}}#app-name-header{display:block;position:absolute;top:calc(-28px - 1rem);left:.5rem}#search-box-form{width:70vw;margin:0 auto;padding:.75rem 0;transition:width .2s;&:focus-within{width:90vw}& input#tags{min-width:180px}}#search-header{&:focus-within{z-index:102}& .ui-menu{width:70vw!important}}#notice{top:calc(1.5rem + 26px)}}${acrylicCss}`);
  document.getElementById("app-logo").addEventListener("click", e => {
    e.preventDefault();
    e.currentTarget.blur();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  searchInput.addEventListener("keydown", e => {
    if (e.altKey && e.key === "Enter") {
      e.preventDefault();
      const query = encodeURIComponent(searchInput.value.trim());
      if (query) {
        const searchUrl = `/posts?tags=${query}`;
        window.open(searchUrl, "_blank");
      }
    }
  });
}

const dataset = document.body.dataset;

if (dataset.action !== "error" && dataset.controller !== "static") main();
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
  })(() => dataset.action === "show" && dataset.controller === "posts" && main());
