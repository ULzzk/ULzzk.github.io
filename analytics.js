(() => {
  'use strict';
  const endpoint = 'https://ulzzk-private-analytics.omepage--nalytics.workers.dev/collect';
  const optKey = 'ulzzk-analytics-opt-out';
  const d = document, root = d.documentElement, button = d.getElementById('analytics-privacy');
  const dialog = d.getElementById('analytics-privacy-dialog');
  const toggle = d.getElementById('analytics-opt-out');
  const title = d.getElementById('analytics-privacy-title');
  const desc = d.getElementById('analytics-description');
  const label = d.getElementById('analytics-opt-label');
  const close = d.getElementById('analytics-close');
  let storageAvailable = true;
  const optedOut = () => { try { return localStorage.getItem(optKey) === '1'; } catch { storageAvailable = false; return true; } };
  const browserOptOut = () => navigator.globalPrivacyControl === true || ['1','yes'].includes(navigator.doNotTrack) || window.doNotTrack === '1';
  function sync() {
    const zh = root.lang === 'zh-CN';
    const disabled = browserOptOut() || optedOut();
    button.textContent = zh ? '隐私与匿名统计' : 'Privacy · Anonymous analytics';
    title.textContent = zh ? '访问统计与隐私' : 'Analytics & privacy';
    desc.textContent = zh ? '本站使用 Cloudflare 进行匿名访问统计，记录每日浏览和估算访客数、每次浏览时间（精确到秒）、国家或地区、来源类别及设备类型。逐条明细保留 90 天；日汇总长期保留。不保存原始 IP、完整浏览器标识或跨日个人轨迹。可在这里退出未来访问的统计；浏览器的 DNT / GPC 设置也会被尊重。' : 'This site uses Cloudflare for anonymous analytics: daily views, estimated visitors, page-view time (to the second), country or region, broad referral source and device type. Individual page-view records are retained for 90 days; daily aggregates are retained longer. Raw IP addresses, full browser identifiers and cross-day individual histories are not stored. You can opt out of future collection here. Browser DNT / GPC preferences are also respected.';
    toggle.checked = disabled;
    toggle.disabled = browserOptOut() || !storageAvailable;
    label.textContent = zh ? '不参与未来的访问统计' : 'Opt out of future analytics';
    close.textContent = zh ? '关闭' : 'Close';
  }
  if (button && dialog && toggle) {
    sync();
    button.addEventListener('click', () => {sync();dialog.showModal();});
    close.addEventListener('click', () => dialog.close());
    toggle.addEventListener('change', () => {try {localStorage.setItem(optKey,toggle.checked?'1':'0');} catch {storageAvailable=false;}sync();});
    new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['lang']});
  }
  if (location.origin !== 'https://ulzzk.github.io' || browserOptOut() || optedOut()) return;
  let source = '';
  try {if (d.referrer) source = new URL(d.referrer).hostname;} catch {}
  if (source === location.hostname) source = '';
  const send = () => {
    if (browserOptOut() || optedOut()) return;
    fetch(endpoint, {method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({source}),keepalive:true}).catch(()=>{});
  };
  if(d.visibilityState==='hidden'){
    const handler=()=>{if(d.visibilityState==='visible'){d.removeEventListener('visibilitychange',handler);send();}};
    d.addEventListener('visibilitychange',handler);
  }else send();
})();
