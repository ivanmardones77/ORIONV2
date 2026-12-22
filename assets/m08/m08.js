/* ===== ORION · MISIÓN 08: «TRES LUCES» (Final extendido de campaña) =====
   Reutiliza 100 % del motor 3D de V158 (Three.js, WebGLRenderer, postprocesado ACES+bloom,
   modelos base, texturas cacheadas, audio, pantalla de carga, HUD táctil y controles).
   Cero segunda instancia de Three.js, cero canvas adicional, cero iframe. */
(function () {
  'use strict';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const smooth = t => t * t * (3 - 2 * t);

  const LIMITS = { x: 14.5, y: 7.4 };
  const MAX_HULL = 100;

  /* ---------- datos de las 3 nodrizas (fieles al prototipo de referencia) ---------- */
  const SHIPS = [
    {
      name: 'REFERENCIA',
      subtitle: 'Primera nodriza · Pasada al ras',
      hullHex: 0x3b4252, trimHex: 0x5c687f, accentHex: 0xff6b4a,
      speed: 49, length: 900, quota: 4,
      ports: [[120,-8,-3],[193,6,-3],[263,10,2],[332,-9,3],[407,-3,-5],[483,9,-3],[561,-10,1],[639,4,4],[728,10,-4],[819,-6,-2]],
      obstacles: [
        [163,0,-10.65,2.1,10.8,10,'antenna'],
        [304,10,-10.65,5.1,14.1,24,'cargo'],
        [455,-10.5,-10.65,5.3,15.1,27,'cargo'],
        [518,2.5,2.65,6.6,8.35,8,'arch'],
        [666,0,-10.65,3.8,12.6,18,'vent'],
        [785,-9,-10.65,4.7,14.6,20,'mast']
      ],
      swarms: [
        [59,'cuna',[[-13,4],[12,3]]],
        [179,'cuna',[[-13,3],[-7,1],[11,4]]],
        [403,'tenaza',[[-15,5],[14,-1],[15,5]]],
        [639,'cuna',[[-12,0],[-4,4],[4,-3],[12,0]]]
      ]
    },
    {
      name: 'BASTIÓN',
      subtitle: 'Segunda nodriza · Corredor industrial',
      hullHex: 0x353b47, trimHex: 0x625a4e, accentHex: 0xff9b40,
      speed: 51, length: 995, quota: 5,
      ports: [[113,8,-2],[186,-8,-4],[250,3,3],[326,11,-4],[396,-11,-3],[467,-3,3],[532,9,1],[601,-7,-4],[681,11,-3],[754,3,4],[830,-10,0],[913,8,-4]],
      obstacles: [
        [159,-6,-10.65,4.1,13.8,20,'vent'],
        [282,8,2.6,8.4,8.7,14,'gantry'],
        [282,-11,-10.65,5.1,12.35,13,'cargo'],
        [444,4.4,-10.65,4.8,16.3,26,'mast'],
        [569,-11,-10.65,5.8,15.8,24,'cargo'],
        [633,9.5,1.9,7.7,8.7,15,'gantry'],
        [791,0,-10.65,5.0,12.8,21,'vent'],
        [880,10,-10.65,5.5,15.1,20,'mast']
      ],
      swarms: [
        [60,'cuna',[[-13,3],[13,1]]],
        [140,'tenaza',[[-14,3],[-14,-3],[14,2]]],
        [351,'ancla',[[-8,4],[9,-1]]],
        [570,'cuna',[[-12,0],[-4,4],[4,-3],[12,1]]],
        [747,'tenaza',[[-15,4],[14,-2],[15,4]]]
      ]
    },
    {
      name: 'AGUJA',
      subtitle: 'Última nodriza · Defensa orbital',
      hullHex: 0x2d2b3a, trimHex: 0x5c4764, accentHex: 0xff4668,
      speed: 54, length: 1080, quota: 6,
      ports: [[111,-8,0],[178,8,-4],[243,-10,-3],[313,9,3],[379,-4,4],[451,12,-2],[521,-10,-3],[593,8,-2],[667,-8,3],[735,11,-3],[808,-11,0],[882,2,4],[951,10,-3],[1020,-9,-1]],
      obstacles: [
        [145,3,-10.65,3.4,13.2,17,'antenna'],
        [212,9.5,-10.65,5.8,14.2,21,'cargo'],
        [278,-8.5,2.0,7.7,8.7,13,'gantry'],
        [361,9.5,-10.65,5.6,15.4,22,'mast'],
        [414,-8,-10.65,4.6,16.2,19,'antenna'],
        [486,0,2.9,8.9,8.7,15,'arch'],
        [558,10,-10.65,6.1,13.8,26,'cargo'],
        [627,-8,-10.65,5.4,16.6,21,'mast'],
        [706,9,1.9,7.7,8.8,12,'gantry'],
        [772,1,-10.65,4.2,13.8,22,'vent'],
        [843,-10,-10.65,5.8,15.6,25,'cargo'],
        [915,9.7,2.1,7.4,9,13,'gantry'],
        [986,1,-10.65,4.3,12.6,14,'vent']
      ],
      swarms: [
        [52,'cuna',[[-12,5],[14,-1]]],
        [138,'cuna',[[-12,-1],[-5,4],[3,-4],[12,2]]],
        [336,'tenaza',[[-15,4],[-14,-3],[15,1]]],
        [525,'ancla',[[-10,3],[9,-2]]],
        [716,'cuna',[[-12,0],[-4,3],[4,-4],[12,2]]],
        [873,'tenaza',[[-15,4],[14,-3],[14,4]]]
      ]
    }
  ];

  const WAVES = [
    [
      { t: 0.8, k: 'cuna', pos: [[-12,-1],[-4,3],[4,-3],[12,1]] },
      { t: 7.0, k: 'tenaza', pos: [[-14,3],[-13,-3],[13,-3],[14,3]] },
      { t: 13.5, k: 'ancla', pos: [[-7,-1],[7,2]] },
      { t: 20.0, k: 'cuna', pos: [[-11,-4],[-5,4],[5,4],[11,-4]] }
    ],
    [
      { t: 0.8, k: 'tenaza', pos: [[-14,4],[-12,-1],[12,-1],[14,4]] },
      { t: 6.2, k: 'ancla', pos: [[-10,-3],[0,2],[10,-3]] },
      { t: 12.6, k: 'cuna', pos: [[-11,3],[-5,-2],[0,5],[5,-2],[11,3]] },
      { t: 19.0, k: 'tenaza', pos: [[-14,-3],[-12,4],[12,4],[14,-3]] }
    ],
    [
      { t: 0.8, k: 'cuna', pos: [[-13,3],[-8,-2],[-3,5],[3,-5],[8,2],[13,-3]] },
      { t: 6.0, k: 'tenaza', pos: [[-14,4],[-12,-3],[12,-3],[14,4]] },
      { t: 11.8, k: 'ancla', pos: [[-10,1],[0,-3],[10,1]] },
      { t: 18.0, k: 'cuna', pos: [[-12,-4],[-7,4],[0,-1],[7,4],[12,-4]] },
      { t: 23.0, k: 'tenaza', pos: [[-14,3],[-12,-4],[12,-4],[14,3]] }
    ]
  ];

  const ENEMY_DEF = {
    cuna: { hp: 2, speed: 12.0, r: 1.85, pts: 100, label: 'Cuña' },
    tenaza: { hp: 3, speed: 9.6, r: 2.15, pts: 160, label: 'Tenaza' },
    ancla: { hp: 5, speed: 8.2, r: 2.45, pts: 230, label: 'Ancla' }
  };

  const ORDERS = {
    cover: { time: 5.0, cd: 6.25, label: 'Cubridme', key: '1' },
    sweep: { time: 5.6, cd: 6.25, label: 'Romped filas', key: '2' },
    focus: { time: 5.6, cd: 6.25, label: 'Concentrad fuego', key: '3' }
  };

  const CSS_M08 = `
#v158.m08-on .q8-boss{top:calc(max(8px,env(safe-area-inset-top)) + 48px)}
#v158.m08-on .m08-orders{position:absolute;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:8px;z-index:8;pointer-events:auto}
#v158.m08-on .m08-orders[hidden]{display:none}
#v158.m08-on .m08-ord{position:relative;overflow:hidden;min-width:112px;min-height:46px;padding:6px 12px;border:1px solid rgba(141,255,216,.38);background:rgba(7,14,28,.82);color:#eef6ff;font:800 11px/1.1 OrionUI,Arial,sans-serif;letter-spacing:.03em;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);text-align:left;cursor:pointer;touch-action:manipulation}
#v158.m08-on .m08-ord b{display:block;font:italic 900 12px OrionDisplay,Impact,sans-serif;color:#ffd76a;letter-spacing:.04em}
#v158.m08-on .m08-ord small{display:block;font:700 9.5px OrionUI,Arial,sans-serif;color:#9edfff;opacity:.92}
#v158.m08-on .m08-ord i{position:absolute;left:0;bottom:0;height:3px;width:0%;background:#39f2d4;pointer-events:none}
#v158.m08-on .m08-ord.act{border-color:#ffd76a;box-shadow:0 0 14px rgba(255,215,106,.45);background:rgba(28,36,58,.92)}
#v158.m08-on .m08-ord.cd{opacity:.58}
#v158.m08-on .m08-ord.cd i{background:#ff9b40}
#v158.m08-on .m08-cut{position:absolute;inset:0;z-index:12;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none;background:linear-gradient(to bottom,rgba(3,6,14,.78) 0%,rgba(3,6,14,0) 18%,rgba(3,6,14,0) 68%,rgba(3,6,14,.86) 100%)}
#v158.m08-on .m08-cut[hidden]{display:none}
#v158.m08-on .m08-cut-top{padding:max(14px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) 0 max(18px,env(safe-area-inset-left));display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
#v158.m08-on .m08-cut-t{text-shadow:0 2px 10px rgba(0,0,0,.85)}
#v158.m08-on .m08-cut-t small{display:block;font:800 10.5px OrionUI,Arial,sans-serif;letter-spacing:.22em;color:#8dffd8;text-transform:uppercase}
#v158.m08-on .m08-cut-t b{display:block;font:italic 900 clamp(22px,4.4vw,36px) OrionDisplay,Impact,sans-serif;color:#fff3dc;letter-spacing:.03em}
#v158.m08-on .m08-cut-skip{pointer-events:auto;min-height:40px;padding:8px 16px;font:800 12px OrionUI,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;background:rgba(12,20,38,.86);border:1px solid rgba(255,215,106,.55);color:#ffd76a;cursor:pointer}
#v158.m08-on .m08-cut-bot{padding:0 max(18px,env(safe-area-inset-right)) max(22px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));display:flex;justify-content:center}
#v158.m08-on .m08-cut-line{pointer-events:auto;max-width:min(92vw,720px);width:100%;display:flex;gap:12px;align-items:center;background:rgba(6,11,24,.9);border-left:4px solid #ffd76a;padding:12px 16px;box-shadow:0 12px 32px rgba(0,0,0,.55)}
#v158.m08-on .m08-cut-line img{width:54px;height:54px;object-fit:cover;border:1px solid rgba(255,215,106,.45);flex-shrink:0}
#v158.m08-on .m08-cut-line .who{font:italic 900 13px OrionDisplay,Impact,sans-serif;color:#ffd76a;letter-spacing:.08em;text-transform:uppercase}
#v158.m08-on .m08-cut-line p{margin:3px 0 0;font:600 clamp(13px,2.2vw,16px)/1.35 OrionUI,Arial,sans-serif;color:#f4f8ff}
#v158.m08-on .m08-qte{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:11;pointer-events:auto;text-align:center;background:rgba(6,12,26,.9);border:2px solid #ffd76a;padding:14px 22px;box-shadow:0 0 28px rgba(255,215,106,.35)}
#v158.m08-on .m08-qte[hidden]{display:none}
#v158.m08-on .m08-qte b{display:block;font:italic 900 clamp(16px,3vw,22px) OrionDisplay,Impact,sans-serif;color:#fff3dc;letter-spacing:.04em}
#v158.m08-on .m08-qte small{display:block;color:#8dffd8;font:700 11px OrionUI,Arial,sans-serif;margin:4px 0 10px}
#v158.m08-on .m08-qte .bar{width:min(64vw,260px);height:7px;background:rgba(255,255,255,.15);margin:0 auto 10px;overflow:hidden}
#v158.m08-on .m08-qte .bar i{display:block;height:100%;background:linear-gradient(90deg,#39f2d4,#ffd76a)}
#v158.m08-on .m08-qte .row{display:flex;gap:10px;justify-content:center}
#v158.m08-on .m08-qte .go{background:linear-gradient(166deg,#ff9a4c,#b82e1d);border:0;color:#fff;font:italic 900 13px OrionDisplay,Impact,sans-serif;padding:9px 18px;cursor:pointer}
#v158.m08-on .m08-qte .sk{background:rgba(20,30,52,.9);border:1px solid rgba(255,255,255,.35);color:#dce8ff;font:700 11px OrionUI,Arial,sans-serif;padding:9px 14px;cursor:pointer}
#v158.m08-on .m08-badge{position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 74px);transform:translateX(-50%);pointer-events:none;font:800 10.5px OrionUI,Arial,sans-serif;letter-spacing:.14em;color:#8dffd8;background:rgba(5,12,24,.78);border:1px solid rgba(57,242,212,.38);padding:3px 10px;white-space:nowrap}
#v158.m08-on .m08-badge[hidden]{display:none}
#v158.m08-on .m08-retry{position:absolute;inset:0;z-index:13;display:grid;place-content:center;gap:12px;text-align:center;background:rgba(5,8,18,.82);padding:20px}
#v158.m08-on .m08-retry[hidden]{display:none}
#v158.m08-on .m08-retry b{font:italic 900 clamp(24px,5vw,36px) OrionDisplay,Impact,sans-serif;color:#ff8678}
#v158.m08-on .m08-retry p{color:#d8e6ff;font:600 13px/1.4 OrionUI,Arial,sans-serif;max-width:420px;margin:0 auto}
#v158.m08-on .m08-retry .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
#v158.m08-on .m08-squad{display:flex;gap:8px;margin-top:4px;font:700 10px OrionUI,Arial,sans-serif}
#v158.m08-on .m08-squad[hidden]{display:none}
#v158.m08-on .m08-squad span{display:inline-flex;align-items:center;gap:4px;color:#dceeff}
#v158.m08-on .m08-squad i{display:inline-block;width:7px;height:7px;border-radius:50%}
#v158.m08-on .q8-radio{--vc:#ffd76a;align-items:center;gap:11px;width:min(36vw,400px);padding:8px 14px 8px 8px;border-left:4px solid var(--vc);background:linear-gradient(90deg,rgba(5,10,22,.93),rgba(5,10,22,.72));font-size:14px;line-height:1.3;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 58px)}
#v158.m08-on .q8-radio img{width:62px;height:62px;flex:none;background:#14182c;border:1px solid var(--vc)}
#v158.m08-on .q8-radio b{color:var(--vc);font:italic 900 13px OrionDisplay,Impact,sans-serif;letter-spacing:.08em;margin-bottom:2px}
#v158.m08-on .q8-radio.lost img{filter:grayscale(1) contrast(1.6) brightness(.55);opacity:.55}
#v158.m08-on .q8-radio.lost span{color:#8fa0bd;letter-spacing:.2em}
#v158.m08-on img[data-who="LINCE"],#v158.m08-on img[data-who="VELA"]{object-fit:contain;padding:3px;box-sizing:border-box}
#v158.m08-on img[data-who="VELA"]{filter:hue-rotate(215deg) saturate(1.5) brightness(1.15)}
body[data-layout="left"] #v158.m08-on .q8-radio{border-left:0;border-right:4px solid var(--vc)}
#v158.m08-on .m08-cutin{position:absolute;left:0;right:0;top:24%;height:30%;z-index:7;pointer-events:none;background:#05070f center 34%/cover no-repeat;clip-path:polygon(0 12%,100% 0,100% 88%,0 100%);animation:m08in .16s ease-out}
#v158.m08-on .q8-warn{top:15%}
#v158.m08-on .q8-hint{max-width:min(24vw,330px);text-align:right;line-height:1.35}
#v158.m08-on .m08-cutin[hidden]{display:none}
@keyframes m08in{from{transform:translateX(-60%);opacity:0}}
@media(prefers-reduced-motion:reduce){#v158.m08-on .m08-cutin{animation:none}}
@media(max-width:680px){
 #v158.m08-on .m08-orders{left:max(10px,env(safe-area-inset-left));bottom:calc(max(12px,env(safe-area-inset-bottom)) + 98px);transform:none;flex-direction:column;gap:5px}
 #v158.m08-on .m08-ord{min-width:104px;min-height:40px;padding:4px 9px}
 body[data-layout="left"] #v158.m08-on .m08-orders{left:auto;right:max(10px,env(safe-area-inset-right))}
 #v158.m08-on .q8-radio{width:min(60vw,260px);bottom:auto;top:calc(max(8px,env(safe-area-inset-top)) + 118px);font-size:12px}
 #v158.m08-on .q8-radio img{width:42px;height:42px}
}
@media(max-height:460px){
 #v158.m08-on .q8-ban{top:46%}
 #v158.m08-on .q8-warn{top:32%;left:64%;white-space:nowrap}
 #v158.m08-on .m08-orders{left:max(10px,env(safe-area-inset-left));transform:none;bottom:max(8px,env(safe-area-inset-bottom));gap:6px}
 body[data-layout="left"] #v158.m08-on .m08-orders{left:auto;right:max(10px,env(safe-area-inset-right))}
 #v158.m08-on .q8-radio{width:min(38vw,320px);bottom:auto;top:calc(max(6px,env(safe-area-inset-top)) + 92px);padding:5px 9px 5px 5px;gap:8px;font-size:12.5px}
 #v158.m08-on .q8-radio img{width:44px;height:44px}
 #v158.m08-on .m08-ord{min-width:96px;min-height:38px;padding:4px 8px}
 #v158.m08-on .m08-cut-line img{width:42px;height:42px}
}
`;

  function core() {
    return window.V158 && window.V158._core;
  }

  let ui = null;
  let S = null;
  let M = { on: false, paused: false, direct: false, cb: null, raf: 0, last: 0, seen: {}, said: {}, reduceMotion: false };

  function ensureUI(C) {
    if (ui) return ui;
    const st = document.createElement('style');
    st.id = 'm08Style';
    st.textContent = CSS_M08;
    document.head.appendChild(st);
    const root = C.F.root;

    const orders = document.createElement('div');
    orders.className = 'm08-orders';
    orders.hidden = true;
    orders.innerHTML =
      '<button type="button" class="m08-ord" data-ord="cover"><b>1 · CUBRIDME</b><small>Lince intercepta</small><i></i></button>' +
      '<button type="button" class="m08-ord" data-ord="sweep"><b>2 · ROMPED FILAS</b><small>Barrido enjambre</small><i></i></button>' +
      '<button type="button" class="m08-ord" data-ord="focus"><b>3 · CONCENTRAD</b><small>Foco en torreta</small><i></i></button>';

    const badge = document.createElement('div');
    badge.className = 'm08-badge';
    badge.hidden = true;

    const cut = document.createElement('div');
    cut.className = 'm08-cut';
    cut.hidden = true;
    cut.innerHTML =
      '<div class="m08-cut-top"><div class="m08-cut-t"><small data-c="sub"></small><b data-c="title"></b></div>' +
      '<button type="button" class="m08-cut-skip" data-c="skip">Saltar ▸</button></div>' +
      '<div class="m08-cut-bot"><div class="m08-cut-line"><img data-c="img" alt=""><div><div class="who" data-c="who"></div><p data-c="txt"></p></div></div></div>';

    const qte = document.createElement('div');
    qte.className = 'm08-qte';
    qte.hidden = true;
    qte.innerHTML =
      '<b>SINCRONIZA LA PASADA</b><small>Opcional · da cobertura extra · no bloquea</small>' +
      '<div class="bar"><i data-q="bar"></i></div>' +
      '<div class="row"><button type="button" class="go" data-q="hit">Coordinar [Espacio]</button><button type="button" class="sk" data-q="skip">Omitir</button></div>';

    const retry = document.createElement('div');
    retry.className = 'm08-retry';
    retry.hidden = true;
    retry.innerHTML =
      '<b data-r="title">SEÑAL PERDIDA</b><p data-r="msg"></p>' +
      '<div class="row"><button type="button" class="m08-cut-skip" data-r="again">↻ Reintentar sector</button><button type="button" data-r="exit">Volver al puente</button></div>';

    const squadRow = document.createElement('div');
    squadRow.className = 'm08-squad';
    squadRow.hidden = true;
    squadRow.innerHTML =
      '<span><i style="background:#39f2d4"></i>Lince</span>' +
      '<span><i style="background:#ffd76a"></i><em data-s="rname">Vela</em></span>';
    const hudBox = root.querySelector('.q8-hud');
    if (hudBox) hudBox.appendChild(squadRow);

    const cutin = document.createElement('div');
    cutin.className = 'm08-cutin';
    cutin.hidden = true;
    root.appendChild(cutin);
    root.appendChild(orders);
    root.appendChild(badge);
    root.appendChild(cut);
    root.appendChild(qte);
    root.appendChild(retry);

    orders.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-ord]');
      if (!b || !M.on || !S || S.phase === 'cut' || S.phase === 'retry') return;
      e.preventDefault();
      e.stopPropagation();
      issueOrder(b.dataset.ord);
    });
    cut.addEventListener('pointerdown', e => {
      const sk = e.target.closest('[data-c="skip"]');
      if (sk) { e.preventDefault(); e.stopPropagation(); finishCutscene(); return; }
      const ln = e.target.closest('.m08-cut-line');
      if (ln) { e.preventDefault(); e.stopPropagation(); advanceCutscene(); }
    });
    qte.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (e.target.closest('[data-q="hit"]')) resolveQTE(true);
      else if (e.target.closest('[data-q="skip"]')) resolveQTE(false);
    });
    retry.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (e.target.closest('[data-r="again"]')) retryCheckpoint();
      else if (e.target.closest('[data-r="exit"]')) exitMission(false, true);
    });

    ui = { cutin, cLine: cut.querySelector('.m08-cut-line'), lDot: squadRow.querySelector('i'), orders, badge, cut, qte, retry, squadRow,
      rname: squadRow.querySelector('[data-s="rname"]'),
      ordBtns: {
        cover: orders.querySelector('[data-ord="cover"]'),
        sweep: orders.querySelector('[data-ord="sweep"]'),
        focus: orders.querySelector('[data-ord="focus"]')
      },
      cSub: cut.querySelector('[data-c="sub"]'),
      cTitle: cut.querySelector('[data-c="title"]'),
      cImg: cut.querySelector('[data-c="img"]'),
      cWho: cut.querySelector('[data-c="who"]'),
      cTxt: cut.querySelector('[data-c="txt"]'),
      qBar: qte.querySelector('[data-q="bar"]'),
      rTitle: retry.querySelector('[data-r="title"]'),
      rMsg: retry.querySelector('[data-r="msg"]')
    };
    return ui;
  }

  /* ---------- canon real de ORION (leído del estado de la Misión 07) ---------- */
  function loreCtx(opt) {
    const spare = opt && opt.kaelFate === 'spare';
    const maraTrust = !(opt && opt.maraChoice === 'acusar');
    const rightCall = spare ? 'KAEL' : 'VELA';
    const rightShort = spare ? 'Kael' : 'Vela';
    return { spare, maraTrust, rightCall, rightShort, vera: !!(opt && opt.vera), m06: (opt && opt.m06) || null };
  }

  // Retratos ya existentes en la interfaz. Lince y Vela no tienen retrato: usan su caza como insignia.
  const PORTRAITS = {
    MARA: 'assets/v91_assets/mara.webp',
    SORA: 'assets/v91_assets/sora.webp',
    NILO: 'assets/v91_assets/nilo.webp',
    ILYA: 'assets/v91_assets/ilya.webp',
    KANT: 'assets/v91_assets/kant.webp',
    HELENA: 'assets/v91_assets/helena.webp',
    KAEL: 'assets/v71_assets/ace-portrait.webp',
    ORION: 'assets/v70_assets/pilot.webp',
    VERA: 'assets/m08/vera.webp',
    LINCE: 'assets/v70_assets/ally70.webp',
    VELA: 'assets/v70_assets/ally70.webp'
  };
  const VOICE_COL = {
    MARA: '#ff8a66', SORA: '#9db8ff', NILO: '#6fe0ff', ILYA: '#ffa24a', KANT: '#e0c98c', HELENA: '#ff4a6a',
    KAEL: '#c79bff', ORION: '#ffffff', VERA: '#ffb08a', LINCE: '#39f2d4', VELA: '#ffc24d'
  };
  const BRIDGE = { MARA: 1, SORA: 1, ILYA: 1, KANT: 1, VERA: 1 }; // se pierden con el inhibidor
  const WING = { LINCE: 1, KAEL: 1, VELA: 1 };                     // no existen en Asalto directo

  function buildScenes(lore) {
    const R = lore.rightCall, sp = lore.spare, tr = lore.maraTrust;
    return {
      wave0: {
        title: 'Tres luces',
        sub: 'La Mesa Negra · Bloqueo orbital',
        cues: [
          ['MARA', sp
            ? 'La lista de Kael era real: Helena Bruma ha cerrado el corredor a la Tierra con tres nodrizas.'
            : 'La caja negra de Kael no mentía: Helena Bruma ha cerrado el corredor a la Tierra con tres nodrizas.'],
          ['KANT', 'Esto no puedo ordenarlo. Si cruzáis esa línea, ningún rescate llegará a tiempo.'],
          ['ORION', 'Entonces no lo ordene, comandante. Abra el hangar.'],
          ['LINCE', 'Lince, ala izquierda. Te cubro el lado malo.'],
          [R, sp ? 'Te dije que la próxima vez volaríamos en la misma dirección. Ala derecha.'
                 : 'Vela, ala derecha. Sora me dio luz verde y yo no se la pienso devolver.'],
          ['MARA', tr ? 'Salen tres luces. Quiero contar tres a la vuelta, Orion.' : 'Salen tres luces. Que vuelvan tres.']
        ]
      },
      boss0: {
        title: 'Referencia',
        sub: 'Primera nodriza · Pasada al ras',
        cues: [
          ['NILO', 'Sus baterías miran hacia fuera. Pegados al casco tardan más en girar.'],
          ['MARA', tr ? 'Te marco la primera torreta. Sigo contigo. Ojo con la antena en tu carril.'
                      : 'Te marco la primera torreta. Ojo con la antena en tu carril.'],
          ['ORION', 'Pegados a mí. Entramos los tres.']
        ],
        qte: true
      },
      wave1: {
        title: 'Sin vuelta atrás',
        sub: 'Bastión cruza la proa',
        cues: [
          ['HELENA', 'Una nodriza caída no abre la órbita. Bastión, cerradles el paso.'],
          ['MARA', 'El corredor se ha cerrado detrás de vosotros. Ya no hay camino de vuelta.'],
          [R, 'Mejor. Así nadie pregunta.'],
          ['ORION', 'Solo queda ir hacia delante.']
        ]
      },
      boss1: {
        title: 'Bastión',
        sub: 'Segunda nodriza · Cubierta industrial',
        cues: [
          ['ILYA', 'Lince, el motor central aguanta si no lo fuerzas. Y sé que lo vas a forzar.'],
          ['LINCE', 'Con un motor también se pasa bajo esas grúas.'],
          ['MARA', 'Usad los huecos de la cubierta. Os quiero al otro lado.']
        ]
      },
      wave2: {
        title: 'El último hueco',
        sub: 'Aguja cierra el corredor',
        cues: [
          ['NILO', 'Aguja lleva un inhibidor. Cuando os acerquéis, perderéis el enlace con el puente.'],
          ['MARA', tr ? 'Entonces os lo digo ahora: no me busquéis a mí. Buscaos entre vosotros.'
                      : 'Entonces, desde ahí, no habrá nadie que os marque la ruta.'],
          [R, 'Volaremos por las luces de posición. Si os veo, sigo.'],
          ['ORION', 'Luces encendidas. Que nos vean venir.']
        ]
      },
      boss2: {
        title: 'Aguja',
        sub: 'Última nodriza · Sin enlace',
        cues: [
          ['LINCE', '¿Mara? ... Nada. Estamos solos.'],
          [R, 'Solos no. Veo tu luz, Lince.'],
          ['LINCE', 'Y yo la de Orion.'],
          ['NILO', 'El inhibidor vive de las torretas. Tres menos y volverá la señal.'],
          ['ORION', 'Tres luces, tres torretas. Adentro.']
        ]
      },
      // Los aliados están ocultos hasta que responden al recuento (cue[2] = efecto)
      ending: {
        title: 'Recuento',
        sub: 'Corredor orbital · Aguja destruida',
        cues: [
          ['MARA', 'Hay demasiado resplandor. No os veo. No veo a nadie.'],
          ['MARA', tr ? 'Orion, recuento. Por favor.' : 'Orion, recuento.'],
          ['ORION', 'Una.'],
          ['LINCE', 'Dos. Ilya, te debo un motor.', 'show0'],
          [R, sp ? 'Tres. Deuda pagada.' : 'Tres. Decidle a Sora que tenía razón.', 'show1'],
          ['ORION', 'Tres luces, Mara. Las tres.', 'victory'],
          ['MARA', tr ? 'Las veo. Volved a casa.' : 'Las veo. Bien volado, escuadrón.'],
          ['KANT', sp ? 'Hangar abierto para los tres. También para ti, Voss.' : 'Hangar abierto. Que entren los tres.']
        ]
      }
    };
  }

  /* ---------- guion de radio en vuelo ----------
     at: segundos de oleada, o fracción del recorrido en cubierta. fx: suceso de partida. */
  function buildScript(lore) {
    const R = lore.rightCall, sp = lore.spare;
    return {
      wave0: [
        { at: 1.6, l: [['MARA', 'Contacto a las doce. Cuatro cuñas de frente.'], ['LINCE', 'Las veo. La de la izquierda es mía.']] },
        { at: 7.6, l: [[R, 'Tenazas por los dos lados. Nos quieren en medio.'], ['ORION', 'Pues en medio no vamos a estar.']] },
        { at: 14.2, l: [['NILO', 'Dos anclas pesadas. He calculado las probabilidades y prefiero no decirlas.'], ['LINCE', 'Muy amable, Nilo.']] },
        { at: 20.6, l: [['MARA', 'Última tanda. Lo que hay detrás ya es Referencia.']] }
      ],
      boss0: [
        { at: 0.04, l: [['MARA', 'Cuatro torretas alimentan el cierre de proa. Si no caen, no salís.']] },
        { at: 0.24, l: [[R, sp ? 'Despegué mil veces de cubiertas como esta. Nunca había visto una tan de cerca.' : 'Diez metros sobre el casco. En la academia esto era un suspenso.']] },
        { at: 0.45, l: [['ILYA', 'Orion, oigo tu motor desde el taller. Suena bien. Suena a que lo monté yo.']] },
        { at: 0.68, l: [['HELENA', 'Tres cazas. Han mandado tres cazas contra mi flota.']] }
      ],
      wave1: [
        { at: 1.4, l: [[R, 'Tenazas a las diez y a las dos.']] },
        { at: 7.0, l: [['MARA', 'Tres anclas en línea. Rompedlas antes de que disparen a la vez.']] },
        { at: 13.4, fx: 'lince', l: [
          ['LINCE', '¡Me han dado! Motor izquierdo fuera.', 3],
          ['MARA', 'Lince, retírate. Es una orden.', 3],
          ['LINCE', 'Si me voy, Orion se queda sin lado izquierdo. No.', 3],
          ['ILYA', 'Corta el izquierdo y pasa el empuje al central. Despacio.']] }
      ],
      boss1: [
        { at: 0.04, l: [['MARA', 'Aquí son cinco torretas. Las grúas cuelgan bajo: pasad por debajo.']] },
        { at: 0.22, l: [[R, sp ? 'Volé para esta nave. Sus artilleros disparan alto: quédate abajo.' : 'Lince, echas humo.'], ['LINCE', sp ? 'Buen dato. Llega un poco tarde.' : 'Es para que me sigáis mejor.']] },
        { at: 0.5, l: sp
          ? [['HELENA', 'Kael. Te di un nombre y una nave. Vuelve y lo olvidaré.'], ['KAEL', 'El nombre ya era mío.']]
          : [['HELENA', 'Orion, cada orden que cumpliste llevaba mi firma.'], ['ORION', 'Esta no.']] }
      ],
      wave2: [
        { at: 1.4, l: [['MARA', 'Seis de frente. Bruma ha soltado todo lo que le quedaba.']] },
        { at: 6.6, fx: lore.m06 === 'command' ? 'kant' : null, l: lore.m06 === 'command'
          ? [['KANT', 'Te debía una, Orion. Nave de mando a todas las baterías: fuego.', 3]]
          : lore.m06 === 'medical'
            ? [['MARA', 'Los heridos de la nave médica están pegados a la radio. Os escuchan todos.']]
            : [['KANT', 'Estamos fuera de alcance. Solo puedo escucharos.']] },
        { at: 12.4, fx: lore.vera ? 'vera' : null, l: lore.vera
          ? [['VERA', 'Aquí Vera Sanz, técnica de la Mesa Negra. Esto es lo que firmó Helena Bruma.', 3], ['SORA', 'Está en todos los canales. ¡Hay pilotos del Coro dando la vuelta!', 3]]
          : [['HELENA', 'Nadie sabrá que estuvisteis aquí.'], [R, 'Lo sabremos nosotros.']] },
        { at: 18.0, fx: 'jam', l: [['MARA', 'Entráis en el inhibidor. Escuchadme, pase lo que p—', 3], ['NILO', 'Enlace con el puente perdido.', 3]] }
      ],
      boss2: [
        { at: 0.05, l: [[R, 'Sigo tu luz, Orion.']] },
        { at: 0.55, n: 3, fx: 'unjam', l: [] },
        { at: 0.62, n: 3, l: [['HELENA', '¡Cerrad la proa! ¡Que no salga ninguno!']] },
        { at: 0.7, n: 4, fx: 'shield', l: sp
          ? [['KAEL', 'Te debo una vida, Orion. Quédate detrás de mí.', 3]]
          : [['VELA', 'Me pongo delante. Dispara por encima de mi ala.', 3]] }
      ]
    };
  }

  /* ---------- reacciones cortas: solo suenan si la radio está libre ---------- */
  const BARKS = {
    kill: { cd: 9, l: [['LINCE', 'Bonito tiro.'], ['NILO', 'Derribo confirmado.'], ['@R', 'Uno menos para mí.'], ['MARA', 'Blanco fuera. Sigue.']] },
    killL: { cd: 11, l: [['LINCE', 'Ese era mío.'], ['LINCE', 'Lado izquierdo limpio.'], ['LINCE', 'Cae uno. Siguiente.']] },
    killR: { cd: 11, l: [['@R', 'Derecha despejada.'], ['@R', 'Lo tenía desde hacía rato.'], ['@R', 'Fuera del cielo.']] },
    turret: { cd: 5, l: [['MARA', 'Torreta fuera. Quedan #.'], ['NILO', 'Quedan #.'], ['LINCE', '¡Buena! Faltan #.'], ['@R', 'Esa ya no dispara. Quedan #.']] },
    hit: { cd: 6, l: [['LINCE', '¡Orion, te han dado!'], ['ILYA', 'Eso ha sonado caro.'], ['MARA', '¡Sal de esa línea de tiro!'], ['@R', '¡Muévete, Orion!'], ['NILO', 'Impacto. El casco resiste.']] },
    graze: { cd: 12, l: [['@R', 'Esa te ha afeitado.'], ['LINCE', 'Más cerca y te despinta.'], ['NILO', 'Margen: medio metro. No lo repitas.']] },
    pulse: { cd: 14, l: [['NILO', 'Pulso fuera. Cielo limpio.'], ['LINCE', 'Eso lo he notado hasta yo.']] },
    left: { cd: 8, l: [['LINCE', '¡Enjambre a las diez!'], ['NILO', 'Contactos por la izquierda.']] },
    right: { cd: 8, l: [['@R', '¡Vienen a las dos!'], ['NILO', 'Contactos por la derecha.']] },
    front: { cd: 8, l: [['MARA', '¡Enjambre de frente!'], ['LINCE', '¡A las doce, abríos!']] },
    save: { cd: 9, l: [['LINCE', 'Ese disparo iba para ti.'], ['LINCE', 'Limpio. Sigue.'], ['LINCE', 'De nada.']] }
  };

  function bark(key, n) {
    if (!S || !BARKS[key]) return;
    const b = BARKS[key];
    if (S.radioT > 0 || S.rq.length || S.time < (S.barkAt || 0) || S.time < (S.barkCd[key] || 0)) return;
    const opts = b.l.map(x => [x[0] === '@R' ? S.lore.rightCall : x[0], x[1]])
      .filter(x => canTalk(x[0]) && x[1] !== S.lastBark);
    if (!opts.length) return;
    const o = opts[Math.floor(Math.random() * opts.length)];
    S.lastBark = o[1];
    S.barkCd[key] = S.time + b.cd;
    S.barkAt = S.time + 3.4;
    radio(o[0], o[1].replace('#', n), 1);
  }

  function canTalk(who) {
    return !(S.jam && BRIDGE[who]) && !(S.direct && WING[who]);
  }

  /* ---------- sucesos de guion ---------- */
  function storyFx(C, fx) {
    const [L, Rw] = S.squad.allies;
    if (fx === 'lince') {
      L.hurtT = 9; L.smoke = true;
      spawnBurst(C, L.x, L.y, L.z, 5, [4.4, 1.7, 0.5], true);
      C.sfx('explodeBig', 0.6);
      S.trauma = Math.min(1, S.trauma + 0.35);
    } else if (fx === 'kant' || fx === 'vera') {
      const left = S.enemies.filter(e => e.z < -10);
      if (fx === 'kant') {
        C.sfx('explodeBig', 0.7);
        for (const e of left) {
          spawnBeam(C, rnd(-70, 70), 46, 30, e.x, e.y, e.z, [4.4, 3.4, 1.4]);
          killEnemy(C, S.enemies.indexOf(e), true);
        }
      } else for (const e of left.slice(0, Math.ceil(left.length / 2))) e.flee = true;
    } else if (fx === 'jam') {
      setJam(C, true);
    } else if (fx === 'unjam') {
      setJam(C, false);
    } else if (fx === 'shield') {
      S.squad.bonusTime = 7;
      Rw.frontT = 7;
      if (S.lore.spare) cutIn('assets/v151/cut-kael.webp');
    }
  }

  function setJam(C, on) {
    if (S.jam === on) return;
    S.jam = on;
    if (on) {
      C.music(null);
      C.sfx('bossWarn', 0.5);
      S.rq.length = 0; S.radioT = 0; S.radioPrio = 0;
    } else {
      C.music('escape');
      C.sfx('charged', 0.7);
      setFlash(0.2, [0.6, 0.95, 1]);
      showBanner('ENLACE RECUPERADO', 'EL PUENTE OS VE', 2.0);
      radio('MARA', S.lore.maraTrust ? '¡—ion! ¡Orion, os veo! ¡Veo tres luces!' : '¡—nlace! ¡Tengo enlace! Veo tres luces.', 3);
    }
  }

  /* Franja de primer plano (arte de la 07). Solo tres momentos en toda la misión. */
  function cutIn(src) {
    ui.cutin.style.backgroundImage = 'url("' + src + '")';
    ui.cutin.hidden = false;
    S.cutinT = 1.25;
    if (!M.reduceMotion) S.slowT = 0.9;
    C_audio('power', 0.6);
  }

  function runScript(C, key, at) {
    if (S.direct) return;
    if (S.scKey !== key) { S.scKey = key; S.scDone = {}; }
    S.script[key].forEach((ev, i) => {
      if (S.scDone[i] || !(at >= ev.at || (ev.n && S.deck && S.deck.destroyed >= ev.n))) return;
      S.scDone[i] = true;
      if (ev.fx) storyFx(C, ev.fx);
      if (M.said[key + i]) return; // tras un reintento no se repite lo ya oído
      M.said[key + i] = true;
      for (const [who, text, prio] of ev.l) radio(who, text, prio || 2);
    });
  }

  /* ---------- utilidades de textura compartidas con V158 (sin duplicar descargas) ---------- */
  function ensureSharedTex(C) {
    const T = C.getT();
    let W = C.getW();
    if (!W) { W = {}; C.setW(W); }
    W.bumpTargets = W.bumpTargets || { canyon: [], island: [], ast: [], hull: [], orion: [], slate: [], arch: [] };
    const grab = (f, rep, srgb) => {
      const cache = C.F.txCache && C.F.txCache[f];
      if (!cache) return null;
      if (srgb) cache.encoding = T.sRGBEncoding;
      if (rep) cache.wrapS = cache.wrapT = T.RepeatWrapping;
      cache.needsUpdate = true;
      return cache;
    };
    W.hullT = W.hullT || grab('tex-coro-hull.jpg', true, true) || grab('tex-hull.webp', true, true);
    W.orionT = W.orionT || grab('tex-orion-hull.jpg', true, true);
    W.archT = W.archT || grab('tex-metal-arch.jpg', true, true);
    W.xpT = W.xpT || grab('tex-explosion.webp', false, true);
    W.shockT = W.shockT || grab('vfx-shockwave.jpg', false, false);
    W.glowT = W.glowT || C.glowTex();
    if (!C.F.envTex) {
      const pm = new T.PMREMGenerator(C.F.ren);
      const src = C.skyTex('orbit').clone();
      src.encoding = T.sRGBEncoding;
      src.mapping = T.EquirectangularReflectionMapping;
      src.needsUpdate = true;
      C.F.envTex = pm.fromEquirectangular(src).texture;
      src.dispose();
      pm.dispose();
    }
    return W;
  }

  /* Generador determinista para texturas procedurales limpias y nítidas */
  function seeded(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function makeDeckHullTex(T, baseHex, trimHex, accentHex, seed, ownedTex) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const g = cv.getContext('2d');
    const r = seeded(seed);
    const hex = h => '#' + h.toString(16).padStart(6, '0');
    g.fillStyle = hex(baseHex);
    g.fillRect(0, 0, 512, 512);
    // Variación de planchas de blindaje con juntas y remaches
    for (let y = 0; y < 512; y += 32) {
      for (let x = 0; x < 512; x += 64) {
        const w = r() > 0.55 ? 128 : 64;
        const lum = Math.round((r() - 0.5) * 32);
        g.fillStyle = lum > 0 ? 'rgba(200,220,255,' + (lum / 260).toFixed(3) + ')' : 'rgba(6,10,18,' + (-lum / 120).toFixed(3) + ')';
        g.fillRect(x + 2, y + 2, w - 4, 28);
        g.strokeStyle = 'rgba(0,0,0,0.48)';
        g.lineWidth = 2;
        g.strokeRect(x + 1, y + 1, w - 2, 30);
        // Micro-remaches en esquinas
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(x + 5, y + 5, 2, 2);
        g.fillRect(x + w - 7, y + 5, 2, 2);
        g.fillRect(x + 5, y + 25, 2, 2);
        // Micro-ventanas de servicio ocasionales
        if (r() > 0.78) {
          g.fillStyle = r() > 0.25 ? 'rgba(255,220,150,0.55)' : hex(accentHex);
          const wx = x + 10 + Math.floor(r() * 32);
          for (let k = 0; k < 3; k++) g.fillRect(wx + k * 6, y + 14, 3, 2);
        }
        if (w === 128) x += 64;
      }
    }
    // Bandas longitudinales sutiles de hollín y desgaste orbital
    for (let i = 0; i < 18; i++) {
      const sx = r() * 512;
      const gr = g.createLinearGradient(sx, 0, sx + r() * 28, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(0.5, 'rgba(8,12,22,0.28)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(sx - 10, 0, 44, 512);
    }
    // Línea de mantenimiento sutil
    g.strokeStyle = hex(trimHex);
    g.globalAlpha = 0.28;
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
    g.globalAlpha = 1;
    const t = new T.CanvasTexture(cv);
    t.encoding = T.sRGBEncoding;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(2, 18);
    if (ownedTex) ownedTex.push(t);
    return t;
  }

  function makeHazardTex(T, colA, colB, ownedTex) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = colA; g.fillRect(0, 0, 128, 128);
    g.fillStyle = colB;
    for (let i = -128; i < 256; i += 32) {
      g.beginPath();
      g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i - 112, 128); g.lineTo(i - 128, 128);
      g.closePath(); g.fill();
    }
    const t = new T.CanvasTexture(cv);
    t.encoding = T.sRGBEncoding;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (ownedTex) ownedTex.push(t);
    return t;
  }

  /* ---------- pool compartido de geometrías/materiales (cero GC por frame) ---------- */
  function createPool(T, W) {
    return {
      boltCoreGeo: new T.BoxGeometry(0.18, 0.18, 4.4),
      boltGlowGeo: new T.BoxGeometry(0.58, 0.58, 5.2),
      allyCoreGeo: new T.BoxGeometry(0.14, 0.14, 3.6),
      allyGlowGeo: new T.BoxGeometry(0.42, 0.42, 4.1),
      eOrbGeo: new T.SphereGeometry(0.62, 10, 8),
      eHaloGeo: new T.SphereGeometry(1.08, 10, 8),
      debrisGeo: new T.OctahedronGeometry(0.42, 0),
      shockGeo: W.swTex ? new T.PlaneGeometry(2, 2) : new T.RingGeometry(0.75, 1.0, 28),
      shockFallbackMat: new T.MeshBasicMaterial({ color: new T.Color(4.0, 2.2, 1.0), transparent: true, opacity: 0.9, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }),
      boltWhiteMat: new T.MeshBasicMaterial({ color: new T.Color(4.2, 4.4, 4.8) }),
      eCoreMat: new T.MeshBasicMaterial({ color: new T.Color(4.8, 3.2, 3.6) }),
      eHaloMat: new T.MeshBasicMaterial({ color: new T.Color(4.4, 0.35, 1.1), transparent: true, opacity: 0.62, blending: T.AdditiveBlending, depthWrite: false }),
      debrisMat: new T.MeshStandardMaterial({ color: 0x3b4252, metalness: 0.8, roughness: 0.32 }),
      beamGeo: new T.CylinderGeometry(0.11, 0.11, 1, 6, 1, true),
      glowTex: W.glowT || null,
      // La tira tiene 4 fotogramas: un clon por fotograma (comparten imagen en GPU)
      xpF: W.xpT && W.xpT.image && W.xpT.image.width > W.xpT.image.height * 2
        ? [0, 1, 2, 3].map(i => { const t = W.xpT.clone(); t.repeat.set(0.25, 1); t.offset.set(i / 4, 0); t.needsUpdate = true; return t; }) : null,
      shockTex: W.swTex || W.shockT || null
    };
  }

  /* ---------- cúpula celeste panorámica (reutiliza sky-orbit.jpg y sky-nebula.jpg) ---------- */
  function buildSkyDome(C) {
    const T = C.getT();
    const orbitTex = C.skyTex('orbit');
    const nebTex = C.skyTex('nebula');
    const mat = new T.ShaderMaterial({
      uniforms: {
        tA: { value: orbitTex },
        tB: { value: nebTex },
        uMix: { value: 0.22 },
        uTint: { value: new T.Color(0.95, 1.02, 1.18) }
      },
      side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'uniform sampler2D tA, tB; uniform float uMix; uniform vec3 uTint; varying vec3 vDir;' +
        'vec2 eqUV(vec3 d){ return vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5); }' +
        'void main(){ vec2 uv = eqUV(normalize(vDir)); vec3 a = texture2D(tA, uv).rgb; vec3 b = texture2D(tB, uv).rgb; vec3 c = mix(a, b, uMix) * uTint; float h = exp(-abs(vDir.y + 0.04) * 5.2); c += vec3(0.08, 0.22, 0.42) * h * (1.0 - uMix * 0.5) + vec3(0.28, 0.06, 0.14) * h * uMix; gl_FragColor = vec4(c * 1.15, 1.0); }'
    });
    const dome = new T.Mesh(new T.SphereGeometry(1850, 40, 24), mat);
    dome.renderOrder = -10;
    dome.frustumCulled = false;
    return { mesh: dome, mat };
  }

  function buildSunDisc(T, W) {
    const grp = new T.Group();
    const core = new T.Mesh(
      new T.SphereGeometry(32, 18, 14),
      new T.MeshBasicMaterial({ color: new T.Color(4.5, 3.6, 2.5), fog: false })
    );
    grp.add(core);
    if (W.glowT) {
      const halo = new T.Sprite(new T.SpriteMaterial({
        map: W.glowT, color: new T.Color(2.6, 1.8, 1.15),
        transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, fog: false
      }));
      halo.scale.set(420, 420, 1);
      grp.add(halo);
      const streak = new T.Sprite(new T.SpriteMaterial({
        map: W.glowT, color: new T.Color(1.4, 2.0, 2.8),
        transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, fog: false
      }));
      streak.scale.set(920, 46, 1);
      grp.add(streak);
    }
    grp.position.set(-460, 245, -1380);
    return grp;
  }

  /* ---------- campo estelar + líneas de velocidad orbital ---------- */
  function buildStarfield(T, mob) {
    const n = mob ? 1050 : 2100;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = rnd(300, 1650);
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(rnd(-0.9, 0.96));
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const b = rnd(0.45, 1.0);
      const tint = Math.random();
      col[i * 3] = b * (tint > 0.72 ? 1.0 : tint > 0.35 ? 0.85 : 0.7);
      col[i * 3 + 1] = b * (tint > 0.72 ? 0.84 : 0.95);
      col[i * 3 + 2] = b * (tint < 0.35 ? 1.15 : 1.0);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    return new T.Points(g, new T.PointsMaterial({ size: mob ? 2.4 : 2.8, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, fog: false }));
  }

  function buildSpeedLines(T, mob) {
    const count = mob ? 56 : 110;
    const pos = new Float32Array(count * 6);
    const data = [];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = rnd(14, 48);
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad * 0.65;
      const z = rnd(-210, 20);
      const len = rnd(8, 22);
      data.push({ x, y, z, len, spd: rnd(1.0, 1.75) });
      pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x; pos[i * 6 + 4] = y; pos[i * 6 + 5] = z - len;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.LineBasicMaterial({ color: new T.Color(0.55, 1.25, 1.85), transparent: true, opacity: 0.36, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    const lines = new T.LineSegments(g, mat);
    lines.frustumCulled = false;
    return { mesh: lines, geo: g, mat, data };
  }

  /* ---------- planeta de 3 capas (continentes, nubes rotantes, atmósfera Fresnel) ---------- */
  function canvasPlanetTex(T, ownedTex) {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 512;
    const g = cv.getContext('2d');
    const r = seeded(8082026);
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#dcecff'); gr.addColorStop(0.11, '#7fb4e6');
    gr.addColorStop(0.22, '#1d5da8'); gr.addColorStop(0.5, '#103c75');
    gr.addColorStop(0.78, '#1a5496'); gr.addColorStop(0.9, '#8cc0ea'); gr.addColorStop(1, '#dcecff');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    // Costas turquesa + masas continentales con detalle de desierto y bosque
    for (let i = 0; i < 24; i++) {
      const cx = r() * 1024, cy = 85 + r() * 340, rx = 36 + r() * 120, ry = 18 + r() * 48, ang = (r() - 0.5) * 0.6;
      g.fillStyle = 'rgba(42,162,186,0.45)';
      g.beginPath(); g.ellipse(cx, cy, rx * 1.16, ry * 1.18, ang, 0, Math.PI * 2); g.fill();
      g.fillStyle = r() > 0.36 ? 'rgba(66,134,86,0.82)' : 'rgba(176,148,104,0.78)';
      g.beginPath(); g.ellipse(cx, cy, rx, ry, ang, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(116,162,102,0.42)';
      g.beginPath(); g.ellipse(cx - rx * 0.18, cy - ry * 0.15, rx * 0.55, ry * 0.52, ang, 0, Math.PI * 2); g.fill();
    }
    // Luces orbitales/ciudades en tonos cálidos suaves
    g.fillStyle = 'rgba(255,214,132,0.68)';
    for (let i = 0; i < 160; i++) {
      g.fillRect(r() * 1024, 110 + r() * 290, 1 + r() * 2.5, 1 + r() * 2);
    }
    const t = new T.CanvasTexture(cv);
    t.encoding = T.sRGBEncoding;
    if (ownedTex) ownedTex.push(t);
    return t;
  }

  function canvasCloudTex(T, ownedTex) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    const g = cv.getContext('2d');
    const r = seeded(424242);
    g.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 75; i++) {
      const cx = r() * 512, cy = 12 + r() * 232, rx = 20 + r() * 78, ry = 4 + r() * 16;
      const gr = g.createRadialGradient(cx, cy, 1, cx, cy, rx);
      gr.addColorStop(0, 'rgba(255,255,255,0.48)');
      gr.addColorStop(0.6, 'rgba(220,236,255,0.22)');
      gr.addColorStop(1, 'rgba(220,236,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(cx, cy, rx, ry, (r() - 0.5) * 0.28, 0, Math.PI * 2); g.fill();
    }
    const t = new T.CanvasTexture(cv);
    t.encoding = T.sRGBEncoding;
    t.wrapS = T.RepeatWrapping;
    if (ownedTex) ownedTex.push(t);
    return t;
  }

  function buildPlanet(T, ownedTex) {
    const grp = new T.Group();
    const tex = canvasPlanetTex(T, ownedTex);
    const cloudTex = canvasCloudTex(T, ownedTex);
    const sphere = new T.Mesh(
      new T.SphereGeometry(340, 42, 28),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.08 })
    );
    grp.add(sphere);
    const clouds = new T.Mesh(
      new T.SphereGeometry(345.5, 36, 24),
      new T.MeshLambertMaterial({ map: cloudTex, transparent: true, opacity: 0.72, depthWrite: false })
    );
    grp.add(clouds);
    // Limb Fresnel interior
    const innerAtmoMat = new T.ShaderMaterial({
      uniforms: { uCol: { value: new T.Color(0.28, 0.72, 1.38) } },
      transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.FrontSide,
      vertexShader: 'varying vec3 vN, vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uCol; varying vec3 vN, vV; void main(){ float f = pow(clamp(1.0 - dot(vN, vV), 0.0, 1.0), 3.4); gl_FragColor = vec4(uCol * f * 1.4, f * 0.9); }'
    });
    const innerAtmo = new T.Mesh(new T.SphereGeometry(347, 36, 24), innerAtmoMat);
    grp.add(innerAtmo);
    // Corona atmosférica exterior
    const outerAtmoMat = new T.ShaderMaterial({
      uniforms: { uCol: { value: new T.Color(0.22, 0.62, 1.25) } },
      transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide,
      vertexShader: 'varying vec3 vN, vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uCol; varying vec3 vN, vV; void main(){ float f = pow(clamp(0.68 - dot(vN, -vV), 0.0, 1.0), 2.8); gl_FragColor = vec4(uCol * f * 1.5, f * 0.75); }'
    });
    const outerAtmo = new T.Mesh(new T.SphereGeometry(372, 36, 24), outerAtmoMat);
    grp.add(outerAtmo);
    grp.position.set(220, -295, -1080);
    grp.userData = { sphere, clouds, innerAtmoMat, outerAtmoMat };
    return grp;
  }

  /* ---------- flota capital distante (escala épica en los flancos) ---------- */
  function buildDistantFleet(T) {
    const grp = new T.Group();
    const hullMat = new T.MeshStandardMaterial({ color: 0x20283b, metalness: 0.6, roughness: 0.55 });
    const winMat = new T.MeshBasicMaterial({ color: new T.Color(2.2, 1.7, 0.95) });
    const engCyan = new T.MeshBasicMaterial({ color: new T.Color(0.45, 2.2, 3.8) });
    const engRed = new T.MeshBasicMaterial({ color: new T.Color(3.6, 0.65, 1.1) });
    const specs = [
      { x: -165, y: 24, z: -320, s: 1.15, ry: 0.25, enemy: true },
      { x: 185, y: -6, z: -420, s: 1.35, ry: -0.18, enemy: true },
      { x: -245, y: -22, z: -560, s: 0.95, ry: 0.42, enemy: false },
      { x: 255, y: 42, z: -610, s: 1.1, ry: -0.35, enemy: false }
    ];
    const ships = [];
    for (const sp of specs) {
      const sg = new T.Group();
      const body = new T.Mesh(new T.BoxGeometry(18, 6, 76), hullMat);
      sg.add(body);
      const prow = new T.Mesh(new T.ConeGeometry(9.5, 26, 4), hullMat);
      prow.rotation.x = Math.PI / 2; prow.rotation.y = Math.PI / 4; prow.position.z = 51; prow.scale.set(1.1, 0.5, 1);
      sg.add(prow);
      const wing = new T.Mesh(new T.BoxGeometry(44, 1.8, 20), hullMat);
      wing.position.set(0, 0, -10);
      sg.add(wing);
      const br = new T.Mesh(new T.BoxGeometry(10, 8, 12), hullMat);
      br.position.set(0, 7, -14);
      sg.add(br);
      const slit = new T.Mesh(new T.BoxGeometry(8, 1.1, 0.8), sp.enemy ? engRed : winMat);
      slit.position.set(0, 8.2, -7.8);
      sg.add(slit);
      for (const ox of [-5.2, 0, 5.2]) {
        const eng = new T.Mesh(new T.SphereGeometry(2.1, 8, 6), sp.enemy ? engRed : engCyan);
        eng.position.set(ox, 0, -39);
        sg.add(eng);
      }
      core().mergeByMat(sg, []);
      sg.position.set(sp.x, sp.y, sp.z);
      sg.rotation.y = sp.ry;
      sg.scale.setScalar(sp.s);
      grp.add(sg);
      ships.push(sg);
    }
    grp.userData.ships = ships;
    return grp;
  }

  /* ---------- estelas volumétricas 3D para «Tres luces» ---------- */
  function buildRibbon(T, segs, colorArr) {
    const pos = new Float32Array((segs + 1) * 6);
    const col = new Float32Array((segs + 1) * 6);
    const idx = [];
    for (let i = 0; i < segs; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.setIndex(idx);
    const mat = new T.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.78,
      blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.frustumCulled = false;
    const pts = [];
    for (let i = 0; i <= segs; i++) pts.push({ x: 0, y: 0, z: 0 });
    return { mesh, geo, mat, pts, segs, color: colorArr, width: 0.42 };
  }

  function updateRibbon(rib, x, y, z, driftZ, dt, active) {
    const pts = rib.pts;
    // Un punto cada 1/60 s: misma longitud a 30, 60 o 144 Hz
    for (let i = 1; i < pts.length; i++) pts[i].z += driftZ * dt;
    rib.acc = (rib.acc || 0) + dt;
    while (rib.acc >= 1 / 60) {
      rib.acc -= 1 / 60;
      const last = pts.pop();
      last.x = x; last.y = y; last.z = z + driftZ * rib.acc;
      pts.splice(1, 0, last);
    }
    pts[0].x = x; pts[0].y = y; pts[0].z = z;
    const pos = rib.geo.attributes.position.array;
    const col = rib.geo.attributes.color.array;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const t = 1 - i / (n - 1);
      const w = rib.width * t * (active ? 1 : 0);
      const p = pts[i];
      pos[i * 6] = p.x - w; pos[i * 6 + 1] = p.y; pos[i * 6 + 2] = p.z;
      pos[i * 6 + 3] = p.x + w; pos[i * 6 + 4] = p.y; pos[i * 6 + 5] = p.z;
      const a = t * t * (active ? 1 : 0);
      col[i * 6] = rib.color[0] * a; col[i * 6 + 1] = rib.color[1] * a; col[i * 6 + 2] = rib.color[2] * a;
      col[i * 6 + 3] = rib.color[0] * a; col[i * 6 + 4] = rib.color[1] * a; col[i * 6 + 5] = rib.color[2] * a;
    }
    rib.geo.attributes.position.needsUpdate = true;
    rib.geo.attributes.color.needsUpdate = true;
    rib.mesh.visible = !!active;
  }

  function buildWingman(C, colorHex, glowHex) {
    const T = C.getT(), W = C.getW();
    const G = C.buildOrion(C.F.envTex);
    G.scale.setScalar(0.62);
    G.rotation.y = Math.PI; // Mira hacia -Z
    G.traverse(o => {
      if (o.isMesh && o.material && o.material.color && o.material.color.getHex && o.material.color.getHex() === 0xd0202c) {
        o.material = o.material.clone();
        o.material.color.setHex(colorHex);
      }
    });
    if (G.flames) {
      for (const fl of G.flames) {
        fl.material = new T.MeshBasicMaterial({
          color: new T.Color(glowHex[0], glowHex[1], glowHex[2]),
          transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide
        });
      }
    }
    // Luz de escuadrón («Tres luces») con halo suave sobre el fuselaje
    const beacon = new T.Mesh(
      new T.SphereGeometry(0.42, 10, 8),
      new T.MeshBasicMaterial({ color: new T.Color(glowHex[0] * 1.45, glowHex[1] * 1.45, glowHex[2] * 1.45) })
    );
    beacon.position.set(0, 0.78, -2.2);
    G.add(beacon);
    if (W.glowT) {
      const sprite = new T.Sprite(new T.SpriteMaterial({
        map: W.glowT, color: new T.Color(glowHex[0], glowHex[1], glowHex[2]),
        transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false
      }));
      sprite.position.set(0, 0.78, -2.2);
      sprite.scale.set(3.2, 3.2, 1);
      G.add(sprite);
      G.userData.glow = sprite;
    }
    C.toonify(G, { th: 0.048 });
    return G;
  }

  function buildEnemyMesh(C, kind) {
    const T = C.getT(), W = C.getW();
    let g;
    if (kind === 'ancla') {
      g = C.buildDrone(C.F.envTex);
      g.scale.setScalar(1.42);
      const glow = new T.Color(4.2, 0.65, 1.4);
      if (W.glowT) {
        const sp = new T.Sprite(new T.SpriteMaterial({
          map: W.glowT, color: glow, transparent: true, opacity: 0.78, blending: T.AdditiveBlending, depthWrite: false
        }));
        sp.position.z = 0.6; sp.scale.set(5.2, 5.2, 1);
        g.add(sp);
      }
    } else if (kind === 'tenaza') {
      g = C.buildFighter(C.F.envTex);
      g.scale.setScalar(1.12);
      g.traverse(o => {
        if (o.isMesh && o.material && o.material.color && o.material.color.getHex) {
          const hx = o.material.color.getHex();
          if (hx === 0x6a4488) { o.material = o.material.clone(); o.material.color.setHex(0x8e4c2a); }
          if (hx === 0x382848) { o.material = o.material.clone(); o.material.color.setHex(0x2d2432); }
        }
      });
      // Cuchillas frontales para distinguir fácilmente «Tenaza» de «Cuña»
      const bladeMat = new T.MeshStandardMaterial({ color: 0xffa84c, metalness: 0.65, roughness: 0.28, envMap: C.F.envTex });
      for (const sd of [-1, 1]) {
        const bl = new T.Mesh(new T.BoxGeometry(0.28, 0.18, 2.8), bladeMat);
        bl.position.set(sd * 2.1, -0.08, 2.6);
        bl.rotation.y = -sd * 0.22;
        g.add(bl);
      }
    } else {
      g = C.buildFighter(C.F.envTex);
      g.scale.setScalar(0.88);
    }
    C.toonify(g, { th: 0.055, map: W.hullT, bumpGroup: 'hull' });
    // Chorro de motor brillante sin torus flotante
    if (W.glowT) {
      const eCol = kind === 'ancla' ? new T.Color(4.2, 0.6, 0.9) : kind === 'tenaza' ? new T.Color(4.2, 1.9, 0.45) : new T.Color(3.6, 0.55, 2.4);
      const thr = new T.Sprite(new T.SpriteMaterial({
        map: W.glowT, color: eCol, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false
      }));
      thr.position.set(0, 0, kind === 'ancla' ? -1.8 : -3.9);
      thr.scale.set(kind === 'ancla' ? 3.2 : 2.6, kind === 'ancla' ? 3.2 : 2.2, 1);
      g.add(thr);
    }
    return g;
  }

  /* ---------- constructor de cubierta (3 nodrizas con silueta única) ---------- */
  function buildDeckGroup(C, sectorIdx, ownedTex) {
    const T = C.getT(), W = C.getW();
    const D = SHIPS[sectorIdx];
    const root = new T.Group();
    const hullTex = makeDeckHullTex(T, D.hullHex, D.trimHex, D.accentHex, 1001 + sectorIdx * 777, ownedTex);
    const hazTex = makeHazardTex(T, '#1d222e', '#' + D.accentHex.toString(16).padStart(6, '0'), ownedTex);
    const hullMat = new T.MeshStandardMaterial({
      color: 0xffffff, map: hullTex, metalness: 0.62, roughness: 0.44, envMap: C.F.envTex
    });
    const trimMat = new T.MeshStandardMaterial({
      color: D.trimHex, map: W.archT || null, metalness: 0.72, roughness: 0.34, envMap: C.F.envTex
    });
    const darkMat = new T.MeshStandardMaterial({ color: 0x171c28, metalness: 0.8, roughness: 0.4, envMap: C.F.envTex });
    const hazMat = new T.MeshStandardMaterial({ map: hazTex, metalness: 0.4, roughness: 0.48 });
    const accentGlow = new T.MeshBasicMaterial({ color: new T.Color(D.accentHex).convertSRGBToLinear().multiplyScalar(1.8) });
    const winWarm = new T.MeshBasicMaterial({ color: new T.Color(2.6, 2.0, 1.15) });
    const guideMat = new T.MeshBasicMaterial({ color: new T.Color(0.28, 1.15, 1.85), transparent: true, opacity: 0.78 });
    const anim = { beacons: [], pulses: [], rings: [], exitRings: [] };

    // Piso principal de la trinchera con placas escalonadas
    const floor = new T.Mesh(new T.BoxGeometry(52, 4.4, D.length + 140), hullMat);
    floor.position.set(0, -12.85, -D.length * 0.5);
    root.add(floor);

    // Canal central luminoso distinto por nodriza
    if (sectorIdx === 2) {
      // AGUJA: conducto de energía carmesí expuesto en la espina del casco
      const conduit = new T.Mesh(new T.BoxGeometry(2.6, 0.36, D.length + 90), new T.MeshBasicMaterial({ color: new T.Color(1.5, 0.07, 0.2) }));
      conduit.position.set(0, -10.52, -D.length * 0.5);
      root.add(conduit);
      anim.pulses.push(conduit.material);
    } else if (sectorIdx === 1) {
      // BASTIÓN: zanjas industriales con luz de fundición ámbar
      for (const sd of [-1, 1]) {
        const slot = new T.Mesh(new T.BoxGeometry(1.4, 0.25, D.length + 80), new T.MeshBasicMaterial({ color: new T.Color(1.5, 0.55, 0.08), transparent: true, opacity: 0.75 }));
        slot.position.set(sd * 5.2, -10.52, -D.length * 0.5);
        root.add(slot);
        anim.pulses.push(slot.material);
      }
    } else {
      // REFERENCIA: eje guía aeronaval discreto
      const lane = new T.Mesh(new T.BoxGeometry(0.6, 0.14, D.length + 80), new T.MeshBasicMaterial({ color: new T.Color(0.32, 0.85, 1.35), transparent: true, opacity: 0.42 }));
      lane.position.set(0, -10.56, -D.length * 0.5);
      root.add(lane);
    }

    // Murallas escalonadas laterales + alas exteriores + bahías iluminadas
    for (const sd of [-1, 1]) {
      const lowerWall = new T.Mesh(new T.BoxGeometry(7.2, 12, D.length + 110), trimMat);
      lowerWall.position.set(sd * 24.5, -8.5, -D.length * 0.5);
      root.add(lowerWall);
      const upperWall = new T.Mesh(new T.BoxGeometry(12, 8.5, D.length + 100), hullMat);
      upperWall.position.set(sd * 32.5, -3.5, -D.length * 0.5);
      root.add(upperWall);
      // Cubierta exterior alada (escala gigantesca)
      const wing = new T.Mesh(new T.BoxGeometry(sectorIdx === 2 ? 56 : 42, 2.2, D.length * 0.85), darkMat);
      wing.position.set(sd * (sectorIdx === 2 ? 64 : 56), -11.4, -D.length * 0.55);
      root.add(wing);
      // Carril luminoso y borde peligro
      const rail = new T.Mesh(new T.BoxGeometry(0.45, 0.3, D.length + 60), guideMat);
      rail.position.set(sd * 15.8, -10.48, -D.length * 0.5);
      root.add(rail);
      const hazardEdge = new T.Mesh(new T.BoxGeometry(1.1, 0.2, D.length + 50), hazMat);
      hazardEdge.position.set(sd * 16.9, -10.56, -D.length * 0.5);
      root.add(hazardEdge);
    }

    // Costillas transversales, contrafuertes laterales y hangares iluminados cada 44m
    const ribGeo = new T.BoxGeometry(34, 0.42, 3.0);
    const buttressGeo = new T.BoxGeometry(4.2, 11.5, 4.6);
    const winGeo = new T.BoxGeometry(0.4, 1.3, 12);
    const beaconGeo = new T.SphereGeometry(0.6, 8, 6);
    const bMat = new T.MeshBasicMaterial({ color: new T.Color(D.accentHex).multiplyScalar(3.2) });
    for (let z = 12; z < D.length; z += 44) {
      const rib = new T.Mesh(ribGeo, trimMat);
      rib.position.set(0, -10.5, -z);
      root.add(rib);
      for (const sd of [-1, 1]) {
        const bt = new T.Mesh(buttressGeo, darkMat);
        bt.position.set(sd * 20.6, -5.0, -z);
        root.add(bt);
        if ((z / 44) % 2 === 0) {
          const w = new T.Mesh(winGeo, winWarm);
          w.position.set(sd * 20.7, -3.5, -z - 16);
          root.add(w);
        }
        if ((z / 44) % 3 === 0) {
          const bc = new T.Mesh(beaconGeo, bMat);
          bc.position.set(sd * 24.5, -1.9, -z);
          root.add(bc);
          anim.beacons.push(bc);
        }
      }
    }

    // Silueta cinematográfica de la torre de mando al final de cada nodriza
    const br = new T.Group();
    if (sectorIdx === 0) {
      // REFERENCIA: doble puente naval escalonado con antenas inclinadas
      const b1 = new T.Mesh(new T.BoxGeometry(38, 18, 30), hullMat); b1.position.set(0, 5, 0); br.add(b1);
      for (const sd of [-1, 1]) {
        const tw = new T.Mesh(new T.BoxGeometry(10, 18, 14), trimMat); tw.position.set(sd * 11, 19, 0); br.add(tw);
        const slit = new T.Mesh(new T.BoxGeometry(7.2, 1.4, 1.2), accentGlow); slit.position.set(sd * 11, 24, 7.2); br.add(slit);
        const ant = new T.Mesh(new T.CylinderGeometry(0.18, 0.55, 22, 6), darkMat); ant.position.set(sd * 11, 37, -2); ant.rotation.z = -sd * 0.14; br.add(ant);
      }
      const bridge = new T.Mesh(new T.BoxGeometry(22, 5, 10), trimMat); bridge.position.set(0, 17, 2); br.add(bridge);
    } else if (sectorIdx === 1) {
      // BASTIÓN: fortaleza cuadrada maciza con twin chimeneas de reactor
      const b1 = new T.Mesh(new T.BoxGeometry(48, 22, 34), hullMat); b1.position.set(0, 7, 0); br.add(b1);
      const b2 = new T.Mesh(new T.BoxGeometry(34, 12, 22), trimMat); b2.position.set(0, 22, -2); br.add(b2);
      const slit = new T.Mesh(new T.BoxGeometry(24, 2.2, 1.2), accentGlow); slit.position.set(0, 23, 9.2); br.add(slit);
      for (const sd of [-1, 1]) {
        const stack = new T.Mesh(new T.CylinderGeometry(3.2, 4.2, 24, 8), darkMat); stack.position.set(sd * 19, 28, -6); br.add(stack);
        const glow = new T.Mesh(new T.CircleGeometry(2.8, 10), accentGlow); glow.position.set(sd * 19, 40.1, -6); glow.rotation.x = -Math.PI / 2; br.add(glow);
      }
    } else {
      // AGUJA: aguja colosal rasgando la nebulosa + alas en lanza
      const b1 = new T.Mesh(new T.BoxGeometry(36, 16, 30), hullMat); b1.position.set(0, 4, 0); br.add(b1);
      const spire = new T.Mesh(new T.ConeGeometry(12, 74, 6), trimMat); spire.position.set(0, 44, 0); br.add(spire);
      const ring = new T.Mesh(new T.TorusGeometry(14, 0.9, 8, 24), accentGlow); ring.position.set(0, 28, 0); ring.rotation.x = Math.PI / 2; br.add(ring);
      anim.rings.push(ring);
      const coreSlit = new T.Mesh(new T.BoxGeometry(2.2, 36, 1.2), accentGlow); coreSlit.position.set(0, 26, 9.5); br.add(coreSlit);
      for (const sd of [-1, 1]) {
        const blade = new T.Mesh(new T.BoxGeometry(30, 3.2, 10), darkMat); blade.position.set(sd * 26, 10, 4); blade.rotation.z = sd * 0.22; br.add(blade);
      }
    }
    br.position.set(0, -4, -(D.length + 68));
    root.add(br);

    // Pórtico de SALIDA triple-anillo en proa (ámbar apagado → esmeralda radiante al cumplir cuota)
    const exitGrp = new T.Group();
    const exitMat = new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.4, 0.35), transparent: true, opacity: 0.42 });
    const innerMat = new T.MeshBasicMaterial({ color: new T.Color(1.8, 0.9, 0.25), transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const outerFrame = new T.Mesh(new T.TorusGeometry(14.6, 0.95, 10, 32), trimMat);
    exitGrp.add(outerFrame);
    const exitGate = new T.Mesh(new T.TorusGeometry(13.2, 0.58, 8, 36), exitMat);
    exitGrp.add(exitGate);
    const segRing = new T.Mesh(new T.TorusGeometry(11.6, 0.34, 6, 8), exitMat);
    exitGrp.add(segRing);
    const iris = new T.Mesh(new T.CircleGeometry(11.4, 28), innerMat);
    exitGrp.add(iris);
    exitGrp.position.set(0, 0.2, -(D.length - 12));
    root.add(exitGrp);
    anim.exitRings.push(exitGate, segRing);

    C.mergeByMat(br, anim.rings);
    C.mergeByMat(root, anim.beacons);
    return { root, hullMat, trimMat, hazardMat: accentGlow, exitGate, exitMat, innerMat, exitGrp, anim };
  }

  /* ---------- 6 tipos de obstáculo multi-parte anclados al casco ---------- */
  function buildObstacleMesh(C, o) {
    const T = C.getT(), W = C.getW();
    const baseHex = o.kind === 'cargo' ? 0x5c6678 : o.kind === 'antenna' || o.kind === 'mast' ? 0x74829c : 0x454e60;
    const mat = new T.MeshStandardMaterial({
      color: baseHex, map: W.archT || null, metalness: 0.62, roughness: 0.38, envMap: C.F.envTex
    });
    const darkMat = new T.MeshStandardMaterial({ color: 0x1b212e, metalness: 0.78, roughness: 0.42, envMap: C.F.envTex });
    const edgeMat = new T.MeshBasicMaterial({ color: new T.Color(3.6, 1.35, 0.32) });
    const redMat = new T.MeshBasicMaterial({ color: new T.Color(4.2, 0.38, 0.38) });
    const ventMat = new T.MeshBasicMaterial({ color: new T.Color(3.8, 1.2, 0.25), transparent: true, opacity: 0.9, blending: T.AdditiveBlending });
    const grp = new T.Group();
    const w = o.hw * 2, h = o.hh * 2, d = o.depth;
    const bottomLocal = -10.65 - o.y; // offset local exacto hasta la superficie de cubierta

    if (o.kind === 'antenna' || o.kind === 'mast') {
      // Pedestal blindado + mástil octogonal + crucetas + antena parabólica giratoria + baliza roja
      const plinth = new T.Mesh(new T.BoxGeometry(w * 0.92, 1.6, w * 0.92), darkMat);
      plinth.position.y = -h * 0.5 + 0.8;
      grp.add(plinth);
      const spire = new T.Mesh(new T.CylinderGeometry(w * 0.16, w * 0.38, h, 8), mat);
      grp.add(spire);
      for (const frac of [-0.22, 0.12, 0.34]) {
        const bar = new T.Mesh(new T.BoxGeometry(w * 1.18, 0.42, 0.52), darkMat);
        bar.position.y = h * frac;
        grp.add(bar);
        const tipL = new T.Mesh(new T.BoxGeometry(0.45, 0.45, 0.6), edgeMat);
        tipL.position.set(-w * 0.59, h * frac, 0);
        const tipR = tipL.clone(); tipR.position.x = w * 0.59;
        grp.add(tipL, tipR);
      }
      const dishGrp = new T.Group();
      const dish = new T.Mesh(new T.CylinderGeometry(w * 0.56, w * 0.12, 0.55, 12), mat);
      dish.rotation.x = Math.PI * 0.42;
      dishGrp.add(dish);
      const feed = new T.Mesh(new T.SphereGeometry(0.32, 6, 6), edgeMat);
      feed.position.set(0, 0.25, 0.8);
      dishGrp.add(feed);
      dishGrp.position.y = h * 0.24;
      grp.add(dishGrp);
      grp.userData.spin = dishGrp;
      const beacon = new T.Mesh(new T.SphereGeometry(Math.max(0.65, w * 0.24), 8, 6), redMat);
      beacon.position.y = h * 0.5 + 0.45;
      grp.add(beacon);
      grp.userData.beacon = beacon;
    } else if (o.kind === 'gantry' || o.kind === 'arch') {
      // Viga estructural pesada + tiras de peligro + columnas ancladas al casco (-10.65)
      const beamH = h * 0.44;
      const beam = new T.Mesh(new T.BoxGeometry(w, beamH, d * 0.62), mat);
      beam.position.y = h * 0.28;
      grp.add(beam);
      const cap = new T.Mesh(new T.BoxGeometry(w * 1.04, 0.65, d * 0.72), darkMat);
      cap.position.y = h * 0.5;
      grp.add(cap);
      const strip = new T.Mesh(new T.BoxGeometry(w * 0.98, 0.44, d * 0.66), edgeMat);
      strip.position.y = h * 0.04;
      grp.add(strip);
      const legTop = h * 0.26;
      const legH = Math.max(h, legTop - bottomLocal);
      for (const sd of [-1, 1]) {
        const leg = new T.Mesh(new T.BoxGeometry(1.15, legH, d * 0.42), darkMat);
        leg.position.set(sd * (w * 0.47), legTop - legH * 0.5, 0);
        grp.add(leg);
        const foot = new T.Mesh(new T.BoxGeometry(2.1, 1.1, d * 0.58), mat);
        foot.position.set(sd * (w * 0.47), bottomLocal + 0.55, 0);
        grp.add(foot);
      }
    } else if (o.kind === 'vent') {
      // Chimenea de plasma con lamas laterales y núcleo brillante
      const casing = new T.Mesh(new T.BoxGeometry(w, h, d), darkMat);
      grp.add(casing);
      const core = new T.Mesh(new T.BoxGeometry(w * 0.72, h * 0.78, d * 0.72), ventMat);
      core.position.y = h * 0.14;
      grp.add(core);
      for (let i = -2; i <= 2; i++) {
        const fin = new T.Mesh(new T.BoxGeometry(w * 1.08, 0.42, d * 1.06), mat);
        fin.position.y = i * (h * 0.16);
        grp.add(fin);
      }
      const rim = new T.Mesh(new T.BoxGeometry(w + 0.4, 0.55, d + 0.4), edgeMat);
      rim.position.y = h * 0.48;
      grp.add(rim);
      grp.userData.pulseMat = ventMat;
    } else {
      // Contenedor blindado corrugado con esquineras de acero y franjas de aviso
      const box = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      grp.add(box);
      const roof = new T.Mesh(new T.BoxGeometry(w * 0.94, 0.55, d * 0.94), darkMat);
      roof.position.y = h * 0.5 + 0.25;
      grp.add(roof);
      for (const sdX of [-1, 1]) {
        for (const sdZ of [-1, 1]) {
          const bumper = new T.Mesh(new T.BoxGeometry(0.65, h + 0.3, 0.65), darkMat);
          bumper.position.set(sdX * (w * 0.48), 0, sdZ * (d * 0.48));
          grp.add(bumper);
        }
      }
      const stripe = new T.Mesh(new T.BoxGeometry(w + 0.22, 0.56, d + 0.22), edgeMat);
      stripe.position.y = h * 0.38;
      grp.add(stripe);
      const stripe2 = new T.Mesh(new T.BoxGeometry(w + 0.18, 0.34, d + 0.18), edgeMat);
      stripe2.position.y = -h * 0.36;
      grp.add(stripe2);
    }
    C.mergeByMat(grp, [grp.userData.beacon]);
    grp.position.set(o.x, o.y, o.z);
    return grp;
  }

  /* ---------- torreta doble blindada ANCLADA (cero piezas flotantes) ---------- */
  function buildTurretMesh(C, t) {
    const T = C.getT(), W = C.getW();
    const grp = new T.Group();
    const baseMat = new T.MeshStandardMaterial({ color: 0x3b4252, map: W.hullT || null, metalness: 0.72, roughness: 0.34, envMap: C.F.envTex });
    const darkMat = new T.MeshStandardMaterial({ color: 0x1b202d, metalness: 0.84, roughness: 0.38, envMap: C.F.envTex });
    const coreMat = new T.MeshBasicMaterial({ color: new T.Color(4.2, 1.45, 0.32) });
    const ringMat = new T.MeshBasicMaterial({ color: new T.Color(4.0, 0.55, 0.35), transparent: true, opacity: 0.92, depthWrite: false });
    const flashMat = new T.MeshBasicMaterial({ color: new T.Color(4.8, 2.2, 0.8), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });

    // Anclaje estructural REAL: brazo en voladizo a la pared lateral si está alta y lateral, o pilón vertical hasta -10.65
    const wallX = t.x < 0 ? -21.2 : 21.2;
    if (Math.abs(t.x) >= 5.5 && t.y >= -1.8) {
      const span = Math.abs(wallX - t.x);
      const arm = new T.Mesh(new T.BoxGeometry(span, 0.78, 1.05), darkMat);
      arm.position.set((wallX - t.x) * 0.5, -0.35, 0);
      grp.add(arm);
      const strut = new T.Mesh(new T.BoxGeometry(span * 0.92, 0.38, 0.45), baseMat);
      strut.position.set((wallX - t.x) * 0.48, -1.25, 0);
      strut.rotation.z = t.x < 0 ? -0.18 : 0.18;
      grp.add(strut);
    } else {
      const pylonH = Math.max(1.2, t.y - (-10.65));
      const pylon = new T.Mesh(new T.CylinderGeometry(0.62, 0.92, pylonH, 8), darkMat);
      pylon.position.y = -pylonH * 0.5;
      grp.add(pylon);
      const foot = new T.Mesh(new T.CylinderGeometry(1.45, 1.9, 0.85, 8), baseMat);
      foot.position.y = -pylonH + 0.42;
      grp.add(foot);
    }

    // Pedestal blindado + cabezal giratorio con cañones gemelos
    const base = new T.Mesh(new T.CylinderGeometry(1.65, 2.1, 1.35, 8), baseMat);
    grp.add(base);
    const collar = new T.Mesh(new T.TorusGeometry(1.72, 0.18, 6, 12), coreMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.65;
    grp.add(collar);

    const head = new T.Group();
    head.position.y = 1.15;
    const yoke = new T.Mesh(new T.BoxGeometry(2.55, 1.35, 2.2), baseMat);
    head.add(yoke);
    const dome = new T.Mesh(new T.OctahedronGeometry(0.95, 0), coreMat);
    dome.position.set(0, 0.88, 0);
    head.add(dome);
    const eye = new T.Mesh(new T.SphereGeometry(0.42, 8, 6), coreMat);
    eye.position.set(0, 0.1, 1.12);
    head.add(eye);
    const barrels = new T.Group();
    for (const ox of [-0.66, 0.66]) {
      const br = new T.Mesh(new T.CylinderGeometry(0.18, 0.28, 3.6, 8), darkMat);
      br.rotation.x = Math.PI / 2;
      br.position.set(ox, 0.06, 2.2);
      barrels.add(br);
      const tip = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.42, 8), coreMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(ox, 0.06, 3.9);
      barrels.add(tip);
      const mz = new T.Mesh(new T.SphereGeometry(0.55, 8, 6), flashMat);
      mz.position.set(ox, 0.06, 4.2);
      barrels.add(mz);
    }
    head.add(barrels);
    grp.add(head);

    // Retícula táctica en diamante + haz telégrafo rojo antes de disparar
    const reticle = new T.Mesh(new T.TorusGeometry(2.85, 0.15, 6, 4), ringMat);
    reticle.rotation.z = Math.PI / 4;
    reticle.position.y = 0.7;
    grp.add(reticle);

    const teleMat = new T.MeshBasicMaterial({ color: new T.Color(4.5, 0.35, 0.45), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
    const teleGeo = new T.CylinderGeometry(0.06, 0.06, 1, 5, 1, true);
    teleGeo.rotateX(Math.PI / 2);
    teleGeo.translate(0, 0, 0.5);
    const tele = new T.Mesh(teleGeo, teleMat);
    tele.position.set(0, 1.15, 1.2);
    grp.add(tele);

    grp.position.set(t.x, t.y, t.z);
    grp.userData = { head, dome, barrels, reticle, coreMat, ringMat, flashMat, tele, teleMat, baseMat, recoil: 0, hitF: 0 };
    return grp;
  }

  /* ---------- fondos 2.5D multicapa con paralaje (cero bloom) ---------- */
  function makeCutoutTex(T, img, mob, ownedTex) {
    if (!img || !img.width || !img.height || typeof document === 'undefined') return null;
    const maxW = mob ? 896 : 1280;
    const scale = Math.min(1, maxW / img.width);
    const w = Math.max(64, Math.round(img.width * scale));
    const h = Math.max(64, Math.round(img.height * scale));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    if (!ctx || typeof ctx.getImageData !== 'function') return null;
    try {
      ctx.drawImage(img, 0, 0, w, h);
      const id = ctx.getImageData(0, 0, w, h);
      const d = id.data;
      const seen = new Uint8Array(w * h);
      const q = new Int32Array(w * h);
      let qh = 0, qt = 0;
      const push = (x, y) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const p = y * w + x;
        if (seen[p]) return;
        const o = p * 4;
        const mx = Math.max(d[o], d[o + 1], d[o + 2]);
        if (mx < 22) { seen[p] = 1; q[qt++] = p; }
      };
      // Sembrar desde la franja central y bordes superior/inferior (fondo negro puro)
      const cx = Math.floor(w * 0.5);
      for (let y = 0; y < h; y += 2) { push(cx, y); push(cx - 4, y); push(cx + 4, y); }
      for (let x = 0; x < w; x += 2) { push(x, 0); push(x, h - 1); }
      while (qh < qt) {
        const p = q[qh++];
        const o = p * 4;
        d[o + 3] = 0;
        const x = p % w, y = (p / w) | 0;
        push(x - 1, y); push(x + 1, y); push(x, y - 1); push(x, y + 1);
      }
      // Suavizado ligero de 1px en siluetas exteriores para bordes limpios sin halo negro
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          if (seen[p]) continue;
          const o = p * 4;
          const mx = Math.max(d[o], d[o + 1], d[o + 2]);
          if (mx < 46 && (seen[p - 1] || seen[p + 1] || seen[p - w] || seen[p + w])) {
            d[o + 3] = Math.round(clamp((mx - 12) / 34, 0, 1) * 255);
          }
        }
      }
      ctx.putImageData(id, 0, 0);
      const tx = new T.CanvasTexture(cv);
      tx.encoding = T.sRGBEncoding;
      tx.minFilter = T.LinearFilter;
      tx.magFilter = T.LinearFilter;
      tx.generateMipmaps = false;
      if (ownedTex) ownedTex.push(tx);
      return tx;
    } catch (_) {
      return null;
    }
  }

  function buildParallax25D(T, mob, ownedTex) {
    const grp = new T.Group();
    const loader = new T.TextureLoader();
    const blank = new T.DataTexture(new Uint8Array([8, 12, 24, 255]), 1, 1, T.RGBAFormat);
    blank.needsUpdate = true;
    if (ownedTex) ownedTex.push(blank);

    const loadImg = (url, cb) => {
      const tx = loader.load(url, t => {
        t.encoding = T.sRGBEncoding;
        t.minFilter = T.LinearFilter;
        t.magFilter = T.LinearFilter;
        t.generateMipmaps = false;
        t.needsUpdate = true;
        cb && cb(t);
      });
      if (ownedTex) ownedTex.push(tx);
      return tx;
    };

    const bgMat = new T.ShaderMaterial({
      uniforms: {
        t0: { value: blank },
        t1: { value: blank },
        t2: { value: blank },
        w0: { value: 1 },
        w1: { value: 0 },
        w2: { value: 0 },
        uOff: { value: new T.Vector2(0, 0) },
        uScale: { value: new T.Vector2(1, 1) }
      },
      depthWrite: false, depthTest: false, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'uniform sampler2D t0, t1, t2; uniform float w0, w1, w2; uniform vec2 uOff, uScale; varying vec2 vUv;' +
        'void main(){ vec2 uv = clamp(1.0 - abs(1.0 - mod((vUv - 0.5) * uScale + 0.5 + uOff, 2.0)), 0.002, 0.998); vec3 c = texture2D(t0, uv).rgb * w0 + texture2D(t1, uv).rgb * w1 + texture2D(t2, uv).rgb * w2; gl_FragColor = vec4(c * 0.92, 1.0); }'
    });

    const bgMesh = new T.Mesh(new T.PlaneGeometry(1, 1), bgMat);
    bgMesh.position.z = -960;
    bgMesh.renderOrder = -9;
    bgMesh.frustumCulled = false;
    grp.add(bgMesh);

    const fleetMat = new T.MeshBasicMaterial({
      map: blank, transparent: true, opacity: 0.92, color: new T.Color(0.86, 0.94, 1.08),
      depthWrite: false, depthTest: false, fog: false
    });
    const fleetMesh = new T.Mesh(new T.PlaneGeometry(1, 1), fleetMat);
    fleetMesh.position.z = -540;
    fleetMesh.renderOrder = -7;
    fleetMesh.frustumCulled = false;
    fleetMesh.visible = false;
    grp.add(fleetMesh);

    const debrisMat = new T.MeshBasicMaterial({
      map: blank, transparent: true, opacity: 0.94, color: new T.Color(0.78, 0.86, 0.98),
      depthWrite: false, depthTest: false, fog: false
    });
    const debrisMesh = new T.Mesh(new T.PlaneGeometry(1, 1), debrisMat);
    debrisMesh.position.z = -255;
    debrisMesh.renderOrder = -5;
    debrisMesh.frustumCulled = false;
    debrisMesh.visible = false;
    grp.add(debrisMesh);

    loadImg('assets/m08/bg-referencia.jpg?v=m08_3', t => { bgMat.uniforms.t0.value = t; });
    loadImg('assets/m08/bg-bastion.jpg?v=m08_3', t => { bgMat.uniforms.t1.value = t; });
    loadImg('assets/m08/bg-aguja.jpg?v=m08_3', t => { bgMat.uniforms.t2.value = t; });
    loadImg('assets/m08/layer-fleet.jpg?v=m08_3', t => {
      const cut = makeCutoutTex(T, t.image, mob, ownedTex);
      if (cut) { fleetMat.map = cut; fleetMat.needsUpdate = true; fleetMesh.visible = true; }
    });
    loadImg('assets/m08/layer-debris.jpg?v=m08_3', t => {
      const cut = makeCutoutTex(T, t.image, mob, ownedTex);
      if (cut) { debrisMat.map = cut; debrisMat.needsUpdate = true; debrisMesh.visible = true; }
    });

    return { grp, bgMesh, bgMat, fleetMesh, fleetMat, debrisMesh, debrisMat, w: [1, 0, 0] };
  }

  function updateParallax25D(C, dt) {
    if (!S || !S.para || !C.F.cam) return;
    const P = S.para, cam = C.F.cam;
    const aspect = Math.max(0.45, cam.aspect || (innerWidth / Math.max(1, innerHeight)));
    const tanHalf = Math.tan((cam.fov * Math.PI) / 360);
    const imgAspect = 16 / 9;

    // Cross-fade suave entre las 3 pinturas mate de sector
    const tw = [S.sector === 0 ? 1 : 0, S.sector === 1 ? 1 : 0, S.sector === 2 ? 1 : 0];
    const k = Math.min(1, dt * 1.4);
    P.w[0] = lerp(P.w[0], tw[0], k);
    P.w[1] = lerp(P.w[1], tw[1], k);
    P.w[2] = lerp(P.w[2], tw[2], k);
    P.bgMat.uniforms.w0.value = P.w[0];
    P.bgMat.uniforms.w1.value = P.w[1];
    P.bgMat.uniforms.w2.value = P.w[2];

    // Cover-crop responsivo (Portrait y Landscape sin estiramiento ni bordes)
    const sx = aspect < imgAspect ? aspect / imgAspect : 1;
    const sy = aspect > imgAspect ? imgAspect / aspect : 1;
    const overscan = 0.88; // margen para movimiento de paralaje
    P.bgMat.uniforms.uScale.value.set(sx * overscan * 4, sy * overscan * 4); // el plano es 4 veces la pantalla: cubre los giros de las escenas
    const ox = clamp(S.px * 0.0038 + Math.sin(S.time * 0.09) * 0.01, -0.055, 0.055);
    const oy = clamp(-S.py * 0.0032 + Math.cos(S.time * 0.07) * 0.006, -0.04, 0.04);
    P.bgMat.uniforms.uOff.value.set(ox, oy);

    // Plano 0: Fondo lejano pegado a la profundidad del frustum
    const d0 = 960;
    const h0 = 2 * tanHalf * d0 * 1.04;
    const w0 = h0 * aspect;
    P.bgMesh.position.set(S.camPos[0] * 0.96, S.camPos[1] * 0.94, S.camPos[2] - d0);
    P.bgMesh.scale.set(w0 * 4, h0 * 4, 1);

    // Plano 1: Flota capital 2.5D (flancos) con paralaje medio y tinte por sector
    const d1 = 540;
    const h1 = 2 * tanHalf * d1 * 1.08;
    const w1 = Math.max(h1 * aspect * 1.12, h1 * 1.45);
    P.fleetMesh.position.set(
      S.camPos[0] * 0.68 - S.px * 0.42 + Math.sin(S.time * 0.14) * 8,
      S.camPos[1] * 0.65 - S.py * 0.25 + Math.cos(S.time * 0.19) * 5,
      S.camPos[2] - d1
    );
    P.fleetMesh.scale.set(w1, h1, 1);
    const ft = P.fleetMat.color;
    ft.r = lerp(ft.r, S.sector === 2 ? 1.06 : S.sector === 1 ? 1.08 : 0.84, k);
    ft.g = lerp(ft.g, S.sector === 2 ? 0.72 : S.sector === 1 ? 0.92 : 0.94, k);
    ft.b = lerp(ft.b, S.sector === 2 ? 0.95 : S.sector === 1 ? 0.82 : 1.08, k);

    // Plano 2: Restos orbitales y asteroides 2.5D (paralaje cercano y respiración en Z)
    const d2 = 255 + Math.sin(S.time * 0.22) * 18;
    const h2 = 2 * tanHalf * d2 * 1.12;
    const w2 = Math.max(h2 * aspect * 1.18, h2 * 1.62);
    P.debrisMesh.position.set(
      S.camPos[0] * 0.36 - S.px * 0.92,
      S.camPos[1] * 0.38 - S.py * 0.48 + Math.sin(S.time * 0.31) * 4,
      S.camPos[2] - d2
    );
    P.debrisMesh.scale.set(w2, h2, 1);
    const dtCol = P.debrisMat.color;
    dtCol.r = lerp(dtCol.r, S.sector === 2 ? 0.94 : S.sector === 1 ? 0.95 : 0.76, k);
    dtCol.g = lerp(dtCol.g, S.sector === 2 ? 0.68 : S.sector === 1 ? 0.84 : 0.86, k);
    dtCol.b = lerp(dtCol.b, S.sector === 2 ? 0.88 : S.sector === 1 ? 0.78 : 0.98, k);
  }

  /* ---------- renderizado ACES limpio SIN bloom (solo Misión 08) ---------- */
  function renderNoBloom(C) {
    const P = C.F.P, R = C.F.ren;
    if (!R || !C.F.sc || !C.F.cam) return;
    if (P && P.comp && P.main && P.q && P.sc && P.cam) {
      const u = P.comp.uniforms;
      u.bk.value = 0; // Cero bloom en Misión 08
      u.ex.value = 1.0;
      u.t.value = P.main.texture;
      u.b1.value = P.main.texture;
      u.b2.value = P.main.texture;
      R.setRenderTarget(P.main);
      R.render(C.F.sc, C.F.cam);
      P.q.material = P.comp;
      R.setRenderTarget(null);
      R.render(P.sc, P.cam);
    } else {
      R.setRenderTarget(null);
      R.render(C.F.sc, C.F.cam);
    }
  }

  /* ---------- estado de partida y checkpoints ---------- */
  function newState(lore, direct, T, W) {
    const pb = window.ORION_PILOT_BONUSES ? window.ORION_PILOT_BONUSES() : { dmgMult: 1, grazeMult: 1, hullMult: 1 };
    const maxHull = Math.round(MAX_HULL * (pb.hullMult || 1));
    return {
      lore, direct,
      scenes: buildScenes(lore),
      pb,
      pool: createPool(T, W),
      ownedTex: [],
      time: 0,
      phase: 'init', // 'cut', 'wave', 'boss', 'escape', 'retry', 'done'
      sector: 0,
      maxHull, hull: maxHull,
      inv: 1.5,
      score: 0, kills: 0, dodges: 0, hits: 0, turretsDown: 0,
      pulseCharge: 60,
      // Nave del jugador en coordenadas locales (+X der, +Y arr, -Z adel)
      px: 0, py: 0, tx: 0, ty: 0, vx: 0, vy: 0, roll: 0, rollT: 0, rollCd: 0,
      fireCd: 0, trauma: 0, hitstop: 0, flash: 0, flashC: [1, 0.22, 0.28], tracerT: 1.2,
      // Escuadrón IA
      squad: {
        order: 'sweep', orderTime: 0, orderCD: 0, bonusTime: 0,
        allies: [
          { id: 'lince', call: 'LINCE', role: 'defense', side: -1, x: -5.2, y: 1.6, z: -4.2, vx: 0, vy: 0, roll: 0, shotCD: 0.9, intCD: 0.35, mesh: null, trail: null },
          { id: 'right', call: lore.rightCall, role: 'attack', side: 1, x: 5.2, y: 1.6, z: -4.2, vx: 0, vy: 0, roll: 0, shotCD: 0.75, intCD: 0.65, mesh: null, trail: null }
        ]
      },
      // Oleada
      waveT: 0, waveIdx: 0, waveSpawned: 0,
      // Cubierta actual
      deck: null, deckGrp: null,
      // Entidades vivas
      enemies: [], shots: [], eShots: [], fx: [], beams: [], debris: [], shocks: [],
      // Cutscene y QTE
      cut: null, qte: null,
      // Radio con prioridad
      radio: null, radioT: 0, radioPrio: 0, rq: [], barkCd: {}, script: buildScript(lore), jam: false, slowT: 0, cutinT: 0,
      banner: '', bannerSub: '', bannerT: 0,
      // Checkpoint
      cp: { sector: 0, kind: 'wave', hull: maxHull, pulseCharge: 60 },
      // Entrada
      keys: {}, fireHeld: false, pulseHeld: false, dodgeQ: 0, drag: null,
      // Escena 3D + 2.5D
      ship: null, shipTrail: null, stars: null, speedLines: null, planet: null, sky: null, sun: null, fleet: null, para: null,
      camPos: [0, 4.2, 16.5], camLook: [0, 0.5, -24], fovCur: 62, camBank: 0
    };
  }

  /* ---------- radio con cola por prioridad (Mara > Escuadrón > Color) ---------- */
  // prio 3: urgente (corta reacciones) · 2: guion y órdenes (hace cola) · 1: reacción (solo con la radio libre)
  function radio(who, text, prio = 2) {
    if (!S || !(canTalk(who) || (prio === 3 && who === 'MARA' && text.endsWith('—')))) return;
    const m = { who, text, prio, dur: clamp(1.1 + text.length * 0.043, 1.7, 4.4), exp: S.time + (prio === 3 ? 16 : 11) };
    if (S.radioT <= 0 && !S.rq.length) playRadio(m);
    else if (prio === 1) return;
    else if (prio === 3) {
      if (S.radioPrio < 3) S.radioT = Math.min(S.radioT, S.radioPrio === 1 ? 0 : 0.5);
      let i = 0; while (i < S.rq.length && S.rq[i].prio === 3) i++;
      S.rq.splice(i, 0, m);
    } else if (S.rq.length < 5) S.rq.push(m);
  }

  function playRadio(m) {
    S.radio = m;
    S.radioT = m.dur;
    S.radioPrio = m.prio;
    C_audio('radio', 0.34);
  }

  function stepRadio(dt) {
    if (S.radioT > 0) { S.radioT -= dt; return; }
    while (S.rq.length) {
      const m = S.rq.shift();
      if (m.exp > S.time && canTalk(m.who)) { playRadio(m); return; }
    }
  }

  function showBanner(title, sub, dur = 2.1) {
    if (!S) return;
    S.banner = title;
    S.bannerSub = sub || '';
    S.bannerT = dur;
  }

  /* ---------- limpieza de entidades dinámicas ---------- */
  function clearDynamic(C) {
    const sc = C.F.sc;
    if (!S || !sc) return;
    for (const e of S.enemies) if (e.mesh) sc.remove(e.mesh);
    for (const b of S.shots) if (b.mesh) sc.remove(b.mesh);
    for (const b of S.eShots) if (b.mesh) sc.remove(b.mesh);
    for (const f of S.fx) if (f.mesh) sc.remove(f.mesh);
    for (const bm of S.beams) if (bm.mesh) sc.remove(bm.mesh);
    for (const d of S.debris) if (d.mesh) sc.remove(d.mesh);
    for (const sh of S.shocks) if (sh.mesh) sc.remove(sh.mesh);
    if (S.deckGrp) { sc.remove(S.deckGrp.root); S.deckGrp = null; }
    if (S.deck) {
      for (const o of S.deck.obstacles) if (o.mesh) sc.remove(o.mesh);
      for (const t of S.deck.turrets) if (t.mesh) sc.remove(t.mesh);
      S.deck = null;
    }
    // Limpiar también materiales propios de haces/fx/shocks al cambiar de sector
    for (const b of S.shots) if (b.sheath && b.sheath.material) b.sheath.material.dispose();
    for (const f of S.fx) if (f.mesh && f.mesh.material) f.mesh.material.dispose();
    for (const sh of S.shocks) if (sh.mesh && sh.mesh.material) sh.mesh.material.dispose();
    for (const bm of S.beams) if (bm.mesh && bm.mesh.material) bm.mesh.material.dispose();
    S.enemies = []; S.shots = []; S.eShots = []; S.fx = []; S.beams = []; S.debris = []; S.shocks = [];
  }

  /* ---------- inicio de oleada / cubierta / escena ---------- */
  function startWave(C, sector, skipCut) {
    clearDynamic(C);
    S.sector = sector;
    S.waveT = 0; S.waveIdx = 0; S.waveSpawned = 0;
    S.scKey = ''; S.critSaid = false; S.jam = false; S.run = false;
    C.music(['fleet', 'boss', 'space'][sector]);
    S.cp = { sector, kind: 'wave', hull: Math.max(S.hull, Math.round(S.maxHull * 0.65)), pulseCharge: S.pulseCharge };
    // Mostrar silueta de la próxima nodriza al fondo del horizonte orbital
    const D = SHIPS[sector];
    const farG = buildDeckGroup(C, sector, S.ownedTex);
    farG.root.position.set(0, -14, -460);
    farG.root.scale.setScalar(0.55);
    C.F.sc.add(farG.root);
    S.deckGrp = farG;
    if (!skipCut && !S.direct && !M.seen['wave' + sector]) {
      startCutscene('wave' + sector, () => {
        S.phase = 'wave';
        showBanner('SECTOR ' + (sector + 1) + ' · ' + D.name, 'ROMPE EL CORDÓN DE ESCOLTA', 2.2);
      });
    } else {
      S.phase = 'wave';
      showBanner('SECTOR ' + (sector + 1) + ' · ' + D.name, 'ROMPE EL CORDÓN DE ESCOLTA', 2.0);
    }
  }

  function enterDeck(C, sector, skipCut) {
    clearDynamic(C);
    S.sector = sector;
    const D = SHIPS[sector];
    const dg = buildDeckGroup(C, sector, S.ownedTex);
    C.F.sc.add(dg.root);
    S.deckGrp = dg;

    const obstacles = D.obstacles.map(([at, x, bottom, hw, h, depth, kind]) => {
      const o = { at, x, y: bottom + h * 0.5, z: -at, hw, hh: h * 0.5, depth, kind, hit: false, passed: false, mesh: null };
      o.mesh = buildObstacleMesh(C, o);
      C.F.sc.add(o.mesh);
      return o;
    });
    const turrets = D.ports.map(([at, x, y], i) => {
      const t = { id: i, station: at, x, y, z: -at, hp: 4 + sector * 3, maxHp: 4 + sector * 3, dead: false, fireCD: rnd(1.0, 2.5), mesh: null };
      t.mesh = buildTurretMesh(C, t);
      C.F.sc.add(t.mesh);
      return t;
    });
    S.deck = {
      speed: D.speed, length: D.length, distance: 0, quota: D.quota,
      destroyed: 0, remaining: D.quota, pass: 0, swarmIdx: 0,
      obstacles, turrets, exitOpen: false
    };
    S.cp = { sector, kind: 'boss', hull: Math.max(S.hull, Math.round(S.maxHull * 0.7)), pulseCharge: S.pulseCharge };
    S.px = 0; S.py = 0.5; S.tx = 0; S.ty = 0.5;
    S.scKey = ''; S.critSaid = false; S.run = false;
    S.jam = sector === 2 && !S.direct;
    if (S.jam) C.music(null); else C.music(['fleet', 'boss', 'escape'][sector]);

    if (!skipCut && !S.direct && !M.seen['boss' + sector]) {
      startCutscene('boss' + sector, () => {
        S.phase = 'boss';
        showBanner(D.name, 'DERRIBA ' + D.quota + ' TORRETAS PARA ABRIR LA SALIDA', 2.4);
        if (S.scenes['boss' + sector].qte && !M.seen.qte0) startQTE();
      });
    } else {
      S.phase = 'boss';
      showBanner(D.name, 'DERRIBA ' + D.quota + ' TORRETAS PARA ABRIR LA SALIDA', 2.2);
    }
  }

  /* ---------- cutscenes breves con Skip limpio (mismo callback siempre) ---------- */
  function startCutscene(key, onDone) {
    const def = S.scenes[key];
    if (!def) { onDone && onDone(); return; }
    M.seen[key] = true;
    S.phase = 'cut';
    S.rq.length = 0; S.radioT = 0;
    S.cut = { key, def, cueIdx: 0, cueT: 0, total: 0, done: false, onDone };
    renderCutCue();
    ui.cut.hidden = false;
    ui.orders.hidden = true;
    ui.badge.hidden = true;
    C_audio('radio', 0.42);
  }

  function renderCutCue() {
    if (!S || !S.cut) return;
    const d = S.cut.def;
    const cue = d.cues[clamp(S.cut.cueIdx, 0, d.cues.length - 1)];
    ui.cSub.textContent = d.sub;
    ui.cTitle.textContent = d.title;
    ui.cWho.textContent = cue[0];
    ui.cTxt.textContent = cue[1];
    setFace(ui.cImg, cue[0]);
    ui.cLine.style.borderLeftColor = ui.cWho.style.color = VOICE_COL[cue[0]] || '#ffd76a';
    const C = core();
    if (cue[2] === 'show0') S.squad.allies[0].hide = false;
    if (cue[2] === 'show1') S.squad.allies[1].hide = false;
    if (cue[2] === 'victory' && C) C.music('victory');
  }

  function setFace(img, who) {
    if (img.dataset.who === who) return;
    img.dataset.who = who;
    img.src = PORTRAITS[who] || PORTRAITS.MARA;
  }

  function advanceCutscene() {
    if (!S || !S.cut || S.cut.done) return;
    if (S.cut.cueIdx < S.cut.def.cues.length - 1) {
      S.cut.cueIdx++;
      S.cut.cueT = 0;
      renderCutCue();
      C_audio('radio', 0.35);
    } else {
      finishCutscene();
    }
  }

  function finishCutscene() {
    if (!S || !S.cut || S.cut.done) return;
    S.cut.done = true;
    const cb = S.cut.onDone;
    S.cut = null;
    ui.cut.hidden = true;
    if (S.phase !== 'done') ui.orders.hidden = S.direct;
    cb && cb();
  }

  /* ---------- QTE opcional y saltable (sólo primera coordinación) ---------- */
  function startQTE() {
    if (!S || S.qte || S.direct) return;
    M.seen.qte0 = true;
    S.qte = { t: 0, dur: 4.2 };
    ui.qte.hidden = false;
  }

  function resolveQTE(success) {
    if (!S || !S.qte) return;
    S.qte = null;
    ui.qte.hidden = true;
    if (success) {
      S.squad.bonusTime = 4.5;
      S.pulseCharge = Math.min(100, S.pulseCharge + 25);
      showBanner('SINCRONÍA COMPLETA', 'ESCUADRÓN EN COBERTURA EXTRA', 1.8);
      radio('LINCE', 'Te veo en el carril. Cobertura lista.');
      C_audio('power', 0.6);
    } else {
      radio('MARA', 'Seguimos en vuelo. Tú marcas el ritmo.', 1);
    }
  }

  /* ---------- órdenes de escuadrón (1 / 2 / 3) ---------- */
  function issueOrder(order) {
    if (!S || S.direct || !ORDERS[order]) return false;
    const q = S.squad;
    if (q.orderCD > 0 || S.phase === 'cut' || S.phase === 'retry' || S.phase === 'done') return false;
    const def = ORDERS[order];
    q.order = order;
    q.orderTime = def.time;
    q.orderCD = def.cd;
    C_audio('lock', 0.55);
    if (order === 'cover') {
      radio('LINCE', S.squad.allies[0].smoke ? 'Con un motor, pero ahí me tienes.' : 'Cubro tu izquierda.');
    } else if (order === 'sweep') {
      radio(S.lore.rightCall, 'Me abro. El enjambre viene conmigo.');
    } else if (order === 'focus') {
      const hasTur = S.deck && S.deck.turrets.some(t => !t.dead && t.z < -6 && t.z > -185);
      radio(S.lore.rightCall, hasTur ? 'A tu señal, Orion.' : 'Esperando tu marca.');
    }
    return true;
  }

  function C_audio(n, v) {
    const C = core();
    if (C) C.sfx(n, v);
  }

  /* ---------- spawn de enemigos, disparos y VFX cinematográficos ---------- */
  function spawnEnemy(C, kind, x, y, z) {
    const def = ENEMY_DEF[kind] || ENEMY_DEF.cuna;
    const mesh = buildEnemyMesh(C, kind);
    mesh.position.set(x, y, z);
    C.F.sc.add(mesh);
    S.enemies.push({
      kind, x, y, z, hp: def.hp, maxHp: def.hp, r: def.r, speed: def.speed, pts: def.pts,
      fireCD: rnd(1.1, 2.8), phase: rnd(0, Math.PI * 2), hitF: 0, mesh
    });
  }

  function spawnPlayerShot(C, x, y, z, vx, vy, vz, dmg, colorHex, isAlly) {
    const T = C.getT(), P = S.pool;
    const grp = new T.Group();
    const core = new T.Mesh(isAlly ? P.allyCoreGeo : P.boltCoreGeo, P.boltWhiteMat);
    const sheath = new T.Mesh(
      isAlly ? P.allyGlowGeo : P.boltGlowGeo,
      new T.MeshBasicMaterial({ color: new T.Color(colorHex[0], colorHex[1], colorHex[2]), transparent: true, opacity: 0.78, blending: T.AdditiveBlending, depthWrite: false })
    );
    grp.add(sheath, core);
    grp.position.set(x, y, z);
    C.F.sc.add(grp);
    S.shots.push({ x, y, z, vx, vy, vz, dmg, vx0: x - S.px, isAlly: !!isAlly, life: 2.2, mesh: grp, sheath });
  }

  function spawnEnemyShot(C, x, y, z, vx, vy, vz, r = 0.65) {
    const T = C.getT(), P = S.pool;
    const grp = new T.Group();
    const core = new T.Mesh(P.eOrbGeo, P.eCoreMat);
    const halo = new T.Mesh(P.eHaloGeo, P.eHaloMat);
    const sc = r / 0.62;
    grp.add(halo, core);
    grp.scale.setScalar(sc);
    grp.position.set(x, y, z);
    C.F.sc.add(grp);
    S.eShots.push({ x, y, z, vx, vy, vz, r, life: 4.5, grazed: false, mesh: grp });
  }

  function spawnBurst(C, x, y, z, scale = 2.6, colArr = [4.0, 1.8, 0.6], heavy = false) {
    const T = C.getT(), P = S.pool;
    const mob = C.isMob();
    // 1. Bola de fuego / sprite texturizado si está disponible
    let mesh;
    if (P.xpF && scale >= 2.1) {
      mesh = new T.Sprite(new T.SpriteMaterial({
        map: P.xpF[0], color: new T.Color(1.35, 1.3, 1.25), rotation: rnd(0, 6.28),
        transparent: true, opacity: 0.98, depthWrite: false
      }));
      mesh.scale.setScalar(scale * 1.45);
    } else {
      mesh = new T.Sprite(new T.SpriteMaterial({
        map: P.glowTex, color: new T.Color(colArr[0], colArr[1], colArr[2]),
        transparent: true, opacity: 0.92, blending: T.AdditiveBlending, depthWrite: false
      }));
      mesh.scale.setScalar(scale * 1.5);
    }
    mesh.position.set(x, y, z);
    C.F.sc.add(mesh);
    S.fx.push({ t: 0, dur: heavy ? 0.62 : scale >= 2.1 ? 0.42 : 0.3, scale, mesh, isXp: !!P.xpF && scale >= 2.1, vz: S.phase === 'boss' && S.deck ? S.deck.speed : 0 });

    // 2. Onda de choque expansiva en explosiones medias/grandes
    if (heavy || scale >= 4.2) {
      const mat = P.shockTex
        ? new T.MeshBasicMaterial({ map: P.shockTex, color: new T.Color(colArr[0], colArr[1], colArr[2]), transparent: true, opacity: 0.92, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false })
        : P.shockFallbackMat.clone();
      const ring = new T.Mesh(P.shockGeo, mat);
      ring.position.set(x, y, z);
      ring.rotation.set(rnd(-0.35, 0.35), rnd(-0.35, 0.35), Math.random() * Math.PI);
      C.F.sc.add(ring);
      S.shocks.push({ t: 0, dur: heavy ? 0.62 : 0.44, maxS: scale * 2.4, mesh: ring });
    }

    // 3. Escombros metálicos volando (cap en móvil para 60fps estables)
    if (heavy || scale >= 3.2) {
      const n = mob ? (heavy ? 5 : 3) : (heavy ? 10 : 5);
      for (let i = 0; i < n; i++) {
        const d = new T.Mesh(P.debrisGeo, P.debrisMat);
        d.position.set(x, y, z);
        d.scale.setScalar(rnd(0.55, 1.45) * (heavy ? 1.25 : 0.85));
        C.F.sc.add(d);
        S.debris.push({
          t: 0, dur: rnd(0.55, 1.05),
          vx: rnd(-18, 18), vy: rnd(-12, 18), vz: rnd(-16, 22),
          rx: rnd(-8, 8), ry: rnd(-8, 8), mesh: d
        });
      }
    }
  }

  function spawnBeam(C, x1, y1, z1, x2, y2, z2, colArr) {
    const T = C.getT(), P = S.pool;
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    const len = Math.max(0.5, Math.hypot(dx, dy, dz));
    const mat = new T.MeshBasicMaterial({ color: new T.Color(colArr[0], colArr[1], colArr[2]), transparent: true, opacity: 0.96, blending: T.AdditiveBlending, depthWrite: false });
    const mesh = new T.Mesh(P.beamGeo, mat);
    mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
    mesh.scale.set(1, len, 1);
    const dir = new T.Vector3(dx / len, dy / len, dz / len);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    C.F.sc.add(mesh);
    S.beams.push({ t: 0, dur: 0.17, mesh });
  }

  function firePulse(C) {
    if (S.pulseCharge < 50) return;
    S.pulseCharge = Math.max(0, S.pulseCharge - 50);
    S.trauma = Math.min(1, S.trauma + 0.36);
    setFlash(0.25, [0.6, 0.95, 1]);
    C.sfx('explodeBig', 0.68);
    spawnBurst(C, S.px, S.py, -10, 10, [0.8, 2.8, 4.2], true);
    // Limpia proyectiles enemigos cercanos y daña objetivos en cono frontal
    for (let i = S.eShots.length - 1; i >= 0; i--) {
      const b = S.eShots[i];
      if (Math.hypot(b.x - S.px, b.y - S.py, b.z) < 62) {
        C.F.sc.remove(b.mesh);
        S.eShots.splice(i, 1);
      }
    }
    for (let i = S.enemies.length - 1; i >= 0; i--) {
      const e = S.enemies[i];
      if (e.z < 5 && e.z > -95) {
        e.hp -= 3;
        if (e.hp <= 0) killEnemy(C, i);
      }
    }
    if (S.deck) {
      for (const t of S.deck.turrets) {
        if (!t.dead && t.z < 4 && t.z > -95 && Math.hypot(t.x - S.px, t.y - S.py) < 16) {
          damageTurret(C, t, 2.5);
        }
      }
    }
    showBanner('PULSO EMP', 'PROYECTILES DESPEJADOS', 1.1);
    bark('pulse');
  }

  function setFlash(a, c) {
    if (a < S.flash) return;
    S.flash = a;
    S.flashC = c;
  }

  function damagePlayer(C, amt, reason) {
    if (S.inv > 0 || S.phase === 'cut' || S.phase === 'escape' || S.phase === 'done' || S.phase === 'retry') return;
    S.hull = Math.max(0, S.hull - amt);
    S.hits++;
    S.inv = 1.05;
    S.trauma = Math.min(1, S.trauma + 0.55);
    setFlash(0.45, [1, 0.22, 0.28]);
    S.hitstop = M.reduceMotion ? 0 : 0.08;
    C.sfx('hit', 0.7);
    const pc = S.hull / S.maxHull;
    if (pc > 0 && pc < 0.3 && !S.critSaid) {
      S.critSaid = true;
      C.sfx('klaxon', 0.4);
      radio(S.jam ? 'NILO' : 'MARA', S.jam ? 'Casco crítico. Esquiva primero, dispara después.' : 'Casco crítico, Orion. Lo único que te pido es que sigas ahí.', 3);
    } else if (pc > 0) bark('hit');
    if (S.hull <= 0) {
      triggerRetry(reason || 'Casco destruido en el corredor.');
    }
  }

  function triggerRetry(reason) {
    S.phase = 'retry';
    if (S.qte) { S.qte = null; ui.qte.hidden = true; }
    ui.orders.hidden = true;
    ui.rTitle.textContent = reason && reason.indexOf('cuota') >= 0 ? 'CUOTA INCOMPLETA' : 'CASCO CRÍTICO';
    ui.rMsg.textContent = (reason || 'Reintentas desde el último punto de control.') + ' Conservas tu progreso de campaña.';
    ui.retry.hidden = false;
    C_audio('klaxon', 0.5);
  }

  function retryCheckpoint() {
    const C = core();
    if (!C || !S) return;
    ui.retry.hidden = true;
    S.hull = S.cp.hull || S.maxHull;
    S.pulseCharge = Math.max(50, S.cp.pulseCharge || 60);
    S.inv = 2.0; S.critSaid = false;
    S.rq.length = 0; S.radioT = 0;
    S.px = 0; S.py = 0.4; S.tx = 0; S.ty = 0.4;
    if (S.cp.kind === 'boss') enterDeck(C, S.cp.sector, true);
    else startWave(C, S.cp.sector, true);
    radio(S.jam ? 'NILO' : 'MARA', S.jam ? 'Sistemas en línea. Volvemos a intentarlo.' : 'Te tengo otra vez en pantalla. Adelante, Orion.', 3);
    ui.orders.hidden = S.direct;
  }

  function killEnemy(C, idx, byAlly) {
    const e = S.enemies[idx];
    spawnBurst(C, e.x, e.y, e.z, e.kind === 'ancla' ? 5.6 : 3.5, e.kind === 'tenaza' ? [4.4, 2.0, 0.5] : [4.4, 1.3, 0.6], e.kind === 'ancla');
    if (e.kind === 'ancla') S.trauma = Math.min(1, S.trauma + 0.28);
    if (!byAlly && !M.reduceMotion) S.hitstop = Math.max(S.hitstop, 0.04);
    C.F.sc.remove(e.mesh);
    S.enemies.splice(idx, 1);
    S.kills++;
    S.score += e.pts;
    S.pulseCharge = Math.min(100, S.pulseCharge + 5);
    C.sfx('explode', 0.54);
  }

  function damageTurret(C, t, dmg) {
    if (t.dead) return;
    t.hp -= dmg;
    if (t.mesh && t.mesh.userData) t.mesh.userData.hitF = 0.12;
    spawnBurst(C, t.x, t.y + 0.8, t.z, 2.0, [4.2, 2.6, 0.9], false);
    if (t.hp <= 0) {
      t.dead = true;
      t.mesh.visible = false;
      spawnBurst(C, t.x, t.y + 0.9, t.z, 6.2, [4.8, 1.8, 0.4], true);
      S.hitstop = M.reduceMotion ? 0 : 0.06;
      S.trauma = Math.min(1, S.trauma + 0.34);
      setFlash(0.14, [1, 0.93, 0.78]);
      C.sfx('explodeBig', 0.66);
      S.score += 250;
      S.turretsDown++;
      S.pulseCharge = Math.min(100, S.pulseCharge + 10);
      if (S.deck) {
        S.deck.destroyed++;
        S.deck.remaining = Math.max(0, S.deck.quota - S.deck.destroyed);
        if (S.deck.remaining > 0) bark('turret', S.deck.remaining);
        if (S.deck.remaining === 0 && !S.deck.exitOpen) {
          S.deck.exitOpen = true;
          if (S.deckGrp) {
            S.deckGrp.exitMat.color.setRGB(0.25, 4.2, 2.1);
            S.deckGrp.exitMat.opacity = 0.96;
            if (S.deckGrp.innerMat) {
              S.deckGrp.innerMat.color.setRGB(0.22, 2.8, 1.7);
              S.deckGrp.innerMat.opacity = 0.48;
            }
          }
          if (S.sector === 2) {
            if (S.jam) setJam(C, false);
            S.run = true;
            cutIn('assets/v151/cut-pilot.webp');
            showBanner('AGUJA SE PARTE', 'SALID POR LA PROA', 2.4);
            radio('MARA', '¡Se parte! ¡Fuera de ahí!', 3);
            if (!S.direct) {
            radio('LINCE', 'Me quedo sin motor. Seguid.', 3);
            radio('ORION', 'Los tres, Lince. Métete en mi estela.', 3);
            radio(S.lore.rightCall, 'Y yo te empujo.', 3);
            }
          } else {
            radio('MARA', '¡Cierre abierto! Salid por la proa.', 3);
            showBanner('SALIDA ABIERTA', 'ATRAVIESA EL PÓRTICO EN PROA', 2.0);
          }
          C.sfx('charged', 0.65);
        }
      }
    } else {
      C.sfx('hit', 0.35, 80);
    }
  }

  /* ---------- simulación de escuadrón IA (siempre visible y útil) ---------- */
  function stepSquad(C, dt) {
    const q = S.squad;
    q.orderTime = Math.max(0, q.orderTime - dt);
    q.orderCD = Math.max(0, q.orderCD - dt);
    q.bonusTime = Math.max(0, q.bonusTime - dt);
    if (q.orderTime === 0) q.order = 'sweep';
    const directed = q.orderTime > 0;
    const covering = (q.order === 'cover' && directed) || q.bonusTime > 0;
    const sweeping = q.order === 'sweep' && directed;
    const focusing = q.order === 'focus' && directed;
    const active = S.phase === 'wave' || S.phase === 'boss';

    for (const a of q.allies) {
      const axis = covering ? 3.15 : focusing ? 4.45 : sweeping ? 8.0 : 5.25;
      const bob = Math.sin(S.time * 1.72 + (a.side > 0 ? 1.1 : 0));
      const nx = clamp(S.px + axis * a.side - S.vx * 0.05 + bob * 0.4, -LIMITS.x - 3.5, LIMITS.x + 3.5);
      const ny = clamp(S.py + (covering ? 0.45 : 1.55) + a.side * 0.65 - S.vy * 0.04 + bob * 0.35, -LIMITS.y - 1.5, LIMITS.y + 1.5);
      const ox = a.x;
      a.x = lerp(a.x, nx, Math.min(1, dt * 5.7));
      a.y = lerp(a.y, ny, Math.min(1, dt * 5.7));
      a.z = lerp(a.z, (covering ? -3.0 : sweeping ? -7.4 : focusing ? -5.5 : -4.2) + (a.side > 0 ? 1.0 : 0) + bob * 0.45, Math.min(1, dt * 4.5));
      if (a.hurtT > 0) { a.hurtT -= dt; a.z += 7 * dt; a.y -= 5 * dt; }
      if (a.frontT > 0) { a.frontT -= dt; a.z -= 26 * dt; a.x = lerp(a.x, S.px + 2.2, Math.min(1, dt * 6)); }
      if (a.smoke && !a.hide && (a.smokeCd = (a.smokeCd || 0) - dt) <= 0) {
        a.smokeCd = a.hurtT > 0 ? 0.07 : 0.16;
        spawnBurst(C, a.x - 0.9, a.y, a.z + 2.6, a.hurtT > 0 ? 1.3 : 0.7, a.hurtT > 0 ? [3.4, 1.2, 0.3] : [0.9, 0.42, 0.2]);
      }
      a.vx = (a.x - ox) / Math.max(dt, 1e-3);
      a.roll = clamp(-a.vx * 0.032, -0.45, 0.45);
      if (a.mesh) {
        a.mesh.position.set(a.x, a.y, a.z);
        a.mesh.rotation.z = a.roll;
        a.mesh.visible = !S.direct && !a.hide;
        if (a.mesh.flames) {
          const fl = 0.88 + Math.sin(S.time * 42 + a.side * 2) * 0.18;
          for (const f of a.mesh.flames) f.scale.set(1, 1, fl);
        }
      }
      if (a.trail) {
        updateRibbon(a.trail, a.x, a.y, a.z + 3.0, S.phase === 'boss' ? 42 : 28, dt, !S.direct && !a.hide);
      }
      if (!active || S.direct || a.hurtT > 0) continue;

      a.intCD = Math.max(0, a.intCD - dt);
      a.shotCD = Math.max(0, a.shotCD - dt);

      // Intercepción REAL de proyectiles enemigos (Lince siempre, ambos en Cubridme)
      if ((a.role === 'defense' || covering) && a.intCD <= 0) {
        let bestI = -1, bestD = covering ? 22 : 12;
        for (let i = 0; i < S.eShots.length; i++) {
          const b = S.eShots[i];
          if (b.z > 2 || b.z < -42) continue;
          const d = Math.hypot(b.x - S.px, b.y - S.py, b.z * 0.35);
          if (d < bestD) { bestD = d; bestI = i; }
        }
        if (bestI >= 0) {
          const b = S.eShots[bestI];
          spawnBeam(C, a.x, a.y, a.z - 1, b.x, b.y, b.z, [0.4, 3.8, 3.2]);
          spawnBurst(C, b.x, b.y, b.z, 1.8, [0.4, 3.6, 3.0]);
          C.F.sc.remove(b.mesh);
          S.eShots.splice(bestI, 1);
          a.intCD = covering ? 0.55 : 1.4;
          if (a.side < 0) bark('save');
        }
      }

      // Fuego aliado hacia enjambre o torreta válida (Concentrad fuego)
      if (a.shotCD <= 0) {
        if (focusing && S.deck) {
          const tur = S.deck.turrets.find(t => !t.dead && t.z < -4 && t.z > -165);
          if (tur) {
            spawnBeam(C, a.x, a.y, a.z - 1, tur.x, tur.y + 0.6, tur.z, a.side < 0 ? [0.4, 3.6, 3.0] : [4.2, 2.8, 0.6]);
            damageTurret(C, tur, 0.65);
            a.shotCD = 0.72;
            continue;
          }
        }
        const en = S.enemies.find(e => e.z < -4 && e.z > -135);
        if (en && (a.role === 'attack' || sweeping || Math.random() < 0.5)) {
          const dx = en.x - a.x, dy = en.y - a.y, dz = en.z - a.z;
          const len = Math.hypot(dx, dy, dz) || 1;
          spawnPlayerShot(C, a.x, a.y, a.z - 1.5, dx / len * 155, dy / len * 155, dz / len * 155, sweeping ? 1.25 : 0.85, a.side < 0 ? [0.35, 3.5, 2.9] : [4.0, 2.8, 0.7], true);
          a.shotCD = sweeping ? 0.42 : 0.92;
        }
      }
    }
  }

  /* ---------- avance de simulación por frame ---------- */
  function step(C, dt) {
    if (S.hitstop > 0) {
      S.hitstop = Math.max(0, S.hitstop - dt);
      updateCamera(C, dt * 0.25);
      return;
    }
    S.time += dt;
    if (S.bannerT > 0) S.bannerT -= dt;
    stepRadio(dt);
    if (S.grazeT > 0) S.grazeT -= dt;
    if (S.cutinT > 0 && (S.cutinT -= dt) <= 0) ui.cutin.hidden = true;
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.65);
    if (S.trauma > 0) S.trauma = Math.max(0, S.trauma - dt * 1.9);
    if (S.inv > 0) S.inv = Math.max(0, S.inv - dt);

    // Ambiente vivo: cielo siguiendo cámara, planeta y nubes rotando, flota distante disparando trazadoras
    if (S.sky) {
      S.sky.mesh.position.set(S.camPos[0], S.camPos[1], S.camPos[2]);
      const targetMix = S.sector === 0 ? 0.18 : S.sector === 1 ? 0.45 : 0.78;
      S.sky.mat.uniforms.uMix.value = lerp(S.sky.mat.uniforms.uMix.value, targetMix, Math.min(1, dt * 0.7));
      const tr = S.sector === 2 ? 1.18 : S.sector === 1 ? 1.05 : 0.94;
      const tg = S.sector === 2 ? 0.84 : S.sector === 1 ? 0.96 : 1.02;
      const tb = S.sector === 2 ? 1.02 : S.sector === 1 ? 1.08 : 1.2;
      const sk = Math.min(1, dt * 0.7);
      const ut = S.sky.mat.uniforms.uTint.value;
      ut.r = lerp(ut.r, tr, sk); ut.g = lerp(ut.g, tg, sk); ut.b = lerp(ut.b, tb, sk);
    }
    if (S.planet && S.planet.userData) {
      S.planet.userData.sphere.rotation.y += dt * 0.008;
      S.planet.userData.clouds.rotation.y += dt * 0.015;
    }
    if (S.fleet && S.fleet.userData && S.fleet.userData.ships) {
      const shs = S.fleet.userData.ships;
      for (let i = 0; i < shs.length; i++) shs[i].position.y += Math.sin(S.time * 0.25 + i * 1.7) * dt * 0.35;
      S.tracerT -= dt;
      if (S.tracerT <= 0 && !C.isMob()) {
        S.tracerT = rnd(0.55, 1.45);
        const a = shs[Math.floor(Math.random() * shs.length)];
        const b = shs[Math.floor(Math.random() * shs.length)];
        if (a && b && a !== b) {
          spawnBeam(C, a.position.x, a.position.y, a.position.z, b.position.x + rnd(-20, 20), b.position.y + rnd(-12, 12), b.position.z, Math.random() > 0.5 ? [4.2, 0.7, 1.0] : [0.45, 3.0, 4.4]);
        }
      }
    }
    if (S.speedLines) {
      const spdMul = (S.phase === 'boss' ? 1.45 : 0.85) + (S.rollT > 0 ? 1.2 : 0) + (S.sector * 0.2);
      const pos = S.speedLines.geo.attributes.position.array;
      const arr = S.speedLines.data;
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        d.z += 165 * d.spd * spdMul * dt;
        if (d.z > 28) d.z = rnd(-235, -180);
        const ln = d.len * (0.7 + spdMul * 0.5);
        pos[i * 6] = d.x; pos[i * 6 + 1] = d.y; pos[i * 6 + 2] = d.z;
        pos[i * 6 + 3] = d.x; pos[i * 6 + 4] = d.y; pos[i * 6 + 5] = d.z - ln;
      }
      S.speedLines.geo.attributes.position.needsUpdate = true;
      S.speedLines.mat.opacity = M.reduceMotion ? 0.12 : clamp(0.24 + (spdMul - 0.85) * 0.22, 0.18, 0.62);
    }

    // Animar cubierta (pórtico de salida, balizas, conductos/fundiciones)
    if (S.deckGrp && S.deckGrp.anim) {
      const an = S.deckGrp.anim;
      for (let i = 0; i < an.rings.length; i++) an.rings[i].rotation.z += dt * 0.55;
      if (an.exitRings.length >= 2) {
        const rs = S.deck && S.deck.exitOpen ? 2.1 : 0.4;
        an.exitRings[0].rotation.z += dt * rs;
        an.exitRings[1].rotation.z -= dt * rs * 1.45;
      }
      const p = 0.65 + 0.35 * Math.sin(S.time * 5.2);
      for (const pm of an.pulses) if (pm.opacity !== undefined) pm.opacity = 0.55 + p * 0.4;
      for (let i = 0; i < an.beacons.length; i++) {
        an.beacons[i].visible = Math.sin(S.time * 4.5 + i * 1.4) > 0.15;
      }
    }

    // Actualizar QTE opcional sin bloquear la partida
    if (S.qte) {
      S.qte.t += dt;
      const pct = clamp(1 - S.qte.t / S.qte.dur, 0, 1) * 100;
      ui.qBar.style.width = pct + '%';
      if (S.qte.t >= S.qte.dur) resolveQTE(false);
    }

    // Cutscene
    if (S.phase === 'cut' && S.cut) {
      S.cut.total += dt;
      S.cut.cueT += dt;
      const perCue = clamp(1.2 + S.cut.def.cues[S.cut.cueIdx][1].length * 0.046, 1.7, 5) + (S.cut.key === 'ending' ? 0.35 : 0);
      if (S.cut.cueT >= perCue) advanceCutscene();
      if (!S || !S.cut) return; // la escena acaba de terminar
      if (S.ship) {
        const bob = Math.sin(S.time * 1.4) * 0.25;
        S.ship.position.set(S.px, S.py + bob, S.cut.key === 'ending' ? -S.cut.total * 0.6 : 0);
        S.ship.rotation.set(0, Math.PI, Math.sin(S.time * 0.9) * 0.08);
      }
      if (S.shipTrail) updateRibbon(S.shipTrail, S.px, S.py, (S.cut.key === 'ending' ? -S.cut.total * 0.6 : 0) + 4.4, 34, dt, true);
      if (S.cut.key === 'ending') { S.px = lerp(S.px, 0, Math.min(1, dt * 1.5)); S.py = lerp(S.py, 0, Math.min(1, dt * 1.5)); }
      stepSquad(C, dt);
      if (S.cut.key === 'ending' && S.cut.total < 5 && Math.random() < dt * 7) {
        spawnBurst(C, rnd(-34, 34), rnd(-14, 16), rnd(-120, -60), rnd(9, 20), [4.4, 1.9, 0.6], true);
      }
      stepFx(C, dt);
      updateCamera(C, dt);
      return;
    }
    if (S.phase === 'retry' || S.phase === 'done') return;

    // Controles de vuelo (WASD / flechas / touch drag)
    const K = S.keys;
    let mx = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0);
    let my = (K.ArrowUp || K.KeyW ? 1 : 0) - (K.ArrowDown || K.KeyS ? 1 : 0);
    if (mx || my) {
      S.tx = clamp(S.tx + mx * 24 * dt, -LIMITS.x, LIMITS.x);
      S.ty = clamp(S.ty + my * 17 * dt, -LIMITS.y, LIMITS.y);
    }
    S.rollCd = Math.max(0, S.rollCd - dt);
    if (S.dodgeQ > 0) {
      S.dodgeQ = Math.max(0, S.dodgeQ - dt);
      if (S.rollCd <= 0) {
        S.rollT = 0.42;
        S.rollCd = 1.0;
        S.inv = Math.max(S.inv, 0.55);
        S.pulseCharge = Math.min(100, S.pulseCharge + 6);
        C.sfx('dash', 0.5);
      }
    }
    if (S.rollT > 0) S.rollT = Math.max(0, S.rollT - dt);
    const oldX = S.px, oldY = S.py;
    S.px = lerp(S.px, S.tx, Math.min(1, dt * 11));
    S.py = lerp(S.py, S.ty, Math.min(1, dt * 11));
    S.vx = (S.px - oldX) / Math.max(dt, 1e-3);
    S.vy = (S.py - oldY) / Math.max(dt, 1e-3);
    S.roll = S.rollT > 0 ? (S.rollT / 0.42) * Math.PI * 2 : clamp(-S.vx * 0.032, -0.54, 0.54);

    if (S.ship) {
      S.ship.position.set(S.px, S.py, 0);
      S.ship.rotation.z = S.roll;
      S.ship.rotation.x = clamp(S.vy * 0.015, -0.22, 0.22);
      if (S.ship.flames) {
        const boost = S.rollT > 0 ? 1.45 : 1.0;
        const fl = (0.9 + Math.sin(S.time * 48) * 0.16) * boost;
        for (const f of S.ship.flames) f.scale.set(1, 1, fl);
      }
      if (S.ship.elevons) {
        for (let i = 0; i < S.ship.elevons.length; i++) S.ship.elevons[i].rotation.x = clamp(-S.vy * 0.025, -0.35, 0.35);
      }
      // Pulso visual suave al recibir invulnerabilidad (nunca desaparece por completo)
      if (S.ship.userData && S.ship.userData.toonMats) {
        const glowOn = S.inv > 0 && Math.floor(S.time * 16) % 2 === 0 && !M.reduceMotion;
        for (const m of S.ship.userData.toonMats) {
          if (glowOn) m.emissive.setRGB(0.28, 0.65, 0.95);
          else if (m.userData.origEmissive) m.emissive.copy(m.userData.origEmissive);
        }
      }
    }
    if (S.shipTrail) updateRibbon(S.shipTrail, S.px, S.py, 4.4, S.phase === 'boss' ? 46 : 30, dt, true);

    // Disparo del jugador
    S.fireCd = Math.max(0, S.fireCd - dt);
    if (S.fireHeld && S.fireCd <= 0) {
      const dmg = (S.pb.dmgMult || 1) * 1.15;
      // Leve asistencia de alineación vertical hacia la torreta o enemigo más cercano al frente
      let ay = 0, ax = 0;
      if (S.deck) {
        const nearT = S.deck.turrets.find(t => !t.dead && t.z < -6 && t.z > -150 && Math.hypot(t.x - S.px, t.y - S.py) < 7.5);
        if (nearT) { ax = (nearT.x - S.px) * 1.3; ay = (nearT.y - S.py) * 1.3; }
      }
      spawnPlayerShot(C, S.px - 1.1, S.py - 0.1, -3.4, ax, ay, -185, dmg, [0.55, 3.6, 4.4], false);
      spawnPlayerShot(C, S.px + 1.1, S.py - 0.1, -3.4, ax, ay, -185, dmg, [0.55, 3.6, 4.4], false);
      C.sfx('gun', 0.28, 70);
      S.fireCd = 0.135;
    }
    if (S.pulseHeld) {
      S.pulseHeld = false;
      firePulse(C);
    }

    // Fase de Oleada
    if (S.phase === 'wave') {
      const wList = WAVES[S.sector];
      S.waveT += dt;
      runScript(C, 'wave' + S.sector, S.waveT);
      while (S.waveIdx < wList.length && S.waveT >= wList[S.waveIdx].t) {
        const grp = wList[S.waveIdx++];
        for (const [x, y] of grp.pos) {
          spawnEnemy(C, grp.k, clamp(x, -LIMITS.x, LIMITS.x), clamp(y, -LIMITS.y + 1, LIMITS.y), -165 - Math.random() * 25);
          S.waveSpawned++;
        }
      }
      if (S.deckGrp) {
        S.deckGrp.root.position.z = lerp(-460, -190, clamp(S.waveT / 24, 0, 1));
      }
      if (S.waveIdx >= wList.length && (S.enemies.length === 0 || S.waveT > 31)) {
        enterDeck(C, S.sector, false);
        return;
      }
    }

    // Fase de Pasada a ras de casco
    if (S.phase === 'boss' && S.deck) {
      const dk = S.deck;
      if (S.run) {
        // Última salida: Aguja se parte detrás del escuadrón
        dk.speed = lerp(dk.speed, SHIPS[2].speed * 1.2, Math.min(1, dt));
        if (Math.random() < dt * 5) {
          const sd = Math.random() < 0.5 ? -1 : 1;
          spawnBurst(C, sd * rnd(12, 19), rnd(0, 7), rnd(-90, -22), rnd(4, 7), [4.6, 1.8, 0.5], true);
          C.sfx('explode', 0.35, 260);
          if (!M.reduceMotion) S.trauma = Math.max(S.trauma, 0.34);
        }
      }
      dk.distance = Math.min(dk.length, dk.distance + dk.speed * dt);
      runScript(C, 'boss' + S.sector, dk.distance / SHIPS[S.sector].length);
      if (S.deckGrp) S.deckGrp.root.position.z = dk.distance;

      // Enjambres durante la pasada
      const swList = SHIPS[S.sector].swarms;
      while (dk.swarmIdx < swList.length && dk.distance >= swList[dk.swarmIdx][0]) {
        const [, kind, positions] = swList[dk.swarmIdx++];
        for (const [x, y] of positions) {
          spawnEnemy(C, kind, clamp(x, -LIMITS.x, LIMITS.x), clamp(y, -LIMITS.y + 1, LIMITS.y), -138);
        }
        const mx = positions.reduce((a, q) => a + q[0], 0) / positions.length;
        bark(mx < -3 ? 'left' : mx > 3 ? 'right' : 'front');
      }

      // Obstáculos fijos: misma posición para render y colisión + animación secundaria
      for (const o of dk.obstacles) {
        o.z = dk.distance - o.at;
        o.mesh.position.z = o.z;
        if (o.passed) continue;
        if (o.mesh.userData) {
          if (o.mesh.userData.spin) o.mesh.userData.spin.rotation.y += dt * 1.15;
          if (o.mesh.userData.beacon) o.mesh.userData.beacon.visible = Math.sin(S.time * 6.5 + o.at) > 0.1;
          if (o.mesh.userData.pulseMat) o.mesh.userData.pulseMat.opacity = 0.62 + 0.32 * Math.sin(S.time * 5.0 + o.at);
        }
        const hz = o.depth * 0.5;
        if (!o.hit && o.z > -hz - 1.8 && o.z < hz + 1.8) {
          if (Math.abs(S.px - o.x) < o.hw + 1.35 && Math.abs(S.py - o.y) < o.hh + 0.95) {
            o.hit = true;
            damagePlayer(C, 18, 'Impacto contra superestructura del casco.');
          }
        }
        // La cámara vuela 15 m detrás: si va a atravesar la estructura, se oculta antes de tapar la pantalla
        const camIn = o.z + hz > 9 && Math.abs(S.camPos[0] - o.x) < o.hw + 2 && Math.abs(S.camPos[1] - o.y) < o.hh + 2;
        if (o.z > hz + 8 || (camIn && o.z > hz * 0.4)) { o.passed = true; o.mesh.visible = false; }
      }

      // Torretas fijas ancladas: seguimiento, retroceso, telégrafo láser y flash de impacto
      for (const t of dk.turrets) {
        if (t.dead) continue;
        t.z = dk.distance - t.station;
        t.mesh.position.z = t.z;
        const ud = t.mesh.userData;
        if (ud) {
          if (ud.reticle) ud.reticle.rotation.z += dt * 1.55;
          if (ud.hitF > 0) {
            ud.hitF = Math.max(0, ud.hitF - dt);
            ud.baseMat.emissive.setRGB(1.4, 0.85, 0.3);
          } else {
            ud.baseMat.emissive.setRGB(0, 0, 0);
          }
          if (ud.flashMat && ud.flashMat.opacity > 0) ud.flashMat.opacity = Math.max(0, ud.flashMat.opacity - dt * 5.5);
          if (ud.recoil > 0) {
            ud.recoil = Math.max(0, ud.recoil - dt * 3.8);
            ud.barrels.position.z = -ud.recoil * 0.72;
          }
          if (ud.head && t.z < -4 && t.z > -180) {
            ud.head.rotation.y = clamp(Math.atan2(S.px - t.x, -t.z), -0.8, 0.8);
            ud.head.rotation.x = clamp(-Math.atan2(S.py - t.y, Math.max(12, -t.z)), -0.45, 0.45);
          }
        }
        t.mesh.visible = t.z < 12 && t.z > -280;
        if (t.z < -8 && t.z > -155) {
          t.fireCD -= dt;
          // Breve haz rojo telégrafo justo antes de disparar
          if (ud && ud.tele && ud.teleMat) {
            const charging = t.fireCD > 0 && t.fireCD < 0.42;
            if (charging) {
              const dx = S.px - t.x, dy = S.py - t.y, dz = -t.z;
              const len = Math.hypot(dx, dy, dz) || 1;
              ud.tele.scale.set(1, 1, len);
              ud.tele.lookAt(S.px, S.py, 0);
              ud.teleMat.opacity = (0.42 - t.fireCD) * 2.1;
            } else {
              ud.teleMat.opacity = 0;
            }
          }
          if (t.fireCD <= 0) {
            const dx = S.px - t.x, dy = S.py - t.y, dz = -t.z;
            const len = Math.hypot(dx, dy, dz) || 1;
            const spd = 62 + S.sector * 6;
            spawnEnemyShot(C, t.x, t.y + 1.15, t.z + 2.8, dx / len * spd, dy / len * spd, dz / len * spd, 0.74);
            if (ud) { ud.recoil = 1; if (ud.flashMat) ud.flashMat.opacity = 0.95; }
            t.fireCD = rnd(1.55, 2.7);
          }
        } else if (ud && ud.teleMat) {
          ud.teleMat.opacity = 0;
        }
      }

      // Final del recorrido de la nodriza
      if (dk.distance >= dk.length - 0.1) {
        if (dk.remaining <= 0) {
          // Victoria sobre esta nodriza → cadena de explosiones
          C.sfx('explodeBig', 0.8);
          spawnBurst(C, -8, -4, -30, 12, [4.6, 1.9, 0.5]);
          spawnBurst(C, 8, -2, -48, 12, [4.6, 1.9, 0.5]);
          S.score += 650;
          if (S.sector < 2) {
            startWave(C, S.sector + 1, false);
          } else {
            // Fin del combate orbital → escena final «Las tres» y cierre de campaña
            S.phase = 'escape';
            if (S.direct) { exitMission(true, false); return; }
            clearDynamic(C);
            C.music(null);
            setFlash(M.reduceMotion ? 0.4 : 0.95, [1, 0.97, 0.9]);
            for (const a of S.squad.allies) a.hide = true;
            startCutscene('ending', () => exitMission(true, false));
          }
          return;
        } else if (dk.pass === 0 && dk.destroyed > 0) {
          // Tramo de refuerzo continuo sin teletransporte
          dk.pass = 1;
          const reserve = dk.remaining + 2;
          const base = dk.distance;
          const sign = S.sector === 1 ? -1 : 1;
          for (let i = 0; i < reserve; i++) {
            const j = i % 5;
            const tx = [-6.1, 5.7, -8.3, 4.7, 7.2][j] * sign;
            const ty = [-2.2, -2.8, 1.6, 2.6, -3.0][j];
            const t = { id: dk.turrets.length, station: base + 82 + 38 * i, x: tx, y: ty, z: -82 - 38 * i, hp: 4, maxHp: 4, dead: false, fireCD: rnd(1.0, 2.0), mesh: null };
            t.mesh = buildTurretMesh(C, t);
            C.F.sc.add(t.mesh);
            dk.turrets.push(t);
          }
          dk.length = base + 82 + 38 * (reserve - 1) + 46;
          radio('MARA', 'Aún faltan torretas. Queda un tramo de cubierta: aprovechadlo.', 3);
          showBanner('TRAMO DE REFUERZO', 'FALTAN ' + dk.remaining + ' TORRETAS', 2.2);
        } else {
          triggerRetry('No alcanzaste la cuota de torretas de ' + SHIPS[S.sector].name + '.');
          return;
        }
      }
    }

    // Actualizar enemigos de enjambre (giroscópios + hit-flash)
    for (let i = S.enemies.length - 1; i >= 0; i--) {
      const e = S.enemies[i];
      if (e.flee) {
        e.y += 9 * dt; e.z -= 46 * dt; e.fireCD = 9;
        if (e.z < -230) { C.F.sc.remove(e.mesh); S.enemies.splice(i, 1); continue; }
      } else e.z += e.speed * 1.45 * dt;
      e.x += Math.sin(S.time * 2.1 + e.phase) * (e.kind === 'tenaza' ? 5.2 : 2.6) * dt;
      e.mesh.position.set(e.x, e.y, e.z);
      e.mesh.rotation.z = Math.sin(S.time * 2.1 + e.phase) * 0.25;
      if (e.mesh.gyro) e.mesh.gyro.rotation.z += dt * 2.4;
      if (e.hitF > 0) {
        e.hitF = Math.max(0, e.hitF - dt);
        if (e.mesh.userData && e.mesh.userData.toonMats) {
          for (const m of e.mesh.userData.toonMats) {
            if (e.hitF > 0) m.emissive.setRGB(1.4, 0.9, 0.6);
            else if (m.userData.origEmissive) m.emissive.copy(m.userData.origEmissive);
          }
        }
      }
      e.fireCD -= dt;
      if (e.fireCD <= 0 && e.z < -18 && e.z > -140) {
        const dx = S.px - e.x, dy = S.py - e.y, dz = -e.z;
        const len = Math.hypot(dx, dy, dz) || 1;
        const spd = 56 + S.sector * 5;
        spawnEnemyShot(C, e.x, e.y, e.z + 1.5, dx / len * spd, dy / len * spd, dz / len * spd, 0.65);
        e.fireCD = rnd(1.8, 3.2);
      }
      if (Math.abs(e.z) < 2.6 && Math.hypot(e.x - S.px, e.y - S.py) < e.r + 1.4) {
        damagePlayer(C, 14, 'Colisión con interceptor enemigo.');
        killEnemy(C, i);
        continue;
      }
      if (e.z > 18) { C.F.sc.remove(e.mesh); S.enemies.splice(i, 1); }
    }

    // Actualizar disparos aliados/jugador
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const b = S.shots[i];
      b.life -= dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.mesh.position.set(b.x, b.y, b.z);
      let hit = false;
      for (let j = S.enemies.length - 1; j >= 0; j--) {
        const e = S.enemies[j];
        if (Math.abs(b.z - e.z) < 5.5 && Math.hypot(b.x - e.x, b.y - e.y) < e.r + 1.25) {
          e.hp -= b.dmg;
          e.hitF = 0.11;
          spawnBurst(C, b.x, b.y, b.z, 1.45, [0.9, 3.4, 4.4], false);
          if (e.hp <= 0) { killEnemy(C, j, b.isAlly); bark(b.isAlly ? (b.vx0 < 0 ? 'killL' : 'killR') : 'kill'); }
          hit = true;
          break;
        }
      }
      if (!hit && S.deck) {
        for (const t of S.deck.turrets) {
          if (!t.dead && Math.abs(b.z - t.z) < 6.0 && Math.hypot(b.x - t.x, b.y - t.y) < 3.4) {
            damageTurret(C, t, b.dmg);
            hit = true;
            break;
          }
        }
      }
      if (hit || b.life <= 0 || b.z < -260) {
        C.F.sc.remove(b.mesh);
        if (b.sheath && b.sheath.material) b.sheath.material.dispose();
        S.shots.splice(i, 1);
      }
    }

    // Actualizar proyectiles enemigos + graze
    for (let i = S.eShots.length - 1; i >= 0; i--) {
      const b = S.eShots[i];
      b.life -= dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.mesh.position.set(b.x, b.y, b.z);
      const d = Math.hypot(b.x - S.px, b.y - S.py);
      if (Math.abs(b.z) < 2.2 && d < b.r + 1.05) {
        damagePlayer(C, 12, 'Impacto enemigo.');
        C.F.sc.remove(b.mesh);
        S.eShots.splice(i, 1);
        continue;
      }
      if (!b.grazed && Math.abs(b.z) < 2.2 && d < b.r + 3.4) {
        b.grazed = true;
        S.dodges++;
        S.pulseCharge = Math.min(100, S.pulseCharge + 4 * (S.pb.grazeMult || 1));
        S.score += 25;
        S.grazeT = 0.8;
        spawnBurst(C, (b.x + S.px) / 2, (b.y + S.py) / 2, 0, 0.9, [0.6, 3.2, 4.0], false);
        C.sfx('parry', 0.35, 120);
        bark('graze');
      }
      if (b.life <= 0 || b.z > 22) {
        C.F.sc.remove(b.mesh);
        S.eShots.splice(i, 1);
      }
    }

    stepFx(C, dt);
    stepSquad(C, dt);
    updateCamera(C, dt);
  }

  function stepFx(C, dt) {
    // FX (explosiones, ondas de choque, escombros, haces)
    for (let i = S.fx.length - 1; i >= 0; i--) {
      const f = S.fx[i];
      f.t += dt;
      const k = clamp(f.t / f.dur, 0, 1);
      f.mesh.position.z += f.vz * dt;
      if (f.isXp) {
        f.mesh.material.map = S.pool.xpF[Math.min(3, Math.floor(k * 4))];
        f.mesh.scale.setScalar(f.scale * (1.5 + k * 1.3));
      } else {
        f.mesh.scale.setScalar(f.scale * (1.5 + k * 1.6));
      }
      f.mesh.material.opacity = Math.max(0, 1 - k * k);
      if (f.t >= f.dur) { C.F.sc.remove(f.mesh); f.mesh.material.dispose(); S.fx.splice(i, 1); }
    }
    for (let i = S.shocks.length - 1; i >= 0; i--) {
      const sh = S.shocks[i];
      sh.t += dt;
      const k = clamp(sh.t / sh.dur, 0, 1);
      sh.mesh.scale.setScalar(0.8 + k * sh.maxS);
      sh.mesh.material.opacity = Math.max(0, (1 - k) * 0.92);
      if (sh.t >= sh.dur) { C.F.sc.remove(sh.mesh); sh.mesh.material.dispose(); S.shocks.splice(i, 1); }
    }
    for (let i = S.debris.length - 1; i >= 0; i--) {
      const d = S.debris[i];
      d.t += dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.y += d.ry * dt;
      d.mesh.scale.multiplyScalar(Math.max(0.1, 1 - dt * 1.4));
      if (d.t >= d.dur) { C.F.sc.remove(d.mesh); S.debris.splice(i, 1); }
    }
    for (let i = S.beams.length - 1; i >= 0; i--) {
      const bm = S.beams[i];
      bm.t += dt;
      bm.mesh.material.opacity = Math.max(0, 1 - bm.t / bm.dur);
      if (bm.t >= bm.dur) { C.F.sc.remove(bm.mesh); bm.mesh.material.dispose(); S.beams.splice(i, 1); }
    }
  }

  function updateCamera(C, dt) {
    const cam = C.F.cam;
    if (!cam) return;
    let tx, ty, tz, lx, ly, lz, targetFov = 62;
    if (S.phase === 'cut') {
      const t = S.cut ? S.cut.total : 0;
      if (S.cut && S.cut.key === 'ending') {
        tx = Math.sin(t * 0.22) * 16; ty = 5.2 + t * 0.22; tz = 20 + t * 1.1;
        lx = 0; ly = 0.4; lz = -14 - t * 0.6;
        targetFov = 58;
      } else {
        tx = Math.sin(t * 0.45) * 13.5 + 6; ty = 4.0 + Math.cos(t * 0.4) * 1.6; tz = 18.0;
        lx = 0; ly = 0.2; lz = -18;
        targetFov = 56;
      }
    } else if (S.phase === 'boss') {
      tx = S.px * 0.62; ty = S.py * 0.72 + 3.6 + Math.max(0, S.py) * 0.35; tz = 15.6;
      lx = S.px * 0.35; ly = S.py * 0.5 - 0.3 + Math.max(0, S.py) * 0.3; lz = -42;
      targetFov = 64 + (S.rollT > 0 ? 7.5 : 0) + (S.deck && S.deck.exitOpen ? 3.5 : 0);
    } else {
      tx = S.px * 0.58; ty = S.py * 0.72 + 4.1 + Math.max(0, S.py) * 0.3; tz = 16.6;
      lx = S.px * 0.3; ly = S.py * 0.5; lz = -32;
      targetFov = 62 + (S.rollT > 0 ? 6.5 : 0);
    }
    const k = Math.min(1, dt * 6);
    S.camPos[0] = lerp(S.camPos[0], tx, k);
    S.camPos[1] = lerp(S.camPos[1], ty, k);
    S.camPos[2] = lerp(S.camPos[2], tz, k);
    S.camLook[0] = lerp(S.camLook[0], lx, k);
    S.camLook[1] = lerp(S.camLook[1], ly, k);
    S.camLook[2] = lerp(S.camLook[2], lz, k);
    S.fovCur = lerp(S.fovCur, targetFov, Math.min(1, dt * 5));
    if (Math.abs(cam.fov - S.fovCur) > 0.05) { cam.fov = S.fovCur; cam.updateProjectionMatrix(); }
    S.camBank = lerp(S.camBank, M.reduceMotion ? 0 : clamp(-S.vx * 0.0022, -0.055, 0.055), Math.min(1, dt * 6));
    const sh = M.reduceMotion ? 0 : S.trauma * S.trauma * 0.95;
    const st = S.time * 34;
    cam.position.set(S.camPos[0] + sh * Math.sin(st * 1.7), S.camPos[1] + sh * Math.sin(st * 2.3 + 1), S.camPos[2]);
    cam.lookAt(S.camLook[0], S.camLook[1], S.camLook[2]);
    cam.rotation.z += S.camBank;
    updateParallax25D(C, dt);
    if (C.F.P && C.F.P.comp) {
      C.F.P.comp.uniforms.bk.value = 0;
      C.F.P.comp.uniforms.flash.value.set(S.flashC[0], S.flashC[1], S.flashC[2], M.reduceMotion ? S.flash * 0.25 : S.flash);
      C.F.P.comp.uniforms.white.value = 0;
    }
  }

  /* ---------- HUD ---------- */
  const NO_LINK = { who: 'MARA', text: 'SIN SEÑAL' };
  function updateHud(C) {
    const H = C.F.hud;
    const hpPct = clamp(S.hull / S.maxHull * 100, 0, 100);
    if (H.hull) { H.hull.style.width = hpPct + '%'; H.hull.style.background = hpPct > 30 ? '#8dffb0' : '#ff5a5a'; }
    if (H.od) H.od.style.width = clamp(S.pulseCharge, 0, 100) + '%';
    if (H.odl) H.odl.textContent = S.pulseCharge >= 50 ? 'PULSO LISTO [X]' : 'PULSO';
    if (H.rings) H.rings.textContent = 'Sector ' + (S.sector + 1) + '/3 · Derribos ' + S.kills + ' · ' + S.score + ' pts';
    if (H.prog && H.ptxt) {
      let pr = 0;
      if (S.phase === 'boss' && S.deck) pr = clamp(S.deck.distance / S.deck.length, 0, 1);
      else if (S.phase === 'wave') pr = clamp(S.waveT / 26, 0, 1);
      H.prog.style.width = (pr * 100) + '%';
      H.ptxt.textContent = (S.phase === 'boss' ? SHIPS[S.sector].name + ' · RASANTE ' : 'OLEADA ' + (S.sector + 1) + ' · ' + SHIPS[S.sector].name + ' ') + Math.round(pr * 100) + ' %';
    }
    if (H.boss) {
      if (S.phase === 'boss' && S.deck) {
        H.boss.hidden = false;
        H.boss.dataset.phase = S.deck.exitOpen ? '1' : '3';
        if (H.bossName) H.bossName.textContent = S.deck.exitOpen
          ? SHIPS[S.sector].name + ' · ¡SALIDA ABIERTA!'
          : SHIPS[S.sector].name + ' · TORRETAS PARA SALIR ' + S.deck.destroyed + '/' + S.deck.quota;
        if (H.bhp) H.bhp.style.width = clamp(S.deck.remaining / S.deck.quota * 100, 0, 100) + '%';
      } else {
        H.boss.hidden = true;
      }
    }
    if (H.radio) {
      const talk = S.phase !== 'cut' && S.radioT > 0 && S.radio;
      const lost = !talk && S.jam && S.phase !== 'cut' && S.phase !== 'retry';
      H.radio.hidden = !(talk || lost);
      const m = talk ? S.radio : lost ? NO_LINK : null;
      if (m && S.radioShown !== m) {
        S.radioShown = m;
        const col = lost ? '#8fa0bd' : VOICE_COL[m.who] || '#ffd76a';
        H.radio.classList.toggle('lost', !!lost);
        H.radio.style.setProperty('--vc', col);
        setFace(H.radio.querySelector('img'), m.who);
        H.radio.querySelector('b').textContent = lost ? 'PUENTE' : m.who;
        H.radio.querySelector('span').textContent = m.text;
      }
    }
    if (ui && !ui.squadRow.hidden) ui.lDot.style.background = S.squad.allies[0].hurtT > 0 && Math.sin(S.time * 14) > 0 ? '#ff4a4a' : S.squad.allies[0].smoke ? '#ffb845' : '#39f2d4';
    if (H.ban) {
      if (S.phase !== 'cut' && S.bannerT > 0) {
        H.ban.hidden = false;
        H.ban.style.opacity = Math.min(1, S.bannerT * 2.4);
        if (H.ban.dataset.t !== S.banner + S.bannerSub) {
          H.ban.dataset.t = S.banner + S.bannerSub;
          H.ban.textContent = S.banner;
          if (S.bannerSub) {
            const sm = document.createElement('small');
            sm.textContent = S.bannerSub;
            H.ban.appendChild(sm);
          }
        }
      } else {
        H.ban.hidden = true;
      }
    }
    if (H.warn) {
      const incoming = S.deck && S.deck.obstacles.find(o => !o.passed && o.z < -8 && o.z > -82 && Math.abs(o.x - S.px) < o.hw + 2.8);
      if (incoming) {
        H.warn.hidden = false;
        H.warn.textContent = '¡ESTRUCTURA DELANTE!';
        H.warn.style.opacity = 0.65 + 0.35 * Math.sin(S.time * 16);
      } else H.warn.hidden = true;
    }

    // Barra de órdenes de escuadrón
    const q = S.squad;
    if (ui && !ui.orders.hidden) {
      for (const k of ['cover', 'sweep', 'focus']) {
        const b = ui.ordBtns[k];
        if (!b) continue;
        const act = q.order === k && q.orderTime > 0;
        const onCd = q.orderCD > 0 && !act;
        b.classList.toggle('act', act);
        b.classList.toggle('cd', onCd);
        const bar = b.querySelector('i');
        if (bar) {
          bar.style.width = act
            ? Math.round((q.orderTime / ORDERS[k].time) * 100) + '%'
            : onCd ? Math.round((1 - q.orderCD / ORDERS[k].cd) * 100) + '%' : '0%';
        }
      }
      ui.badge.hidden = !(q.orderTime > 0 || q.bonusTime > 0 || S.grazeT > 0);
      if (!ui.badge.hidden) {
        ui.badge.textContent = S.grazeT > 0 ? 'ROCE +25' : q.bonusTime > 0
          ? 'COBERTURA SINCRONIZADA'
          : q.order === 'cover' ? 'ORDEN: CUBRIDME · LINCE EN ALA'
          : q.order === 'sweep' ? 'ORDEN: ROMPED FILAS · BARRIDO'
          : 'ORDEN: CONCENTRAD FUEGO · TORRETAS';
      }
    }
  }

  /* ---------- bucle ---------- */
  function loop(t) {
    if (!M.on) return;
    const C = core();
    M.raf = requestAnimationFrame(loop);
    const dt = M.last ? Math.min(0.05, (t - M.last) / 1000) : 1 / 60;
    M.last = t;
    if (document.body.classList.contains('v154Need')) M.paused = true;
    C.F.paused = M.paused;
    C.F.root.querySelector('.q8-pausa').hidden = !M.paused;
    if (!M.paused) {
      if (S.slowT > 0) S.slowT -= dt;
      step(C, S.slowT > 0 ? dt * 0.35 : dt);
    }
    if (!M.on) return;
    renderNoBloom(C);
    updateHud(C);
  }

  /* ---------- salida limpia (restaura todo y el bloom original para V158 06B) ---------- */
  function exitMission(win, aborted) {
    if (!M.on) return;
    M.on = false;
    cancelAnimationFrame(M.raf);
    const C = core();
    if (C) {
      C.music(null);
      clearDynamic(C);
      if (C.F.P && C.F.P.comp) {
        if (M.savedBk !== undefined) C.F.P.comp.uniforms.bk.value = M.savedBk;
        if (M.savedEx !== undefined) C.F.P.comp.uniforms.ex.value = M.savedEx;
      }
      if (S && S.pool.xpF) for (const tx of S.pool.xpF) tx.dispose();
      if (S && S.ownedTex) { for (const tx of S.ownedTex) { try { tx.dispose(); } catch (_) {} } S.ownedTex = []; }
      try { if (C.F.sc) C.F.sc.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } catch (_) {}
      C.F.extHandler = null;
      C.F.on = false;
      C.F.paused = false;
      C.F.root.hidden = true;
      C.F.root.classList.remove('m08-on');
      const misBtn = C.F.root.querySelector('[data-a="mis"]');
      if (misBtn) misBtn.textContent = 'MISIL';
      const ld = C.F.root.querySelector('.q8-ld');
      if (ld) {
        ld.querySelector('small').textContent = 'MISIÓN 06B';
        ld.querySelector('b').textContent = 'MÁS ALLÁ DEL CIELO';
      }
    }
    if (ui) {
      ui.orders.hidden = true;
      ui.badge.hidden = true;
      ui.cut.hidden = true;
      ui.qte.hidden = true;
      ui.retry.hidden = true;
      ui.squadRow.hidden = true;
      ui.cutin.hidden = true;
    }
    const res = {
      win: !!win, aborted: !!aborted, direct: !!M.direct,
      score: S ? S.score : 0, kills: S ? S.kills : 0,
      dodges: S ? S.dodges : 0, hits: S ? S.hits : 0,
      turrets: S ? S.turretsDown : 0,
      hull: S ? Math.round(S.hull / S.maxHull * 100) : 0,
      time: S ? Math.round(S.time) : 0
    };
    const cb = M.cb;
    M.cb = null;
    S = null;
    try { cb && cb(res); } catch (e) { console.warn('M08', e); }
  }

  /* ---------- lanzamiento ---------- */
  function launch(opt, cb) {
    const C = core();
    if (!C) return false;
    opt = opt || {};
    C.dom();
    ensureUI(C);
    const lore = loreCtx(opt);
    M.direct = !!opt.direct;
    M.reduceMotion = !!opt.reduceMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches);
    M.cb = cb || null;
    M.on = true;
    M.paused = false;
    M.seen = {};
    M.said = {};
    M.last = 0;

    C.F.on = true;
    C.F.paused = false;
    C.F.root.hidden = false;
    C.F.root.classList.add('m08-on');
    const misBtn = C.F.root.querySelector('[data-a="mis"]');
    if (misBtn) misBtn.textContent = 'PULSO';
    C.F.root.querySelector('.q8-hint').textContent = M.direct
      ? 'WASD/flechas volar · J/Z disparar · Espacio esquiva · X pulso · P pausa'
      : 'WASD/flechas · J/Z disparar · Espacio esquiva · X pulso · 1/2/3 órdenes escuadrón · P pausa';
    const ld = C.F.root.querySelector('.q8-ld');
    ld.hidden = false;
    ld.querySelector('small').textContent = M.direct ? 'ASALTO DIRECTO · QA' : 'MISIÓN 08 · LA MESA NEGRA';
    ld.querySelector('b').textContent = 'TRES LUCES';
    C.setLoad(10, 'Preparando órbita y escuadrón…');

    ui.rname.textContent = lore.rightShort;
    ui.squadRow.hidden = M.direct;
    ui.orders.hidden = true;
    ui.badge.hidden = true;
    ui.cut.hidden = true;
    ui.qte.hidden = true;
    ui.retry.hidden = true;
    ui.cutin.hidden = true;
    delete C.F.hud.radio.querySelector('img').dataset.who; // la 06B usa el mismo <img>

    // Delegación limpia de input en la misma capa #v158
    C.F.extHandler = {
      pause() { M.paused = true; },
      btn(a) {
        if (!M.on) return true;
        if (a === 'pause' || a === 'resume') { M.paused = !M.paused; return true; }
        if (a === 'exit' || a === 'quit') { exitMission(false, true); return true; }
        if (!S) return true;
        if (a === 'dodge') {
          if (S.qte) resolveQTE(true);
          else if (S.phase === 'cut') advanceCutscene();
          else S.dodgeQ = 0.2;
        } else if (a === 'fire') { S.fireHeld = true; S._fPid = true; }
        else if (a === 'mis') { S.pulseHeld = true; }
        return true;
      },
      pdown(e) {
        if (!S || S.phase === 'cut' || S.phase === 'retry') return;
        S.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: S.tx, oy: S.ty };
        try { C.F.root.setPointerCapture(e.pointerId); } catch (_) {}
      },
      pmove(e) {
        if (!S || !S.drag || S.drag.id !== e.pointerId) return;
        const k = (2 * LIMITS.x) / (Math.min(innerWidth, innerHeight * 1.6) * 0.55);
        S.tx = clamp(S.drag.ox + (e.clientX - S.drag.x) * k, -LIMITS.x, LIMITS.x);
        S.ty = clamp(S.drag.oy - (e.clientY - S.drag.y) * k, -LIMITS.y, LIMITS.y);
      },
      pup(e) {
        if (!S) return;
        if (S.drag && S.drag.id === e.pointerId) S.drag = null;
        if (S._fPid) { S.fireHeld = false; S._fPid = false; }
      },
      key(e, down) {
        if (!M.on || !S) return;
        const c = e.code;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) e.preventDefault();
        S.keys[c] = down;
        if (down) {
          if (S.phase === 'cut') {
            if (c === 'Escape') finishCutscene();
            else if (c === 'Space' || c === 'Enter') advanceCutscene();
            return;
          }
          if (S.qte && c === 'Space') { resolveQTE(true); return; }
          if (c === 'Space') S.dodgeQ = 0.2;
          if (c === 'KeyP') M.paused = !M.paused;
          if (c === 'Digit1') issueOrder('cover');
          if (c === 'Digit2') issueOrder('sweep');
          if (c === 'Digit3') issueOrder('focus');
        }
        if (c === 'KeyJ' || c === 'KeyZ') S.fireHeld = down;
        if (c === 'KeyX' && down) S.pulseHeld = true;
      }
    };

    C.acInit();
    C.needThree(() => {
      if (!M.on) return;
      const T = C.getT();
      if (!C.F.ren) {
        C.F.ren = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
        C.F.cv = C.F.ren.domElement;
        C.F.root.insertBefore(C.F.cv, C.F.root.firstChild);
        C.postInit();
      }
      C.F.mobile176 = matchMedia('(pointer:coarse)').matches;
      C.F.qMax176 = C.F.mobile176 ? 0.72 : 1;
      C.F.q = C.F.mobile176 ? 0.62 : 0.92;
      C.F.sc = new T.Scene();
      C.F.sc.background = new T.Color(0x050912);
      C.F.sc.fog = new T.FogExp2(0x080f1f, 0.00145);
      C.F.cam = new T.PerspectiveCamera(62, innerWidth / innerHeight, 0.5, 2200);
      C.F.sc.add(C.F.cam);

      C.setLoad(22, 'Cargando cielos y cascos…');
      C.preloadAssets(['orbit', 'nebula'], ['tex-coro-hull.jpg', 'tex-hull.webp', 'tex-orion-hull.jpg', 'tex-metal-arch.jpg', 'tex-explosion.webp', 'vfx-shockwave.jpg'], (d, tot) => {
        if (!M.on) return;
        C.setLoad(22 + Math.round(d / Math.max(1, tot) * 48), 'Cargando recursos (' + d + '/' + tot + ')…');
      }, async () => {
        if (!M.on) return;
        try {
          C.setLoad(76, 'Desplegando flota y escuadrón…');
          await C.nextFrame();
          if (!M.on) return;
          const W = ensureSharedTex(C);
          S = newState(lore, M.direct, T, W);
          // Iluminación orbital cinematográfica de 3 puntos
          C.F.sc.add(new T.HemisphereLight(0xbcd8ff, 0x261830, 0.62));
          const key = new T.DirectionalLight(0xffebd2, 1.35);
          key.position.set(-55, 78, 42);
          C.F.sc.add(key);
          const rim = new T.DirectionalLight(0x4ca8ff, 0.95);
          rim.position.set(48, -14, -90);
          C.F.sc.add(rim);

          // Guardar y desactivar bloom de V158 SOLO durante Misión 08
          if (C.F.P && C.F.P.comp) {
            M.savedBk = C.F.P.comp.uniforms.bk.value;
            M.savedEx = C.F.P.comp.uniforms.ex.value;
            C.F.P.comp.uniforms.bk.value = 0;
            C.F.P.comp.uniforms.ex.value = 1.0;
          }

          // Escenario 2.5D multicapa + estrellas y líneas de velocidad sutiles
          S.para = buildParallax25D(T, C.isMob(), S.ownedTex);
          C.F.sc.add(S.para.grp);
          S.stars = buildStarfield(T, C.isMob());
          S.stars.material.opacity = 0.52;
          C.F.sc.add(S.stars);
          S.speedLines = buildSpeedLines(T, C.isMob());
          C.F.sc.add(S.speedLines.mesh);
          S.fleet = buildDistantFleet(T);
          S.fleet.visible = false; // La flota principal ahora es la lámina 2.5D nítida
          C.F.sc.add(S.fleet);

          S.ship = C.tameShip(C.toonify(C.buildOrion(C.F.envTex), { th: 0.055 }));
          S.ship.rotation.y = Math.PI; // Mira hacia -Z
          C.F.sc.add(S.ship);
          S.shipTrail = buildRibbon(T, C.isMob() ? 14 : 20, [0.28, 0.95, 1.35]);
          S.shipTrail.width = 0.52;
          C.F.sc.add(S.shipTrail.mesh);

          S.squad.allies[0].mesh = C.tameShip(buildWingman(C, 0x24d8b4, [0.18, 1.25, 0.98]));
          S.squad.allies[1].mesh = C.tameShip(buildWingman(C, 0xffb845, [1.45, 0.95, 0.28]));
          C.F.sc.add(S.squad.allies[0].mesh);
          C.F.sc.add(S.squad.allies[1].mesh);
          S.squad.allies[0].trail = buildRibbon(T, C.isMob() ? 12 : 18, [0.16, 1.15, 0.92]);
          S.squad.allies[1].trail = buildRibbon(T, C.isMob() ? 12 : 18, [1.25, 0.85, 0.24]);
          C.F.sc.add(S.squad.allies[0].trail.mesh);
          C.F.sc.add(S.squad.allies[1].trail.mesh);

          C.size();
          updateParallax25D(C, 0.016);
          if (M.direct) enterDeck(C, 0, true);
          else startWave(C, 0, false);

          C.setLoad(95, 'Alineando escuadrón…');
          await C.nextFrame();
          if (!M.on) return;
          try { C.F.ren.compile(C.F.sc, C.F.cam); } catch (_) {}
          renderNoBloom(C);
          clearTimeout(C.F.ldT);
          ld.hidden = true;
          C.music('escape');
          cancelAnimationFrame(M.raf);
          M.raf = requestAnimationFrame(loop);
        } catch (err) {
          C.failGL(err);
        }
      });
    });
    return true;
  }

  window.ORION_M08 = {
    launch,
    pause() { if (M.on) M.paused = true; },
    exit: () => exitMission(false, true),
    get on() { return M.on; },
    order: issueOrder
  };
})();
