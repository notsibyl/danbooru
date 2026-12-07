// ==UserScript==
// @name          More Tooltips
// @author        Sibyl
// @version       2.91
// @icon          https://cdn.jsdelivr.net/gh/notsibyl/danbooru@main/danbooru.svg
// @namespace     https://danbooru.donmai.us/forum_posts?search[creator_id]=817128&search[topic_id]=8502
// @homepageURL   https://github.com/notsibyl/danbooru
// @downloadURL   https://raw.githubusercontent.com/notsibyl/danbooru/refs/heads/main/src/more-tooltips.user.js
// @updateURL     https://raw.githubusercontent.com/notsibyl/danbooru/refs/heads/main/src/more-tooltips.user.js
// @match         *://*.donmai.us/*
// @exclude-match *://cdn.donmai.us/*
// @grant         none
// @run-at        document-end
// ==/UserScript==

// Media assets preview settings
const ASSET_PREVIEW_SIZE = 360; // 180, 720
const DISPLAY_IMAGE_HEIGHT = 240;

const Utils = {
  createElement: (tag, props = {}) => {
    const el = document.createElement(tag);
    const { style, dataset, ..._props } = props;
    Object.assign(el, _props);
    Object.assign(el.dataset, dataset);
    if (typeof style === "string") el.style.cssText = style;
    else Object.assign(el.style, style);
    return el;
  },
  addStyle: css => document.head.appendChild(Utils.createElement("style", { textContent: css }))
};

const Booru = {
  postId: document.body.dataset.postId,
  isMobile: window.matchMedia("(max-width: 660px)").matches,
  numerToHumanCount: n => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1, maximumSignificantDigits: 2 }).format(n).replace("K", "k"),
  numberToHumanSize: bytes => {
    if (bytes === 0) return "0 Bytes";
    else if (bytes === 1) return "1 Byte";
    const units = ["Bytes", "KB", "MB", "GB"];
    const k = 1024;
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const value = bytes / Math.pow(k, i);
    return `${Number.parseFloat(value.toPrecision(3))} ${units[i]}`;
  },
  secondsToClock(totalSeconds) {
    const seconds = Math.floor(totalSeconds);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
  },
  BPHLoaded(cb) {
    if (Danbooru.CurrentUser.data("level") > 35) cb();
    else
      setTimeout(() => {
        if (typeof __bph_loaded === "boolean") {
          if (__bph_loaded) cb();
          else window.addEventListener("BannedContentLoaded", cb);
        } else cb();
      });
  }
};

