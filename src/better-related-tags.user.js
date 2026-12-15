// ==UserScript==
// @name          Better Related Tags
// @author        Sibyl
// @version       1.6
// @icon          https://cdn.jsdelivr.net/gh/notsibyl/danbooru@main/danbooru.svg
// @namespace     https://danbooru.donmai.us/forum_posts?search[creator_id]=817128&search[topic_id]=8502
// @homepageURL   https://github.com/notsibyl/danbooru
// @downloadURL   https://raw.githubusercontent.com/notsibyl/danbooru/refs/heads/main/src/better-related-tags.user.js
// @updateURL     https://raw.githubusercontent.com/notsibyl/danbooru/refs/heads/main/src/better-related-tags.user.js
// @match         *://*.donmai.us/*
// @exclude-match *://cdn.donmai.us/*
// @grant         none
// @run-at        document-end
// ==/UserScript==

const createElement = (tag, props = {}) => {
  const el = document.createElement(tag);
  const { style, dataset, ..._props } = props;
  Object.assign(el, _props);
  Object.assign(el.dataset, dataset);
  if (typeof style === "string") el.style.cssText = style;
  else Object.assign(el.style, style);
  return el;
};

function main() {
  document.head.appendChild(createElement("style", { textContent: ".related-tags-header .svg-icon{flex-shrink:0}" }));

  Object.defineProperty(Danbooru.TagEditor.prototype, "currentTag", {
    get() {
      let { value, selectionStart: start, selectionEnd: end } = this.textarea;
      let n = value.length;

      if (start === end && start === n && /\S/.test(value)) {
        start--;
        end--;
      }

      let selected = value.slice(start, end);
      let hasWord = /\S/.test(selected);
      let a, b;

      if (hasWord) {
        a = start + 1;
        while (a > 0 && !/\s/.test(value[a - 1])) a--;
        b = end - 1;
        while (b < n && !/\s/.test(value[b])) b++;
      } else {
        a = start;
        while (a > 0 && /\s/.test(value[a])) a--;
        while (a > 0 && !/\s/.test(value[a - 1])) a--;
        b = a;
        while (b < n && /\s/.test(value[b])) b++;
        while (b < n && !/\s/.test(value[b])) b++;
      }

      return value.slice(a, b).trim().replace(/\s+/g, " ");
    }
  });

  Danbooru.RelatedTag.update_current_tag = function () {
    let current_tag = Danbooru.TagEditor.find().currentTag.trim();
    if (current_tag) {
      $(".general-related-tags-column").removeClass("hidden");
      $(".related-tags-current-tag").show().text(current_tag);
      $(".related-tags-current-tag").attr("href", `/posts?tags=${encodeURIComponent(current_tag)}`);
    }
  };

  setTimeout(() => $(document).off("click.danbooru.relatedTags", "#post_tag_string"), 50);
  // Click events can be replaced with selectionchange
  $(document).on("selectionchange.danbooru.relatedTags", "#post_tag_string", Danbooru.RelatedTag.update_current_tag);

  const tip = document.querySelector("div.post_tag_string span.hint>.desktop-only");
  if (tip) {
    const a = createElement("a", { classList: "cursor-pointer desktop-only", textContent: "View current tag(s) in related tags page »", href: "#" });
    tip.append(createElement("br"));
    tip.after(a);
    a.addEventListener("click", e => {
      e.preventDefault();
      const currentTag = Danbooru.RelatedTag.current_tag();
      const url = `/related_tag?search%5Border%5D=Overlap&search%5Bquery%5D=${encodeURIComponent(current_tag)}`;
      if (currentTag) window.open(url);
    });
  }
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
  })(() => {
    if (dataset.controller === "posts" && dataset.action === "show") main();
  });
