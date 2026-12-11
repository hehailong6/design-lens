(function () {
  if (window.__DL_TRANSLATOR_LOADED__) return;
  window.__DL_TRANSLATOR_LOADED__ = true;

  var cfg = window.__DL_CONFIG__ || {
    mode: "zh",
    engine: "auto",
    appOrigin: "http://localhost:3000",
    paneId: "main",
  };

  var currentMode = cfg.mode || "zh";
  var currentEngine = cfg.engine || "auto";

  // Pure in-session memory map (zero disk bloat, instant mode switching & dedup)
  var memCache = new Map();
  var trackedElements = new Set();
  var queuedElements = new Set();
  var highQueue = []; // P0: visible in current viewport
  var normalQueue = []; // P1: approaching viewport
  var activeWorkers = 0;
  var MAX_CONCURRENCY = 4;
  var activeControllers = new Set();
  var totalTranslated = 0;
  var lastEngineUsed = "";

  // Inject minimal non-invasive bilingual CSS
  var style = document.createElement("style");
  style.id = "dl-translator-styles";
  style.textContent = [
    ".dl-bilingual-zh {",
    "  display: block !important;",
    "  margin-top: 6px !important;",
    "  padding: 5px 10px !important;",
    "  border-left: 2.5px solid #3b82f6 !important;",
    "  background: rgba(59, 130, 246, 0.08) !important;",
    "  border-radius: 0 6px 6px 0 !important;",
    "  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif !important;",
    "  font-size: 0.94em !important;",
    "  line-height: 1.65 !important;",
    "  font-weight: 400 !important;",
    "  font-style: normal !important;",
    "  letter-spacing: normal !important;",
    "  color: inherit !important;",
    "  text-transform: none !important;",
    "}",
  ].join("\n");
  document.head.appendChild(style);

  function postToParent(payload) {
    try {
      window.parent.postMessage(
        Object.assign({ paneId: cfg.paneId }, payload),
        "*"
      );
    } catch (_) {}
  }

  function hasEnoughEnglish(str) {
    if (!str) return false;
    var s = str.trim();
    if (s.length < 3 || s.length > 2600) return false;
    var latin = (s.match(/[A-Za-z]/g) || []).length;
    var cjk = (s.match(/[\u4e00-\u9fa5]/g) || []).length;
    return latin >= 3 && latin > cjk;
  }

  function isSkippable(el) {
    if (!el || el.nodeType !== 1) return true;
    if (
      el.closest(
        "code, pre, script, style, svg, noscript, textarea, input, select, .dl-bilingual-zh"
      )
    ) {
      return true;
    }
    // NEVER touch containers holding media or nested structural blocks (preserves 100% of original images & layout!)
    if (
      el.querySelector(
        "img, picture, svg, video, canvas, iframe, input, select, p, h1, h2, h3, h4, h5, h6, ul, ol, table, blockquote, div, section, article"
      )
    ) {
      return true;
    }
    return false;
  }

  function isPureTextElement(el) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 1 && !n.classList.contains("dl-bilingual-zh")) {
        return false;
      }
    }
    return true;
  }

  function getFirstTextNode(el) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim().length > 0) {
        return n;
      }
    }
    return null;
  }

  function applyModeToElement(el) {
    var orig = el.dataset.dlOrig;
    if (!orig) return;
    var zh = memCache.get(orig) || el.dataset.dlZh;
    var existingBilingual = el.querySelector(":scope > .dl-bilingual-zh");

    if (currentMode === "original" || !zh) {
      if (existingBilingual) existingBilingual.remove();
      if (el.dataset.dlSwapped === "1") {
        var tn = getFirstTextNode(el);
        if (tn) tn.nodeValue = orig;
        else if (el.dataset.dlOrigHtml) el.innerHTML = el.dataset.dlOrigHtml;
        el.dataset.dlSwapped = "0";
      }
      return;
    }

    if (currentMode === "zh") {
      if (existingBilingual) existingBilingual.remove();
      if (isPureTextElement(el)) {
        var textNode = getFirstTextNode(el);
        if (textNode) {
          textNode.nodeValue = zh;
          el.dataset.dlSwapped = "1";
          return;
        }
      }
      // For elements containing inline <a>/<strong>/<code>, show clean bilingual block rather than destroying inline tags/links!
      if (!existingBilingual) {
        var span = document.createElement("span");
        span.className = "dl-bilingual-zh";
        span.textContent = zh;
        el.appendChild(span);
      } else {
        existingBilingual.textContent = zh;
      }
      return;
    }

    if (currentMode === "bilingual") {
      if (el.dataset.dlSwapped === "1") {
        var origNode = getFirstTextNode(el);
        if (origNode) origNode.nodeValue = orig;
        el.dataset.dlSwapped = "0";
      }
      if (!existingBilingual) {
        var bi = document.createElement("span");
        bi.className = "dl-bilingual-zh";
        bi.textContent = zh;
        el.appendChild(bi);
      } else {
        existingBilingual.textContent = zh;
      }
    }
  }

  function refreshAllElements() {
    trackedElements.forEach(function (el) {
      if (document.body && document.body.contains(el)) {
        applyModeToElement(el);
      }
    });
  }

  function popMicroBatch() {
    var srcQueue = highQueue.length > 0 ? highQueue : normalQueue;
    if (srcQueue.length === 0) return [];

    var batch = [];
    var charBudget = 0;
    var MAX_CHARS = 750;
    var MAX_ITEMS = 8;

    while (srcQueue.length > 0 && batch.length < MAX_ITEMS) {
      var item = srcQueue[0];
      if (!document.body || !document.body.contains(item.el)) {
        srcQueue.shift();
        continue;
      }
      // Instant hit from in-memory cache!
      if (memCache.has(item.text)) {
        srcQueue.shift();
        item.el.dataset.dlZh = memCache.get(item.text);
        trackedElements.add(item.el);
        applyModeToElement(item.el);
        continue;
      }
      if (batch.length > 0 && charBudget + item.text.length > MAX_CHARS) {
        break;
      }
      srcQueue.shift();
      batch.push(item);
      charBudget += item.text.length;
    }
    return batch;
  }

  function pumpWorkers() {
    if (currentMode === "original") return;
    while (
      activeWorkers < MAX_CONCURRENCY &&
      (highQueue.length > 0 || normalQueue.length > 0)
    ) {
      var batch = popMicroBatch();
      if (batch.length === 0) break;
      runStreamWorker(batch);
    }
  }

  function runStreamWorker(batch) {
    activeWorkers++;
    var controller = new AbortController();
    activeControllers.add(controller);

    // Deduplicate identical strings inside this micro-batch
    var uniqueTexts = [];
    var textToIndices = new Map();
    batch.forEach(function (item, batchIdx) {
      var list = textToIndices.get(item.text);
      if (!list) {
        textToIndices.set(item.text, [batchIdx]);
        uniqueTexts.push(item.text);
      } else {
        list.push(batchIdx);
      }
    });

    postToParent({
      type: "dl:status",
      state: "translating",
      count: totalTranslated,
      engineUsed: lastEngineUsed,
    });

    fetch(cfg.appOrigin + "/api/translate-stream", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        texts: uniqueTexts,
        preferEngine: currentEngine,
      }),
    })
      .then(function (res) {
        if (!res.ok || !res.body) throw new Error("HTTP " + res.status);
        var reader = res.body.getReader();
        var decoder = new TextDecoder();
        var buf = "";

        function handleLine(line) {
          var trimmed = line.trim();
          if (!trimmed) return;
          try {
            var msg = JSON.parse(trimmed);
            if (msg.meta === "fallback" && msg.reason) {
              postToParent({
                type: "dl:status",
                state: "translating",
                count: totalTranslated,
                engineUsed: "free",
                fallbackReason: msg.reason,
              });
              return;
            }
            if (typeof msg.i === "number" && typeof msg.zh === "string") {
              var origText = uniqueTexts[msg.i];
              if (!origText) return;
              if (msg.engine) lastEngineUsed = msg.engine;
              memCache.set(origText, msg.zh);
              var indices = textToIndices.get(origText) || [];
              indices.forEach(function (bIdx) {
                var targetEl = batch[bIdx].el;
                if (document.body && document.body.contains(targetEl)) {
                  targetEl.dataset.dlZh = msg.zh;
                  trackedElements.add(targetEl);
                  applyModeToElement(targetEl);
                  totalTranslated++;
                }
              });
            }
          } catch (_) {}
        }

        function readLoop() {
          return reader.read().then(function (chunk) {
            if (chunk.done) {
              if (buf.trim()) handleLine(buf);
              return;
            }
            buf += decoder.decode(chunk.value, { stream: true });
            var lines = buf.split("\n");
            buf = lines.pop() || "";
            lines.forEach(handleLine);
            return readLoop();
          });
        }
        return readLoop();
      })
      .catch(function () {})
      .finally(function () {
        activeControllers.delete(controller);
        activeWorkers--;
        if (highQueue.length > 0 || normalQueue.length > 0) {
          pumpWorkers();
        } else if (activeWorkers === 0) {
          postToParent({
            type: "dl:status",
            state: "done",
            count: totalTranslated,
            engineUsed: lastEngineUsed,
          });
        }
      });
  }

  function isInViewport(el) {
    try {
      var rect = el.getBoundingClientRect();
      return rect.bottom >= -80 && rect.top <= window.innerHeight + 180;
    } catch (_) {
      return false;
    }
  }

  function enqueueElement(el, highPriority) {
    if (currentMode === "original") return;
    if (queuedElements.has(el) || isSkippable(el)) return;
    var text = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!hasEnoughEnglish(text)) return;

    el.dataset.dlOrig = text;
    queuedElements.add(el);

    if (memCache.has(text)) {
      el.dataset.dlZh = memCache.get(text);
      trackedElements.add(el);
      applyModeToElement(el);
      return;
    }

    if (highPriority) {
      highQueue.push({ el: el, text: text });
    } else {
      normalQueue.push({ el: el, text: text });
    }
    pumpWorkers();
  }

  var observer =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                observer.unobserve(entry.target);
                enqueueElement(entry.target, isInViewport(entry.target));
              }
            });
          },
          { rootMargin: "420px 0px" }
        )
      : null;

  var SELECTOR =
    "h1, h2, h3, h4, h5, h6, p, li, dt, dd, figcaption, blockquote, td, th, summary";

  function scanDocument() {
    if (currentMode === "original" || !document.body) return;
    var nodes = document.body.querySelectorAll(SELECTOR);
    var visibleFirst = [];
    var deferred = [];

    nodes.forEach(function (el) {
      if (queuedElements.has(el) || isSkippable(el)) return;
      var text = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!hasEnoughEnglish(text)) return;
      if (isInViewport(el)) {
        visibleFirst.push(el);
      } else {
        deferred.push(el);
      }
    });

    // Prioritize P0 visible viewport immediately!
    visibleFirst.forEach(function (el) {
      enqueueElement(el, true);
    });
    deferred.forEach(function (el) {
      if (observer) observer.observe(el);
      else enqueueElement(el, false);
    });
  }

  function abortInFlight() {
    activeControllers.forEach(function (c) {
      try {
        c.abort();
      } catch (_) {}
    });
    activeControllers.clear();
    highQueue = [];
    normalQueue = [];
  }

  // Listen for parent workbench commands
  window.addEventListener("message", function (event) {
    var msg = event.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "dl:set-mode" && msg.mode) {
      currentMode = msg.mode;
      refreshAllElements();
      if (currentMode !== "original") {
        scanDocument();
      }
    } else if (msg.type === "dl:set-engine" && msg.engine) {
      currentEngine = msg.engine;
      abortInFlight();
      memCache.clear();
      queuedElements.clear();
      totalTranslated = 0;
      scanDocument();
    }
  });

  // Start after SPA hydration settles (prevents React/Vue/Angular hydration errors!)
  function bootTranslator() {
    setTimeout(function () {
      if (currentMode !== "original") {
        scanDocument();
      }
      var mutTimer = null;
      var mo = new MutationObserver(function () {
        if (currentMode === "original") return;
        clearTimeout(mutTimer);
        mutTimer = setTimeout(scanDocument, 420);
      });
      if (document.body) {
        mo.observe(document.body, { childList: true, subtree: true });
      }
    }, 550);
  }

  if (document.readyState === "complete") {
    bootTranslator();
  } else {
    window.addEventListener("load", bootTranslator, { once: true });
  }
})();