const TooltipHelper = {
  initialize() {
    Utils.addStyle(
      `.stt-bubble,.stt-bubble>.stt-arrow{-webkit-box-sizing:border-box;-moz-box-sizing:border-box;box-sizing:border-box}.stt-bubble{--stt-bgcolor:var(--post-tooltip-background-color);--stt-title-bgcolor:var(--post-tooltip-header-background-color);--stt-arrow-color:var(--stt-bgcolor);background:var(--stt-bgcolor);border:1px solid var(--post-tooltip-border-color);position:absolute;text-align:center;border-radius:4px;z-index:9999;box-shadow:var(--shadow-lg)}.stt-bubble .stt-title{background:var(--stt-title-bgcolor);font-size:10px;border-radius:3px 3px 0 0}.stt-content{word-wrap:break-word;padding:.5em}.stt-bubble>.stt-arrow{position:absolute;border-width:0;pointer-events:none;left:50%;margin-left:0}.stt-bubble>.stt-arrow::after,.stt-bubble>.stt-arrow::before{content:'';position:absolute;left:0;border-style:solid;border-color:transparent}.stt-bubble.top>.stt-arrow{top:100%}.stt-bubble.top>.stt-arrow::before{top:0;border-width:7px 7px 0;border-top-color:var(--stt-arrow-color)}.stt-bubble.top>.stt-arrow::after{top:1px;border-width:7px 7px 0;border-top-color:var(--post-tooltip-border-color);z-index:-1}.stt-bubble.bottom>.stt-arrow{bottom:100%}.stt-bubble.bottom>.stt-arrow::before{bottom:0;border-width:0 7px 7px;border-bottom-color:var(--stt-arrow-color)}.stt-bubble.bottom>.stt-arrow::after{bottom:1px;border-width:0 7px 7px;border-bottom-color:var(--post-tooltip-border-color);z-index:-1}` +
        `.stt-content>div.artist-info{display:flex;flex-direction:column}.stt-content>div.artist-info>ul{max-height:240px;padding-right:.2rem;margin-bottom:.3rem;text-align:left}.stt-content>div.artist-info li{line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.stt-bubble div.artist-info>p:last-of-type{display:inline-block;text-align:left;margin:0}.stt-content>div.artist-info>p>span:last-of-type{float:right;margin-right:.3rem;color:var(--muted-text-color)}` +
        ".stt-bubble:has(.stt-table){z-index:1}.stt-table{margin-right:.2rem}.stt-table thead tr{border-bottom:2px solid var(--table-header-border-color)}.stt-table tbody tr:not(:last-child){border-bottom:1px solid var(--table-row-border-color)}.stt-table tbody tr:hover{background:var(--table-row-hover-background)}.stt-table tr:nth-child(2n){background:var(--table-even-row-background)}.stt-table :is(td,th){line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:120px;padding-right:.5rem}.stt-table th{text-align:center;user-select:none}" +
        "table.stt-favgroup-table td,table.stt-favgroup-table th:first-child{text-align:left}" +
        '.categorized-tag-list>h3:has(+ul:not(:has(.tag-diff-view-removed:not(.tag-diff-view-hidden)))),.categorized-tag-list>ul:not(:has(.tag-diff-view-removed:not(.tag-diff-view-hidden))){display:none}.stt-tdv tr.tdv-added.tdv-selected,.stt-tdv tr.tdv-added:hover,.tag-diff-view-added,.tag-diff-view-removed.tag-diff-view-reversed,.tag-diff-view-unchanged.tag-diff-view-added{background-color:var(--wiki-page-versions-diff-ins-background)}.tag-diff-view-added:hover{background-color:color-mix(in srgb, var(--wiki-page-versions-diff-ins-background) 80%, #fff)}.stt-tdv tr.tdv-removed.tdv-selected,.stt-tdv tr.tdv-removed:hover,.tag-diff-view-added.tag-diff-view-reversed,.tag-diff-view-removed,.tag-diff-view-unchanged.tag-diff-view-removed{background-color:var(--wiki-page-versions-diff-del-background)}.tag-diff-view-removed:hover{background-color:color-mix(in srgb, var(--wiki-page-versions-diff-del-background) 80%, #fff)}.stt-tdv tr.tdv-first.tdv-selected,.tag-diff-view-first,.tag-diff-view-unchanged{background-color:var(--default-border-color)}.tag-diff-view-first:hover,.tag-diff-view-unchanged:hover{background-color:color-mix(in srgb, var(--default-border-color) 80%, #fff)}.tag-diff-view-dimmed{opacity:.3}.tag-diff-view.tag-diff-view-hidden{background-color:unset}.tag-diff-view-removed.tag-diff-view-hidden{display:none}.stt-tdv{& tr:not(.tdv-elipsis){cursor:alias}& tr.tdv-elipsis{cursor:pointer}& .stt-tdv a.user{display:unset}& [data-parent],& [data-rating],& .tdv-diff-col{text-align:center}& .tdv-ver-col{text-align:right}& .tdv-usr-col,& .tdv-src-col{text-align:left}& td[data-rating]{padding-left:.5rem}}.stt-table.stt-tdv .tdv-selected{background:var(--table-row-hover-background)}.tdv-elipsis td{color:var(--muted-text-color);font-style:italic;text-align:center!important}.tdv-added span{color:var(--forum-topic-status-approved-color)}.tdv-removed span{color:var(--forum-topic-status-new-color)}:is(#post-info-rating.tag-diff-view,.stt-tdv){& :is([data-rating=""],[data-rating=\?]){color:var(--muted-text-color)}& [data-rating=g]{color:var(--meta-tag-color)}& [data-rating=s]{color:var(--copyright-tag-color)}& [data-rating=q]{color:var(--character-tag-color)}& [data-rating=e]{color:var(--meta-tag-color)}}'
    );

    // Simple Tooltip v1.0.14 - Forked from [tipso](https://github.com/object505/tipso)
    // prettier-ignore
    ((t,e)=>{const s="stt",i={background:null,titleBackground:null,titleContent:"",width:200,offsetX:0,absoluteY:0,content:null,fetchContentUrl:null,fetchContentBuffer:0,contentElementId:null,useTitle:!1,templateEngineFunc:null,onBeforeShow:null,onShow:null,onHide:null,trigger:"hover"};let n=null,o=0;class h{constructor(n,h){this.element=n,this.$element=t(this.element),this.doc=t(document),this.win=t(e),this.settings={...i,...h,...this.$element.data("stt")},this._title=this.$element.attr("title"),this.mode="hide",this._id=++o,this._ns=`${s}_${this._id}`,this.init()}init(){const t=this.$element;t.addClass("stt-style").removeAttr("title");let e=null,s=null;"hover"===this.settings.trigger&&(t.on(`mouseenter.${this._ns}`,(t=>{t.ctrlKey||t.altKey||(clearTimeout(e),clearTimeout(s),s=setTimeout((()=>this.show()),150))})).on(`mouseleave.${this._ns}`,(()=>{clearTimeout(e),clearTimeout(s),e=setTimeout((()=>this.hide()),150),this.tooltip().on(`mouseenter.${this._ns}`,(()=>{this.mode="tooltipHover"})).on(`mouseleave.${this._ns}`,(()=>{this.mode="show",clearTimeout(e),e=setTimeout((()=>this.hide()),150)})).on(`contextmenu.${this._ns}`,(()=>{this.isContextMenuOpen=!0,this.win.on(`mouseenter.${this._ns}`,(t=>{this.tooltip()[0].contains(t.target)||(this.isContextMenuOpen=!1,this.mode="show",this.hide())}))}))})),this.element.matches(":hover")&&this.show()),this.settings.fetchContentUrl&&(this.fetchContent=null)}tooltip(){return this.stt_bubble||(this.stt_bubble=t('<div class="stt-bubble"><div class="stt-title"></div><div class="stt-content"></div><div class="stt-arrow"></div></div>')),this.stt_bubble}async show(){n&&n!==this&&n.hide(!0),n=this;const t=this.tooltip(),e=this.win;if("function"==typeof this.settings.onBeforeShow&&this.settings.onBeforeShow(this.$element,this.element,this),t.css({"--stt-bgcolor":this.settings.background,"--stt-title-bgcolor":this.settings.titleBackground,width:this.settings.width||200}),this.mode="show",t.find(".stt-content").html(await this.content()),t.find(".stt-title").html(this.titleContent()),l(this),e.on(`resize.${this._ns}`,(()=>l(this))),clearTimeout(this.timeout),"hide"===this.mode)return this.hide(!0);this.timeout=setTimeout((()=>{t.appendTo("body").stop(!0,!0).fadeIn(200,(()=>{"function"==typeof this.settings.onShow&&this.settings.onShow(this.$element,this.element,this)})),"manual"===this.settings.trigger&&setTimeout((()=>{e.on(`click.${this._ns}`,(e=>{t[0].contains(e.target)||this.$element[0].contains(e.target)||this.hide(!0)}))}),0)}),200)}hide(t=!1){const e=this.tooltip(),s=t?0:50;clearTimeout(this.timeout),this.timeout=setTimeout((()=>{"tooltipHover"===this.mode||this.isContextMenuOpen||e.stop(!0,!0).fadeOut(200,(()=>{e.remove(),"function"==typeof this.settings.onHide&&"show"===this.mode&&this.settings.onHide(this.$element,this.element,this),this.mode="hide",this.win.off(`.${this._ns}`),n===this&&(n=null)}))}),s)}close(){this.hide(!0)}destroy(){this.$element.off(`.${this._ns}`).removeData(s).removeClass("stt-style").attr("title",this._title),this.win.off(`.${this._ns}`)}titleContent(){return this.settings.titleContent||this.$element.data("stt-title")}async content(){let e;return this.settings.fetchContentUrl?this._fetchContent?e=this._fetchContent:(e=await(await fetch(this.settings.fetchContentUrl)).text(),this.settings.fetchContentBuffer>0?(this._fetchContent=e,setTimeout((()=>{this._fetchContent=null}),this.settings.fetchContentBuffer)):this._fetchContent=null):e=this.settings.contentElementId?t(`#${this.settings.contentElementId}`).text():this.settings.content?this.settings.content:this.settings.useTitle?this._title:this.$element.data("stt"),this.settings.templateEngineFunc&&(e=this.settings.templateEngineFunc(e,this)),e}update(t,e){if(!e)return this.settings[t];this.settings[t]=e}}function l(e){const s=e.tooltip(),i=e.$element,n=t(window);let{width:o,height:h}=function(t){const e=t.clone().css("visibility","hidden").appendTo("body"),s=e.outerHeight(),i=e.outerWidth();return e.remove(),{width:i,height:s}}(s),l=i.offset().left+i.outerWidth()/2-o/2+e.settings.offsetX,r=i.offset().top-h-10-e.settings.absoluteY;const c=e.titleContent()?"var(--stt-title-bgcolor)":"var(--stt-bgcolor)";if(s.find(".stt-arrow").css({marginLeft:-7,marginTop:""}),r<n.scrollTop()?(r=i.offset().top+i.outerHeight()+10+e.settings.absoluteY,s.css({"--stt-arrow-color":c}).removeClass("top bottom").addClass("bottom")):s.css({"--stt-arrow-color":"var(--stt-bgcolor)"}).removeClass("top bottom").addClass("top"),l<n.scrollLeft()&&(s.find(".stt-arrow").css({marginLeft:l-7}),l=10),l+o>n.innerWidth()){const t=n.innerWidth()-(l+o);s.find(".stt-arrow").css({marginLeft:-t-7,marginTop:""}),l+=t-10}s.css({left:l,top:r})}t.fn[s]=function(e){if("object"==typeof e||void 0===e)return this.each((function(){t.data(this,`plugin_${s}`)||t.data(this,`plugin_${s}`,new h(this,e))}));if("string"==typeof e&&"_"!==e[0]&&"init"!==e){let i;return this.each((function(){const n=t.data(this,`plugin_${s}`);n instanceof h&&"function"==typeof n[e]&&(i=n[e].apply(n,Array.prototype.slice.call(arguments,1))),"destroy"===e&&t.data(this,`plugin_${s}`,null)})),void 0!==i?i:this}}})(jQuery,"undefined"!=typeof unsafeWindow&&unsafeWindow&&unsafeWindow!==window?unsafeWindow:window)

    this.bindTooltipsToElements();
    this.hookDtextPreview();
  },
  globalTooltipConfig: [
    {
      selector: ".tag-type-1 a, a.dtext-wiki-link.tag-type-1, a.dtext-artist-id-link",
      options: {
        width: 360,
        fetchContentBuffer: 15e3,
        onBeforeShow: (_, el, instance) => {
          const url = new URL(el.href);
          const artist = url.searchParams.get("name") || url.searchParams.get("tags");
          if (artist) {
            return instance.update("fetchContentUrl", `/artists/show_or_new?name=${artist}`);
          } else if (url.pathname.startsWith("/artists/")) {
            const uid = url.pathname.slice(9);
            if (/^\d+$/.test(uid)) {
              return instance.update("fetchContentUrl", `/artists/${uid}`);
            }
          }
          instance.destroy();
        },
        templateEngineFunc: content => {
          const doc = new DOMParser().parseFromString(content, "text/html");
          const uid = doc.body.dataset.artistId;
          const name = doc.querySelector("a.tag-type-1")?.innerText?.replace(/ /g, "_");
          const count = doc.querySelector("div#a-show span.post-count")?.innerText;
          let p = `<p><a target="_blank" href="/artists/${uid}/edit">Edit</a>`;
          if (uid === "null") p = `<p><a target="_blank" href="/artists/new?artist%5Bname%5D=${name}">Create New</a>`;
          p += `&nbsp;|&nbsp;<a target="_blank" href="/post_versions?search%5Bchanged_tags%5D=${name}">Post Changes</a>&nbsp;|&nbsp;<a target="_blank" href="/reports/posts?search%5Bfrom%5D=2005-05-23&search%5Bgroup%5D=uploader&search%5Bgroup_limit%5D=200&search%5Bmode%5D=table&search%5Btags%5D=${name}">Uploaders</a><span>`;
          if (count) p += `<a target="_blank" class="inactive-link" href="/posts?tags=status%3Aany+${name}">${count}</a>`;
          if (uid !== "null") p += `,&nbsp;<a target="_blank" class="inactive-link" href="/artist_versions?search%5Bartist_id%5D=${uid}">0</a></span>`;
          p += "</p>";
          const ul = doc.querySelector("div#a-show > *:not(.artist-wiki):not(.recent-posts) ul:not(#blacklist-list)");
          if (ul) {
            ul.classList.add("thin-scrollbar", "text-xs");
            let lis = ul.children;
            let activeCount = Array.prototype.filter.call(lis, li => !li.children[1].classList.contains("inactive-artist-url")).length;
            ul.querySelectorAll("a").forEach(a => a.setAttribute("target", "_blank"));
            return `<div class="artist-info">${ul.outerHTML}${p.replace(">0</a></span>", `>${activeCount}/${lis.length}</a></span>`)}</div>`;
          } else if (!name) {
            const p = doc.querySelector("div#page>p").textContent;
            return `<div class="artist-info"><p class="m-0 py-1 text-sm" style="text-align:center"><i>${p}</i></p></div>`;
          } else {
            const text = uid === "null" ? "No artist entry yet" : "No URLs yet";
            return `<div class="artist-info"><p class="m-0 py-1 text-sm"><i>${text}</i></p>${p}</div>`;
          }
        }
      }
    },
    {
      selector: "a.dtext-media-asset-id-link",
      options: {
        width: "auto",
        fetchContentBuffer: 15e3,
        onBeforeShow(_, el, instance) {
          const assetId = el.innerText.split("#")?.[1];
          if (assetId && /^\d+$/.test(assetId)) {
            instance.tooltip().css({ "min-width": "max-content" });
            instance.tooltip().find(".stt-title").css({
              padding: "0 1rem",
              display: "flex",
              "flex-direction": "row",
              "justify-content": "center",
              "align-items": "center",
              gap: ".2rem",
              height: "1.3rem"
            });
            return instance.update("fetchContentUrl", `/media_assets/${assetId}.json?only=md5,file_ext,file_size,image_width,image_height,duration,variants,post[id]`);
          }
          instance.destroy();
        },
        templateEngineFunc: (content, instance) => {
          let { md5, file_ext, file_size, image_width, image_height, duration, variants, post, error, message } = JSON.parse(content);
          file_size = Booru.numberToHumanSize(file_size);
          duration = duration ? ` (${Booru.secondsToClock(duration)})` : "";
          let title = '<a target="_blank" class="inactive-link text-xs"';
          let meta = `${file_size} .${file_ext}, ${image_width}×${image_height}${duration}`;
          if (md5) {
            const url = variants.filter(s => s.type === "original")[0].url;
            title += ` href="${url}">${meta}`;
          } else title += error ? `>Error: ${error}` : `><s>${meta}</s>`;
          title += "</a>";
          const postId = post?.id;
          if (postId) {
            let src = md5
              ? "https://cdn.donmai.us/original/10/97/1097ebd471c28b70b4181f2dc1d44ca6.webp"
              : "https://cdn.donmai.us/original/69/3b/693ba3d904804b7e26ad1b0d831e64c9.png";
            title += `&nbsp;<a target="_blank" href="/posts/${postId}"><img class="icon h-3" src="${src}"></a>`;
          }
          instance.update("titleContent", title);
          if (!md5) return `<p class="m-0 py-1 text-sm"><i>${message || "Image unavailable."}</i></p>`;
          else {
            const { url, height } = variants.filter(s => s.type.startsWith(String(ASSET_PREVIEW_SIZE)))[0];
            return `<div class="stt-preview-container"><img style="height:${Math.min(DISPLAY_IMAGE_HEIGHT, height)}px" src="${url}"></div>`;
          }
        }
      }
    }
  ],
  bindTooltipsToElements(container = document) {
    this.globalTooltipConfig.forEach(({ selector, options }) => {
      $(selector).each(function () {
        if (!$.data(this, "plugin_stt")) {
          $(this).stt(options);
        }
      });
    });
    Booru.isMobile && this.clickFixer(container);
  },
  hookDtextPreview() {
    const fn = Danbooru.DTextEditor.prototype.html,
      that = this;
    Danbooru.DTextEditor.prototype.html = async function () {
      const html = await fn.apply(this, arguments);
      setTimeout(() => that.bindTooltipsToElements(arguments[3]));
      return html;
    };
  },
  initFavgroupCountTooltip() {
    const postId = Booru.postId;
    fetch("/favorite_groups.json?only=id,name,creator&limit=100&search%5Bpost_ids_include_all%5D=" + postId)
      .then(resp => resp.json())
      .then(json => {
        if (Array.isArray(json)) {
          let len = json.length;
          len = len === 100 ? len + "+" : len;
          if (len !== 0)
            document
              .getElementById("post-info-favorites")
              ?.insertAdjacentHTML(
                "afterend",
                `<li id="post-info-favgroups">Favgroups: <a href="/favorite_groups?search%5Bpost_ids_include_all%5D=${postId}" target="_blank">${len}</a></li>`
              );
          $("li#post-info-favgroups > a").stt({
            width: "auto",
            content: json,
            fetchContentBuffer: 15e3,
            templateEngineFunc: (content, instance) => {
              instance.tooltip().find(".stt-content").css({
                overflow: "hidden auto",
                "max-height": "240px",
                "overscroll-behavior-x": "contain",
                "scrollbar-width": "thin"
              });
              let html = '<table class="stt-table stt-favgroup-table text-xs"><thead><tr><th>Group</th><th>User</th></tr></thead><tbody>';
              for (let {
                id,
                name,
                creator: { id: uid, level_string, name: un, level }
              } of content) {
                html += `<tr><td><a href="/favorite_groups/${id}" target="_blank">${name}</a></td><td><a class="user user-${level_string.toLowerCase()}"  data-user-id="${uid}" data-user-name="${un}" data-user-level="${level}" href="/users/${uid}" target="_blank">${un}</a></td></tr>`;
              }
              html += "</tbody></table>";
              return html;
            }
          });
          Booru.isMobile && this.clickFixer("li#post-info-favgroups");
        }
      });
  },
  clickFixer(container, selector = ".post-score>a,.post-favcount>a,a.stt-style") {
    $(container)
      .find(selector)
      .on("click", function (event) {
        const $el = $(this);
        if (!$el.data("focused")) {
          event.preventDefault();
          $el.data("focused", "1");
          $el.one("blur", () => $el.removeData("focused"));
        }
      });
  }
};

