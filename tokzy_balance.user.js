// ==UserScript==
// @name         TOKZY Balance Sync
// @namespace    tokzy-shop
// @version      1.0
// @match        https://bezsmertny.com/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @connect      127.0.0.1
// ==/UserScript==

(() => {
  const ENDPOINT = "http://127.0.0.1:8766/balance";

  function parseAmt(str) {
    const m = String(str || "").match(/([0-9][0-9\s\u00a0]*(?:[.,][0-9]{1,2})?)\s*(₽|RUB|USDT|\$)/i);
    if (!m) return null;
    const val = Number(m[1].replace(/[\s\u00a0]/g, "").replace(",", "."));
    if (!Number.isFinite(val)) return null;
    const cur = /usdt/i.test(m[2]) ? "USDT" : (/\$/.test(m[2]) ? "USD" : "RUB");
    return { balance: val, currency: cur };
  }

  function findBalance() {
    const nodes = document.querySelectorAll("a,button,span,div,p");
    for (const el of nodes) {
      if (el.children.length > 2) continue;
      const txt = (el.textContent || "").trim();
      if (!txt || txt.length > 40) continue;
      const parsed = parseAmt(txt);
      if (!parsed) continue;
      const link = el.closest("a");
      const href = link ? (link.getAttribute("href") || "") : "";
      const p1 = el.parentElement ? (el.parentElement.textContent || "") : "";
      const p2 = el.parentElement && el.parentElement.parentElement ? (el.parentElement.parentElement.textContent || "") : "";
      const ctx = txt + " " + (p1.length < 120 ? p1 : "") + " " + (p2.length < 180 ? p2 : "") + " " + href;
      if (/баланс|кошел|вывод|доступно|balance|wallet|withdraw|payout/i.test(ctx)) {
        return parsed;
      }
    }
    return null;
  }

  function send(data) {
    const body = JSON.stringify(data);
    if (typeof GM_xmlhttpRequest === "function") {
      GM_xmlhttpRequest({
        method: "POST",
        url: ENDPOINT,
        headers: { "Content-Type": "application/json" },
        data: body,
        onerror: () => {}
      });
    } else {
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body
      }).catch(() => {});
    }
  }

  function pushBal() {
    const data = findBalance();
    if (data) send(data);
  }

  setTimeout(pushBal, 4000);
  setInterval(pushBal, 60000);
})();
