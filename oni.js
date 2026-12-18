/* =====================================================================
   Oni — o assistente do mapa
   Um mascote que flutua no canto do mapa e responde perguntas usando
   o que está escrito nos pontos (nome, categoria e cada informação do
   cartão). Tudo roda aqui no navegador, com os dados atuais do mapa.
   Usa o que a página do mapa já tem: data, catOf, subOf, avail, select,
   ZONES, el, svgI, snd, KEYS, edit, setTheme, set3d etc.
   ===================================================================== */
(() => {
  "use strict";
  const NAME = "Oni";
  const $o = q => document.querySelector(q);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- aparência ---------------- */
  // cores e formas seguem os painéis do mapa: --hud, --pink, --line, Barlow Condensed, cantos retos
  const css = `
#oni{position:fixed;right:18px;bottom:calc(var(--oni-b,250px));z-index:14;width:72px;height:72px;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:opacity .3s,transform .35s var(--ease)}
#oni[hidden]{display:block!important;opacity:0;pointer-events:none;transform:translateY(16px) scale(.6)}
body.edit #oni,body.edit #oniC{display:none!important}
#oniB{all:unset;position:absolute;inset:0;cursor:pointer;display:block;border-radius:22px}
#oniB:focus-visible{outline:2px solid var(--pink);outline-offset:4px}
#oni .glow{position:absolute;inset:-30%;background:radial-gradient(closest-side,rgba(255,79,174,.42),rgba(255,79,174,.1) 60%,transparent);pointer-events:none;animation:oniGlow 3.4s ease-in-out infinite}
@keyframes oniGlow{50%{opacity:.6;transform:scale(.92)}}
#oni .fl{position:absolute;inset:0;animation:oniFloat 3.6s ease-in-out infinite}
@keyframes oniFloat{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-5px) rotate(-2deg)}}
#oni svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 6px 14px rgba(20,10,30,.35));transition:transform .45s var(--ease)}
#oni .dv{transform-box:view-box;transform-origin:50% 60%;animation:oniDv 2.8s ease-in-out infinite;transition:transform .4s var(--ease)}
@keyframes oniDv{0%,100%{transform:rotate(0) scale(1)}30%{transform:rotate(-5deg) scale(1.03)}60%{transform:rotate(4deg) scale(.98)}}
#oni .hn{transform-box:fill-box;transform-origin:50% 100%;animation:oniHorn 2s ease-in-out infinite}
#oni .hn.r{animation-name:oniHornR;animation-delay:-1s}
@keyframes oniHorn{50%{transform:rotate(-8deg)}}@keyframes oniHornR{50%{transform:rotate(8deg)}}
#oni .pp{transition:transform .18s cubic-bezier(.3,.7,.4,1)}
#oni .ey{transform-box:fill-box;transform-origin:50% 50%;transition:transform .1s ease-in,opacity .12s}
#oni .lid{animation:oniLid 5s ease-in-out infinite;transition:transform .25s var(--ease)}
@keyframes oniLid{0%,40%{transform:translateY(0)}50%,70%{transform:translateY(-7px)}80%,100%{transform:translateY(0)}}
#oni .hap,#oni .mo,#oni .zz{opacity:0;transition:opacity .15s}
#oni .mo{transform-box:fill-box;transform-origin:50% 50%}
#oni.blink .ey{transform:scaleY(.1)}
#oni:hover .lid,#oni.open .lid,#oni.think .lid{animation:none;transform:translateY(-9px)}
#oni:hover .hn,#oni.happy .hn{animation-duration:.7s}
#oni.boop .fl{animation:oniBoop .5s var(--ease)}
@keyframes oniBoop{25%{transform:scale(1.12,.88)}55%{transform:scale(.94,1.07) translateY(-8px)}80%{transform:rotate(5deg)}}
#oni.happy .ey,#oni.happy .lid{opacity:0}#oni.happy .hap{opacity:1}
#oni.think .pp{transform:translate(6px,-5px)!important}
#oni.talk .mo{opacity:1;animation:oniTalk .2s ease-in-out infinite alternate}
@keyframes oniTalk{from{transform:scale(1,.35)}to{transform:scale(.9,1)}}
#oni.sad .lid{animation:none;transform:translateY(4px)}#oni.sad .pp{transform:translate(0,4px)!important}#oni.sad .dv{animation:none;transform:rotate(-4deg) translateY(3px)}#oni.sad .hn{animation:none}
#oni.sleep .ey{transform:scaleY(.1)}#oni.sleep .lid{animation:none}#oni.sleep .zz{opacity:1}#oni.sleep .dv,#oni.sleep .hn{animation:none}#oni.sleep .fl{animation:oniBreath 4.6s ease-in-out infinite}
@keyframes oniBreath{50%{transform:scale(1.04) translateY(2px)}}
#oni .zz text{animation:oniZ 2.6s ease-in-out infinite}#oni .zz text+text{animation-delay:-1.3s}
@keyframes oniZ{from{transform:translate(0,0);opacity:0}30%{opacity:1}to{transform:translate(12px,-20px);opacity:0}}
#oni .tip{position:absolute;right:calc(100% + 12px);top:50%;translate:0 -50%;white-space:nowrap;padding:9px 12px;background:var(--hud);border-left:3px solid var(--pink);box-shadow:0 8px 24px rgba(10,14,30,.35);font:600 16px/1 var(--bc);letter-spacing:.05em;text-transform:uppercase;opacity:0;transform:translateX(8px);transition:opacity .2s,transform .2s var(--ease);pointer-events:none}
#oni .tip.show{opacity:1;transform:none}
#oni .dot{position:absolute;right:-3px;top:-3px;width:13px;height:13px;border-radius:50%;background:var(--teal);box-shadow:0 0 0 2px var(--navy),0 0 10px var(--teal);opacity:0;transition:opacity .2s}
#oni.news .dot{opacity:1}

#oniC{position:fixed;right:20px;bottom:calc(var(--oni-b,250px) + 88px);z-index:45;width:min(380px,calc(100vw - 24px));height:min(540px,calc(100vh - var(--oni-b,250px) - 170px));min-height:300px;display:flex;flex-direction:column;background:var(--hud);border-top:3px solid var(--pink);box-shadow:0 18px 50px rgba(10,14,30,.45);transform-origin:calc(100% - 40px) 100%;transition:opacity .2s,transform .24s var(--ease),visibility .24s;overflow:hidden}
#oniC.show{transition:opacity .2s,transform .24s var(--ease),visibility 0s}
#oniC:not(.show){opacity:0;visibility:hidden;transform:translateY(14px) scale(.94);pointer-events:none}
.oc-h{display:flex;align-items:center;gap:10px;padding:14px 12px 12px 16px;border-bottom:1px solid var(--line)}
.oc-h b{display:block;font:700 26px/1 var(--bc);letter-spacing:.04em;text-transform:uppercase}
.oc-h small{display:block;margin-top:4px;color:var(--mut);font-size:12.5px}
.oc-h .sp{flex:1}
.oc-x{width:32px;height:32px;border:0;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;display:grid;place-items:center;padding:0;font-size:14px}
.oc-x:hover{background:rgba(255,255,255,.28)}
.oc-l{flex:1;overflow:auto;padding:14px 14px 6px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.3) transparent;overscroll-behavior:contain}
.om{max-width:88%;padding:9px 12px;font-size:15px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;animation:omIn .2s var(--ease) both}
@keyframes omIn{from{opacity:0;transform:translateY(6px)}}
.om.me{align-self:flex-end;background:var(--pink);color:var(--ink);font-weight:600}
.om.bot{align-self:flex-start;background:rgba(255,255,255,.08);border-left:3px solid var(--pink)}
.om.bot b{color:var(--pink)}
.om .src{display:block;margin-top:6px;color:var(--mut);font-size:12.5px}
.om .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.oa{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 10px 0 6px;border:0;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;font:600 15px/1 var(--bc);letter-spacing:.05em;text-transform:uppercase;transition:background .14s,transform .12s var(--ease)}
.oa:hover{background:rgba(255,255,255,.26)}.oa:active{transform:scale(.97)}
.oa .tile{width:20px;height:20px;display:grid;place-items:center;background:var(--t);color:var(--ink)}
.om.typing{display:flex;gap:5px;padding:13px 14px}
.om.typing i{width:7px;height:7px;background:var(--pink);animation:omDot 1s ease-in-out infinite}
.om.typing i:nth-child(2){animation-delay:.15s}.om.typing i:nth-child(3){animation-delay:.3s}
@keyframes omDot{40%{transform:translateY(-5px);opacity:1}0%,80%,100%{opacity:.4}}
.oc-s{display:flex;gap:6px;overflow-x:auto;padding:4px 14px 10px;scrollbar-width:none}
.oc-s::-webkit-scrollbar{display:none}
.oc-s button{flex:none;padding:7px 10px;border:1px solid var(--line);background:none;color:rgba(255,255,255,.9);font-size:13px;cursor:pointer;white-space:nowrap;transition:border-color .14s,color .14s}
.oc-s button:hover{border-color:var(--pink);color:var(--pink)}
.oc-f{display:flex;gap:8px;padding:10px 14px 14px;border-top:1px solid var(--line)}
.oc-f input{flex:1;min-width:0;background:rgba(255,255,255,.08);border:0;border-bottom:2px solid transparent;padding:11px 12px 9px;font-size:15px;outline:none;transition:border-color .15s,background .15s}
.oc-f input:focus{border-bottom-color:var(--pink);background:rgba(255,255,255,.12)}
.oc-f button{width:44px;flex:none;border:0;background:var(--pink);color:var(--ink);cursor:pointer;display:grid;place-items:center;padding:0;transition:background .14s}
.oc-f button:hover{background:#ffb9d7}
.oc-f button:disabled{opacity:.4;cursor:default;background:var(--pink)}
@media(max-width:560px){
  #oni{right:12px;width:58px;height:58px}
  #oniC{left:8px;right:8px;width:auto;bottom:calc(var(--oni-b,90px) + 72px);height:min(520px,calc(100dvh - var(--oni-b,90px) - 150px))}
  #oni .tip{display:none}
}
@media(prefers-reduced-motion:reduce){#oni .fl,#oni .glow,#oni .hn,#oni .dv,#oni .lid{animation:none!important}}
`;
  document.head.append(el("style", {textContent: css}));

  // ícone rosa arredondado com o demônio branco do grupo na frente (versão escolhida)
  const SVG = `<svg viewBox="0 0 136 136" aria-hidden="true">
<defs><linearGradient id="oIg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9bd2"/><stop offset="1" stop-color="#ff4fae"/></linearGradient></defs>
<rect width="136" height="136" rx="38" fill="url(#oIg)"/>
<rect x="4" y="4" width="128" height="40" rx="30" fill="#fff" opacity=".14"/>
<g class="dv">
 <path class="hn l" d="M33 52C28 38 29 26 35 18 39 30 45 38 55 42Z" fill="#fff"/>
 <path class="hn r" d="M103 52C108 38 107 26 101 18 97 30 91 38 81 42Z" fill="#fff"/>
 <circle cx="68" cy="76" r="42" fill="#fff"/>
 <g class="pp">
  <ellipse class="ey" cx="51" cy="74" rx="11" ry="9" fill="#ff4fae"/><ellipse class="ey" cx="85" cy="74" rx="11" ry="9" fill="#ff4fae"/>
  <rect class="lid" x="36" y="55" width="30" height="15" fill="#fff"/><rect class="lid" x="70" y="55" width="30" height="15" fill="#fff"/>
  <g class="hap" fill="none" stroke="#ff4fae" stroke-width="5" stroke-linecap="round"><path d="M42 78q9-11 18 0"/><path d="M76 78q9-11 18 0"/></g>
  <ellipse class="mo" cx="68" cy="96" rx="6" ry="5" fill="#d61f86"/>
 </g>
</g>
<g class="zz" fill="#fff" font-family="Barlow Condensed,sans-serif" font-weight="700"><text x="110" y="30" font-size="22">z</text><text x="122" y="14" font-size="16">z</text></g>
</svg>`;

  const pet = el("div", {id: "oni", hidden: true});
  pet.innerHTML = `<div class="glow"></div><div class="fl">${SVG}</div><div class="tip"></div><span class="dot"></span>`;
  const btn = el("button", {id: "oniB", "aria-label": `Falar com o ${NAME}, o assistente da Pink Demons (K)`, title: `${NAME} · assistente (K)`});
  pet.append(btn);
  const pups = [...pet.querySelectorAll(".pp")], head = pet.querySelector("svg"), tip = pet.querySelector(".tip");



  const list = el("div", {class: "oc-l", role: "log", "aria-live": "polite"});
  const sugg = el("div", {class: "oc-s"});
  const inp = el("input", {type: "text", placeholder: "Pergunte sobre o mapa…", maxLength: 200, autocomplete: "off", enterKeyHint: "send", "aria-label": "Sua pergunta"});
  const send = el("button", {type: "submit", "aria-label": "Enviar", disabled: true});
  send.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  const form = el("form", {class: "oc-f"}, inp, send);
  const xBtn = el("button", {class: "oc-x", type: "button", "aria-label": "Fechar"}, "✕");
  const chat = el("section", {id: "oniC", role: "dialog", "aria-label": `${NAME}, assistente da Pink Demons`},
    el("div", {class: "oc-h"}, el("div", {}, el("b", {textContent: NAME}), el("small", {textContent: "Assistente da Pink Demons"})), el("span", {class: "sp"}), xBtn),
    list, sugg, form);
  document.body.append(pet, chat);

  // posição: logo acima dos atalhos do canto direito, que mudam de tamanho
  const pr = $o("#prompts");
  const place = () => {
    const r = pr && pr.getBoundingClientRect(), h = r && r.height ? innerHeight - r.top : 60;
    document.documentElement.style.setProperty("--oni-b", Math.round(h + 14) + "px");
  };
  if (pr && window.ResizeObserver) new ResizeObserver(place).observe(pr);
  addEventListener("resize", place); place();

  /* ---------------- olhos e humor ---------------- */
  let mood = "", moodT = 0, lookX = 0, lookY = 0, lastAct = performance.now(), forced = null;
  function setMood(m, ms) {
    clearTimeout(moodT); if (mood) pet.classList.remove(mood); mood = m || "";
    if (mood) pet.classList.add(mood);
    if (ms) moodT = setTimeout(() => setMood(""), ms);
  }
  const look = (x, y) => {
    lookX = Math.max(-5, Math.min(5, x)); lookY = Math.max(-4, Math.min(4, y));
    const tr = `translate(${(lookX * 1.5).toFixed(1)}px,${(lookY * 1.4).toFixed(1)}px)`; pups.forEach(p => p.style.transform = tr);
    if (!mood && !pet.matches(":hover") && !chatOpen) head.style.transform = `rotate(${(lookX * .9).toFixed(1)}deg)`; else head.style.transform = "";
  };
  function blink(twice) {
    if (pet.classList.contains("sleep")) return;
    pet.classList.add("blink"); setTimeout(() => { pet.classList.remove("blink"); if (twice) setTimeout(() => blink(false), 130); }, 120);
  }
  (function blinkLoop() { setTimeout(() => { if (!document.hidden) blink(Math.random() < .25); blinkLoop(); }, 1800 + Math.random() * 3600); })();
  // olha para o mouse; parado, dá umas olhadinhas pelo mapa
  let ptr = null, raf = 0;
  addEventListener("pointermove", e => {
    ptr = [e.clientX, e.clientY]; wake();
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0; if (forced || !ptr) return;
      const r = pet.getBoundingClientRect(), dx = ptr[0] - (r.left + r.width / 2), dy = ptr[1] - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260);
      look(dx / d * 5 * k, dy / d * 4 * k);
    });
  }, {passive: true});
  (function wander() {
    setTimeout(() => {
      if (!document.hidden && !forced && performance.now() - lastAct > 2500 && !pet.classList.contains("sleep")) look((Math.random() - .5) * 9, (Math.random() - .6) * 7);
      wander();
    }, 1400 + Math.random() * 2600);
  })();
  function wake() { lastAct = performance.now(); if (pet.classList.contains("sleep")) { pet.classList.remove("sleep"); blink(true); } }
  setInterval(() => { if (!chatOpen && performance.now() - lastAct > 45000) pet.classList.add("sleep"); }, 5000);
  addEventListener("keydown", wake, {passive: true});
  const focusLook = (x, y, ms) => { forced = [x, y]; look(x, y); clearTimeout(focusLook.t); if (ms) focusLook.t = setTimeout(() => { forced = null; }, ms); };

  // balão de fala rápido ao lado do mascote
  function say(t, ms = 3200) { tip.textContent = t; tip.classList.add("show"); clearTimeout(say.t); say.t = setTimeout(() => tip.classList.remove("show"), ms); }

  /* ---------------- conversa ---------------- */
  let chatOpen = false;
  const hist = (() => { try { return JSON.parse(sessionStorage.getItem("pd_oni") || "[]"); } catch (e) { return []; } })();
  const keep = () => { try { sessionStorage.setItem("pd_oni", JSON.stringify(hist.slice(-30))); } catch (e) {} };
  function openChat(on = !chatOpen) {
    if (on === chatOpen) return; chatOpen = on; wake();
    chat.classList.toggle("show", on); pet.classList.toggle("open", on); pet.classList.remove("news");
    try { snd.fx(on ? "open" : "back"); } catch (e) {}
    if (on) {
      if (!list.childElementCount) start();
      // no celular o teclado só abre quando a pessoa toca na caixa (senão cobre a conversa)
      renderSugg(); void chat.offsetWidth; if (!matchMedia("(pointer:coarse)").matches) inp.focus({preventScroll: true}); list.scrollTop = list.scrollHeight;
      setMood("happy", 900);
    } else if (chat.contains(document.activeElement)) btn.focus({preventScroll: true});
  }
  function start() {
    if (hist.length) hist.forEach(m => m.me ? addMe(m.t, true) : addBot(m.parts, m.acts && m.acts.map(id => data.pts.find(p => p.id === id)).filter(Boolean), true));
    else addBot([`Oi! Eu sou o ${NAME} 👹✨ Pergunte qualquer coisa sobre o mapa.`], null, true);
  }
  btn.onclick = () => { pet.classList.remove("boop"); void pet.offsetWidth; pet.classList.add("boop"); openChat(); };
  xBtn.onclick = () => openChat(false);
  chat.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); openChat(false); } });
  inp.addEventListener("input", () => { send.disabled = !inp.value.trim(); wake(); focusLook(-4, 3, 1500); });
  form.onsubmit = e => { e.preventDefault(); const q = inp.value.trim(); if (!q || busy) return; inp.value = ""; send.disabled = true; ask(q); };
  if (typeof KEYS !== "undefined") KEYS.k = () => openChat();

  function addMe(t, quiet) { list.append(el("div", {class: "om me", textContent: t})); if (!quiet) { hist.push({me: 1, t}); keep(); } list.scrollTop = list.scrollHeight; }
  // parts: textos simples ou {b: "destaque"}; acts: pontos com botão "ver no mapa"
  function addBot(parts, acts, quiet, src) {
    const m = el("div", {class: "om bot"});
    parts.forEach(x => m.append(typeof x === "string" ? x : el("b", {textContent: x.b})));
    if (src) m.append(el("span", {class: "src", textContent: src}));
    if (acts && acts.length) m.append(el("div", {class: "acts"}, ...acts.slice(0, 6).map(p => el("button", {class: "oa", type: "button", onclick: () => goTo(p)},
      el("span", {class: "tile", style: "--t:" + (typeof tagCor === "function" ? tagCor(p) : catOf(p).cor)}, svgI("pin", 12)), el("span", {textContent: acts.length > 1 ? p.nome : "Ver no mapa"})))));
    list.append(m); list.scrollTop = list.scrollHeight;
    if (!quiet) { hist.push({parts, acts: (acts || []).map(p => p.id)}); keep(); }
    return m;
  }
  function goTo(p) {
    if (!data.pts.includes(p)) return;
    openChat(false); // o cartão do ponto abre no mesmo canto; a conversa fica guardada
    select(p, true); setMood("happy", 1200); say(`Aqui: ${p.nome}!`, 2200);
  }
  let busy = false;
  async function ask(q) {
    busy = true; addMe(q); wake();
    const dots = el("div", {class: "om bot typing"}, el("i"), el("i"), el("i")); list.append(dots); list.scrollTop = list.scrollHeight;
    setMood("think"); forced = [4, -6];
    let a; try { a = answer(q); } catch (e) { a = {parts: ["Opa, tropecei aqui 😵 Tenta perguntar de outro jeito?"], mood: "sad"}; }
    await sleep(reduce ? 150 : 380 + Math.min(700, q.length * 12));
    dots.remove(); forced = null;
    setMood("talk"); const m = addBot([], null, true);
    // efeito de digitação: o texto aparece aos poucos
    const flat = a.parts.map(x => typeof x === "string" ? x : x.b).join(""), step = Math.max(1, Math.ceil(flat.length / 60));
    if (!reduce) for (let n = 0; n <= flat.length; n += step) { m.replaceChildren(...clip(a.parts, n)); list.scrollTop = list.scrollHeight; await sleep(16); }
    m.remove(); addBot(a.parts, a.acts, false, a.src);
    setMood(a.mood || "happy", a.mood === "sad" ? 2200 : 1400);
    if (!chatOpen) { pet.classList.add("news"); say(a.parts.map(x => typeof x === "string" ? x : x.b).join("").slice(0, 60) + "…", 4000); }
    renderSugg(a.next); busy = false;
  }
  function clip(parts, n) {
    const out = [];
    for (const x of parts) { if (n <= 0) break; const t = typeof x === "string" ? x : x.b, c = t.slice(0, n); n -= t.length; out.push(typeof x === "string" ? c : el("b", {textContent: c})); }
    return out;
  }
  function renderSugg(list2) {
    const s = list2 && list2.length ? list2 : starters();
    sugg.replaceChildren(...s.slice(0, 4).map(t => el("button", {type: "button", textContent: t, onclick: () => { if (!busy) ask(t); }})));
  }
  function starters() {
    const pts = pool(), out = [];
    const shuffled = [...pts].sort(() => Math.random() - .5);
    const withInfo = shuffled.find(p => lines(p).length > 1);
    if (withInfo) out.push(`O que tem em ${withInfo.nome}?`);
    const other = shuffled.find(p => p !== withInfo);
    if (other) out.push(`Onde fica ${other.nome}?`);
    const cats = data.cats.filter(k => pts.some(p => catOf(p) === k));
    if (cats.length) out.push(`Quais ${cats[Math.floor(Math.random() * cats.length)].nome.toLowerCase()} existem?`);
    out.push("Como mudo o modo do mapa?");
    return out;
  }

  /* ---------------- entendimento das perguntas ---------------- */
  const fold = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const STOP = new Set(("a o e as os um uma uns umas de da do das dos d em no na nos nas num numa por pelo pela pelos pelas para pra pro pras pros com sem sobre ao aos " +
    "que qual quais quem como quando quanto quanta quantos quantas onde porque pq por que oq q " +
    "eu me mim meu minha meus minhas tu te voce vc voces nos ele ela eles elas isso isto esse essa este esta aquele aquela la aqui ai ali ja so tb tambem " +
    "e eh ser sou sao era foi estar esta estao tem ter tenho temos ha haver vai vou ir fica ficam" +
    " pode posso podemos consigo da dar devo deve preciso precisa necessario necessaria necessarios necessarias " +
    "algum alguma alguns algumas tudo todo toda todos todas mais menos muito muita bem favor pfv pf por favor sabe saber diz dizer fala falar mostra mostrar " +
    "o que existe existem tipo coisa coisas ou nem se entao mas mapa site").split(/\s+/));
  // palavras que querem dizer a mesma coisa nos cartões
  const SYN = [
    ["cartao", "card", "cartoes", "cartoe"], ["requisito", "requisitos", "requer", "exige", "necessita", "item", "itens", "precisar"],
    ["policia", "policial", "policiais", "pm", "pms", "cop", "cops", "tira", "tiras", "viatura"], ["horario", "hora", "horas", "abre", "fecha", "funciona", "funcionamento", "aberto"],
    ["local", "localizacao", "endereco", "lugar", "fica", "onde", "chegar"], ["arma", "armas", "armamento", "pistola", "fuzil"],
    ["quantidade", "quantos", "quantas", "minimo", "maximo", "qtd", "numero", "membros", "pessoas", "jogadores", "players"],
    ["recompensa", "premio", "ganho", "lucro", "dinheiro", "pagamento", "paga", "valor", "preco", "custa", "custo", "grana", "loot"],
    ["tempo", "duracao", "demora", "cooldown", "espera", "intervalo", "minutos"], ["acao", "assalto", "assaltar", "roubo", "roubar", "puxar", "iniciar", "comecar", "fazer", "missao", "heist"],
    ["joalheria", "joia", "joias", "vangelico"], ["banco", "bancos", "fleeca"], ["loja", "lojas", "mercado", "conveniencia"],
    ["chave", "chaves", "key"], ["ferramenta", "furadeira", "drill", "lockpick", "pe de cabra", "c4", "explosivo", "termita"], ["hacker", "hack", "notebook", "laptop", "pendrive"],
    ["regra", "regras", "proibido", "pode", "permitido", "permite"], ["contato", "dono", "responsavel", "lider", "chefe"]
  ];
  const SYN_OF = new Map(); SYN.forEach((g, i) => g.forEach(w => SYN_OF.set(w, i)));
  const stem = w => w.length > 4 && /oes$|aes$/.test(w) ? w.slice(0, -3) + "ao" : w.length > 4 && /ns$/.test(w) ? w.slice(0, -2) + "m" : w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w;
  const words = s => fold(s).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  const terms = s => words(s).filter(w => !STOP.has(w) && (w.length > 1 || /\d/.test(w))).map(stem);
  function lev1(a, b) { // no máximo uma letra diferente (erro de digitação)
    if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return d + (a.length - i) + (b.length - j) <= 1;
  }
  // quanto a palavra da pergunta combina com uma palavra do texto
  function hit(q, t) {
    if (q === t) return 1;
    const g = SYN_OF.get(q); if (g !== undefined && g === SYN_OF.get(t)) return .85;
    if (q.length >= 4 && t.length >= 4 && (t.startsWith(q) || q.startsWith(t))) return .75;
    if (q.length >= 5 && lev1(q, t)) return .65;
    if (q.length >= 6 && t.length >= 6 && q.slice(0, 6) === t.slice(0, 6)) return .7;
    return 0;
  }
  const best = (q, toks) => { let m = 0; for (const t of toks) { const h = hit(q, t); if (h > m) { m = h; if (m === 1) break; } } return m; };

  /* ---------------- o que está escrito em cada ponto ---------------- */
  const pool = () => (data.pts || []).filter(p => { try { return avail(p); } catch (e) { return true; } });
  const T = v => String(v == null ? "" : v).trim();
  const cache = new WeakMap();
  // cada informação do cartão vira uma linha: {k: título, v: valor}
  function lines(p) {
    const sig = JSON.stringify([p.nome, p.blocks, p.cat, p.sub]); const c = cache.get(p); if (c && c.sig === sig) return c.l;
    const L = [], add = (k, v) => { k = T(k); v = T(v); if (!k && !v) return; L.push({k, v, tk: terms(k), tv: terms(v)}); };
    for (const b of p.blocks || []) {
      if (b.hidden) continue;
      if (b.type === "list") (b.items || []).forEach(x => T(x) && add(b.title, x));
      else if (b.type === "stat") add(b.title, [b.value, b.desc].map(T).filter(Boolean).join(" · "));
      else if (b.type === "icontext") add(b.title || b.label, [b.title && b.label, b.desc, b.badge].map(T).filter(Boolean).join(" · "));
      else if (b.type === "alert") add(b.title, b.msg);
      else if (b.type === "image") add("", b.caption);
      else { // texto: cada linha separada; "Chave: valor" dentro do texto também vira título
        const tl = T(b.text).split(/\n+/).map(T).filter(Boolean);
        if (!tl.length) add(b.title, "");
        tl.forEach(x => { const m = x.match(/^([^:]{2,40}):\s*(.+)$/); m && !T(b.title) ? add(m[1], m[2]) : add(b.title, x); });
      }
    }
    cache.set(p, {sig, l: L}); return L;
  }
  const where = p => { let b = null, m = 1e9; (typeof ZONES !== "undefined" ? ZONES : []).forEach(z => { const d = Math.hypot(z.x - p.x, z.y - p.y); if (d < m) { m = d; b = z; } }); return b; };
  const catName = p => [catOf(p).nome, (subOf(p) || {}).nome].filter(Boolean).join(" · ");

  // ajuda sobre o próprio site
  const HELP = [
    {q: "modo modos noturno claro pink cor tema escuro mudar mudo muda trocar troco troca alterar", a: ["Use o botão do topo (lua, sol ou coração) ou a tecla ", {b: "C"}, ". Ele alterna entre os modos ", {b: "claro"}, ", ", {b: "noturno"}, " e ", {b: "pink"}, "."]},
    {q: "3d visao inclinar girar rotacionar norte", a: ["Aperte ", {b: "T"}, " para a visão 3D, ", {b: "Q"}, " e ", {b: "E"}, " para girar e ", {b: "N"}, " para voltar ao norte."]},
    {q: "atalho atalhos teclado tecla teclas comandos", a: ["Os atalhos principais: ", {b: "WASD"}, " move, ", {b: "+ / −"}, " zoom, ", {b: "T"}, " 3D, ", {b: "C"}, " modo, ", {b: "V"}, " viajar, ", {b: "R"}, " minimapa, ", {b: "/"}, " busca, ", {b: "?"}, " guia e ", {b: "K"}, " me chama."]},
    {q: "buscar busca procurar pesquisar achar encontrar ponto", a: ["Clique em ", {b: "Busca"}, " no topo (ou aperte ", {b: "/"}, ") para procurar pontos por nome. Ou é só me perguntar aqui!"]},
    {q: "viajar regiao regioes ir para teleporte", a: ["No botão do canto superior esquerdo (ou tecla ", {b: "V"}, ") você escolhe uma região e o mapa voa até lá."]},
    {q: "salvar lista favorito favoritos guardar", a: ["Com um ponto aberto, aperte ", {b: "L"}, " (Salvar na lista) para guardá-lo nos seus favoritos."]},
    {q: "criar adicionar editar novo ponto marcar marcacao senha editor", a: ["Para criar ou editar pontos, use o ", {b: "lápis"}, " do topo. Ele pede a senha de edição do grupo."]},
    {q: "minimapa mapa pequeno", a: ["O minimapa fica no canto inferior esquerdo. Clique nele (ou ", {b: "R"}, ") para ampliar e clicar em qualquer lugar."]},
    {q: "som musica audio mudo silencio", a: ["Os botões de alto-falante e disco no topo ligam e desligam os ", {b: "sons"}, " (", {b: "M"}, ") e a ", {b: "música"}, " (", {b: "J"}, ")."]}
  ].map(h => ({...h, t: terms(h.q)}));

  function answer(raw) {
    const f = fold(raw).trim(), q = terms(raw);
    if (/^(oi+|ola|opa|eae|eai|e ai|salve|fala|bom dia|boa tarde|boa noite|hey|hello)\b/.test(f) && q.length <= 2)
      return {parts: ["Oi! 😄 Me pergunte sobre qualquer ponto do mapa: requisitos, onde fica, o que tem lá…"], mood: "happy"};
    if (/\b(obrigad|valeu|vlw|tmj|brigad)/.test(f)) return {parts: ["Tamo junto! 💖 Se precisar, é só chamar."], mood: "happy"};
    if (/\b(quem (e|eh) voce|seu nome|vc e|voce e o que|o que voce faz)/.test(f)) return {parts: [`Eu sou o ${NAME}, o espírito da Pink Demons 👹 Leio tudo que está nos pontos do mapa e respondo pra você.`], mood: "happy"};
    if (!q.length) return {parts: ["Não entendi muito bem 🤔 Me pergunte algo como ", {b: "onde fica a joalheria"}, "."], mood: "sad"};

    let pts = pool();
    const wantWhere = /\b(onde|aonde|localiza|fica\b|chegar|endereco)/.test(f);
    const wantNeed = /\b(precis|necessar|requisit|requer|exig|pra puxar|para puxar|pra iniciar|para iniciar|pra fazer|para fazer)/.test(f);
    const wantList = /\b(quais|lista|listar|todos|todas|tem algum|existem|mostre)\b/.test(f);
    const cm = f.match(/\bquant[oa]s\s+([a-z0-9]+)/), cw = cm && stem(cm[1]);
    const wantCount = !!cm && (/^(ponto|lugar|lugare|locai|local)$/.test(cw) || data.cats.some(k => best(cw, terms(k.nome)) >= .85));
    // região citada na pergunta ("em Sandy Shores")
    const zs = typeof ZONES !== "undefined" ? ZONES : [], zHit = zs.map(z => ({z, s: terms(z.nome).reduce((a, w) => { const h = best(w, q); return a + (h >= .75 ? h : 0); }, 0) / terms(z.nome).length})).sort((a, b) => b.s - a.s)[0];
    const inZone = zHit && zHit.s >= .5 && /\b(em|no|na|perto|regiao|lado)\b/.test(f) ? zHit.z : null;

    if (wantCount && /^(ponto|lugar|lugare|locai|local)$/.test(cw) && !inZone) return {parts: ["O mapa tem ", {b: String(pts.length)}, ` ${pts.length === 1 ? "ponto" : "pontos"} agora.`], mood: "happy"};
    let zq = q;
    if (inZone) {
      const zt = terms(inZone.nome); zq = q.filter(w => best(w, zt) < .65);
      const here = pts.filter(p => where(p) === inZone);
      if (!here.length) return {parts: ["Não tem nenhum ponto marcado em ", {b: inZone.nome}, " ainda."], mood: "sad"};
      pts = here;
      if (!zq.length || zq.every(w => SYN_OF.get(w) === SYN_OF.get("local"))) return {parts: [`Em `, {b: inZone.nome}, ` tem ${here.length} ${here.length === 1 ? "ponto" : "pontos"}:`], acts: here.slice(0, 6), mood: "happy"};
    }
    // 1) pontuação de cada ponto
    const scored = pts.map(p => {
      const nt = terms(p.nome), ct = terms(catName(p)), L = lines(p);
      let sn = 0, sc = 0; const used = new Set();
      zq.forEach((w, i) => { const a = best(w, nt), c = best(w, ct); if (a >= .65) { sn += a * 5; used.add(i); } else if (c >= .65) { sc += c * 2.5; used.add(i); } });
      // linhas: só as palavras que não foram usadas para achar o lugar
      const rest = zq.map((w, i) => used.has(i) ? null : w).filter(Boolean);
      let bl = null, bs = 0, sumL = 0;
      L.forEach(l => {
        let s = 0; rest.forEach(w => { const a = best(w, l.tk), b2 = best(w, l.tv); s += Math.max(a * 1.4, b2); });
        // sem palavra sobrando, qualquer linha conta um pouquinho (para descrever o lugar)
        if (wantNeed && /necess|requisit|precis|\bitem\b|exig/.test(fold(l.k))) s += 1.2;
        if (s > bs) { bs = s; bl = l; } sumL += s;
      });
      const full = zq.length ? (used.size + (bs > 0 ? Math.min(rest.length, bs) : 0)) / zq.length : 0;
      return {p, sn, sc, bl, bs, rest, score: sn + sc + bs * 1.6 + Math.min(sumL, 6) * .15 + full * .8};
    }).filter(x => x.score > .6).sort((a, b) => b.score - a.score);

    // 2) ajuda do site
    const help = HELP.map(h => ({h, s: q.reduce((s, w) => s + best(w, h.t), 0) / Math.max(2, q.length)})).sort((a, b) => b.s - a.s)[0];
    if (help && help.s >= .5 && (!scored.length || help.s * 6 > scored[0].score) && !(scored.length && scored[0].bs >= 1)) return {parts: help.h.a, mood: "happy"};

    // 3) perguntas de lista / contagem por categoria
    const catHit = data.cats.map(k => ({k, s: zq.reduce((s, w) => s + best(w, terms(k.nome)), 0)})).sort((a, b) => b.s - a.s)[0];
    if ((wantList || wantCount) && catHit && catHit.s >= .7) {
      const inCat = pts.filter(p => catOf(p) === catHit.k);
      if (!inCat.length) return {parts: ["Ainda não tem nenhum ponto de ", {b: catHit.k.nome}, " no mapa."], mood: "sad"};
      return {parts: [inCat.length === 1 ? "Tem " : "Tem ", {b: String(inCat.length)}, ` ${inCat.length === 1 ? "ponto" : "pontos"} de `, {b: catHit.k.nome}, inCat.length > 6 ? ". Os primeiros:" : ":"], acts: inCat.slice(0, 6), mood: "happy"};
    }
    const onlyCat = catHit && catHit.s >= .7 && zq.every(w => best(w, terms(catHit.k.nome)) >= .99 || SYN_OF.get(w) === SYN_OF.get("local"));
    if (onlyCat) {
      const inCat = pts.filter(p => catOf(p) === catHit.k);
      if (inCat.length > 1 || inZone && inCat.length) return {parts: [`Tem ${inCat.length} ${inCat.length === 1 ? "ponto" : "pontos"} de `, {b: catHit.k.nome}, inZone ? ` em ${inZone.nome}` : "", inCat.length === 1 ? ":" : wantWhere ? ". Escolha um que eu te levo lá:" : ". Qual deles? 👇"], acts: inCat.slice(0, 6), mood: "think", next: inCat.slice(0, 3).map(p => `O que tem em ${p.nome}?`)};
    }
    if (wantCount && !scored.length) return {parts: ["O mapa tem ", {b: String(pts.length)}, " pontos agora."], mood: "happy"};

    if (!scored.length) {
      const tip2 = pts.length ? pts.slice().sort(() => Math.random() - .5).slice(0, 3).map(p => `O que tem em ${p.nome}?`) : null;
      return {parts: [pts.length ? "Hmm, não achei isso no mapa 😕 Tente com outras palavras, ou com o nome do lugar." : "O mapa ainda está carregando os pontos. Tenta de novo em um instante!"], mood: "sad", next: tip2};
    }

    const top = scored[0], twin = scored.filter(x => x !== top && x.score >= top.score * .9 && x.p.nome !== top.p.nome);
    // vários lugares igualmente bons (ex.: "banco" com 4 bancos e nada mais específico)
    if (twin.length && !top.sn && !(top.bl && top.bs >= 1)) {
      const many = [top, ...twin].slice(0, 6).map(x => x.p);
      return {parts: ["Achei mais de um lugar. Qual deles? 👇"], acts: many, mood: "think", next: many.slice(0, 3).map(p => `O que tem em ${p.nome}?`)};
    }
    const p = top.p, z = where(p), L = lines(p);

    // 4) "onde fica"
    if (wantWhere && (!top.bl || top.bs < 1)) {
      return {parts: [{b: p.nome}, z ? " fica em " : " está marcado no mapa", ...(z ? [{b: z.nome}, ` (${z.sub.toLowerCase()})`] : []), ". Clique abaixo que eu te levo lá! 🗺️"], acts: [p], mood: "happy"};
    }
    // 5) uma informação específica do cartão
    if (top.bl && top.bs >= .65) {
      const l = top.bl, also = L.filter(x => x !== l && x.k && x.k === l.k).slice(0, 4);
      const parts = [];
      if (l.k && l.v) parts.push("Em ", {b: p.nome}, `, ${l.k.replace(/:$/, "")}: `, {b: l.v});
      else parts.push("Em ", {b: p.nome}, ": ", {b: l.v || l.k});
      if (also.length) parts.push("\n• " + also.map(x => x.v).join("\n• "));
      parts.push(".");
      return {parts, acts: [p], src: "Do cartão: " + p.nome, mood: "happy", next: [`Onde fica ${p.nome}?`, `O que mais tem em ${p.nome}?`]};
    }
    // 6) resumo do lugar
    const show = L.slice(0, 6);
    if (!show.length) return {parts: [{b: p.nome}, ` é um ponto de ${catName(p)}`, z ? ` em ${z.nome}` : "", ". Ainda não tem informações no cartão dele."], acts: [p], mood: "happy"};
    const parts = ["Sobre ", {b: p.nome}, ` (${catName(p)}${z ? " · " + z.nome : ""}):`];
    show.forEach(l => { parts.push("\n• "); if (l.k && l.v) parts.push(l.k + ": ", {b: l.v}); else parts.push(l.v || l.k); });
    if (L.length > show.length) parts.push(`\n…e mais ${L.length - show.length} no cartão.`);
    return {parts, acts: [p], mood: "happy", next: [`Onde fica ${p.nome}?`]};
  }
  window.oniAnswer = q => answer(q); // útil para testar no console

  /* ---------------- entrada ---------------- */
  const show = () => { pet.hidden = false; place(); setTimeout(() => { if (!chatOpen && !hist.length) { setMood("happy", 1200); say(`Oi! Sou o ${NAME}. Pergunte sobre o mapa 💬`, 4200); } }, 900); };
  // entra logo depois da animação de boas-vindas do mapa
  setTimeout(show, 1800);
})();