const TagListManager = {
  CAT: {
    0: "General",
    1: "Artist",
    3: "Copyright",
    4: "Character",
    5: "Meta"
  },
  async fetchTagData(tagSet, tagData = {}) {
    const chunkSize = 1000;
    const tagArray = [...tagSet];
    let tagDataArray = [];
    for (let i = 0; i < tagArray.length; i += chunkSize) {
      const chunk = tagArray.slice(i, i + chunkSize);
      const params = new URLSearchParams({
        _method: "get",
        limit: chunkSize,
        only: "name,post_count,category,is_deprecated,antecedent_implications[status,consequent_name]"
      });
      chunk.forEach(tag => params.append("search[name_array][]", tag));
      const resp = await (
        await fetch("/tags.json", {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
          },
          method: "POST",
          body: params.toString()
        })
      ).json();
      tagDataArray = tagDataArray.concat(resp);
    }
    const nextTagSet = new Set();
    const currentTagData = {};
    for (const tag of tagDataArray) currentTagData[tag.name] = tag;
    for (const tagName of tagArray) {
      const tag = currentTagData[tagName] ?? {
        name: tagName,
        post_count: 0,
        category: 0,
        is_deprecated: false,
        unknown: true
      };
      tagData[tagName] = tag;
    }
    for (let tag in tagData) {
      const { antecedent_implications: ais, category } = tagData[tag];
      if (category > 1 && ais) {
        ais.forEach(ai => {
          if (ai.status === "active" && !tagData[ai.consequent_name]) nextTagSet.add(ai.consequent_name);
        });
      }
    }
    if (nextTagSet.size) return this.fetchTagData(nextTagSet, tagData);
    return tagData;
  },
  createTagElement({ name, category, is_deprecated, post_count }, level = 0) {
    const li = Utils.createElement("li", {
      classList: `flex tag-type-${category}${level ? " tag-nesting-level-" + level : ""}`,
      dataset: { tagName: name, isDeprecated: is_deprecated }
    });
    const spanQ = Utils.createElement("span", { classList: "mr-2" });
    const href = category === 1 ? `/artists/show_or_new?name=${name}` : `/wiki_pages/${/^\d+$/.test(name) ? "~" : ""}${name}`;
    spanQ.append(Utils.createElement("a", { classList: "wiki-link", href, textContent: "?" }));
    li.append(spanQ);
    if (level)
      li.append(
        Utils.createElement("span", {
          classList: "nested-tag-icon text-muted select-none mr-1",
          style: `margin-left: ${0.75 * (level - 1)}rem`,
          textContent: "↳"
        })
      );
    const span = Utils.createElement("span");
    const tag = Utils.createElement("a", { classList: "search-tag", href: `/posts?tags=${name}`, textContent: name.replace(/_/g, " ") });
    const count = Utils.createElement("span", { classList: "post-count", title: `${post_count}`, textContent: Booru.numerToHumanCount(post_count) });
    span.append(tag, " ", count);
    li.append(span);
    return li;
  },
  insertTagElements(tagList, tagsToInsertData, overwrite = true, requiredTags, newLineHandler) {
    const categorizedTagMap = {};
    const getNestLevel = li => Number(Array.prototype.find.call(li.classList, n => n.startsWith("tag-nesting-level-"))?.slice(-1));
    tagList.querySelectorAll("li").forEach(li => {
      const cat = Array.prototype.find.call(li.classList, n => n.startsWith("tag-type-")).slice(-1);
      if (!categorizedTagMap[cat]) categorizedTagMap[cat] = {};
      let level = getNestLevel(li),
        compareRef = li.dataset.tagName;
      if (level) {
        let i = level,
          prevLi = li;
        while (i > 0) {
          prevLi = prevLi.previousElementSibling;
          const prevLevel = getNestLevel(prevLi) || 0;
          if (prevLevel < i) {
            compareRef = `${prevLi.dataset.tagName},${compareRef}`;
            i--;
          }
        }
      }
      categorizedTagMap[cat][compareRef] = li;
    });

    if (!requiredTags) requiredTags = Object.keys(tagsToInsertData);
    const getAllNestedTagLines = (tagName, implications, compareRef, level = 1) => {
      let lines = [];
      implications?.forEach(({ status, consequent_name }) => {
        if (status === "active") {
          compareRef = `${consequent_name},${compareRef}`;
          const nextImplications = tagsToInsertData[consequent_name].antecedent_implications;
          if (nextImplications.length) lines = lines.concat(getAllNestedTagLines(tagName, nextImplications, compareRef, level + 1));
          else lines.push({ tagName, level, compareRef }, { tagName: consequent_name, level: 0, compareRef: consequent_name });
        }
      });
      return lines;
    };
    const addToCategorizedTagMap = (li, compareRef, cat) => {
      const oldLi = categorizedTagMap[cat][compareRef];
      if (overwrite && oldLi) oldLi.remove();
      if (!oldLi || overwrite) {
        categorizedTagMap[cat][compareRef] = li;
      }
    };
    for (const tag of requiredTags) {
      const data = tagsToInsertData[tag];
      const { antecedent_implications: ais, category } = data;
      if (!categorizedTagMap[category]) {
        categorizedTagMap[category] = {};
      }
      if (category > 1 && ais?.length) {
        const lines = getAllNestedTagLines(tag, ais, tag);
        if (lines.length) {
          lines.forEach(line => {
            const currentTag = line.tagName;
            if (requiredTags.indexOf(currentTag) > -1 && currentTag !== tag) return;
            const li = this.createTagElement(tagsToInsertData[currentTag], line.level);
            typeof newLineHandler === "function" && newLineHandler(li);
            addToCategorizedTagMap(li, line.compareRef, category);
          });
          continue;
        }
      }
      const li = this.createTagElement(data);
      typeof newLineHandler === "function" && newLineHandler(li);
      addToCategorizedTagMap(li, tag, category);
    }
    [1, 3, 4, 0, 5].forEach(cat => {
      const className = `${this.CAT[cat].toLowerCase()}-tag-list`;
      const tagMap = categorizedTagMap[cat];
      if (!tagMap) return;
      let h3 = tagList.querySelector(`h3.${className}`),
        ul = tagList.querySelector(`ul.${className}`);
      if (!ul) {
        h3 = Utils.createElement("h3", { classList: className, textContent: this.CAT[cat] });
        ul = Utils.createElement("ul", { classList: className });
      }
      Object.keys(tagMap)
        .sort()
        .forEach(ref => ul.append(tagMap[ref]));
      tagList.append(h3, ul);
    });
    return tagList;
  }
};

