/* パルナビ入口 v9：勤怠（打刻・体調と身だしなみ・管理のホーム・時間を直す）
   版：kintai.js v1.3 2026-11-30（【勤怠】15-02。12月にヘルプの人で試す分。v1.1：お店のマスを押すとポップアップ。v1.2（15-03）：時間を直すの時刻はスマホの時刻の欄（くるくる）・最初は本人が押した時刻・出勤の場所も一緒に直せる。v1.3：時刻の欄が枠からはみ出さない・退勤でお店から離れていたらひと言）
   正本の決まり：32のナレッジ「勤怠_仕様と進捗」3.・49回目。画面の形はデモ（本人の画面第16版・管理のホーム第9版）
   しくみ：勤怠のプログラム（KINTAI_URL）に確認済みの印（tok）を付けて聞く。勤怠の「人ごとの設定」で「試す」に○がある人だけ本物の打刻、
           ほかの人は今までどおり見本。管理のホームは「管理のホーム」に役割（シフト担当・マネージャー・社長）がある人だけ。
   位置：押した瞬間だけスマホに場所を聞き、勤怠に送ってお店との距離を計算する。場所（座標）は保存しない。
   12月は試し：お給料はタイムカードで計算する（ここで押した時刻はお給料に使わない）。 */
(function () {
  'use strict';
  var KT = window.KT = {};
  var S = { me: null, board: null, busy: false, grid: false, sel: null, fx: null, timer: null };
  var LS = 'palnavi_kt';
  function u(){ return window.KINTAI_URL || ''; }
  function today(){ return ymd(jst()); }
  function hmS(t){ return String(t || '').replace(/^0(\d)/, '$1'); }
  function toMin(t){ var m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; }
  function pad2(n){ return ('0' + n).slice(-2); }
  function css(){
    if (document.getElementById('ktcss')) return;
    var s = document.createElement('style'); s.id = 'ktcss';
    s.textContent =
      '.kt-note{font-size:12px;color:var(--sub);margin:4px 2px 0}' +
      '.kt-chk{font:inherit;font-family:var(--round);font-weight:800;font-size:16px;width:100%;margin-top:8px;border:2px solid var(--orange);background:#fff;color:#A85A26;border-radius:12px;padding:12px;min-height:48px}' +
      '.kt-warn{margin-top:8px;border:2px solid #e8964a;background:#FFF3E4;border-radius:12px;padding:10px 12px;font-size:15px;line-height:1.5}' +
      '.kt-tel{display:block;width:100%;margin-top:8px;text-decoration:none;color:var(--ink);border:2px solid var(--line);background:#fff;border-radius:12px;padding:12px;font-weight:800;font-size:16px;text-align:center}' +
      '.kt-tel small{display:block;font-weight:500;font-size:13px;color:var(--sub)}' +
      '.dialog .kt-col{display:flex;flex-direction:column;gap:10px}' +
      '.kt-ox{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid var(--line);padding:8px 0;text-align:left;font-size:16px}' +
      '.kt-ox span.b{display:flex;gap:6px}' +
      '.kt-ox button{width:52px;height:44px;border-radius:10px;border:2px solid var(--line);background:#fff;font-size:20px;font-weight:800}' +
      '.kt-ox button.on.o{background:#dff2e7;border-color:#2f7a5b;color:#1e5c42}' +
      '.kt-ox button.on.x{background:#fbe5e2;border-color:#c2392b;color:#c2392b}' +
      '.kt-msg{border-radius:10px;padding:10px;font-size:15px;line-height:1.5;text-align:left}' +
      '.kt-msg.ok{background:#dff2e7;color:#1e5c42}.kt-msg.w{background:#FFF3E4;color:#7a3300}.kt-msg.b{background:#fbe5e2;color:#c2392b}' +
      /* 管理のホーム（第9版の形） */
      '.kt-band{border:2px solid var(--line);background:#fff;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px}' +
      '.kt-band.bad{border-color:#c2392b;background:#fff6f5}.kt-band.ok{border-color:#9ccfb2;background:#f1f9f4}' +
      '.kt-band h2{margin:0;font-size:16px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}.kt-band h2 small{font-size:12px;color:var(--sub);font-weight:500}' +
      '.kt-chips{display:flex;flex-wrap:wrap;gap:6px}' +
      '.kt-chip{font-size:14px;font-weight:800;padding:4px 10px;border-radius:8px;border:1px solid transparent}' +
      '.k-open{background:#5c0f08;color:#fff;border-color:#5c0f08}.k-none{background:#c2392b;color:#fff;border-color:#c2392b}' +
      '.k-diff{background:#ffd9b0;color:#7a3300;border-color:#e8964a}.k-late{background:#fff3c4;color:#7a5a00;border-color:#e6cc6a}' +
      '.k-in{background:#dff2e7;color:#1e5c42;border-color:#9ccfb2}.k-wait{background:#fff;color:var(--ink);border-color:var(--line)}' +
      '.kt-alarm{font:inherit;font-family:var(--round);font-weight:800;font-size:16px;border:0;border-radius:10px;background:#c2392b;color:#fff;padding:12px;text-align:left;min-height:48px}' +
      '.kt-link{font:inherit;font-size:14px;border:0;background:none;color:#2f7a5b;text-decoration:underline;padding:4px 0;text-align:left}' +
      '.kt-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}' +
      '.kt-cell{font:inherit;border:1px solid var(--line);border-radius:8px;padding:5px 6px;text-align:left;line-height:1.3;display:flex;flex-direction:column;gap:1px;min-width:0}' +
      '.kt-cell span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kt-cell .st{font-size:11px;opacity:.85}.kt-cell .nm{font-size:14px;font-weight:800}.kt-cell .ss{font-size:12px;font-weight:700}.kt-cell .ng{font-size:10px;opacity:.8}' +
      '.kt-det{border:1px solid var(--line);border-radius:10px;padding:10px;background:#faf8f4;font-size:14px;line-height:1.5}' +
      '.kt-fixbtn{font:inherit;font-family:var(--round);font-weight:800;font-size:16px;width:100%;border:2px solid #2f7a5b;background:#fff;color:#2f7a5b;border-radius:12px;padding:12px;text-align:left;min-height:48px}' +
      /* 時間を直す */
      '.dialog>div.kt-wide{max-width:460px;text-align:left;max-height:88vh;overflow:auto}' +
      '.kt-pick{display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow:auto}' +
      '.kt-pick button{font:inherit;font-size:16px;text-align:left;border:1px solid var(--line);border-radius:10px;background:#fff;padding:12px}' +
      '.kt-ft{width:100%;border-collapse:collapse;font-size:15px;table-layout:fixed}.kt-ft th,.kt-ft td{border:1px solid var(--line);padding:6px 4px;text-align:center;vertical-align:middle;overflow:hidden;word-break:break-all}' +
      '.kt-ft th.l{text-align:left;font-size:13px}.kt-ft tr.fx td,.kt-ft tr.fx th{background:#eceeec;color:#555}' +
      '.kt-ft td.ok{background:#dff2e7;color:#1e5c42}.kt-ft td.ng{background:#fff3c4;color:#7a5a00}.kt-ft td.miss{background:#fbe5e2;color:#c2392b}' +
      '.kt-ft td.chg{background:#ffd9b0;outline:2px solid #e8964a;outline-offset:-2px}.kt-ft small{display:block;font-size:12px;font-weight:700}' +
      '.kt-ft select,.kt-ft input[type=time]{font:inherit;font-size:16px;padding:4px 2px;width:100%;max-width:100%;min-width:0;box-sizing:border-box}.kt-ft input[type=time]{-webkit-appearance:none;appearance:none;text-align:center;border:1px solid var(--line);border-radius:10px;background:#fff;min-height:40px}' +
      '.kt-why{display:grid;grid-template-columns:1fr 1fr;gap:8px}.kt-why button{font:inherit;font-size:15px;font-weight:700;border:2px solid var(--line);border-radius:10px;background:#fff;padding:10px 6px}' +
      '.kt-why button.on{border-color:#2f7a5b;background:#e3f0e9;color:#2f7a5b}';
    document.head.appendChild(s);
  }
  function api(body){
    body.tok = me.tok;
    return post(u(), body).then(function (r) {
      if (r && r.relogin) { clearIn(); showLogin(r.msg || 'もう一度ログインしてください。'); throw new Error('relogin'); }
      return r || { ok: false };
    });
  }
  function save(){ try { localStorage.setItem(LS, JSON.stringify({ no: me.no, d: today(), m: S.me })); } catch (e) {} }
  function restore(){ try { var v = JSON.parse(localStorage.getItem(LS) || 'null'); if (v && v.no === me.no && v.d === today()) S.me = v.m; } catch (e) {} }

  KT.on = function () { return !!(u() && me && S.me && S.me.on && S.me.no === me.no); };
  KT.admin = function () { return !!(u() && me && S.me && S.me.role && S.me.no === me.no); };
  // ホームを出したとき・ログインしたときに呼ぶ
  KT.load = function () {
    if (!u() || !me) return;
    css();
    if (!S.me || S.me.no !== me.no) { S.me = null; S.board = null; restore(); }
    KT.draw();
    api({ act: 'me' }).then(function (r) {
      if (!r.ok) return;
      S.me = Object.assign({ no: me.no }, r); save(); KT.draw();
      if (r.role) KT.loadBoard();
    }).catch(function () {});
  };
  KT.draw = function () {
    var w = $('punchWrap');
    if (w && KT.on()) { w.innerHTML = KT.punchHTML(); if (typeof bindHome === 'function') bindHome(); }
    drawBoard();
  };

  /* ---------- 本人：打刻カード ---------- */
  function placeLine(m){
    var p = m.plan;
    if (!p) return m.shiftDown ? '出勤・退勤' : '出勤・退勤（今日のシフトの予定はありません）';
    if (p.how === '巡回') return '今日 巡回';
    return '今日 ' + esc(p.store) + (p.start ? ' ' + hmS(p.start) + '〜' : '');
  }
  KT.punchHTML = function () {
    var m = S.me, h = '';
    var anywhere = m.work === '責任者' || (m.plan && m.plan.how === '巡回');
    if (m.out) h = '<button type="button" class="punch done"><span class="msg">今日はおつかれさまでした<small>出勤 ' + hmS(m.in.at || m.in.pay) + '　退勤 ' + hmS(m.out.at || m.out.pay) + '</small></span></button>';
    else if (m.in) h = '<button type="button" class="punch out" id="pbtn"><span class="msg">出勤 ' + hmS(m.in.at || m.in.pay) + (m.in.where && m.in.where !== '巡回' ? '　' + esc(m.in.where) : '') + '<small>仕事が終わってから押してください</small></span><span class="gox">退勤する ›</span></button>';
    else h = '<button type="button" class="punch" id="pbtn"><span class="msg">' + placeLine(m) + '<small>' + (anywhere ? 'どこで押しても大丈夫です' : 'お店に着いてから押してください') + '</small></span><span class="gox">出勤する ›</span></button>';
    if (m.in && !m.out && m.diff) h += '<div class="kt-warn">シフトと違うお店にいるようです。シフト担当に電話してください。（打刻は記録されています）' + telHTML(['シフト担当']) + '</div>';
    if (m.in && !m.out && m.needCheck) h += '<button type="button" class="kt-chk" id="ktChk">体調・身だしなみのチェックをする</button>';
    else if (m.in && m.checked) h += '<p class="kt-note">体調・身だしなみ：チェック済み</p>';
    h += '<p class="kt-note">12月は試しです。お給料は今までどおりタイムカードで計算します。押した瞬間だけ場所を確かめ、場所は保存しません。</p>';
    return h;
  };
  function telHTML(roles){
    var ps = (S.me && S.me.phones || []).filter(function (p) { return !roles || roles.indexOf(p.role) >= 0; });
    if (!ps.length) return '<p class="kt-note">電話番号が入っていません。いつもの番号に電話してください。</p>';
    return ps.map(function (p) { return '<a class="kt-tel" href="tel:' + esc(String(p.tel).replace(/[^0-9+]/g, '')) + '">📞 ' + esc(p.name) + 'さん（' + esc(p.role) + '）<small>' + esc(p.tel) + '</small></a>'; }).join('');
  }
  // 打刻カードのボタン（入口の bindHome から呼ばれる）
  KT.bind = function () {
    var c = $('ktChk'); if (c) c.onclick = function () { openCheck(); };
    var b = $('ktBoardWrap'); if (b) bindBoard();
  };
  KT.press = function () {
    if (S.busy || !KT.on()) return;
    var kind = S.me.in ? 'out' : 'in';
    if (kind === 'out') return ask('退勤しますか？', '押した時刻で退勤を記録します。', function () { doPunch('out', 1, '', ''); });
    doPunch('in', 1, '', '');
  };
  function geo(){
    return new Promise(function (res) {
      if (!navigator.geolocation) return res(null);
      var done = false, t = setTimeout(function () { if (!done) { done = true; res(null); } }, 12000);
      navigator.geolocation.getCurrentPosition(function (p) { if (done) return; done = true; clearTimeout(t); res({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }); },
        function () { if (done) return; done = true; clearTimeout(t); res(null); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
    });
  }
  function waitDlg(t){ dialog('<p class="big" style="font-size:17px">' + t + '</p><p class="small">そのままお待ちください</p>'); }
  function doPunch(kind, step, answer, reason){
    S.busy = true;
    waitDlg(answer ? '記録しています…' : '場所を確かめています…');
    (answer ? Promise.resolve(null) : geo()).then(function (g) {
      return api({ act: 'punch', kind: kind, geo: g, step: step, answer: answer, reason: reason });
    }).then(function (r) {
      S.busy = false; closeDialog();
      if (r.ok) {
        if (r.kind === '出勤') { S.me.in = { at: r.at, pay: r.pay, where: r.where, res: r.res }; S.me.diff = !!r.diff; S.me.needCheck = !!r.needCheck; }
        else S.me.out = { at: r.at, pay: r.pay };
        if (r.phones) S.me.phones = r.phones;
        save(); KT.draw();
        if (r.diff) return diffDlg(r);
        if (r.away) {   // 退勤は受け付けたうえで、場所だけ気をつけてもらう（11/30 社長：警告で止めず、はっきり見えるように）
          dialog('<p class="big" style="font-size:18px">' + esc(r.msg) + '</p><p style="margin:10px 0;padding:10px 12px;border-radius:10px;background:#fbe5e2;color:#c2392b;font-weight:800">お店から離れた場所で押しています。次からは、お店で押してください。</p><button type="button" class="primary" id="ktOk">わかりました</button>');
          $('ktOk').onclick = closeDialog; if (KT.admin()) KT.loadBoard(); return;
        }
        flash(r.msg);
        if (r.kind === '出勤' && r.needCheck) setTimeout(openCheck, 900);
        if (KT.admin()) KT.loadBoard();
        return;
      }
      if (r.retry) {
        dialog('<p class="big" style="font-size:17px">場所を確かめられませんでした（電波が悪いなど）</p><p class="small">お店の外に出て、200m以内でもう一度押してみてください。</p><button type="button" class="primary" id="ktRe">場所を変えてもう一度</button><button type="button" class="sec" id="ktNo">やめる</button>');
        $('ktRe').onclick = function () { doPunch(kind, 2, '', reason); }; $('ktNo').onclick = closeDialog; return;
      }
      if (r.confirm) {
        dialog('<p class="big" style="font-size:17px">本日の出勤先は、シフトでは「' + esc(r.store) + '」です。間違いないですか？</p><p class="small">場所を確かめられなかったので、確認だけお願いします。</p><div class="row"><button type="button" class="sec" id="ktN">いいえ</button><button type="button" class="primary" id="ktY">はい</button></div>');
        $('ktY').onclick = function () { doPunch(kind, 2, 'yes', reason); }; $('ktN').onclick = function () { doPunch(kind, 2, 'no', reason); }; return;
      }
      if (r.needReason) {
        dialog('<p class="big" style="font-size:17px">勤務時間が過ぎています</p><p class="small">理由を選んでください。シフト担当が確認して、電話でご相談します。残業は自動では付きません。</p><div class="kt-col">' +
          r.reasons.map(function (x, i) { return '<button type="button" class="sec" data-ktr="' + i + '">' + esc(x) + '</button>'; }).join('') + '</div><button type="button" class="sec" id="ktNo">やめる</button>');
        Array.prototype.forEach.call(document.querySelectorAll('[data-ktr]'), function (b) { b.onclick = function () { doPunch(kind, step, answer, r.reasons[+b.getAttribute('data-ktr')]); }; });
        $('ktNo').onclick = closeDialog; return;
      }
      alertMsg(r.msg);
    }).catch(function (e) {
      S.busy = false;
      if (String(e && e.message) !== 'relogin') alertMsg('つながりませんでした。電波のよい所で、もう一度押してください。');
    });
  }
  function diffDlg(r){
    dialog('<p class="big" style="font-size:17px">シフト担当に電話してください</p><p class="small">シフトと違うお店にいるようです' + (r.where ? '（' + esc(r.where) + 'の近く）' : '') + '。同じお店に2人来てしまうことなどを防ぐため、今すぐ電話で確かめてください。打刻は記録されています。</p>' +
      telHTML(['シフト担当']) + '<button type="button" class="primary" id="ktOk">閉じる</button>');
    $('ktOk').onclick = function () { closeDialog(); if (S.me.needCheck) openCheck(); };
  }

  /* ---------- 本人：体調・身だしなみ（2段。体調に×なら「相談しますか？」） ---------- */
  function openCheck(){
    var C = (S.me && S.me.checks) || { health: [], groom: [] }, v = { health: [], groom: [] }, consult = '';
    function page(k){
      var items = C[k], h = '<p class="big" style="font-size:18px">' + (k === 'health' ? '① 体調（' + items.length + 'つ）' : '② 身だしなみ（' + items.length + 'つ）') + '</p><p class="small">○か×だけ記録します。</p><div>';
      items.forEach(function (t, i) { h += '<div class="kt-ox"><span>' + esc(t) + '</span><span class="b"><button type="button" class="o' + (v[k][i] === 'o' ? ' on' : '') + '" data-ox="' + i + '" data-v="o">○</button><button type="button" class="x' + (v[k][i] === 'x' ? ' on' : '') + '" data-ox="' + i + '" data-v="x">×</button></span></div>'; });
      var all = items.every(function (_, i) { return v[k][i]; });
      h += '</div><button type="button" class="primary" id="ktOkc"' + (all ? '' : ' disabled style="opacity:.5"') + '>OK</button><p class="small">' + (k === 'health' ? 1 : 2) + '／2</p>';
      dialog('<div class="kt-col" style="text-align:left">' + h + '</div>');
      Array.prototype.forEach.call(document.querySelectorAll('[data-ox]'), function (b) { b.onclick = function () { v[k][+b.getAttribute('data-ox')] = b.getAttribute('data-v'); page(k); }; });
      $('ktOkc').onclick = function () {
        if (!all) return;
        if (k === 'health') { if (v.health.indexOf('x') >= 0) return askConsult(); return page('groom'); }
        send();
      };
    }
    function askConsult(){
      dialog('<p class="big" style="font-size:17px">販売に差し支える状態でしたら、相談しますか？</p><p class="small">軽い不調で販売できそうなら、このまま販売してかまいません。</p>' +
        '<button type="button" class="primary" id="ktGo">このまま販売する</button><button type="button" class="sec" id="ktSo">相談する</button>');
      $('ktGo').onclick = function () { consult = 'このまま販売する'; page('groom'); };
      $('ktSo').onclick = function () {
        consult = '相談する';
        dialog('<p class="big" style="font-size:17px">マネージャーかシフト担当に電話してください</p>' + telHTML(['マネージャー', 'シフト担当']) +
          '<p class="small">帰るか、代わりが来るまで続けるかは、電話で決めます。帰るときは、いつもどおり「退勤する」を押してください。</p>' +
          '<button type="button" class="primary" id="ktNx">電話が終わったら → 身だしなみのチェックへ</button><p class="small">（帰る人も、途中までは販売するので、身だしなみのチェックまでしてください）</p>');
        $('ktNx').onclick = function () { page('groom'); };
      };
    }
    function send(){
      waitDlg('記録しています…');
      api({ act: 'check', health: v.health, groom: v.groom, consult: consult }).then(function (r) {
        if (!r.ok) return alertMsg(r.msg);
        S.me.needCheck = false; S.me.checked = true; save(); KT.draw();
        var h = '', nx = v.groom.filter(function (x) { return x === 'x'; }).length;
        if (v.health.indexOf('x') >= 0) h += '<div class="kt-msg w"><b>体調に×があります。</b>無理をしないでください。<br><small>選んだこと：' + esc(consult) + '</small></div>';
        if (nx === 1) h += '<div class="kt-msg w">身だしなみに×が<b>1つ</b>あります。直せるものはこの場で直して、気をつけて販売してください。</div>';
        if (nx === 2) h += '<div class="kt-msg w">身だしなみに×が<b>2つ</b>あります。注意してください。いま直せるものを直してから販売を始めましょう。あとでマネージャーから連絡があることがあります。</div>';
        if (nx >= 3) h += '<div class="kt-msg b">身だしなみが<b>3つとも×</b>です。直してから販売を始めてください。マネージャーから連絡があります。</div>';
        if (!h) h = '<div class="kt-msg ok">体調・身だしなみ：すべて○　販売を始めてください。</div>';
        dialog('<div class="kt-col">' + h + '<button type="button" class="primary" id="ktFin">確認しました</button></div>');
        $('ktFin').onclick = closeDialog;
      }).catch(function (e) { if (String(e && e.message) !== 'relogin') alertMsg('つながりませんでした。電波のよい所で、もう一度押してください。'); });
    }
    page('health');
  }
  KT.openCheck = openCheck;

  /* ---------- 管理のホーム（シフト担当・マネージャー・社長。パルナビのホームの一番上） ---------- */
  var LAB = { open: '販売員未定', none: '未打刻', diff: 'シフトと違う店', late: '遅刻', 'in': '出勤', wait: 'まだ時間前' };
  KT.loadBoard = function () {
    if (!KT.admin()) return;
    api({ act: 'board' }).then(function (r) { if (r.ok) { S.board = r; drawBoard(); } }).catch(function () {});
    if (!S.timer) S.timer = setInterval(function () { if (me && $('ktBoard') && $('dlg').hidden) KT.loadBoard(); }, 120000);
  };
  function drawBoard(){
    var el = $('ktBoard');
    if (!el) return;
    if (!KT.admin() || !S.board) { el.innerHTML = ''; return; }
    var b = S.board, h = '';
    var chips = '<div class="kt-chips">' + b.counts.map(function (x) { return '<span class="kt-chip k-' + x.k + '">' + LAB[x.k] + ' ' + x.n + '</span>'; }).join('') + '</div>';
    h += '<h2>今日の出勤<small>' + hmS(b.now) + ' 時点・12月は試しの人だけ</small></h2>';
    if (b.shiftDown) h += '<p class="kt-note">シフトにつながらないので、予定が出せません。少ししてから開き直してください。</p>';
    else if (!b.counts.length) h += '<p class="kt-note">今日は試しの人の予定がありません。</p>';
    h += chips;
    if (b.need && !S.grid) h += '<button type="button" class="kt-alarm" id="ktOpenG">⚠ 確認が必要です　→ 一覧を見る</button>';
    else if (!S.grid && (b.cells.length || b.open.length)) h += '<button type="button" class="kt-link" id="ktOpenG">店舗ごとの一覧を見る</button>';
    if (S.grid) {
      var cells = b.open.map(function (o) { return { s: 'open', store: o.name, name: '（未定）' }; }).concat(b.cells);
      h += '<div class="kt-grid">' + cells.map(function (c, i) {
        var ss = c.s === 'in' ? '出勤 ' + hmS(c.at) : c.s === 'late' ? '遅刻 ' + hmS(c.at) : c.s === 'diff' ? '違う店 ' + hmS(c.at) : c.s === 'open' ? '販売員未定' : c.s === 'none' ? '未打刻' : hmS(c.start) + 'から';
        var ng = c.store && b.nogeo[c.store] ? '<span class="ng">位置情報なし 今月' + b.nogeo[c.store] + '回</span>' : '';
        return '<button type="button" class="kt-cell k-' + c.s + '" data-ktc="' + i + '"><span class="st">' + esc(c.store || '') + '</span><span class="nm">' + esc(c.name) + '</span><span class="ss">' + ss + '</span>' + ng + '</button>';
      }).join('') + '</div>';
      h += '<button type="button" class="kt-link" id="ktCloseG">一覧をたたむ</button>';
    }
    if (b.canFix) h += '<button type="button" class="kt-fixbtn" id="ktFix">✎ 時間を直す<br><small style="font-weight:500;font-size:13px;color:var(--sub)">体調で途中で帰った・打刻を忘れた（本人から電話）など</small></button>';
    h += '<button type="button" class="kt-link" id="ktRe">↻ 新しくする</button>';
    var cls = b.need ? 'bad' : (b.counts.length && !b.counts.some(function (x) { return x.k === 'wait'; }) ? 'ok' : '');
    el.innerHTML = '<section class="kt-band ' + cls + '" id="ktBoardWrap">' + h + '</section>';
    bindBoard();
  }
  function bindBoard(){
    var on = function (id, f) { var e = $(id); if (e) e.onclick = f; };
    on('ktOpenG', function () { S.grid = true; drawBoard(); });
    on('ktCloseG', function () { S.grid = false; S.sel = null; drawBoard(); });
    on('ktRe', function () { KT.loadBoard(); flash('新しくしました'); });
    on('ktFix', function () { S.fx = { step: 0, q: '' }; fixDraw(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-ktc]'), function (x) { x.onclick = function () { cellDlg(+x.getAttribute('data-ktc')); }; });
  }

  // 11/30 社長：お店のマスを押したら、下に出さずポップアップで出す（下に出ると出たことに気づきにくいため）
  function cellDlg(i){
    var b = S.board, cells = b.open.map(function (o) { return { s: 'open', store: o.name, name: '（未定）' }; }).concat(b.cells), c = cells[i];
    if (!c) return;
    var h = '<p class="big" style="font-size:18px;text-align:left">' + esc(c.store || '') + '　' + esc(c.name) + '</p>' +
      '<div class="kt-det" style="text-align:left"><span class="kt-chip k-' + c.s + '">' + LAB[c.s] + '</span>' + (c.s === 'open' ? '<br>だれも立たない予定です。ヘルプを入れてください（シフトで）。' : '') +
      (c.start ? '<br>決まっている時間 ' + hmS(c.start) + (c.end ? '〜' + hmS(c.end) : '') : '') + (c.at ? '<br>押した時刻 ' + hmS(c.at) + (c.where ? '（' + esc(c.where) + '）' : '') : '') +
      (c.flag ? '<br>' + esc(c.flag) : '') + (c.out ? '<br>退勤 ' + hmS(c.out) : '') +
      (c.s === 'diff' ? '<br><small>' + (c.noplan ? 'シフトに今日の予定がない人です。' : '本人の画面には「シフト担当に電話してください」と出ています。') + '本来のお店に人がいるかを確かめてください。</small>' : '') +
      (c.s === 'none' ? '<br><small>まだ出勤を押していません。電話で確かめてください。</small>' : '') +
      (c.store && b.nogeo[c.store] ? '<br><small>このお店は今月 ' + b.nogeo[c.store] + '回、位置情報が取れませんでした（電波が悪い場所かもしれません）。</small>' : '') + '</div>' +
      (b.canFix && c.sid ? '<button type="button" class="primary" id="ktCellFix">この人の時間を直す</button>' : '') +
      '<button type="button" class="sec" id="ktCellNo">閉じる</button>';
    dialog('<div class="kt-col">' + h + '</div>');
    $('ktCellNo').onclick = closeDialog;
    var fb = $('ktCellFix'); if (fb) fb.onclick = function () { S.fx = { step: 0, q: '', no: c.sid, d: iso(today()) }; fixLoad(S.fx); };
  }

  /* ---------- 管理：時間を直す（3画面：名前→日付と出勤・退勤→理由と確認） ---------- */
  function gapOf(kind, std, pin){
    if (!pin) return { c: 'miss', t: '押していません' };
    if (!std) return { c: '', t: '' };
    var d = toMin(pin) - toMin(std);
    if (kind === 'in') return d <= 0 ? { c: 'ok', t: '時間どおり' } : { c: 'ng', t: d + '分遅れ' };
    return d >= 0 ? { c: 'ok', t: '時間どおり' } : { c: 'ng', t: (-d) + '分早く退勤' };
  }
  /* 時刻はスマホの時刻の欄（iPhoneは時と分がくるくる回る。真ん中に合わせるだけ）。11/30 社長：選ぶ欄2つ・一覧から探すのは手間 */
  function tsel(id, val){ return '<input type="time" step="60" id="' + id + '" value="' + esc(val || '10:00') + '">'; }
  function fixTable(f, edit){
    var x = f.info, std = x.plan || {};
    var gi = gapOf('in', std.start, x.in && x.in.at), go = gapOf('out', std.end, x.out && x.out.at), ci = f.inT !== f.baseIn, co = f.outT !== f.baseOut;
    var aft = function (id, v, ch) { return '<td class="' + (ch ? 'chg' : '') + '">' + (edit ? tsel(id, v) : '<b>' + hmS(v) + '</b>') + (ch ? '<small>直します</small>' : '<small style="font-weight:400;color:#888">そのまま</small>') + '</td>'; };
    return '<table class="kt-ft"><colgroup><col style="width:30%"><col style="width:35%"><col style="width:35%"></colgroup><tr><th></th><th>出勤</th><th>退勤</th></tr>' +
      '<tr class="fx"><th class="l">決まっている時間<small style="font-weight:400">見るだけ</small></th><td>' + (hmS(std.start) || '―') + '</td><td>' + (hmS(std.end) || '―') + '</td></tr>' +
      '<tr><th class="l">本人が押した時刻</th><td class="' + gi.c + '">' + (x.in && x.in.at ? hmS(x.in.at) : 'なし') + '<small>' + gi.t + '</small></td><td class="' + go.c + '">' + (x.out && x.out.at ? hmS(x.out.at) : 'なし') + '<small>' + go.t + '</small></td></tr>' +
      '<tr><th class="l">直した後</th>' + aft('ktIn', f.inT, ci) + aft('ktOut', f.outT, co) + '</tr></table>' + placeTable(f, edit);
  }
  /* 出勤した場所（11/30 社長）：押した場所とシフトのお店を並べ、管理の側がここで一緒に直す（本人には選ばせない） */
  function placeTable(f, edit){
    var x = f.info, sd = x.plan, cw = f.where !== f.baseWhere;
    if (!x.in) return '<p class="small">出勤の記録がないので、場所は直せません（時刻を入れて直すと、シフトのお店で記録されます）。</p>';
    var diff = sd && x.in.where && x.in.where !== sd.store;
    var opt = (x.stores || []).map(function (n) { return '<option' + (n === f.where ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('');
    return '<table class="kt-ft" style="margin-top:8px"><colgroup><col style="width:30%"><col style="width:35%"><col style="width:35%"></colgroup><tr><th></th><th colspan="2">出勤した場所</th></tr>' +
      '<tr class="fx"><th class="l">シフトのお店<small style="font-weight:400">見るだけ</small></th><td colspan="2">' + esc(sd ? sd.store : 'シフトなし') + '</td></tr>' +
      '<tr><th class="l">押した場所</th><td colspan="2" class="' + (diff || !x.in.where ? 'ng' : 'ok') + '">' + esc(x.in.where || 'なし') + '<small>' + esc(x.in.res || '') + '</small></td></tr>' +
      '<tr><th class="l">直した後</th><td colspan="2" class="' + (cw ? 'chg' : '') + '">' + (edit ? '<select id="ktW"><option value="">（そのまま）</option>' + opt + '</select>' : '<b>' + esc(f.where || 'なし') + '</b>') +
      (cw ? '<small>直します</small>' : '<small style="font-weight:400;color:#888">そのまま</small>') + '</td></tr></table>';
  }
  function fixLoad(f){
    waitDlg('読んでいます…');
    api({ act: 'fixget', no: f.no, d: f.d }).then(function (r) {
      if (!r.ok) return alertMsg(r.msg);
      f.info = r; var std = r.plan || {};
      // 「直した後」の最初は本人が押した時刻（11/30 社長：その近くから少し回すだけで済むように）。押していなければ決まっている時間
      f.baseIn = r.in ? (r.in.at || r.in.pay || '') : ''; f.baseOut = r.out ? (r.out.at || r.out.pay || '') : '';
      f.inT = f.baseIn || std.start || '10:00'; f.outT = f.baseOut || std.end || '14:00';
      f.baseWhere = r.in ? (r.in.where || '') : ''; f.where = f.baseWhere; f.why = '';
      f.step = 1; fixDraw();
    }).catch(function (e) { if (String(e && e.message) !== 'relogin') alertMsg('つながりませんでした。'); });
  }
  function fixDraw(){
    var f = S.fx, b = S.board, h = '';
    if (!f) return closeDialog();
    if (f.step === 0) {
      var kw = (f.q || '').trim(), list = (b.people || []).filter(function (p) { return !kw || p.name.indexOf(kw) >= 0; });
      h = '<p class="big" style="font-size:18px">だれの時間を直しますか？</p><input id="ktQ" value="' + esc(kw) + '" placeholder="名前で探す" style="font:inherit;font-size:16px;padding:10px;border:1px solid var(--line);border-radius:10px">' +
        '<div class="kt-pick">' + (list.map(function (p) { return '<button type="button" data-ktp="' + esc(p.no) + '">' + esc(p.name) + '</button>'; }).join('') || '<p class="small">見つかりません</p>') + '</div>';
    } else if (f.step === 1) {
      var x = f.info, sd = x.plan;
      h = '<p style="margin:0;font-weight:800">' + esc(x.name) + 'さん' + (sd ? '<span class="small">　' + esc(sd.store) + '</span>' : '') + '</p>' +
        '<label class="small">日付（今日が入っています。押すとカレンダーで別の日に変えられます）<input type="date" id="ktD" value="' + f.d + '" max="' + iso(today()) + '" style="font:inherit;font-size:17px;padding:8px;border:1px solid var(--line);border-radius:10px;width:100%"></label>' +
        (sd ? '' : '<p class="small">この日はシフトの予定がありません。働いていた日なら、そのまま時刻を入れてください。</p>') + fixTable(f, true) +
        '<p class="small">「直した後」には、本人が押した時刻と場所が入っています（押していない日は決まっている時間）。直したい所だけ変えてください。時刻は押すと回して合わせられます。変えた所はオレンジになります。</p>' +
        '<button type="button" class="primary" id="ktNext">次へ</button>';
    } else {
      var ch = f.inT !== f.baseIn || f.outT !== f.baseOut || f.where !== f.baseWhere;
      var R = f.info.reasons || [];
      h = '<p style="margin:0;font-weight:800">' + esc(f.info.name) + 'さん　' + Number(f.d.slice(5, 7)) + '/' + Number(f.d.slice(8)) + '</p>' + fixTable(f, false) +
        '<p class="big" style="font-size:17px;text-align:left">理由は？</p><div class="kt-why">' + R.map(function (y, i) { return '<button type="button" data-kty="' + i + '" class="' + (f.why === y ? 'on' : '') + '">' + esc(y) + '</button>'; }).join('') + '</div>' +
        '<p class="small">直すと記録に残ります（元の時刻・直した人・理由）。12月は試しなので、お給料はタイムカードのままです。</p>' +
        '<button type="button" class="primary" id="ktGo"' + (f.why && ch ? '' : ' disabled style="opacity:.5"') + '>この時間で直す</button>' +
        (!ch ? '<p class="small">時刻も場所もそのままです。前の画面で直してください。</p>' : !f.why ? '<p class="small">理由を選ぶと押せます。</p>' : '');
    }
    var nav = '<div class="row" style="justify-content:space-between">' + (f.step > 0 ? '<button type="button" class="sec" id="ktBack" style="width:auto">◀ 戻る</button>' : '<span></span>') + '<button type="button" class="sec" id="ktCan" style="width:auto">やめる</button></div>';
    dialog('<div class="kt-col">' + h + nav + '</div>');
    var box = $('dlgBody'); if (box) box.className = 'kt-wide';
    bindFix();
  }
  function iso(d){ return d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8); }
  function bindFix(){
    var f = S.fx, on = function (id, fn) { var e = $(id); if (e) e.onclick = fn; };
    on('ktCan', function () { S.fx = null; var box = $('dlgBody'); if (box) box.className = ''; closeDialog(); });
    on('ktBack', function () { f.step--; fixDraw(); });
    var q = $('ktQ'); if (q) q.oninput = function () { f.q = q.value; var pos = q.selectionStart; fixDraw(); var n = $('ktQ'); n.focus(); n.setSelectionRange(pos, pos); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-ktp]'), function (x) { x.onclick = function () { f.no = x.getAttribute('data-ktp'); f.d = iso(today()); fixLoad(f); }; });
    var dd = $('ktD'); if (dd) dd.onchange = function () { if (dd.value) { f.d = dd.value; fixLoad(f); } };
    ['ktIn', 'ktOut'].forEach(function (id) {
      var e = $(id); if (!e) return;
      e.onchange = function () { if (!/^\d{1,2}:\d{2}/.test(e.value)) return; var v = e.value.slice(0, 5); if (id === 'ktIn') f.inT = v; else f.outT = v; fixDraw(); };
    });
    var w = $('ktW'); if (w) w.onchange = function () { f.where = w.value || f.baseWhere; fixDraw(); };
    on('ktNext', function () { f.step = 2; fixDraw(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-kty]'), function (x) { x.onclick = function () { f.why = f.info.reasons[+x.getAttribute('data-kty')]; fixDraw(); }; });
    on('ktGo', function () {
      waitDlg('直しています…');
      api({ act: 'fix', no: f.no, d: f.d, inT: f.inT !== f.baseIn ? f.inT : '', outT: f.outT !== f.baseOut ? f.outT : '', where: f.where !== f.baseWhere ? f.where : '', why: f.why }).then(function (r) {
        S.fx = null; var box = $('dlgBody'); if (box) box.className = '';
        if (!r.ok) return alertMsg(r.msg);
        closeDialog(); flash(r.msg); KT.loadBoard();
      }).catch(function (e) { if (String(e && e.message) !== 'relogin') alertMsg('つながりませんでした。'); });
    });
  }
  KT._S = S;   // テスト用
})();
