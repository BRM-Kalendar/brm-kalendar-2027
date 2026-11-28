/* BRM 2027 – Cloudflare Web Analytics v3.3
 * Unesite samo javni SITE token iz data-cf-beacon isječka (ne API token).
 * Prazna vrijednost = analitika isključena, kalendar radi normalno.
 */
(() => {
  const token = "33d48dc7894d43f3bd21b0497fd96f2a"; // javni site token
  if (!token.trim() || location.hostname.toLowerCase() !== "brm-kalendar.github.io" || !location.pathname.startsWith("/brm-kalendar-2027/")) return;
  if (document.querySelector('script[data-cf-beacon]')) return;
  const script = document.createElement("script");
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.type = "module";
  script.setAttribute("data-cf-beacon", JSON.stringify({token: token.trim()}));
  document.body.appendChild(script);
  const notice = document.getElementById("brm-analytics-notice");
  if (notice) notice.hidden = false;
})();