const TagDiffView = (() => {
  const TDV = {
    TAG_STATUS: {
      added: 1,
      unchanged: 0,
      removed: -1
    },
    completed: false,
    mode: 0
  };

  TDV.VERSION_CACHE = [];
  TDV.TAG_CACHE = {};
  TDV.TAG_HISTORY = {};
  TDV.RATING_HISTORY = [];
  TDV.VERSION_COUNT = 0;

  TDV.initialize = async function () {
    this.postId = document.body?.dataset.postId || document.head.querySelector("meta[name='post-id']").getAttribute("content");
    this.tagList = document.querySelector("section#tag-list>div.categorized-tag-list");
    // Add version element
    await this.fetchVersionData();
    if (this.VERSION_COUNT > 1) {
      this.classifyVersionData();
      this.applyDiff();
      this.insertTagElements();
      this.showDiff();
      this.showVersionCount();
      this.loadTooltip();
      this.mode = 1;
      this.tagList.addEventListener("click", async e => {
        let el = e.target;
        if (el.tagName !== "LI" && el.parentElement.tagName === "LI") el = el.parentElement;
        if (!this.locked && el.classList.contains("tag-diff-view") && !el.classList.contains("tag-diff-view-hidden")) await $(el).stt("show");
      });
    }
  };

  TDV.showVersionCount = function () {
    const { version, updated_at } = this.VERSION_CACHE[0];
    const li = Utils.createElement("li", { id: "post-info-version", title: `Latest update: ${updated_at}` });
    const a1 = Utils.createElement("a", { href: `/post_versions?search%5Bpost_id%5D=${this.postId}`, target: "_blank", textContent: version });
    const a2 = Utils.createElement("a", { href: "#", classList: "fineprint tdv-count", textContent: "Show more" });
    li.append("Versions: ", a1, " ", a2);
    document.getElementById("post-info-status").after(li);
    a2.addEventListener("click", async e => {
      e.preventDefault();
      switch (this.mode) {
        case 0:
          this.showDiff(this.completed);
          this.mode = this.completed ? 2 : 1;
          a2.textContent = this.completed ? "Hide diffs" : "Show details";
          break;
        case 1:
          await this.loadDetails();
          break;
        case 2:
          this.hideDiff();
          this.mode = 0;
          a2.textContent = this.completed ? "Show details" : "Show added";
      }
    });
  };

  TDV.loadDetails = async function () {
    this.locked = true;
    const a = document.querySelector(".tdv-count");
    a.style.opacity = "0.6";
    a.textContent = "Fetching details...";
    await this.loadAllVersions();
    a.style.opacity = "";
    if (this.completed) {
      this.showDiff(true);
      this.loadTooltip();
      this.mode = 2;
      a.textContent = "Hide diffs";
    }
    this.locked = false;
  };

  TDV.loadAllVersions = async function () {
    if (this.completed) return;
    try {
      if (this.VERSION_COUNT > 21) {
        this.VERSION_CACHE.splice(-1, 1);
        await this.fetchVersionData(null, this.VERSION_CACHE[19].id);
        this.classifyVersionData();
        this.applyDiff();
      }
      await this.fillTagCache();
      this.insertTagElements(true);
      this.completed = true;
    } catch (e) {
      console.warn(e);
    }
  };

  TDV.fetchVersionData = async function (lastVersion, lastVersionId) {
    // ⚠ For older posts, the version number may not increase monotonically with the version ID.
    let url =
      "/post_versions.json?type=current&only=id,added_tags,removed_tags,version,updated_at,rating,rating_changed,parent_id,parent_changed,source,source_changed,updater[id,name,level_string,is_banned]&search[post_id]=" +
      TDV.postId;
    if (lastVersionId) {
      url += "&limit=200&page=b" + lastVersionId;
    } else if (lastVersion) {
      url += "&search[version]=" + lastVersion;
    }
    return $.get(url).then(json => {
      this.VERSION_CACHE.push(...json);
      if (lastVersionId) {
        if (this.VERSION_CACHE.length === this.VERSION_COUNT) {
          return true;
        } else return this.fetchVersionData(null, json[199].id);
      } else if (lastVersion) return true;
      else {
        // Assumption: the first element of the API response contains the latest version.
        this.VERSION_COUNT = json[0].version;
        if (this.VERSION_COUNT > 20) {
          // post #15232
          let versionSet = new Set(this.VERSION_CACHE.map(o => o.version));
          let version = 1;
          if (versionSet.has(1)) {
            for (let i = 0; i < 20; i++) {
              const id = this.VERSION_COUNT - i;
              if (!versionSet.has(id)) {
                version = id;
                break;
              }
            }
          }
          return this.fetchVersionData(version);
        }
      }
    });
  };

  TDV.isSpecialMetatag = tag => {
    const [meta, ...rest] = tag.split(":");
    switch (meta) {
      case "rating":
        if (rest.length === 1 && ["", "g", "s", "q", "e"].indexOf(rest[0]) > -1) return true;
        else return false;
      case "parent":
        if (rest.length === 1 && /^\d*$/.test(rest[0])) return true;
        else return false;
      case "source":
        return true;
      default:
        return false;
    }
  };

  TDV.buildSearchString = (metatag, value) => {
    if (!value) return `${metatag}:none`;
    if (metatag === "source") {
      if (/^https?:\/\/.+/.test(value)) return `source:${value}`;
      else return `source:${value.replace(/\s/g, "\\$&")}`;
    }
    return `${metatag}:${value}`;
  };

  TDV.parsingSpecialMetatag = function () {
    const result = { tags: [], status: {}, wiki: {}, search: {}, fakeTagCache: {} };
    ["parent", "rating", "source"].forEach(meta => {
      const history = this[`${meta.toUpperCase()}_HISTORY`];
      if (history.length > 1) {
        const latest = history[0][meta];
        const first = history[history.length - 1][meta];
        if (latest === first) result.status[meta] = 0;
        else result.status[meta] = 1;
        result.wiki[meta] = meta === "parent" ? "help:post_relationships" : meta === "rating" ? "howto:rate" : "help:image_source";
        result.search[meta] = this.buildSearchString(meta, latest);
        result.tags.push(meta);
        result.fakeTagCache[meta] = {
          name: meta,
          post_count: 0,
          category: 5,
          is_deprecated: false
        };
      }
    });
    return result;
  };

  TDV.classifyVersionData = function () {
    this.TAG_HISTORY = {};
    this.TAG_ADDED = new Set();
    this.TAG_UNCHANGED = new Set();
    this.TAG_REMOVED = new Set();
    this.PARENT_HISTORY = [];
    this.RATING_HISTORY = [];
    this.SOURCE_HISTORY = [];
    // post #1 version 1 updater: null
    const orderedVersionCache = [...this.VERSION_CACHE].sort((a, b) => b.version - a.version);
    for (let { added_tags, removed_tags, id, version, updater, updated_at, rating, rating_changed, parent_id, parent_changed, source, source_changed } of orderedVersionCache) {
      if (!updater) updater = { id: 0, name: "?", level_string: "Member", is_banned: false };
      const _detail = { id, version, updater, updated_at };
      for (let tag of added_tags) {
        if (this.isSpecialMetatag(tag)) continue;
        if (version === 1) {
          if (this.TAG_HISTORY[tag]) {
            this.TAG_HISTORY[tag].push({ status: 0, ..._detail });
            this.TAG_HISTORY[tag][0].status === 1 && this.TAG_UNCHANGED.add(tag);
          }
        } else {
          const detail = { status: 1, ..._detail };
          if (this.TAG_HISTORY[tag]) this.TAG_HISTORY[tag].push(detail);
          else {
            this.TAG_HISTORY[tag] = [detail];
            this.TAG_ADDED.add(tag);
          }
        }
      }
      this.TAG_ADDED = this.TAG_ADDED.difference(this.TAG_UNCHANGED);
      for (let tag of removed_tags) {
        if (this.isSpecialMetatag(tag)) continue;
        const detail = { status: -1, ..._detail };
        if (this.TAG_HISTORY[tag]) this.TAG_HISTORY[tag].push(detail);
        else {
          this.TAG_HISTORY[tag] = [detail];
          this.TAG_REMOVED.add(tag);
        }
      }
      if (parent_changed || version === 1) this.PARENT_HISTORY.push({ parent: parent_id, ..._detail });
      if (rating_changed || version === 1) this.RATING_HISTORY.push({ rating, ..._detail });
      if (source_changed || version === 1) this.SOURCE_HISTORY.push({ source, ..._detail });
    }
  };

  TDV.insertTagElements = function (insertRemovedTags = false) {
    const { status, tags, wiki, search, fakeTagCache } = this.parsingSpecialMetatag();
    const insertedTags = insertRemovedTags ? [...tags, ...this.TAG_REMOVED] : tags;
    TagListManager.insertTagElements(this.tagList, { ...fakeTagCache, ...this.TAG_CACHE }, false, insertedTags, li => {
      li.classList.add("tag-diff-view", "tag-diff-view-hidden");
      const tagName = li.dataset.tagName;
      if (tagName in status) {
        li.classList.add(status[tagName] === 1 ? "tag-diff-view-added" : "tag-diff-view-unchanged");
        li.querySelector(".wiki-link").href = `/wiki_pages/${wiki[tagName]}`;
        const a = li.querySelector(".search-tag");
        const searchTag = search[tagName];
        a.textContent = searchTag.length > 24 ? searchTag.slice(0, 24) + "..." : searchTag;
        a.href = `/posts?tags=${searchTag}`;
        li.querySelector(".post-count").hidden = true;
      } else li.classList.add("tag-diff-view-removed");
    });
  };

  TDV.fillTagCache = async function () {
    if (this.TAG_REMOVED.size) await TagListManager.fetchTagData(this.TAG_REMOVED, this.TAG_CACHE);
  };

  TDV.applyDiff = function () {
    for (const tag of this.TAG_ADDED) {
      this.tagList.querySelectorAll(`li[data-tag-name="${CSS.escape(tag)}"]`).forEach(li => li.classList.add("tag-diff-view", "tag-diff-view-added"));
    }
    for (const tag of this.TAG_UNCHANGED) {
      this.tagList.querySelectorAll(`li[data-tag-name="${CSS.escape(tag)}"]`).forEach(li => li.classList.add("tag-diff-view", "tag-diff-view-unchanged"));
    }
  };

  TDV.showDiff = function (details = false) {
    let selector = ".tag-diff-view-added, .tag-diff-view-unchanged";
    if (details) selector += ", .tag-diff-view-removed";
    this.tagList.querySelectorAll(selector).forEach(li => li.classList.remove("tag-diff-view-hidden"));
  };

  TDV.hideDiff = function () {
    this.tagList.querySelectorAll(".tag-diff-view").forEach(li => li.classList.add("tag-diff-view-hidden"));
  };

  TDV.buildTooltipContentRow = function ({ version, updater, updated_at, id }, customCell, insertToEnd, history, currentHistoryIndex, rowClassName) {
    rowClassName = rowClassName ? ` class="${rowClassName}"` : "";
    const versionCell = `<td class="tdv-ver-col"><span title="${updated_at}">${version} <a href="/post_versions?search[id]=${id}" target="_blank">»</a></span></td>`;
    const { id: uid, name, level_string, is_banned } = updater;
    const userCell =
      uid === 0
        ? '<td class="tdv-usr-col"><i>Anonymous</i></td>'
        : `<td class="tdv-usr-col"><a class="user user-${level_string.toLowerCase() + (is_banned ? " user-banned" : "")}"  data-user-id="${uid}" data-user-name="${name}" href="/users/${uid}" target="_blank">${name.replaceAll("_", " ")}</a></td>`;
    let row = `<tr data-version="${version}"${rowClassName}>`;
    if (insertToEnd) {
      row += versionCell + userCell + customCell;
    } else row += customCell + versionCell + userCell;
    row += "</tr>";
    if (!this.completed && this.VERSION_COUNT > 21) {
      const count = history.length;
      if ((currentHistoryIndex === count - 1 && version !== 1) || (currentHistoryIndex === count - 2 && history[count - 1].version == 1)) {
        row += '<tr class ="tdv-elipsis"><td colspan="3">More...</td></tr>';
      }
    }
    return row;
  };

  TDV.highlightByVersion = async function (tBody, currentRow, tooltipInstance) {
    const lastSelectedVersion = tBody.dataset.lastSelected;
    this.resetHighlightedVersion(tBody, lastSelectedVersion);
    let currentVersion = currentRow.dataset.version;
    if (this.mode === 1 && currentRow.classList.contains("tdv-removed")) {
      delete tBody.dataset.lastSelected;
      const $el = tooltipInstance.$element,
        el = tooltipInstance.element;
      this.lastClicked = { element: el, version: currentVersion };
      tooltipInstance.close();
      await this.loadDetails();
      await $el.stt("show");
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (lastSelectedVersion === currentVersion) {
      delete tBody.dataset.lastSelected;
      return;
    }
    tBody.dataset.lastSelected = currentVersion;
    currentRow.classList.add("tdv-selected");
    currentVersion = Number(currentVersion);
    this.tagList.querySelectorAll("li.tag-diff-view").forEach(li => {
      const tag = li.dataset.tagName;
      if (tag === "parent" || tag === "rating" || tag === "source") {
        const history = this[`${tag.toUpperCase()}_HISTORY`];
        const record = history.find(o => o.version === currentVersion);
        if (record) {
          li.classList.remove("tag-diff-view-dimmed");
          if (currentVersion === 1) li.classList.add("tag-diff-view-first");
          else if (li.classList.contains("tag-diff-view-unchanged")) li.classList.add("tag-diff-view-added");
          const a = li.querySelector(".search-tag");
          const searchTag = this.buildSearchString(tag, record[tag]);
          a.textContent = searchTag.length > 24 ? searchTag.slice(0, 24) + "..." : searchTag;
          a.href = "/posts?tags=" + searchTag;
        } else {
          li.classList.add("tag-diff-view-dimmed");
          li.classList.remove("tag-diff-view-reversed", "tag-diff-view-first");
        }
      } else {
        const history = this.TAG_HISTORY[tag];
        const record = history.find(o => o.version === currentVersion);
        if (record) {
          li.classList.remove("tag-diff-view-dimmed");
          const status = record.status;
          if (currentVersion === 1) li.classList.add("tag-diff-view-first");
          else if (li.classList.contains("tag-diff-view-unchanged")) li.classList.add(status === 1 ? "tag-diff-view-added" : "tag-diff-view-removed");
          else if (history[0].status === -status) li.classList.add("tag-diff-view-reversed");
        } else {
          li.classList.add("tag-diff-view-dimmed");
          li.classList.remove("tag-diff-view-reversed", "tag-diff-view-first");
        }
      }
    });
  };

  TDV.resetHighlightedVersion = function (tBody, version) {
    tBody.querySelector(`tr[data-version="${version}"]`)?.classList.remove("tdv-selected");
    this.tagList.querySelectorAll("li.tag-diff-view").forEach(li => {
      const tag = li.dataset.tagName;
      if (tag === "parent" || tag === "rating" || tag === "source") {
        const a = li.querySelector(".search-tag");
        const record = this[`${tag.toUpperCase()}_HISTORY`][0];
        const searchTag = this.buildSearchString(tag, record[tag]);
        a.textContent = searchTag.length > 24 ? searchTag.slice(0, 24) + "..." : searchTag;
        a.href = "/posts?tags=" + searchTag;
      }
      li.classList.remove("tag-diff-view-dimmed", "tag-diff-view-reversed", "tag-diff-view-first");
      if (li.classList.contains("tag-diff-view-unchanged")) li.classList.remove("tag-diff-view-added", "tag-diff-view-removed");
    });
  };

  TDV.loadTooltip = function () {
    $("div.categorized-tag-list li.tag-diff-view:not(.stt-style)").stt({
      width: "auto",
      offsetX: 80,
      absoluteY: -10,
      trigger: "manual",
      templateEngineFunc: (_, instance) => {
        instance.tooltip().find(".stt-content").css({
          overflow: "hidden auto",
          "max-height": "240px",
          "overscroll-behavior-x": "contain",
          "scrollbar-width": "thin"
        });
        const tag = instance.element.dataset.tagName;
        let html = '<table class="text-xs stt-table stt-tdv"><thead>';
        switch (tag) {
          case "parent":
            html += "<tr><th>Ver</th><th>Updater</th><th>Parent</th></tr></thead><tbody>";
            this.PARENT_HISTORY.forEach(({ parent, ...versionInfo }, i) => {
              const parentCell = parent
                ? `<td data-parent="${parent}"><a class="dtext-post-id-link" href="/posts/${parent}" target="_blank">${parent}</a></td>`
                : '<td data-parent=""><i>None</i></td>';
              html += this.buildTooltipContentRow(versionInfo, parentCell, true, this.PARENT_HISTORY, i);
            });
            break;
          case "rating":
            html += "<tr><th></th><th>Ver</th><th>Updater</th></tr></thead><tbody>";
            this.RATING_HISTORY.forEach(({ rating, ...versionInfo }, i) => {
              // https://github.com/danbooru/danbooru/issues/1439
              rating = rating || "?";
              const ratingCell = `<td data-rating="${rating}"><span>${rating.toUpperCase()}</span></td>`;
              html += this.buildTooltipContentRow(versionInfo, ratingCell, false, this.RATING_HISTORY, i);
            });
            break;
          case "source":
            html += "<tr><th>Ver</th><th>Updater</th><th>Source</th></tr></thead><tbody>";
            this.SOURCE_HISTORY.forEach(({ source, ...versionInfo }, i) => {
              let sourceCell = `<td>${source || ""}</td>`;
              if (/^https?:\/\/.+/.test(source)) sourceCell = `<td class="tdv-src-col"><a href="${source}" title="${source}" target="_blank">${source}</a></td>`;
              html += this.buildTooltipContentRow(versionInfo, sourceCell, true, this.SOURCE_HISTORY, i);
            });
            break;
          default: {
            const tagHistory = this.TAG_HISTORY[tag];
            if (!tagHistory)
              return '<p class="m-0 py-1 text-sm" style="text-align:center;width:180px"><i>No record: the implication may have been created after its subtag was removed.</i></p>';
            html += "<tr><th></th><th>Ver</th><th>Updater</th></tr></thead><tbody>";
            tagHistory.forEach(({ status, ...versionInfo }, i) => {
              const cellContent = `<td class="tdv-diff-col"><span>${status === 0 ? " " : status === 1 ? "+" : "-"}</span></td>`;
              const className = status === 0 ? "tdv-first" : status === 1 ? "tdv-added" : "tdv-removed";
              html += this.buildTooltipContentRow(versionInfo, cellContent, false, tagHistory, i, className);
            });
          }
        }
        html += "</tbody></table>";
        return html;
      },
      onShow: (_, __, instance) => {
        instance
          .tooltip()
          .find(".stt-tdv>tbody")
          .on("click", async e => {
            const el = e.target;
            const tBody = e.currentTarget;
            if (el.tagName === "A") return;
            const tr = el.closest("tr");
            if (tr.classList.contains("tdv-elipsis")) {
              instance.close();
              await this.loadDetails();
              instance.$element.stt("show");
              instance.element.scrollIntoView({ behavior: "smooth", block: "center" });
              return;
            }
            this.highlightByVersion(tBody, tr, instance);
          });
        if (this.lastClicked) {
          const { element, version } = this.lastClicked;
          if (element === instance.element) instance.tooltip().find(`tr[data-version=${version}]`).trigger("click");
          this.lastClicked = null;
        }
      },
      onHide: (_, __, instance) => {
        const tBody = instance.tooltip().find(".stt-tdv>tbody")[0];
        tBody && this.resetHighlightedVersion(tBody, tBody.dataset.lastSelected);
      }
    });
  };
  return TDV;
})();

const dataset = document.body.dataset;

if (dataset.action !== "error" && dataset.controller !== "static") {
  TooltipHelper.initialize();
  if (dataset.action === "show" && dataset.controller === "posts") {
    TooltipHelper.initFavgroupCountTooltip();
    TagDiffView.initialize();
  }
} else
  Booru.BPHLoaded(() => {
    if (document.title.startsWith("Page Removed") && (location.pathname === "/posts" || location.pathname === "/posts.html")) TooltipHelper.initialize();
    else if (dataset.action === "show" && dataset.controller === "posts") {
      TooltipHelper.initialize();
      TooltipHelper.initFavgroupCountTooltip();
      TagDiffView.initialize();
    }
  });
