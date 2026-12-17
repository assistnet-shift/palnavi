/* パルナビ入口 v9：勤怠（打刻・体調と身だしなみ・管理のホーム・時間を直す）
   版：kintai.js v1.9 2026-12-17（v1.9：【勤怠】16-05・68回目④ 本人の打刻カード＝シフトの始まりの時刻を過ぎても出勤を押していなければ赤くして「まだ出勤を押していません」・押せば消える・シフトで休みになれば消える（5分ごとに読み直す））／v1.8 2026-12-17（v1.8：【勤怠】16-05・69回目 右上の未出勤に過ぎた日の分も出す＝12/18の分から・処理するまで一日中・日付つきで今日の分の下・ボタンは［シフト表で直す］だけ・右上は「未出勤 ◯名／過ぎた日 ◯名」）／v1.7 2026-12-13（v1.7：【勤怠】16-04・66〜67回目 右上の「未出勤◯名」＝管理者だけ・どの画面にも・点滅せず出た瞬間に1回だけふわっと・一覧に［対応済み］［シフト表で直す］）／v1.6 2026-12-09（v1.6：【勤怠】16-03・64回目 ヘルプの人の交通費＝初めてのお店で出勤したら往復の金額を聞く［入れる］／［あとで入れる］・まだのお店があればホームの「交通費のお店一覧」のボタンが黄色の枠と「まだ ◯店」（ボタンは1つ）・一覧でいつでも直せる。12月・1月はテスト。v1.5.3：v1.5.3：【シフト】35-03 入口の急な休みの相談で電話を出すため KT.telHTML を外から使えるように（打刻の動きは変えていない）。v1.5.2：理由の画面では日付は見るだけ。v1.5.1：v1.5.1：iPhoneで日付の欄が右にはみ出さない。v1.5：v1.5：触れる所は青い枠・変えた所はオレンジ・理由の画面に「理由を選んでください」・日付は下の行。v1.4（15-04）：「時間を直す」→「代わりに打刻（押し忘れ・押し間違い）」・上に帯・下にボタン固定で1画面・トップは今日の問題だけで一番下に文字のリンク・押していない欄は空のまま・出勤を押していない人も場所の欄。【勤怠】15-02。12月にヘルプの人で試す分。v1.1：お店のマスを押すとポップアップ。v1.2（15-03）：時間を直すの時刻はスマホの時刻の欄（くるくる）・最初は本人が押した時刻・出勤の場所も一緒に直せる。v1.3：時刻の欄が枠からはみ出さない・退勤でお店から離れていたらひと言）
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
'.punch.late{background:#c2392b;box-shadow:0 3px 0 #8a2a1f}.kt-late{display:block;margin:0 0 6px;padding:8px 12px;border-radius:10px;background:#fbe5e2;color:#c2392b;font-weight:800;font-size:15px}' +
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
            /* 代わりに打刻（v1.4）：上に帯・下にボタン固定 */
      '.kt-other{font:inherit;font-size:15px;font-weight:700;border:0;background:none;color:#2f7a5b;text-decoration:underline;padding:6px 2px;text-align:right;align-self:flex-end}' +
      '.dialog .primary.kt-big{display:flex;flex-direction:column;align-items:center;line-height:1.25}.kt-big small{font-size:13px;font-weight:500;opacity:.92}' +
      '.dialog>div.kt-sheet{max-width:440px;padding:0;gap:0;text-align:left;max-height:calc(100dvh - 32px);overflow:hidden}' +
      '.kt-shtop{background:var(--orange);color:#fff;padding:10px 14px;display:flex;align-items:center;gap:10px;flex:none}' +
      '.kt-shtop b{display:block;font-family:var(--round);font-size:20px;line-height:1.15}.kt-shtop small{display:block;font-size:12px;font-weight:500}' +
      '.kt-shtop .x{margin-left:auto;font:inherit;font-size:22px;line-height:1;background:rgba(255,255,255,.25);color:#fff;border:0;border-radius:10px;width:40px;height:40px;flex:none}' +
      '.kt-pl>*{min-width:0}.kt-shbody{padding:10px 12px;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:8px;flex:1 1 auto;min-height:0}' +
      '.kt-shfoot{padding:10px 12px;border-top:1px solid var(--line);display:flex;gap:8px;flex:none}.kt-shfoot>*{flex:1;width:auto;min-height:50px;font-size:17px}.kt-shfoot .back{flex:0 0 34%}' +
      '.kt-shfoot .primary[disabled]{opacity:.4}' +
      '.kt-who{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.kt-who .n{font-family:var(--round);font-weight:800;font-size:19px;white-space:nowrap}.kt-who .s{font-size:14px;color:var(--sub)}' +
      /* v1.5（11/30 社長）：触れる所は青い枠・変えた所はオレンジ（どの画面も同じ） */
      '.kt-pl input[type=date]{font:inherit;font-size:17px;display:block;width:100%;max-width:100%;min-width:0;height:44px;border-radius:10px;background:#fff;padding:0 8px;box-sizing:border-box;-webkit-appearance:none;appearance:none;text-align:center}' +   /* v1.5.1：iPhoneで日付の欄が右にはみ出したため */
      '.kt-pl input[type=date]::-webkit-date-and-time-value{text-align:center}' +
      '.kt-tap,.kt-tt input[type=time],.kt-pl select,.kt-why button{border:2px solid #3b7bd8 !important}' +
      '.kt-tt .v.ed.chg input,.kt-pl select.chg,.kt-why button.on{border-color:#e8964a !important}' +
      '.kt-dv{font-size:17px;padding:6px 2px}' +
      '.kt-ask{margin:6px 0 0;font-family:var(--round);font-weight:800;font-size:19px;color:#1f5fbf}' +
      '.kt-tt{display:grid;grid-template-columns:3.2em minmax(0,1fr) minmax(0,1fr);gap:4px}' +
      '.kt-tt .h{font-size:14px;font-weight:800;text-align:center}.kt-tt .l,.kt-pl .l{font-size:12px;color:var(--sub);display:flex;align-items:center}.kt-tt .l b{color:var(--ink);font-size:14px}' +
      '.kt-tt .v{border-radius:10px;text-align:center;padding:4px 2px;font-weight:800;font-size:17px;line-height:1.2;display:flex;flex-direction:column;justify-content:center;min-height:42px}.kt-tt .v small{font-size:11px}' +
      '.kt-tt .v.kt-p{background:#eceeec;color:#666;font-weight:500;font-size:15px;min-height:32px}.kt-tt .v.ok{background:#dff2e7;color:#1e5c42}.kt-tt .v.ng{background:#fff3c4;color:#7a5a00}.kt-tt .v.miss{background:#fbe5e2;color:#c2392b}' +
      '.kt-tt .v.ed{padding:0}.kt-tt input[type=time]{font:inherit;font-weight:800;font-size:20px;width:100%;max-width:100%;min-width:0;height:50px;text-align:center;border:2px solid var(--line);border-radius:10px;background:#fff;-webkit-appearance:none;appearance:none;box-sizing:border-box}' +
      '.kt-tt .v.ed.chg input{background:#ffd9b0;border-color:#e8964a}' +
      '.kt-pl{display:grid;grid-template-columns:3.2em minmax(0,1fr);gap:4px}.kt-pl select{font:inherit;font-size:16px;width:100%;height:44px;border:2px solid var(--line);border-radius:10px;background:#fff;padding:0 6px}.kt-pl select.chg{background:#ffd9b0;border-color:#e8964a}' +
      '.kt-hint{font-size:12px;color:var(--sub);margin:0;text-align:right}.kt-hint.w{color:#7a3300;text-align:left;font-weight:700}' +
      '.kt-q{font:inherit;font-size:16px;padding:10px;border:1px solid var(--line);border-radius:10px;width:100%;box-sizing:border-box}' +
      '.kt-pick{display:flex;flex-direction:column;gap:6px}.kt-pick button{font:inherit;font-size:17px;text-align:left;border:1px solid var(--line);border-radius:10px;background:#fff;padding:12px}' +
      '.kt-sum{display:flex;flex-direction:column;gap:6px}.kt-sum div{display:flex;align-items:center;gap:8px;font-size:17px;background:#faf8f4;border-radius:10px;padding:8px 10px}.kt-sum .k{font-size:13px;color:var(--sub);width:3em}.kt-sum s{color:#999}.kt-sum b{background:#ffd9b0;border-radius:6px;padding:0 6px}' +
      '.kt-lb{margin:4px 0 0;font-weight:800}' +
      '.kt-why{display:grid;grid-template-columns:1fr 1fr;gap:8px}.kt-why button{font:inherit;font-size:15px;font-weight:700;border:2px solid var(--line);border-radius:10px;background:#fff;padding:10px 4px;min-height:48px}' +
      '.kt-why button.on{background:#ffd9b0;color:#7a3300}' +
      /* v1.6 交通費（12/9 社長）：まだのお店はオレンジで目立たせる */
      '.kt-flink{font:inherit;display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;margin-top:8px;text-align:left;border:2px solid #3b7bd8;background:#fff;color:#1f5fbf;border-radius:12px;padding:10px 12px;font-weight:800;font-size:15px}' +
      '.kt-flink b{white-space:nowrap}.kt-flink.due{border:3px solid #e6b800;background:#FFF8D6}.kt-flink.due b{color:#7a5a00}' +
      '.kt-yen{display:flex;align-items:center;gap:8px;justify-content:center}.kt-yen input{font:inherit;font-weight:800;font-size:24px;width:8em;height:54px;text-align:center;border:2px solid #3b7bd8;border-radius:10px;box-sizing:border-box}.kt-yen span{font-size:18px;font-weight:800}' +
      '.kt-fl{display:flex;flex-direction:column;gap:4px}.kt-fl h3{margin:6px 0 0;font-size:14px;color:var(--sub)}.kt-fl h3.d{color:#7a5a00}' +
      '.kt-fr{display:flex;align-items:center;gap:6px;border-bottom:1px solid var(--line);padding:3px 2px;font-size:16px}.kt-fr span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.kt-fr input{font:inherit;font-weight:800;font-size:17px;width:5.5em;height:38px;text-align:right;border:2px solid #3b7bd8;border-radius:8px;padding:0 6px;box-sizing:border-box;background:#fff}.kt-fr i{font-style:normal;font-size:14px}' +
      '.kt-fr.due{background:#FFF8D6;border-radius:8px;border-bottom:0;padding:3px 6px}.kt-fr.not span{color:var(--sub)}.kt-fr.chg input{background:#ffd9b0;border-color:#e8964a}' +
      '.kt-fmore{font:inherit;font-size:14px;font-weight:700;border:2px solid #3b7bd8;color:#1f5fbf;background:#fff;border-radius:10px;padding:8px;margin-top:6px}' +
      '.kt-shtop.fare{background:#1f5fbf}';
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
      if (r.role) { KT.loadBoard(); KT.missStart(); }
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
  // 始まりの時刻を過ぎてもまだ出勤を押していない（68回目④。時刻のない巡回は出さない。過ぎた日は本人は何もしない＝今日だけ）
  function lateNow(m){
    if (!m || m.in || !m.plan || !m.plan.start) return false;
    var st = toMin(m.plan.start), t = jst();
    return st != null && t.getHours() * 60 + t.getMinutes() >= st;
  }
  KT._late = lateNow;   // テスト用
  // 赤い表示のために、出勤前は1分ごとに描き直し、5分ごとにシフトを読み直す（田知本さんが休みにしたら消すため）
  var LT = { timer: null, n: 0 };
  function lateTick(){
    var m = S.me; if (!KT.on() || !m || m.in || !m.plan) return;
    LT.n++;
    var was = !!$('ktLate'), now = lateNow(m);
    if (now !== was) KT.draw();
    if (now && LT.n % 5 === 0 && document.visibilityState !== 'hidden') {
      api({ act: 'me' }).then(function (r) { if (r && r.ok && S.me && S.me.no === me.no) { S.me = Object.assign({ no: me.no }, r); save(); KT.draw(); } }).catch(function () {});
    }
  }
  KT.punchHTML = function () {
    if (!LT.timer) LT.timer = setInterval(lateTick, 60000);
    var m = S.me, h = '';
    var anywhere = m.work === '責任者' || (m.plan && m.plan.how === '巡回');
    if (m.out) h = '<button type="button" class="punch done"><span class="msg">今日はおつかれさまでした<small>出勤 ' + hmS(m.in.at || m.in.pay) + '　退勤 ' + hmS(m.out.at || m.out.pay) + '</small></span></button>';
    else if (m.in) h = '<button type="button" class="punch out" id="pbtn"><span class="msg">出勤 ' + hmS(m.in.at || m.in.pay) + (m.in.where && m.in.where !== '巡回' ? '　' + esc(m.in.where) : '') + '<small>仕事が終わってから押してください</small></span><span class="gox">退勤する ›</span></button>';
    else if (lateNow(m)) h = '<p class="kt-late" id="ktLate">まだ出勤を押していません</p><button type="button" class="punch late" id="pbtn"><span class="msg">' + placeLine(m) + '<small>' + (anywhere ? 'どこで押しても大丈夫です' : 'お店に着いたらすぐ押してください') + '</small></span><span class="gox">出勤する ›</span></button>';
    else h = '<button type="button" class="punch" id="pbtn"><span class="msg">' + placeLine(m) + '<small>' + (anywhere ? 'どこで押しても大丈夫です' : 'お店に着いてから押してください') + '</small></span><span class="gox">出勤する ›</span></button>';
    if (m.in && !m.out && m.diff) h += '<div class="kt-warn">シフトと違うお店にいるようです。シフト担当に電話してください。（打刻は記録されています）' + telHTML(['シフト担当']) + '</div>';
    if (m.in && !m.out && m.needCheck) h += '<button type="button" class="kt-chk" id="ktChk">体調・身だしなみのチェックをする</button>';
    else if (m.in && m.checked) h += '<p class="kt-note">体調・身だしなみ：チェック済み</p>';
    h += fareHTML(m);
    h += '<p class="kt-note">12月は試しです。お給料は今までどおりタイムカードで計算します。押した瞬間だけ場所を確かめ、場所は保存しません。</p>';
    return h;
  };
  function telHTML(roles){
    var ps = (S.me && S.me.phones || []).filter(function (p) { return !roles || roles.indexOf(p.role) >= 0; });
    if (!ps.length) return '<p class="kt-note">電話番号が入っていません。いつもの番号に電話してください。</p>';
    return ps.map(function (p) { return '<a class="kt-tel" href="tel:' + esc(String(p.tel).replace(/[^0-9+]/g, '')) + '">📞 ' + esc(p.name) + 'さん（' + esc(p.role) + '）<small>' + esc(p.tel) + '</small></a>'; }).join('');
  }
  KT.telHTML = telHTML;   // 【シフト】35-03：入口の「急な休みの相談」で、相談先（シフト担当・マネージャー）の電話を出すため（中身は変えていない）
  // 打刻カードのボタン（入口の bindHome から呼ばれる）
  KT.bind = function () {
    var c = $('ktChk'); if (c) c.onclick = function () { openCheck(); };
    var fl = $('ktFareList'); if (fl) fl.onclick = function () { fareList(); };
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
        // v1.6：初めてのお店なら、体調・身だしなみのあとに交通費を聞く（チェックがない人はすぐ）
        S.fareAsk = r.needFare || '';
        if (r.needFare && S.me.fare && S.me.fare.pending.indexOf(r.needFare) < 0) S.me.fare.pending.push(r.needFare);
        if (r.phones) S.me.phones = r.phones;
        save(); KT.draw();
        if (r.diff) return diffDlg(r);
        if (r.away) {   // 退勤は受け付けたうえで、場所だけ気をつけてもらう（11/30 社長：警告で止めず、はっきり見えるように）
          dialog('<p class="big" style="font-size:18px">' + esc(r.msg) + '</p><p style="margin:10px 0;padding:10px 12px;border-radius:10px;background:#fbe5e2;color:#c2392b;font-weight:800">お店から離れた場所で押しています。次からは、お店で押してください。</p><button type="button" class="primary" id="ktOk">わかりました</button>');
          $('ktOk').onclick = closeDialog; if (KT.admin()) KT.loadBoard(); return;
        }
        flash(r.msg);
        if (r.kind === '出勤' && r.needCheck) setTimeout(openCheck, 900);
        else if (S.fareAsk) setTimeout(fareNext, 900);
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
        $('ktFin').onclick = function () { closeDialog(); fareNext(); };
      }).catch(function (e) { if (String(e && e.message) !== 'relogin') alertMsg('つながりませんでした。電波のよい所で、もう一度押してください。'); });
    }
    page('health');
  }
  KT.openCheck = openCheck;

  /* ---------- 本人：交通費（ヘルプの人・お店ごとの往復の金額）　v1.6（12/9 【勤怠】16-03・64回目 社長と決定） ----------
     初めてのお店で出勤したら1回だけ聞く→［入れる］／［あとで入れる］。まだのお店はホームのカードの下に入れるまで出す。
     「交通費のお店一覧」＝行ったお店・これから行けるお店と往復の金額。押せばいつでも直せる。12月・1月はテスト（お給料は今までどおり） */
  function fareHTML(m){
    if (!m.fare || !m.fare.use) return '';
    // v1.6（12/9 社長）：ボタンは1つだけ。まだのお店があれば、右に「まだ ◯店」を出して黄色の枠にする（押すと一覧。まだのお店が一番上）
    var n = (m.fare.pending || []).length;
    return '<button type="button" class="kt-flink' + (n ? ' due' : '') + '" id="ktFareList"><span>🚃 交通費のお店一覧</span><b>' + (n ? 'まだ ' + n + '店 ›' : '›') + '</b></button>';
  }
  function fareNext(){ var s = S.fareAsk; S.fareAsk = ''; if (s) fareDlg(s, null, false); }
  function plainBox(){ var box = $('dlgBody'); if (box) box.className = ''; }
  // fromList：一覧から開いたとき（［やめる］で一覧に戻る）。一覧からでないとき（出勤のあと・ホーム）は［あとで入れる］
  function fareDlg(store, yen, fromList){
    plainBox();
    dialog('<p class="big" style="font-size:18px">' + esc(store) + 'の交通費<br>（往復）はいくらですか？</p>' +
      '<p class="small">家からこのお店までの、行きと帰りを足した金額を入れてください（ICカードで払う金額）。次からは自動で付きます。</p>' +
      '<div class="kt-yen"><input id="ktYen" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="' + (yen != null ? esc(String(yen)) : '') + '" placeholder="例 620"><span>円</span></div>' +
      '<p class="small" id="ktYenMsg" style="color:#c2392b;margin:0"></p>' +
      '<button type="button" class="primary" id="ktYenGo">' + (yen != null ? 'この金額に直す' : 'この金額で入れる') + '</button>' +
      '<button type="button" class="sec" id="ktYenLater">' + (fromList ? '◀ 一覧に戻る' : 'あとで入れる') + '</button>');
    var inp = $('ktYen');
    $('ktYenLater').onclick = function () {
      if (fromList) return fareList();
      dialog('<p class="big" style="font-size:17px">あとで入れてください</p><p class="small">ホームの「交通費のお店一覧」（黄色の枠）から、いつでも入れられます。</p><button type="button" class="primary" id="ktOk">わかりました</button>');
      $('ktOk').onclick = closeDialog;
    };
    $('ktYenGo').onclick = function () {
      var v = String(inp.value || '').trim();
      if (!v) { $('ktYenMsg').textContent = '金額を入れてください'; return; }
      waitDlg('登録しています…');
      api({ act: 'fare_set', store: store, yen: v }).then(function (r) {
        if (!r.ok) { fareDlg(store, null, fromList); $('ktYen').value = v; $('ktYenMsg').textContent = r.msg; return; }
        if (S.me.fare) S.me.fare.pending = r.pending || []; save(); KT.draw();
        if (fromList) { flash(r.msg); return fareList(); }
        closeDialog(); flash(r.msg);
      }).catch(function (e) { if (String(e && e.message) !== 'relogin') alertMsg('つながりませんでした。電波のよい所で、もう一度押してください。'); });
    };
  }
  // 一覧（12/9 社長）：窓を出さず、この画面でそのまま金額を入れて「保存する」（値上げのときに全部を1つずつ直さなくてよいように）。
  // 1行に「お店｜金額」。まだのお店は黄色・変えた所はオレンジ・触れる所は青い枠。これから行けるお店はたたんでおく（30店あっても長くならないように）
  function fareList(){
    waitDlg('読んでいます…');
    api({ act: 'fare_list' }).then(function (r) {
      if (!r.ok) return alertMsg(r.msg);
      S.fl = { r: r, ed: {}, open: false }; fareListDraw();
    }).catch(function (e) { if (String(e && e.message) !== 'relogin') alertMsg('つながりませんでした。'); });
  }
  function fareListDraw(msg){
    var F = S.fl, r = F.r, n = Object.keys(F.ed).length;
    var row = function (x, cls) {
      var v = F.ed.hasOwnProperty(x.store) ? F.ed[x.store] : (x.yen != null ? String(x.yen) : '');
      return '<div class="kt-fr ' + cls + (F.ed.hasOwnProperty(x.store) ? ' chg' : '') + '"><span>' + esc(x.store) + '</span>' +
        '<input type="text" inputmode="numeric" autocomplete="off" data-kfi="' + esc(x.store) + '" data-kf0="' + (x.yen != null ? x.yen : '') + '" value="' + esc(v) + '" placeholder="' + (cls === 'due' ? 'まだ' : '') + '"><i>円</i></div>';
    };
    var due = r.went.filter(function (x) { return x.yen == null; }), done = r.went.filter(function (x) { return x.yen != null; });
    var h = '<div class="kt-fl">' +
      (due.length ? '<h3 class="d">まだのお店（往復の金額を入れてください）</h3>' + due.map(function (x) { return row(x, 'due'); }).join('') : '') +
      '<h3>行ったお店・金額を入れたお店</h3>' + (done.map(function (x) { return row(x, ''); }).join('') || '<p class="kt-note">まだありません</p>') +
      '<button type="button" class="kt-fmore" id="ktFlMore">' + (F.open ? '▲ これから行けるお店をたたむ' : '▼ これから行けるお店（' + r.other.length + '店）も入れておく') + '</button>' +
      (F.open ? r.other.map(function (x) { return row(x, 'not'); }).join('') : '') +
      '<p class="kt-note"><b>往復（行きと帰りを足した）の金額です。ICカード（SuicaやPASMO）で払う金額を入れてください。</b><br>12月・1月は試しです。お給料の交通費は今までどおりです。</p></div>';
    dialog('<div class="kt-shtop fare"><div><b>🚃 交通費のお店一覧</b><small>金額を直して「保存する」</small></div><button type="button" class="x" id="ktFlX" aria-label="閉じる">×</button></div>' +
      '<div class="kt-shbody">' + (msg ? '<p class="kt-hint w" style="color:#c2392b">' + esc(msg) + '</p>' : '') + h + '</div>' +
      '<div class="kt-shfoot"><button type="button" class="sec back" id="ktFlClose">閉じる</button><button type="button" class="primary" id="ktFlSave"' + (n ? '' : ' disabled') + '>' + (n ? '保存する（' + n + '店）' : '保存する') + '</button></div>');
    var box = $('dlgBody'); if (box) box.className = 'kt-sheet';
    var end = function () { plainBox(); S.fl = null; closeDialog(); };
    var close = function () {
      if (!Object.keys(F.ed).length) return end();
      plainBox();
      dialog('<p class="big" style="font-size:17px">保存していない金額があります</p><div class="row"><button type="button" class="sec" id="ktFlDrop">保存しないで閉じる</button><button type="button" class="primary" id="ktFlBack">戻って保存する</button></div>');
      $('ktFlDrop').onclick = end; $('ktFlBack').onclick = function () { fareListDraw(); };
    };
    $('ktFlX').onclick = close; $('ktFlClose').onclick = close;
    $('ktFlMore').onclick = function () { F.open = !F.open; fareListDraw(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-kfi]'), function (inp) {
      inp.oninput = function () {
        var st = inp.getAttribute('data-kfi'), v = inp.value.trim(), o = inp.getAttribute('data-kf0');
        if (v === o || (v === '' && o === '')) delete F.ed[st]; else F.ed[st] = v;
        inp.parentNode.classList.toggle('chg', F.ed.hasOwnProperty(st));
        var k = Object.keys(F.ed).length, b = $('ktFlSave'); b.disabled = !k; b.textContent = k ? '保存する（' + k + '店）' : '保存する';
      };
    });
    $('ktFlSave').onclick = function () {
      var items = Object.keys(F.ed).map(function (k) { return { store: k, yen: F.ed[k] }; });
      if (items.some(function (x) { return x.yen === ''; })) return fareListDraw('金額を消したお店があります。消すことはできないので、金額を入れてください。');
      waitDlg('保存しています…');
      api({ act: 'fare_save', items: items }).then(function (x) {
        if (!x.ok) { fareListDraw(x.msg); return; }
        if (S.me.fare) S.me.fare.pending = x.pending || []; save(); KT.draw();
        plainBox(); flash(x.msg); fareList();
      }).catch(function (e) { if (String(e && e.message) !== 'relogin') fareListDraw('つながりませんでした。電波のよい所で、もう一度「保存する」を押してください。'); });
    };
  }
  KT.fareList = fareList;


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
    h += '<button type="button" class="kt-link" id="ktRe">↻ 新しくする</button>';
    // v1.4（11/30 社長）：トップは今日の問題だけ。ほかの人を直す入口は一番下の文字のリンク（たまにしか使わないので、問題のお店で覚えた場所の下に置く）
    if (b.canFix) h += '<button type="button" class="kt-other" id="ktFix">ほかの人の時間を直すときは こちら ›</button>';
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
      (b.canFix && c.sid ? '<button type="button" class="primary kt-big" id="ktCellFix">代わりに打刻<small>押し忘れ・押し間違い</small></button>' : '') +
      '<button type="button" class="sec" id="ktCellNo">閉じる</button>';
    dialog('<div class="kt-col">' + h + '</div>');
    $('ktCellNo').onclick = closeDialog;
    var fb = $('ktCellFix'); if (fb) fb.onclick = function () { S.fx = { step: 0, q: '', no: c.sid, d: iso(today()), from: 'cell', ci: i }; fixLoad(S.fx); };
  }

  /* ---------- 管理：代わりに打刻（押し忘れ・押し間違い）　v1.4（11/30 社長）：上にオレンジの帯・下にボタン固定・説明の文はほとんど消す。1画面に収める ----------
     画面：名前（下のリンクから入ったときだけ）→ 時刻と場所 → 理由と確認。押していない欄は空のまま（触ったときだけ予定の時刻が出る） */
  function gapOf(kind, std, pin){
    if (!pin) return { c: 'miss', t: '押していない' };
    if (!std) return { c: '', t: '' };
    var d = toMin(pin) - toMin(std);
    if (kind === 'in') return d <= 0 ? { c: 'ok', t: '時間どおり' } : { c: 'ng', t: d + '分遅れ' };
    return d >= 0 ? { c: 'ok', t: '時間どおり' } : { c: 'ng', t: (-d) + '分早い' };
  }
  function fxChanged(f){ return { i: !!f.inT && f.inT !== f.baseIn, o: !!f.outT && f.outT !== f.baseOut, w: f.where !== f.baseWhere }; }
  function sheet(body, foot){
    dialog('<div class="kt-shtop"><div><b>✎ 代わりに打刻</b><small>押し忘れ・押し間違い</small></div><button type="button" class="x" id="ktCan" aria-label="やめる">×</button></div>' +
      '<div class="kt-shbody">' + body + '</div><div class="kt-shfoot">' + foot + '</div>');
    var box = $('dlgBody'); if (box) box.className = 'kt-sheet';
  }
  function fixLoad(f){
    waitDlg('読んでいます…');
    api({ act: 'fixget', no: f.no, d: f.d }).then(function (r) {
      if (!r.ok) return alertMsg(r.msg);
      f.info = r; var sd = r.plan;
      f.baseIn = r.in ? (r.in.at || r.in.pay || '') : ''; f.baseOut = r.out ? (r.out.at || r.out.pay || '') : '';
      f.inT = f.baseIn; f.outT = f.baseOut;
      // 出勤を押していない人も場所の欄を出す。最初はシフトのお店（11/30 社長）。違うお店に行っていた日だけ変える
      f.baseWhere = r.in ? (r.in.where || '') : (sd ? sd.store : ''); f.where = f.baseWhere; f.why = '';
      f.step = 1; fixDraw();
    }).catch(function (e) { if (String(e && e.message) !== 'relogin') alertMsg('つながりませんでした。'); });
  }
  function fixDraw(){
    var f = S.fx, b = S.board;
    if (!f) return closeDialog();
    if (f.step === 0) {
      var kw = (f.q || '').trim(), list = (b.people || []).filter(function (p) { return !kw || p.name.indexOf(kw) >= 0; });
      sheet('<input id="ktQ" class="kt-q" value="' + esc(kw) + '" placeholder="名前で探す"><div class="kt-pick">' +
        (list.map(function (p) { return '<button type="button" data-ktp="' + esc(p.no) + '">' + esc(p.name) + 'さん</button>'; }).join('') || '<p class="kt-hint">見つかりません</p>') + '</div>',
        '<button type="button" class="sec" id="ktCan2">やめる</button>');
      return bindFix();
    }
    var x = f.info, sd = x.plan, std = sd || {}, ch = fxChanged(f);
    // v1.5（11/30 社長）：日付は下の行に分ける（お店の名前が日付に隠れないように）
    var who = '<div class="kt-who"><span class="n">' + esc(x.name) + 'さん</span><span class="s">' + esc(sd ? sd.store : 'シフトなし') + '</span></div>' +
      (f.step === 1 ? '<div class="kt-pl"><span class="l">日付</span><input type="date" id="ktD" class="kt-tap" value="' + f.d + '" max="' + iso(today()) + '"></div>'
        // v1.5.2（11/30 社長）：理由の画面では日付は黒い字で見るだけ（間違えて変えないように。変えるときは戻る）。青い枠は理由のボタンだけ
        : '<div class="kt-pl"><span class="l">日付</span><b class="kt-dv">' + f.d.replace(/-/g, '/') + '</b></div>');
    if (f.step === 1) {
      var gi = gapOf('in', std.start, f.baseIn), go = gapOf('out', std.end, f.baseOut);
      var ed = function (id, v, c, def) { return '<span class="v ed' + (c ? ' chg' : '') + '"><input type="time" step="60" id="' + id + '" value="' + esc(v || '') + '" data-def="' + esc(def || '10:00') + '"></span>'; };
      var tt = '<div class="kt-tt"><span></span><span class="h">出勤</span><span class="h">退勤</span>' +
        '<span class="l">予定</span><span class="v kt-p">' + (hmS(std.start) || '―') + '</span><span class="v kt-p">' + (hmS(std.end) || '―') + '</span>' +
        '<span class="l">押した</span><span class="v ' + gi.c + '">' + (f.baseIn ? hmS(f.baseIn) : 'なし') + '<small>' + gi.t + '</small></span><span class="v ' + go.c + '">' + (f.baseOut ? hmS(f.baseOut) : 'なし') + '<small>' + go.t + '</small></span>' +
        '<span class="l"><b>直す</b></span>' + ed('ktIn', f.inT, ch.i, std.start) + ed('ktOut', f.outT, ch.o, std.end) + '</div>';
      var names = (x.stores || []).slice();
      if (names.indexOf(f.baseWhere) < 0) names.unshift(f.baseWhere);
      var opt = names.map(function (n) { return '<option value="' + esc(n) + '"' + (n === f.where ? ' selected' : '') + '>' + esc(n || '（場所なし）') + '</option>'; }).join('');
      var note = '';
      if (x.in && sd && x.in.where && x.in.where !== sd.store) note = '押した場所はシフトと違うお店です';
      else if (x.in && !x.in.where) note = '押したとき場所が取れませんでした';
      var needIn = ch.w && !x.in && !f.inT;
      var pl = '<div class="kt-pl"><span class="l">場所</span><select id="ktW" class="' + (ch.w ? 'chg' : '') + '">' + opt + '</select></div>' +
        (note ? '<p class="kt-hint w">' + note + '</p>' : '') + (needIn ? '<p class="kt-hint w">出勤の時刻も入れてください</p>' : '');
      var can = (ch.i || ch.o || ch.w) && !needIn;
      sheet(who + tt + pl + '<p class="kt-hint">変えた所はオレンジ</p>',
        '<button type="button" class="sec back" id="ktBack">◀ 戻る</button><button type="button" class="primary" id="ktNext"' + (can ? '' : ' disabled') + '>次へ ▶</button>');
    } else {
      var R = x.reasons || [];
      var row = function (k, a, v) { return '<div><span class="k">' + k + '</span><s>' + esc(a) + '</s> → <b>' + esc(v) + '</b></div>'; };
      var sum = '<div class="kt-sum">' + (ch.i ? row('出勤', f.baseIn ? hmS(f.baseIn) : 'なし', hmS(f.inT)) : '') + (ch.o ? row('退勤', f.baseOut ? hmS(f.baseOut) : 'なし', hmS(f.outT)) : '') +
        (ch.w ? row('場所', f.baseWhere || 'なし', f.where) : '') + '</div>';
      sheet(who + sum + '<p class="kt-ask">理由を選んでください</p><div class="kt-why">' + R.map(function (y, i) { return '<button type="button" data-kty="' + i + '" class="' + (f.why === y ? 'on' : '') + '">' + esc(y) + '</button>'; }).join('') + '</div>',
        '<button type="button" class="sec back" id="ktBack">◀ 戻る</button><button type="button" class="primary" id="ktGo"' + (f.why ? '' : ' disabled') + '>' + (f.why ? 'この時間で直す' : '理由を選ぶ') + '</button>');
    }
    bindFix();
  }
  function iso(d){ return d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8); }
  function fxEnd(){ S.fx = null; var box = $('dlgBody'); if (box) box.className = ''; }
  function bindFix(){
    var f = S.fx, on = function (id, fn) { var e = $(id); if (e) e.onclick = fn; };
    on('ktCan', function () { fxEnd(); closeDialog(); });
    on('ktCan2', function () { fxEnd(); closeDialog(); });
    on('ktBack', function () {
      if (f.step === 1 && f.from === 'cell') { fxEnd(); return cellDlg(f.ci); }
      f.step--; if (f.step === 0) f.q = ''; fixDraw();
    });
    var q = $('ktQ'); if (q) q.oninput = function () { f.q = q.value; var pos = q.selectionStart; fixDraw(); var n = $('ktQ'); n.focus(); n.setSelectionRange(pos, pos); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-ktp]'), function (x) { x.onclick = function () { f.no = x.getAttribute('data-ktp'); f.d = iso(today()); fixLoad(f); }; });
    var dd = $('ktD'); if (dd) dd.onchange = function () { if (dd.value) { f.d = dd.value; fixLoad(f); } };
    ['ktIn', 'ktOut'].forEach(function (id) {
      var e = $(id); if (!e) return;
      e.onfocus = function () { if (!e.value) e.value = e.getAttribute('data-def'); };   // 空の欄は触ったときだけ予定の時刻から回せるように
      // 時刻を決めたら（くるくるを閉じたら）反映。予定の時刻のまま閉じても「その時刻で入れる」になる（未打刻の人を予定どおりで入れるとき）
      var set = function () { var v = /^\d{1,2}:\d{2}/.test(e.value) ? e.value.slice(0, 5) : ''; var cur = id === 'ktIn' ? f.inT : f.outT; if (v === cur) return; if (id === 'ktIn') f.inT = v || f.baseIn; else f.outT = v || f.baseOut; fixDraw(); };
      e.onchange = set; e.onblur = set;
    });
    var w = $('ktW'); if (w) w.onchange = function () { f.where = w.value; fixDraw(); };
    on('ktNext', function () { f.step = 2; fixDraw(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-kty]'), function (x) { x.onclick = function () { f.why = f.info.reasons[+x.getAttribute('data-kty')]; fixDraw(); }; });
    on('ktGo', function () {
      var ch = fxChanged(f);
      waitDlg('直しています…');
      api({ act: 'fix', no: f.no, d: f.d, inT: ch.i ? f.inT : '', outT: ch.o ? f.outT : '', where: ch.w ? f.where : '', why: f.why }).then(function (r) {
        fxEnd();
        if (!r.ok) return alertMsg(r.msg);
        closeDialog(); flash(r.msg); KT.loadBoard();
      }).catch(function (e) { fxEnd(); if (String(e && e.message) !== 'relogin') alertMsg('つながりませんでした。'); });
    });
  }

  /* ---------- 右上の「未出勤◯名」（v1.7：【勤怠】16-04・66〜67回目） ----------
     管理者（シフト担当・マネージャー・社長）だけ。パルナビのどの画面にも右上に小さく出す（入口のページの上に重ねる＝中のシステムの画面でも出る）。
     数える・消すの決まりは勤怠の 未出勤.gs。出し方は点滅せず、出た瞬間（人数が増えたとき）に1回だけふわっと大きくなる（67回目）。
     一覧：［対応済み］（灰色で残り、出勤したら消える）／［シフト表で直す］（その日の日別シフトを開き、未出勤の人に赤い印＝シフトの m）。 */
  var MS = { timer: null, last: null, shown: 0, busy: false };
  function msTok(){ var v = me || (typeof loadIn === 'function' ? loadIn() : null); return v && v.tok ? v : null; }
  // 今日、勤怠の「管理のホーム」に役割がある人か（ホームで聞いた答えをスマホに残してある。シフトなどの画面ではそれを見る）
  function msMgr(){
    var v = msTok(); if (!v) return false;
    if (S.me && S.me.no === v.no) return !!S.me.role;
    try { var x = JSON.parse(localStorage.getItem(LS) || 'null'); return !!(x && x.no === v.no && x.d === today() && x.m && x.m.role); } catch (e) { return false; }
  }
  function msCss(){
    if (document.getElementById('msCss')) return;
    var s = document.createElement('style'); s.id = 'msCss';
    s.textContent =
      '#msPill{position:fixed;top:calc(6px + env(safe-area-inset-top));right:8px;z-index:25;font:inherit;font-family:var(--round);font-weight:800;font-size:13px;line-height:1;' +
      'border:2px solid #c2392b;background:#fff;color:#c2392b;border-radius:999px;padding:6px 10px;box-shadow:0 2px 8px rgba(0,0,0,.18);display:flex;gap:6px;align-items:center}' +
      '#msPill[hidden]{display:none}#msPill.gray{border-color:#9a9a9a;color:#6b6b6b}#msPill i{font-style:normal;color:#6b6b6b;font-weight:700}' +
      '#msPill.pop{animation:msPop .7s ease-out 1}' +
      '@keyframes msPop{0%{transform:scale(1)}35%{transform:scale(1.35)}100%{transform:scale(1)}}' +
      '@media (prefers-reduced-motion:reduce){#msPill.pop{animation:none}}' +
      '.ms-h{margin:0;font-family:var(--round);font-size:19px;text-align:left}.ms-h small{font-size:13px;color:var(--sub);font-weight:500;margin-left:6px}' +
      '.ms-list{display:flex;flex-direction:column;gap:8px;text-align:left;max-height:60dvh;overflow-y:auto}' +
      '.ms-row{border:2px solid #c2392b;background:#fff6f5;border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}' +
      '.ms-row.ack{border-color:#cfcfcf;background:#f2f2f2;color:#6b6b6b}' +
      '.ms-who{font-size:16px;line-height:1.35}.ms-who b{font-weight:800}.ms-who small{font-size:13px;margin-left:6px}.ms-who em{font-style:normal;font-size:12px;font-weight:800;margin-left:6px;color:#6b6b6b}' +
      '.ms-btns{display:flex;gap:8px}.ms-btns button{font:inherit;font-weight:800;font-size:15px;min-height:44px;border-radius:10px;flex:1}' +
      '.ms-btns .ok{border:2px solid #9a9a9a;background:#fff;color:#4a4a4a}.ms-btns .fix{border:2px solid #3b7bd8;background:#fff;color:#1f5fbf}' +
      '.ms-note{font-size:12px;color:var(--sub);text-align:left;margin:0;line-height:1.5}' +
      '#msPill b{font-weight:800;color:#8a2a1f}.ms-day{margin:6px 0 0;font-family:var(--round);font-size:15px;font-weight:800;color:#8a2a1f;text-align:left}' +
      '.ms-row.past{border-color:#8a2a1f;background:#fdf0ee}';
    document.head.appendChild(s);
  }
  function msPill(){
    var b = document.getElementById('msPill');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'msPill'; b.hidden = true; b.onclick = msOpen; document.body.appendChild(b); }
    return b;
  }
  function msDraw(r){
    var b = msPill();
    var n = r && r.miss ? r.miss.length : 0, a = r && r.acked ? r.acked.length : 0, p = r && r.pastN ? r.pastN : 0;
    if (!r || !r.show || (!n && !a && !p)) { b.hidden = true; MS.shown = 0; MS.shownP = 0; return; }
    b.className = (n || p) ? '' : 'gray';
    var parts = [];
    if (n) parts.push('未出勤 ' + n + '名');
    if (a) parts.push(n || p ? '<i>対応済み ' + a + '名</i>' : '対応済み ' + a + '名');
    if (p) parts.push('<b>過ぎた日 ' + p + '名</b>');
    b.innerHTML = parts.join('<i>／</i>');
    var was = b.hidden; b.hidden = false;
    if ((n || p) && (was || n > MS.shown || p > (MS.shownP || 0))) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }   // 出た瞬間・増えたときに1回だけ
    MS.shown = n; MS.shownP = p;
  }
  function msAsk(act, extra){
    var v = msTok(); if (!v || !u()) return Promise.resolve(null);
    var body = Object.assign({ act: act, tok: v.tok, fresh: 1 }, extra || {});
    return post(u(), body).then(function (r) { return r && r.ok ? r : null; });
  }
  function msLoad(freshPast){
    if (MS.busy || document.visibilityState === 'hidden') return;
    MS.busy = true;
    msAsk('miss_list', freshPast ? { freshPast: 1 } : null).then(function (r) {
      MS.busy = false;
      if (r && r.show === false) { KT.missStop(); return; }   // 管理者でない
      if (r) { MS.last = r; msDraw(r); }
    }).catch(function () { MS.busy = false; });
  }
  function msRowHTML(x, ack, past){
    if (past) return '<div class="ms-row past"><div class="ms-who"><b>' + esc(x.store) + '</b>　' + esc(x.name) + 'さん' +
      (x.start ? '<small>' + esc(hmS(x.start)) + '〜</small>' : '') + '</div></div>';
    return '<div class="ms-row' + (ack ? ' ack' : '') + '"><div class="ms-who"><b>' + esc(x.store) + '</b>　' + esc(x.name) + 'さん' +
      (x.start ? '<small>' + esc(hmS(x.start)) + '〜</small>' : '') + (ack ? '<em>対応済み</em>' : '') + '</div>' +
      '<div class="ms-btns">' + (ack ? '' : '<button type="button" class="ok" data-msa="' + esc(x.sid) + '">対応済み</button>') +
      '<button type="button" class="fix" data-msf="1">シフト表で直す</button></div></div>';
  }
  var WD = ['日', '月', '火', '水', '木', '金', '土'];
  function msDay(ymd){ var m = String(ymd).match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return esc(ymd); var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])); return Number(m[2]) + '/' + Number(m[3]) + '（' + WD[d.getDay()] + '）'; }
  function msGo(d, ids){ closeDialog(); if (typeof openApp === 'function') openApp('shift', 'v=day&d=' + encodeURIComponent(d) + '&m=' + encodeURIComponent(ids)); }
  function msList(r){
    var past = (r && r.past ? r.past : []).filter(function (x) { return x.miss && x.miss.length; });
    var n = r && r.miss ? r.miss.length : 0, a = r && r.acked ? r.acked.length : 0;
    if (!r || (!n && !a && !past.length)) {
      dialog('<p class="big">いま未出勤の人はいません</p><div class="row"><button type="button" class="primary" id="msX">閉じる</button></div>');
      document.getElementById('msX').onclick = closeDialog; return;
    }
    var h = '';
    if (n || a) {
      h += '<h2 class="ms-h">' + (n ? '未出勤 ' + n + '名' : '対応済み ' + a + '名') + '<small>今日 ' + esc(hmS(r.hm)) + ' 時点</small></h2>' +
        '<div class="ms-list">' + r.miss.map(function (x) { return msRowHTML(x, false); }).join('') + r.acked.map(function (x) { return msRowHTML(x, true); }).join('') + '</div>' +
        '<p class="ms-note">対応済み＝電話して「向かっています」のとき（出勤を押したら消えます）。休み・代わりはシフト表で直すと、ここから自動で消えます。</p>';
    }
    if (past.length) {
      h += '<h2 class="ms-h">過ぎた日 ' + r.pastN + '名<small>処理するまで出ます</small></h2><div class="ms-list">' +
        past.map(function (g, i) {
          return '<p class="ms-day">' + msDay(g.d) + '</p>' + g.miss.map(function (x) { return msRowHTML(x, false, true); }).join('') +
            '<div class="ms-btns"><button type="button" class="fix" data-msp="' + i + '">' + msDay(g.d) + 'のシフト表で直す</button></div>';
        }).join('') + '</div>' +
        '<p class="ms-note">休みだった人はシフト表で休みにしてください。来ていたのに押し忘れた人は、勤怠の打刻の直しで出勤を入れてください。どちらかをすると、ここから消えます。</p>';
    }
    h += '<div class="row"><button type="button" class="sec" id="msX">閉じる</button></div>';
    dialog(h);
    document.getElementById('msX').onclick = closeDialog;
    Array.prototype.forEach.call(document.querySelectorAll('[data-msa]'), function (bt) {
      bt.onclick = function () {
        bt.disabled = true; bt.textContent = '記録しています…';
        msAsk('miss_ack', { sid: bt.getAttribute('data-msa') }).then(function (x) { if (x) { MS.last = x; msDraw(x); msList(x); } else { bt.disabled = false; bt.textContent = '対応済み'; } })
          .catch(function () { bt.disabled = false; bt.textContent = '対応済み'; });
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-msf]'), function (bt) {
      bt.onclick = function () { msGo(r.d, r.miss.concat(r.acked).map(function (x) { return x.sid; }).join(',')); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-msp]'), function (bt) {
      bt.onclick = function () { var g = past[Number(bt.getAttribute('data-msp'))]; msGo(g.d, g.miss.map(function (x) { return x.sid; }).join(',')); };
    });
  }
  function msOpen(){
    if (MS.last) msList(MS.last);
    msAsk('miss_list', { freshPast: 1 }).then(function (r) { if (r && r.show) { MS.last = r; msDraw(r); if (!document.getElementById('dlg').hidden && document.querySelector('.ms-h, #msX')) msList(r); } }).catch(function () {});
  }
  // どの画面でも呼ぶ（ホーム・システムを開いたとき）。管理者でなければ何もしない。
  // 朝7時〜午後2時は1分ごと（今日の分）。それ以外の時間も5分ごとに聞く（過ぎた日の分は一日中出すため・v1.8）
  KT.missStart = function () {
    if (!u() || !msMgr() || MS.timer) return;
    msCss(); msPill();
    var cnt = 0;
    var tick = function (freshPast) { var t = jst(), m = t.getHours() * 60 + t.getMinutes(); if ((m >= 7 * 60 && m <= 14 * 60 + 1) || freshPast || cnt % 5 === 0) msLoad(freshPast); cnt++; };
    tick(true); MS.timer = setInterval(function () { tick(false); }, 60000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && MS.timer) tick(true); });   // シフトから戻ったら過ぎた日も読み直す
  };
  KT.missStop = function () { if (MS.timer) { clearInterval(MS.timer); MS.timer = null; } msDraw(null); };
  KT._MS = MS;   // テスト用
  KT._S = S;   // テスト用
})();
