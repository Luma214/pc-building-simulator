// PC Building Simulator – hlavná logika (verzia 1 – 26)
{
const $ = s => document.querySelector(s);
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur = n => (Math.round(n) + '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' €';

// ---------- databáza ----------
const DB = {
  cpu: CPU.map((a,i)=>({k:'cpu',i,n:a[0],br:a[1],sock:a[2],y:a[3],m:a[4],c:a[5],t:a[6],ghz:a[7],tdp:a[8],sc:a[9],pr:a[10],ig:a[11]})),
  gpu: GPU.map((a,i)=>({k:'gpu',i,n:a[0],br:a[1],y:a[2],m:a[3],vram:a[4],tdp:a[5],sc:a[6],pr:a[7]})),
  mobo: MOBO.map((a,i)=>({k:'mobo',i,n:a[0],sock:a[1],ram:a[2],form:a[3],y:a[4],m:a[5],pr:a[6],ig:a[7],slots:a[3]=='ATX'?4:2,m2:a[4]>=2015})),
  ram: RAM.map((a,i)=>({k:'ram',i,n:a[0],type:a[1],gb:a[2],mhz:a[3],y:a[4],m:a[5],pr:a[6],mods:a[7]})),
  psu: PSU.map((a,i)=>({k:'psu',i,n:a[0],w:a[1],y:a[2],m:1,pr:a[3],q:a[4]})),
  disk: DISK.map((a,i)=>({k:'disk',i,n:a[0],type:a[1],gb:a[2],spd:a[3],y:a[4],m:a[5],pr:a[6]})),
  cool: COOL.map((a,i)=>({k:'cool',i,n:a[0],w:a[1],y:a[2],m:1,pr:a[3]})),
  case: CASE.map((a,i)=>({k:'case',i,n:a[0],form:a[1],y:a[2],m:1,pr:a[3]})),
  mon: MON.map((a,i)=>({k:'mon',i,n:a[0],inch:a[1],res:a[2],hz:a[3],y:a[4],m:1,pr:a[5]}))
};
const KN = {cpu:'Procesor',gpu:'Grafická karta',mobo:'Základná doska',ram:'RAM',psu:'Zdroj',disk:'Disk',cool:'Chladič CPU',case:'Skrinka',mon:'Monitor'};
const TL = Object.fromEntries(TOOLS.map(t=>[t[0],{id:t[0],n:t[1],pr:t[2],d:t[3],uses:t[4]}]));
const GM = GAMES.map(g=>({id:g[0],n:g[1],gb:g[2],cr:g[3],gr:g[4],y:g[5],pr:g[6]}));
const NAMES = ['Jana Kováčová','Peter Horváth','Marek Tóth','Lucia Vargová','Tomáš Baláž','Zuzana Nagyová','Martin Szabó','Ivana Molnárová','Jakub Lukáč','Dominik Kučera','Katarína Hudáková','Pán Fedor','Adam Blaško','Simona Ďuricová','Róbert Kertész','Veronika Šimková','Miro z pizzerie','Patrik Oravec'];

// ---------- stav ----------
let S, U = {v:'dielna', pc:null, scr:null, app:null, cat:'cpu', mailOpen:null, chat:null, cart:[]};
const SAVE = 'pcbs-v1';
function fresh(){
  S = {n:1, day:0, min:8*60, money:500, rep:0, inv:[], pcs:[], jobs:[], offers:[], mail:[], chats:{}, cust:{}, tools:{}, orders:[], spent:0, disc:0, discAsk:0, net:0, mon:null, hz:60, dl:{}, log:[], stats:{done:0, earned:0}};
  const me = newPC('Môj počítač','me');
  me.case = byN('case','Lacná mATX skrinka'); me.mobo = byN('mobo','ASUS P5G41T-M'); me.cpu = byN('cpu','Celeron E3400'); me.cool = byN('cool','Box chladič'); me.paste = 1;
  me.ram = [byN('ram','Kingston 2GB DDR3 1333')]; me.psu = byN('psu','Zdroj Basic 350W'); const d = byN('disk','Seagate Barracuda 500GB'); d.os = 'WinOS 7'; me.disk = [d];
  S.myPc = me.id; S.mon = byN('mon','Samsung SyncMaster 2243'); S.tut = 0; S.tf = {};
  mail('Strýko Fero','Vitaj v dielni!','Ahoj Michal,\n\nnechal som ti starú dielňu aj s mojím počítačom a 500 € do začiatku. Náradie si budeš musieť kúpiť sám – zatiaľ šrúbuj aj mincou, len to pôjde pomaly.\n\nZákazky ti chodia sem na e-mail a známi ti píšu do Správ. Diely a náradie objednávaš cez E-shop na svojom počítači – dorazia ráno. Nájom dielne je 200 € mesačne, tak sa snaž.\n\nDržím palce!\nFero');
  genOffer('virus', true);
}
function load(){ try{ const j = localStorage.getItem(SAVE); if(j){ S = JSON.parse(j); return; } }catch(e){} fresh(); }
function save(){ try{ localStorage.setItem(SAVE, JSON.stringify(S)); }catch(e){} }

// ---------- čas ----------
const START = new Date(2010,0,4);
const date = (d=S.day) => new Date(START.getFullYear(), START.getMonth(), START.getDate()+d);
const ym = () => { const d = date(); return d.getFullYear()*12 + d.getMonth(); };
const dstr = (d=S.day) => { const x = date(d); return x.getDate()+'. '+(x.getMonth()+1)+'. '+x.getFullYear(); };
const DAYS = ['Ne','Po','Ut','St','Št','Pi','So'];
const tstr = () => String(Math.floor(S.min/60)).padStart(2,'0')+':'+String(S.min%60).padStart(2,'0');
const released = d => d.y*12 + (d.m||1) - 1 <= ym();
const age = d => (ym() - (d.y*12 + (d.m||1) - 1)) / 12;
const inShop = d => released(d) && age(d) < (/^Xeon/.test(d.n||'') ? 13 : 8);
const MKT = [{k:['gpu'],a:2017*12+5,b:2018*12+5,f:1.5,n:'Kryptohorúčka: ťažiari skupujú grafiky, ceny letia hore.'},{k:['gpu'],a:2020*12+10,b:2022*12+2,f:1.8,n:'Nedostatok čipov: grafiky sú vypredané a predražené.'},{k:['ram','disk'],a:2025*12+9,b:2026*12+11,f:1.7,n:'Pamäte zdražejú: AI dátové centrá skupujú RAM a SSD.'}];
const mktF = k => { const v = ym(); const e = MKT.find(m=>m.k.includes(k) && v>=m.a && v<=m.b); return e ? e.f : 1; };
const price = d => Math.max(5, Math.round(d.pr * (/^Xeon/.test(d.n||'') ? Math.max(0.02, 1 - 0.3*age(d)) : Math.max(0.28, 1 - 0.12*age(d))) * mktF(d.k)));
const buyPrice = d => Math.round(price(d) * (1 - S.disc) * saleF(d));
const osName = () => { const v = ym(); return v >= 2021*12+9 ? 'WinOS 11' : v >= 2015*12+6 ? 'WinOS 10' : 'WinOS 7'; };
function act(min, why){
  const f = toolF();
  if (why === 'tool') min = Math.round(min * f);
  if (S.min + min > 23*60) { toast('Je neskoro. Choď spať a pokračuj ráno.'); return false; }
  S.min += min; tick(min); return true;
}
function toolF(){ return S.tools.skrut2 ? 1 : S.tools.skrut1 ? 1.6 : 3; }
function tick(min){
  // sťahovanie hier
  const mbps = NET[S.net][0], gbMin = mbps/8/1024*60;
  for (const id in S.dl){ S.dl[id] += gbMin*min; const g = GM.find(x=>x.id==id); if (S.dl[id] >= g.gb){ delete S.dl[id]; const d = myDisk(); if(d){ d.games = d.games||{}; d.games[id]=1; } note('Hra '+g.n+' je stiahnutá.'); } }
  // expres doručenia
  for (const o of S.orders) if (!o.done && o.d === S.day && o.mn <= S.min) deliver(o);
  S.orders = S.orders.filter(o=>!o.done);
}
function deliver(o){ o.done = 1; beep(SND.bell); for (const it of o.items){ if (it.t) addTool(it.t); else { const p = mk(it.k,it.i); p.nw = S.day; p.paid = it.p || buyPrice(dd(p)); S.inv.push(p); } } note('Kuriér priniesol balík ('+o.items.length+' ks).'); }
function addTool(id){ const t = TL[id]; S.tools[id] = (S.tools[id]||0) + (t.uses||1); }
function useTool(id){ if (!S.tools[id]) return false; if (TL[id].uses){ S.tools[id]--; if(!S.tools[id]) delete S.tools[id]; } return true; }

// ---------- diely a PC ----------
function mk(k,i,b=0){ return {u:S.n++, k, i, b}; }
function byN(k,n){ return mk(k, DB[k].findIndex(d=>d.n===n)); }
const dd = p => DB[p.k][p.i];
function newPC(nm, own){ const pc = {id:S.n++, nm, own, case:null, mobo:null, cpu:null, cool:null, gpu:null, psu:null, ram:[], disk:[], paste:0, dust:0}; S.pcs.push(pc); return pc; }
const pcById = id => S.pcs.find(p=>p.id==id);
const myPc = () => pcById(S.myPc);
const myDisk = () => { const p = myPc(); return p && osDisk(p); };
const osDisk = pc => { const b = pc.disk.find(d=>d.u===pc.bootU && d.os && !d.b); return b || pc.disk.find(d=>d.os && !d.b); };
const ramGb = pc => pc.ram.reduce((a,p)=>a+dd(p).gb,0);
const ramMods = pc => pc.ram.reduce((a,p)=>a+dd(p).mods,0);
const need = pc => (pc.cpu?dd(pc.cpu).tdp:0) + (pc.gpu?dd(pc.gpu).tdp:0) + 70;
const allParts = pc => [pc.case,pc.mobo,pc.cpu,pc.cool,pc.gpu,pc.psu,...pc.ram,...pc.disk].filter(Boolean);
const pcValue = pc => allParts(pc).reduce((a,p)=>a + (p.b?0:price(dd(p))), 0);
function igScore(pc){ const c = pc.cpu && dd(pc.cpu); if (c && c.ig) return 20 + Math.max(0,c.y-2010)*14; if (pc.mobo && dd(pc.mobo).ig) return 15; return 0; }
function cpuScore(pc){ if(!pc.cpu) return 0; const c = dd(pc.cpu); let s = c.sc;
  if (!pc.cool || dd(pc.cool).w < c.tdp) s *= 0.72; if (pc.dust > 60) s *= 0.85; const d = osDisk(pc); if (d && d.vir) s *= Math.max(0.5, 1 - d.vir*0.04);
  const r = ramGb(pc); if (r < 4) s *= 0.75; if (pc.own==='me') s *= ({usp:0.85,vyv:1,vyk:1.06})[S.pw||'vyv']; if (pc.xmp && pc.ram.length && dd(pc.ram[0]).mhz >= 1600) s *= 1.05; if (pc.oc && unlocked(c)) s *= 1 + pc.oc*0.06; s *= wearF(pc.cpu); return Math.round(s); }
const unlocked = c => /\dK$|^Ryzen (?!.*X3D)|^FX-|Phenom II|G3258/.test(c.n);
const gpuScore = pc => { if (!(pc.gpu && !pc.gpu.b)) return igScore(pc); const d = osDisk(pc); return Math.round(dd(pc.gpu).sc * (d && d.drv !== pc.gpu.i ? 0.55 : 1) * wearF(pc.gpu)); };
const points = pc => Math.round(gpuScore(pc)*8 + cpuScore(pc)*5 + Math.min(ramGb(pc),32)*12);
const hasVideo = pc => pc.gpu ? !pc.gpu.b : (pc.cpu && dd(pc.cpu).ig) || (pc.mobo && dd(pc.mobo).ig);

// kompatibilita: vracia text chyby alebo ''
function compat(pc, p){
  const d = dd(p);
  if (p.k==='case') return pc.case ? 'Skrinka už je.' : '';
  if (!pc.case) return 'Najprv vlož diely do skrinky.';
  if (p.k==='mobo'){ if (pc.mobo) return 'Doska už je vložená.'; if (pc.case && dd(pc.case).form==='mATX' && d.form==='ATX') return 'ATX doska sa nezmestí do mATX skrinky.'; return ''; }
  if (p.k==='psu') return pc.psu ? 'Zdroj už je.' : '';
  if (p.k==='disk'){ if (pc.disk.length>=4) return 'Viac diskov sa nezmestí.'; if (d.type==='NVMe' && !(pc.mobo && dd(pc.mobo).m2)) return 'Doska nemá M.2 slot pre NVMe disk.'; return ''; }
  if (!pc.mobo) return 'Najprv vlož základnú dosku.';
  const mb = dd(pc.mobo);
  if (p.k==='cpu'){ if (pc.cpu) return 'Procesor už je.'; if (d.sock!==mb.sock) return 'Iná pätica: procesor '+d.sock+', doska '+mb.sock+'.'; return ''; }
  if (p.k==='cool'){ if (pc.cool) return 'Chladič už je.'; if (!pc.cpu) return 'Najprv vlož procesor.'; return ''; }
  if (p.k==='ram'){ if (d.type!==mb.ram) return 'Doska berie '+mb.ram+', toto je '+d.type+'.'; if (ramMods(pc)+d.mods > mb.slots) return 'Doska má len '+mb.slots+' sloty na RAM.'; return ''; }
  if (p.k==='gpu') return pc.gpu ? 'Grafika už je.' : '';
  return 'Toto sa do PC nedáva.';
}
const SLOT_MIN = {case:5,mobo:30,cpu:10,cool:10,ram:3,gpu:8,psu:15,disk:8};
function install(pc, u){
  const p = S.inv.find(x=>x.u==u); if (!p) return;
  const c = compat(pc,p); if (c) return toast(c);
  if (!act(SLOT_MIN[p.k], 'tool')) return;
  S.inv = S.inv.filter(x=>x!==p);
  let esd = false; if (!S.tools.naramok && ['cpu','ram','gpu','mobo'].includes(p.k) && Math.random() < 0.03){ p.b = 1; esd = true; }
  if (p.k==='ram') pc.ram.push(p); else if (p.k==='disk') pc.disk.push(p); else pc[p.k] = p;
  U.pop = p.k; closeSheet(); render(); beep([[520,0.03],[880,0.05]]);
  if (esd) sheet('<h3>Statický výboj!</h3><p>Pri montáži si sa dotkol dielu a statická elektrina poškodila <b>'+esc(dd(p).n)+'</b>.</p><p class="mute">Nabudúce sa tomu vyhneš antistatickým náramkom (E-shop → Náradie, 8 €). Diel môžeš skúsiť reklamovať v Sklade, ak je nový.</p><button data-a="close">Rozumiem</button>'); else toast('Vložené: '+dd(p).n);
}
function remove(pc, slot, u, now){
  const el = !now && typeof document!=='undefined' && document.querySelector('.rig .bp-'+slot);
  if (el && !(slot==='mobo' && (pc.cpu||pc.ram.length||pc.gpu)) && !(slot==='cpu' && pc.cool) && slot!=='case'){ closeSheet(); el.classList.add('out','out-'+slot); return setTimeout(()=>remove(pc, slot, u, 1), 380); }
  let p;
  if (slot==='ram'||slot==='disk'){ p = pc[slot].find(x=>x.u==u); } else p = pc[slot];
  if (!p) return;
  if (slot==='mobo' && (pc.cpu||pc.ram.length||pc.gpu)) return toast('Najprv vyber procesor, RAM a grafiku z dosky.');
  if (slot==='cpu' && pc.cool) return toast('Najprv dole chladič.');
  if (slot==='case' && allParts(pc).length>1) return toast('Najprv vyber všetky diely zo skrinky.');
  if (!act(SLOT_MIN[slot], 'tool')) return;
  if (slot==='ram'||slot==='disk') pc[slot] = pc[slot].filter(x=>x!==p); else pc[slot] = null;
  if (slot==='cool') pc.paste = 0;
  S.inv.push(p); closeSheet(); toast('Vybraté: '+dd(p).n+(slot==='cool'?' (stará pasta je preč)':'')); render();
}

// ---------- oprava dielov a vlastný e-shop ----------
const REP = {psu:0.6, gpu:0.4, mobo:0.35, disk:0.15, ram:0.1, cpu:0.05};
function repairPart(u){ const p = S.inv.find(x=>x.u==u); if (!p) return; if (!S.tools.spajk) return toast('Potrebuješ spájkovačku (E-shop → Náradie).');
  const k = p.k, ch = REP[k];
  runTask({title:'Oprava: '+dd(p).n, min:60, lines:({psu:['Otváram zdroj…','Hľadám nafúknuté kondenzátory…','Vymieňam kondenzátor…','Skúšam zdroj…'], gpu:['Rozoberám grafiku…','Mením teplovodivú pastu a pady…','Kontrolujem napájanie čipu…','Skúšam kartu…'], mobo:['Hľadám poškodenú stopu…','Kontrolujem kondenzátory pri pätici…','Spájkujem…','Skúšam dosku…']}[k]||['Rozoberám diel…','Hľadám chybu…','Skúšam opravu…','Testujem…']),
    done:()=>{ if (Math.random() < ch){ p.b = 0; beep(SND.cash); sheet('<h3>Oprava sa podarila!</h3><p>'+esc(dd(p).n)+' opäť funguje. Hodnota '+eur(price(dd(p)))+'.</p><button data-a="close">Super</button>'); } else { beep(SND.err); sheet('<h3>Oprava sa nepodarila</h3><p>'+esc(dd(p).n)+' sa nedá zachrániť'+(k==='disk'?' (a dáta sú preč)':'')+'. Šanca na opravu tohto dielu je asi '+Math.round(ch*100)+' %.</p><button data-a="close">OK</button>'); } }}); }
function listSheet(u){ const p = S.inv.find(x=>x.u==u); const base = price(dd(p));
  sheet('<h3>Predaj v tvojom e-shope</h3><p><b>'+esc(dd(p).n)+'</b><br><span class="mute">Bežná cena v obchodoch: '+eur(base)+'</span></p><div class="skipg">'+[[0.9,'Pod cenou','predá sa rýchlo'],[1,'Bežná cena','normálne'],[1.15,'+15 %','pomalšie'],[1.3,'+30 %','len občas']].map(([f,t,n])=>'<button data-a="list2" data-x="'+u+'" data-y="'+Math.round(base*f)+'"><b>'+t+' – '+eur(base*f)+'</b><span>'+n+'</span></button>').join('')+'</div>'+(p.list?'<button class="r" data-a="list2" data-x="'+u+'" data-y="0">Stiahnuť z predaja</button> ':'')+'<button data-a="close">Zavrieť</button>'); }
function eshopSales(L){ const b = S.biz||{}; if (!b.esh) return; let n = 0, sum = 0;
  for (const p of [...S.inv]) if (p.list && !p.b){ const f = p.list / Math.max(1, price(dd(p))); const ch = Math.max(0.03, 0.55 - (f-0.9)*1.2) * (b.emp && b.emp.spravca ? 1.4 : 0.8);
    if (Math.random() < ch){ S.money += p.list; S.stats.earned += p.list; sum += p.list; n++; S.inv = S.inv.filter(x=>x!==p); } }
  if (n) L.push('Tvoj e-shop predal '+n+' ks tovaru za '+eur(sum)+'.'); }

// ---------- montáž po krokoch ----------
const ASM_IN = {cpu:['Zdvihni páčku pätice','Vlož procesor – trojuholník do rohu','Sklop a zaisti páčku'], cool:['Polož chladič na procesor','Dotiahni skrutky krížom','Zapoj ventilátor do CPU_FAN'], ram:['Otvor západky slotu','Zarovnaj výrez a zasuň modul','Zatlač, kým nezacvakne'], gpu:['Vyber záslepky zo skrinky','Zasuň kartu do PCIe slotu','Priskrutkuj kartu','Zapoj napájanie PCIe'], psu:['Vlož zdroj ventilátorom dole','Priskrutkuj zdroj','Zapoj 24-pin a CPU 8-pin'], mobo:['Naskrutkuj distančné stĺpiky','Polož dosku na stĺpiky','Priskrutkuj dosku','Zapoj predný panel a USB'], disk:['Vlož disk do šachty / M.2','Priskrutkuj ho','Zapoj dátový a napájací kábel'], case:['Polož skrinku na stôl','Odskrutkuj bočnicu']};
const ASM_OUT = {cpu:['Zdvihni páčku pätice','Opatrne vyber procesor'], cool:['Odpoj ventilátor','Povoľ skrutky','Zlož chladič a utri pastu'], ram:['Otvor západky','Vytiahni modul'], gpu:['Odpoj napájanie','Odskrutkuj kartu','Stlač poistku a vytiahni kartu'], psu:['Odpoj káble zo zdroja','Odskrutkuj zdroj','Vyber zdroj'], mobo:['Odpoj predný panel a káble','Odskrutkuj dosku','Vyber dosku'], disk:['Odpoj káble','Odskrutkuj a vyber disk'], case:['Odlož prázdnu skrinku']};
function asmStart(mode, k, u){
  const pc = pcById(U.pc);
  if (mode==='in'){ const p = S.inv.find(x=>x.u==u); if (!p) return; const c = compat(pc,p); if (c) return toast(c); k = p.k; }
  else { if (k==='mobo' && (pc.cpu||pc.ram.length||pc.gpu)) return toast('Najprv vyber procesor, RAM a grafiku z dosky.'); if (k==='cpu' && pc.cool) return toast('Najprv dole chladič.'); if (k==='case' && allParts(pc).length>1) return toast('Najprv vyber všetky diely zo skrinky.'); }
  const min = Math.round(SLOT_MIN[k]*toolF()); if (S.min + min > 23*60) return toast('Je neskoro. Choď spať a pokračuj ráno.');
  const steps = (mode==='in'?ASM_IN:ASM_OUT)[k];
  if (S.fast || steps.length < 2){ return mode==='in' ? install(pc, u) : remove(pc, k, u); }
  U.asm = {mode, k, u, steps, done:0, order: steps.map((_,i)=>i).sort(()=>Math.random()-0.5), err:0};
  asmRender();
}
function asmIco(t){ return SV(/skrut|Odskrut|Priskrut|Dotiahni|Povoľ/i.test(t) ? '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>' : /Zapoj|Odpoj|kábel|káble|napájanie|24-pin|CPU_FAN|panel/i.test(t) ? '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>' : /páčk|západk|poistk/i.test(t) ? '<path d="M4 20h16M7 20V10l10-6"/>' : /Zatlač|Zasuň|Vlož|Polož|Zarovnaj|Sklop/i.test(t) ? '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>' : '<path d="M12 20V8M6 14l6-6 6 6M4 4h16"/>'); }
function asmRender(){ const a = U.asm, pc = pcById(U.pc);
  const p = a.mode==='in' ? S.inv.find(x=>x.u==a.u) : (a.k==='ram'||a.k==='disk' ? (pc[a.k].find(x=>x.u==a.u)||pc[a.k][0]) : pc[a.k]);
  const nm = p ? dd(p).n : KN[a.k];
  sheet('<div class="asm"><div class="asmh"><div class="asmimg">'+(p?prodImg(dd(p)):'')+'</div><div><small>'+(a.mode==='in'?'MONTÁŽ':'DEMONTÁŽ')+' · krok '+Math.min(a.done+1,a.steps.length)+' z '+a.steps.length+'</small><h3>'+esc(nm)+'</h3><p class="mute">Ťukaj kroky v správnom poradí. Chyba ťa zdrží o 2 minúty.</p></div></div>'
   +'<div class="asmseg">'+a.steps.map((_,i)=>'<i class="'+(i<a.done?'ok':i===a.done?'cur':'')+'"></i>').join('')+'</div>'
   +(a.done?'<div class="asmdone">'+a.steps.slice(0,a.done).map((t,i)=>'<div class="asmok'+(i===a.done-1?' new':'')+'">'+SV('<path d="M5 12l5 5L20 7"/>')+'<span>'+esc(t)+'</span></div>').join('')+'</div>':'')
   +'<div class="asmg">'+a.order.filter(i=>i>=a.done).map(i=>'<button class="asmb" data-a="asmstep" data-x="'+i+'">'+asmIco(a.steps[i])+'<span>'+esc(a.steps[i])+'</span></button>').join('')+'</div>'
   +'<button class="asmc" data-a="asmcancel">Zrušiť</button></div>'); }
function asmStep(i, el){
  const a = U.asm; if (!a || a.busy) return;
  if (+i !== a.done){ a.err++; S.min += 2; if (el){ el.classList.add('shake','bad'); setTimeout(()=>el.classList.remove('shake','bad'), 450); } if (navigator.vibrate) navigator.vibrate(60); toast('Najprv: '+a.steps[a.done]+' (+2 min)'); beep(SND.err); return; }
  a.done++; beep([[1200,0.04]]); a.busy = 1; if (el) el.classList.add('hit');
  setTimeout(()=>{ a.busy = 0; if (U.asm !== a) return;
    if (a.done >= a.steps.length){ const pc = pcById(U.pc); U.asm = null; closeSheet(); U.pop = a.k; if (a.mode==='in') install(pc, a.u); else remove(pc, a.k, a.u); return; }
    asmRender(); }, 230);
}

// ---------- spustenie PC ----------
const CODES = {psu:'-- (žiadne napätie)',mobo:'00',cpu:'C1',ram:'55',gpu:'d6',disk:'A2'};
function boot(pc){
  const L = [], post = S.tools.postkarta;
  const bad = k => { const p = k==='ram' ? pc.ram.find(x=>x.b) : pc[k]; return p && p.b; };
  if (!pc.case) return {st:'err', msg:'Bez skrinky nemáš ani tlačidlo napájania.'};
  if (!pc.psu) return {st:'err', msg:'Žiadna reakcia – v PC nie je zdroj.'};
  if (pc.psu.b) return {st:'err', msg:'Stláčaš tlačidlo… nič. Ani ventilátor sa nepohne.', code:CODES.psu, part:'psu'};
  if (!pc.mobo) return {st:'err', msg:'Zdroj cvakne, ale nič sa nedeje – chýba základná doska.'};
  if (pc.mobo.b) return {st:'err', msg:'Ventilátory sa roztočia, monitor ostane čierny.', code:CODES.mobo, part:'mobo'};
  if (!pc.cpu) return {st:'err', msg:'Ventilátory sa točia, monitor čierny. Chýba procesor!'};
  if (pc.cpu.b) return {st:'err', msg:'Ventilátory sa točia, monitor čierny, nič nepípa.', code:CODES.cpu, part:'cpu'};
  if (!pc.cool) return {st:'err', msg:'PC naskočí a po 4 sekundách zhasne – procesor nemá chladič!'};
  if (!pc.ram.length) return {st:'err', msg:'Dlhé opakované pípanie – v PC nie je RAM.'};
  if (bad('ram')) return {st:'err', msg:'Dlhé opakované pípanie. Niečo s pamäťou?', code:CODES.ram, part:'ram'};
  if (!hasVideo(pc)) return {st:'err', msg:pc.gpu ? 'Jedno dlhé a tri krátke pípnutia, obraz nejde.' : 'Pípne a monitor je čierny – PC nemá grafiku a procesor nemá integrovanú.', code:pc.gpu?CODES.gpu:null, part:pc.gpu?'gpu':null};
  const c = dd(pc.cpu);
  L.push('MegaBIOS v'+(2+Math.max(0,c.y-2008))+'.0', 'CPU: '+c.n+' @ '+c.ghz+' GHz', 'RAM: '+ramGb(pc)+' GB '+dd(pc.mobo).ram+' OK', 'Grafika: '+(pc.gpu?dd(pc.gpu).n:'integrovaná'));
  pc.disk.forEach((d,i)=>L.push('Disk '+(i+1)+': '+(d.b?'NEODPOVEDÁ':dd(d).n)));
  const hot = !pc.paste || pc.dust>=70 || dd(pc.cool).w < c.tdp*0.75;
  if (hot) return {st:'hot', L, msg:'Teplota CPU: '+R(94,101)+' °C! Počítač sa po chvíli sám vypol. '+(!pc.paste?'Chýba teplovodivá pasta?':pc.dust>=70?'Je plný prachu.':'Chladič je naň slabý.')};
  if (!pc.disk.length) return {st:'bios', L, msg:'Nenašlo sa žiadne zariadenie na spustenie (No bootable device).'};
  if (pc.disk.every(d=>d.b)) return {st:'bios', L, msg:'Disk nereaguje (cvaká).', code:CODES.disk, part:'disk'};
  if (!osDisk(pc)) return {st:'noos', L, msg:'Operačný systém sa nenašiel.'};
  return {st:'desk', L};
}
function postCode(r){ return S.tools.postkarta && r.code ? '\n\nPOST karta ukazuje kód '+r.code+' → '+({psu:'zdroj',mobo:'základná doska',cpu:'procesor',ram:'RAM',gpu:'grafická karta',disk:'disk'}[r.part])+' je chybný.' : (r.code ? '\n\nTip: POST karta by ti presne ukázala chybný diel.' : ''); }

// ---------- zákazky ----------
function relList(k, f=()=>1){ return DB[k].filter(d=>released(d) && f(d)); }
function randomPC(own, maxAge=6){
  const cpus = relList('cpu', d=>age(d) <= maxAge && age(d) >= 0.2); const c = pick(cpus.length?cpus:relList('cpu'));
  const mbs = relList('mobo', d=>d.sock===c.sock); const mb = pick(mbs.length?mbs:DB.mobo.filter(d=>d.sock===c.sock));
  const pc = newPC('', own);
  const cs = relList('case', d=>age(d) <= maxAge+4 && (mb.form!=='ATX' || d.form==='ATX')); pc.case = mk('case', (cs.length ? pick(cs) : DB.case.find(d=>released(d) && (mb.form==='mATX' || d.form==='ATX'))).i);
  pc.mobo = mk('mobo', mb.i); pc.cpu = mk('cpu', c.i);
  const cl = relList('cool', d=>d.w >= c.tdp), clr = cl.filter(d=>age(d) <= maxAge+3); pc.cool = mk('cool', (clr.length ? pick(clr) : cl[0]||DB.cool[2]).i); pc.paste = 1;
  const rs = relList('ram', d=>d.type===mb.ram); const r = rs.length ? rs[Math.min(rs.length-1, R(Math.max(0,rs.length-3), rs.length-1))] : DB.ram.find(d=>d.type===mb.ram);
  pc.ram = [mk('ram', r.i)];
  if (!(c.ig||mb.ig) || Math.random()<0.65){ const gs = relList('gpu', d=>Math.abs(d.y-c.y)<=2); pc.gpu = mk('gpu', pick(gs.length?gs:relList('gpu')).i); }
  const ps = relList('psu', d=>d.w >= need(pc)), psr = ps.filter(d=>age(d) <= maxAge+3 && d.w <= need(pc)*2.2+150); pc.psu = mk('psu', (psr.length ? pick(psr) : ps[0]||DB.psu[DB.psu.length-1]).i);
  const ds = relList('disk', d=>d.type!=='NVMe' || mb.m2); const d = mk('disk', pick(ds).i); d.os = osName(); d.drv = pc.gpu ? pc.gpu.i : null; d.apps = {prehliadac:1}; pc.disk = [d];
  pc.dust = R(5,35); wearInit(pc); return pc;
}
const SYMPT = {psu:'Počítač sa vôbec nezapne, ani nebliká.',ram:'Pri zapnutí stále pípa a nič neukáže.',gpu:'Zapne sa, ventilátory idú, ale monitor je čierny.',disk:'Počítač píše, že nenašiel disk. Asi mi odišli aj fotky…'};
function genOffer(type, first, walk){
  const rep = S.rep;
  if (walk && (!type || type==='skola')){ const t = ['virus','virus','os','dust','broken','broken','apps']; if (rep>=3) t.push('upg'); if (rep>=6) t.push('build'); type = pick(t); }
  if (!type){ const t = ['virus','virus','os','dust','broken','broken']; if (rep>=3) t.push('upg','upg'); if (rep>=6) t.push('build','build'); if (rep>=1) t.push('skola'); t.push('apps'); type = pick(t); }
  const known = Object.keys(S.cust).filter(n=>S.cust[n].ok>0);
  const back = !first && known.length && Math.random()<0.45;
  const cust = type==='skola' ? pick(STUD) : back ? pick(known) : pick(NAMES.filter(n=>!S.cust[n]) .concat(NAMES).slice(0,40));
  const o = {id:S.n++, type, cust, via: walk?'walk':back?'chat':'mail', exp:S.day+(walk?0:2), fee:0};
  const bonus = 1 + Math.min(0.3, Math.max(0,rep)*0.02);
  let pc = null, txt='';
  if (type==='skola'){ o.via = 'chat'; const w = {kind:pick(['prezentáciu','web']), st:pick(['jednoduchý','moderný','farebný']), len:pick(['krátky','podrobný']), img:pick(['s obrázkami','bez obrázkov'])}; o.want = w; o.fee = R(10,40);
    txt = 'Ahoj, robím do školy '+(w.kind==='web'?'webovú stránku':'prezentáciu')+' o počítačoch. Potreboval by som, aby si mi ju spravil. Štýl '+w.st+', obsah '+w.len+', '+w.img+'. Dám ti '+o.fee+' €, platí?'; }
  if (type!=='build' && type!=='skola'){ pc = randomPC('cust'); pc.nm = 'PC – '+cust; S.pcs = S.pcs.filter(p=>p!==pc); }
  if (type==='virus'){ osDisk(pc).vir = R(4,12); o.fee = R(25,40); txt = 'Počítač je strašne pomalý, vyskakujú reklamy a antivírus som nikdy nemal. Vedeli by ste ho vyčistiť?'; }
  if (type==='apps'){ const need = [...APPS].sort(()=>Math.random()-0.5).slice(0,R(2,3)).filter(a=>a.id!=='drv' || pc.gpu); o.need = need.map(a=>a.id); for (const a of need) delete pc.disk[0].apps[a.id]; if (pc.gpu) pc.disk[0].drv = null; o.fee = R(20,35)+need.length*5; txt = 'Kúpil som si počítač, ale nič v ňom nie je. Nainštalujte mi prosím: '+need.map(a=>a.n).join(', ')+'.'; }
  if (type==='os'){ pc.disk[0].os = null; o.fee = R(35,50); txt = 'Po aktualizácii sa mi systém už nespustí, píše, že nenašiel operačný systém. Treba preinštalovať.'; }
  if (type==='dust'){ pc.dust = R(80,95); pc.paste = 0; o.fee = R(30,45); txt = 'Počítač sa po chvíli sám vypína a strašne hučí. Asi sa prehrieva.'; }
  if (type==='broken'){ const opts = ['psu','ram','disk']; if (pc.gpu) opts.push('gpu'); const k = pick(opts); const p = k==='ram'?pc.ram[0]:k==='disk'?pc.disk[0]:pc[k]; p.b = 1; if (k==='disk') p.os = null;
    o.part = k; o.fee = R(35,55); o.parts = Math.round(price(dd(p))*1.15); txt = SYMPT[k]+' Opravte mi to prosím, nový diel zaplatím.'; }
  if (type==='upg'){ if (Math.random()<0.6 || !pc.gpu){ const cur = gpuScore(pc); const tgt = Math.round(Math.max(cur*1.6, cur+60)); const cand = relList('gpu', d=>d.sc>=tgt && inShop(d)).sort((a,b)=>price(a)-price(b))[0];
      if (!cand) return genOffer('virus'); o.what='gpu'; o.tgt = tgt; o.fee = R(10,25); o.budget = Math.round(buyPrice(cand)*1.2 + 40); txt = 'Chcem si zahrať novšie hry. Dajte mi výkonnejšiu grafiku (aspoň skóre '+tgt+'). Celkovo môžem dať '+eur(o.budget)+' aj s prácou.'; }
    else { const mb = dd(pc.mobo); const tgt = Math.min(ramGb(pc)*2, mb.ram==='DDR3'?16:32); const cand = relList('ram', d=>d.type===mb.ram && d.gb>=tgt && d.mods<=mb.slots).sort((a,b)=>price(a)-price(b))[0];
      if (!cand || tgt<=ramGb(pc)) return genOffer('dust'); o.what='ram'; o.tgt = tgt; o.fee = R(10,20); o.budget = Math.round(buyPrice(cand)*1.2 + 25); txt = 'Počítač mi seká pri viacerých programoch. Chcem viac RAM – aspoň '+tgt+' GB. Dám '+eur(o.budget)+' aj s prácou.'; } }
  if (type==='build'){ const B = R(5,16)*100; const g = relList('gpu', d=>inShop(d) && buyPrice(d)<=B*0.33).sort((a,b)=>b.sc-a.sc)[0]; const c = relList('cpu', d=>inShop(d) && buyPrice(d)<=B*0.2).sort((a,b)=>b.sc-a.sc)[0];
    o.budget = B; o.fee = R(30,60); o.tgt = Math.round(((g?g.sc:40)*8 + (c?c.sc:60)*5 + 8*12) * 0.8); txt = 'Chcel by som nový herný počítač na mieru do '+eur(B)+'. Nech má v benchmarku aspoň '+o.tgt+' bodov. Systém nainštalovaný, prosím.'; }
  if (type!=='skola') o.fee = Math.round(o.fee*bonus); o.txt = txt; o.pc = pc; o.due = R(2,4);
  S.offers.push(o);
  if (o.via==='walk'){ const base = o.fee; S.walk = {id:o.id, base, cur:base, max:Math.round(base*(1.12+Math.random()*0.45)), pat:R(1,3), log:[{me:0,t:'Dobrý deň! '+txt}], end:0}; return; }
  if (o.via==='mail') mail(cust, {apps:'Inštalácia programov',skola:'Škola',virus:'Pomalý počítač',os:'Nespustí sa systém',dust:'PC sa vypína',broken:'Pokazený počítač',upg:'Vylepšenie PC',build:'Nový počítač na mieru'}[type], txt, o.id);
  else chat(cust, (type==='skola'?'':'Čau, to som zas ja! ')+txt, o.id);
}
function mail(from, subj, body, offer){ S.mail.unshift({id:S.n++, from, subj, body, offer, day:S.day, read:0}); }
function chat(name, t, offer){ S.chats[name] = S.chats[name]||{m:[],read:0}; S.chats[name].m.push({me:0,t,offer}); S.chats[name].read = 0; }
const offerById = id => S.offers.find(o=>o.id==id);
function accept(id, when){
  const o = offerById(id); if (!o || o.state) return;
  o.state = 'acc'; const pc = o.type==='skola' ? {id:null} : o.pc || newPC('Zostava – '+o.cust,'cust');
  const busy = o.via==='chat' && when!=='zajtra' && o.type!=='skola' && o.type!=='build' && Math.random()<0.3; if (busy) when = 'zajtra';
  if (o.pc){ pc.own='cust'; if (when==='zajtra') o.arr = S.day+1; else S.pcs.push(pc); }
  if (o.type!=='skola') pc.nm = (o.type==='build'?'Zostava – ':'PC – ')+o.cust;
  const job = {id:S.n++, type:o.type, cust:o.cust, pc:pc.id, want:o.want, need:o.need, tries:0, fee:o.fee, budget:o.budget||0, parts:o.parts||0, tgt:o.tgt||0, what:o.what, part:o.part, due:S.day+o.due+(when==='zajtra'?1:0), arr:o.arr, txt:o.txt};
  if (o.arr) { job.wait = pc; }
  S.jobs.push(job); S.cust[o.cust] = S.cust[o.cust]||{ok:0,bad:0};
  if (o.via==='chat'){ S.chats[o.cust].m.push({me:1, t: o.type==='skola' ? 'Platí, spravím ti to. Ozvem sa.' : busy ? 'Jasné, prines ho dnes, pozriem sa naň.' : when==='zajtra' ? 'Jasné, prines ho zajtra ráno.' : 'Jasné, prines ho dnes, pozriem sa naň.'}); if (busy) S.chats[o.cust].m.push({me:0, t:'Dnes to nestihnem, som v robote do večera. Prinesiem ti ho zajtra ráno, dobre?'}); else if (o.type!=='skola') S.chats[o.cust].m.push({me:0, t: pick(['Super, ďakujem!','Paráda, idem za tebou.','Ďakujem, si zlatý.'])}); }
  toast(o.type==='skola' ? 'Prácu spravíš v programe Kancelária na svojom PC.' : busy ? 'Zákazník dnes nemôže – príde zajtra ráno.' : o.arr ? 'Zákazník príde zajtra ráno.' : 'Zákazka prijatá – PC je v dielni.'); render();
}
function decline(id){ const o = offerById(id); if (!o) return; o.state='dec'; if (o.via==='chat'){ S.chats[o.cust].m.push({me:1,t:'Prepáč, teraz nestíham. Ozvi sa inokedy.'}); S.chats[o.cust].m.push({me:0,t:pick(['Jasné, nevadí. Ozvem sa nabudúce.','Ok, skúsim to inde, ale nabudúce ti napíšem.','Rozumiem, žiadny stres.'])}); } render(); }
function checkJob(j, pc){
  const r = boot(pc);
  if (j.type==='build' && pc.case==null) return 'PC nie je poskladané.';
  if (allParts(pc).some(p=>p.b)) return 'V PC je stále pokazený diel.';
  if (r.st!=='desk') return 'PC sa nespustí do systému: '+r.msg;
  const d = osDisk(pc);
  if (j.type==='apps'){ const miss = j.need.filter(a=>!(d.apps||{})[a] && !(a==='drv' && d.drv===(pc.gpu&&pc.gpu.i))); if (miss.length) return 'Chýba nainštalovať: '+miss.map(a=>APPS.find(x=>x.id===a).n).join(', ')+'.'; }
  if (pc.gpu && d.drv !== pc.gpu.i && (j.type==='upg' || j.type==='build' || j.type==='broken')) return 'Grafika nemá nainštalované ovládače – zákazník by mal nízky výkon.';
  if (j.type==='virus' && d.vir) return 'Na disku sú stále vírusy ('+d.vir+').';
  if (j.type==='dust' && (pc.dust>30 || !pc.paste)) return 'PC je stále zaprášené alebo bez novej pasty.';
  if (need(pc) > dd(pc.psu).w) return 'Zdroj je slabý – pri záťaži by PC vypadlo (treba ~'+need(pc)+' W).';
  if (j.type==='upg' && j.what==='gpu' && gpuScore(pc) < j.tgt) return 'Grafika nemá požadované skóre '+j.tgt+'.';
  if (j.type==='upg' && j.what==='ram' && ramGb(pc) < j.tgt) return 'PC nemá aspoň '+j.tgt+' GB RAM.';
  if (j.type==='build' && points(pc) < j.tgt) return 'Benchmark má '+points(pc)+' bodov, zákazník chce '+j.tgt+'.';
  return '';
}
function handOver(jid){
  const j = S.jobs.find(x=>x.id==jid), pc = pcById(j.pc); const err = checkJob(j, pc);
  if (err) return sheet('<h3>Zákazník by nebol spokojný</h3><p>'+esc(err)+'</p><button data-a="close">Rozumiem</button>');
  const pay = j.type==='build'||j.type==='upg' ? j.budget + Math.round(j.fee) : j.fee + j.parts;
  S.money += pay; S.stats.earned += pay; S.stats.done++; setTimeout(ach,0); beep(SND.cash); S.rep += 2; S.cust[j.cust].ok++;
  S.pcs = S.pcs.filter(p=>p!==pc); S.jobs = S.jobs.filter(x=>x!==j); if (U.pc==pc.id) U.pc = null; U.v='dielna';
  sheet('<h3>Zákazník je spokojný!</h3><p>'+esc(j.cust)+' zaplatil <b>'+eur(pay)+'</b>.</p><p class="mute">Reputácia +2. Spokojní zákazníci sa ti ozvú znova cez Správy.</p><button class="p" data-a="close">Super</button>'); save(); render();
}
function giveUp(jid){ const j = S.jobs.find(x=>x.id==jid); const pc = pcById(j.pc);
  S.rep -= 2; S.cust[j.cust].bad++; S.pcs = S.pcs.filter(p=>p!==pc); S.jobs = S.jobs.filter(x=>x!==j); U.pc=null; U.v='dielna'; closeSheet(); toast('Zákazník si odniesol PC. Reputácia −2. Diely, ktoré si mu vložil, sú preč.'); render(); }

// ---------- spánok / nový deň ----------
function dayStep(L, last){
  const oldM = date().getMonth();
  tick(600); S.day++; S.min = 8*60;
  for (const o of S.orders) if (!o.done) deliver(o); S.orders = [];
  if (S.walk){ const o = offerById(S.walk.id); if (o && !o.state) o.state = 'dec'; S.walk = null; }
  for (const j of S.jobs) if (j.wait && j.arr<=S.day){ S.pcs.push(j.wait); delete j.wait; L.push(j.cust+' priniesol počítač.'); }
  for (const j of [...S.jobs]) if (j.due < S.day){ const pc = pcById(j.pc); S.pcs = S.pcs.filter(p=>p!==pc); S.jobs = S.jobs.filter(x=>x!==j); S.rep -= 3; S.cust[j.cust].bad++; L.push(j.cust+' si odniesol nedokončený počítač (termín vypršal). Reputácia −3.'); }
  S.offers = S.offers.filter(o=>o.exp >= S.day - (o.state?10:0)); S.mail = S.mail.slice(0,80);
  for (const pc of [...S.pcs]) if (pc.own==='stock' && pc.sale && Math.random()<saleCh(pc, pc.sale, pc.ch||defCh())){ const ch = chOk(pc.ch) ? pc.ch : defCh(), p = pc.sale - (ch==='esh'?12:0); S.stats.sold = (S.stats.sold||0)+1; S.money += p; S.stats.earned += p; S.pcs = S.pcs.filter(x=>x!==pc); L.push((ch==='shop'?'V predajni':ch==='esh'?'Cez e-shop':'Na Bazári')+' si predal '+pc.nm+' za '+eur(pc.sale)+(ch==='esh'?' (doprava 12 €)':'')+'.'); }
  const d = myDisk(); if (d && d.vir){ const loss = Math.min(40, d.vir*3); S.money -= loss; L.push('Vírus v tvojom PC ti spôsobil škodu '+eur(loss)+'. Spusti antivírus!'); }
  if (date().getMonth() !== oldM){ const c = 200 + NET[S.net][1]; S.money -= c; L.push('Nový mesiac: nájom dielne a internet '+eur(c)+'.'); mail('Správca budovy','Nájom za '+(date().getMonth()+1)+'. mesiac','Strhli sme vám nájom 200 € a internet '+NET[S.net][1]+' €.'); }
  nightly(L, date().getMonth() !== oldM); v24Night(L, date().getMonth() !== oldM); genBz(); eshopSales(L); v25Night(L);
  for (const m of MKT) if (ym()===m.a && date().getMonth()!==oldM) mail('Komponenty.sk – novinky','Zmena cien na trhu', m.n+' Ceny vybraných dielov stúpli asi o '+Math.round((m.f-1)*100)+' %.');
  ach();
  if (S.discAsk && S.discAsk<=S.day){ S.discAsk = 0; const ok = S.rep >= 6; if (ok) S.disc = S.spent>=5000 ? 0.15 : 0.08;
    mail('Komponenty.sk – obchod', ok?'Zľava pre vašu dielňu':'Re: Žiadosť o zľavu', ok ? 'Dobrý deň, vďaka za doterajšie nákupy. Ako servisu vám dávame stálu zľavu '+Math.round(S.disc*100)+' % na všetky diely.' : 'Dobrý deň, zatiaľ zľavu dať nevieme. Získajte lepšiu reputáciu (aspoň 6) a skúste to znova.'); }
  if (last && S.day>=1 && Math.random()<0.55) genOffer(null, false, true);
  if (last && S.soc && S.soc.last===S.day-1 && Math.random()<0.5){ genOffer(); L.push('Príspevok na Kamošoch zaujal – prišla nová ponuka.'); }
  const n = last ? 1 + (S.rep>=5?1:0) + (Math.random()<0.4?1:0) + (S.rep>=15?1:0) : 0; for (let i=0;i<n;i++) genOffer();
  const y = date().getFullYear(); const nw = DB.cpu.concat(DB.gpu).filter(x=>x.y*12+x.m-1===ym() && date(S.day-1).getMonth()!==date().getMonth());
  if (nw.length) mail('Komponenty.sk – novinky','Nové v ponuke: '+nw.map(x=>x.n).join(', '),'Do obchodu práve prišli nové komponenty:\n\n'+nw.map(x=>'• '+x.n+' – '+eur(x.pr)).join('\n'));
  return n;
}
function sleep(days=1){
  const m0 = S.money, L = []; let n = 0;
  for (let i=0;i<days;i++) n = dayStep(L, i===days-1);
  U.v='dielna'; U.pc=null; U.app=null; save();
  const dm = S.money - m0, more = L.length > 14 ? L.length - 14 : 0;
  sheet('<h3>'+DAYS[date().getDay()]+' '+dstr()+', 8:00</h3>'+(days>1?'<p>Preskočil si <b>'+days+' dní</b>. Peniaze: <b style="color:'+(dm<0?'var(--bad)':'var(--ok)')+'">'+(dm>=0?'+':'')+eur(dm)+'</b></p>':'')
    +(L.length?'<ul>'+L.slice(-14).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+(more?'<p class="mute">…a ďalších '+more+' udalostí.</p>':''):'<p class="mute">Pokojná noc.</p>')+'<p>Nové ponuky: '+n+'. Pozri Poštu a Správy.</p><button class="p" data-a="close">Do práce</button>');
  render();
}
function sleepH(){ const busy = S.jobs.length;
  return '<h3>Spať / preskočiť čas</h3><p class="mute">Je '+tstr()+'. Ráno prídu objednávky. Pri dlhšom preskočení sa odpočíta nájom, internet aj mzdy.'+(busy?' <b style="color:var(--bad)">Pozor: máš '+busy+' rozrobené zákazky – ak im vyprší termín, zákazníci odídu.</b>':'')+'</p>'
   +'<div class="skipg">'+[[1,'Do rána'],[3,'3 dni'],[7,'Týždeň'],[30,'Mesiac'],[90,'3 mesiace'],[365,'Rok']].map(([d,t])=>'<button class="'+(d===1?'p':'')+'" data-a="sleep" data-x="'+d+'"><b>'+t+'</b><span>'+(d===1?'':'odhad nákladov '+eur(costPerDay()*d))+'</span></button>').join('')+'</div><button data-a="close">Zrušiť</button>'; }
function costPerDay(){ const b = S.biz||{}; let c = 200 + NET[S.net][1] + (b.shop?350:0) + (b.esh?30:0); for (const k in (b.emp||{})) if (b.emp[k]) c += EMP[k][1]; return Math.round(c/30); }
function finH(){ const b = S.biz||{}; let firm = (b.shop?350:0) + (b.esh?30:0); for (const k in (b.emp||{})) if (b.emp[k]) firm += EMP[k][1];
  return '<h3>Financie a čas</h3><div class="finbig">'+eur(S.money)+'</div><dl class="stat"><dt>Nájom dielne</dt><dd>200 € / mesiac</dd><dt>Internet</dt><dd>'+NET[S.net][1]+' € / mesiac</dd>'+(firm?'<dt>Firma a mzdy</dt><dd>'+eur(firm)+' / mesiac</dd>':'')+'<dt>Zarobené celkom</dt><dd>'+eur(S.stats.earned)+'</dd><dt>Hotové zákazky</dt><dd>'+S.stats.done+'</dd></dl>'
   +'<h3 style="margin-top:14px">Preskočiť čas</h3><button class="p" data-a="sleepmenu">Vybrať, koľko dní preskočiť</button>'
   +'<h3 style="margin-top:14px">Nová hra od iného roku</h3><p class="mute">Začni znova s dobovým počítačom a komponentmi zo zvoleného roku. Súčasná hra sa prepíše (zálohu nájdeš v Nastaveniach hry).</p><div class="skipg">'+[2010,2014,2018,2022,2026].map(y=>'<button data-a="newyear" data-x="'+y+'"><b>'+y+'</b><span>'+({2010:'Core i5-750, GTX 460',2014:'i7-4790K, GTX 970',2018:'Ryzen 5 2600, GTX 1070',2022:'i5-12400F, RTX 3060',2026:'Ryzen 7 9800X3D, RTX 5070'})[y]+'</span></button>').join('')+'</div><button data-a="close">Zavrieť</button>'; }
function eraPC(pc){
  const cheap = (k,f) => relList(k,f).sort((a,b)=>price(a)-price(b))[0];
  const c = cheap('cpu', d=>d.ig && age(d)<5) || cheap('cpu', d=>d.ig);
  const mb = cheap('mobo', d=>d.sock===c.sock) || DB.mobo.find(d=>d.sock===c.sock);
  pc.case = mk('case', cheap('case', d=>mb.form==='mATX'||d.form==='ATX').i); pc.mobo = mk('mobo', mb.i); pc.cpu = mk('cpu', c.i);
  pc.cool = mk('cool', cheap('cool', d=>d.w>=c.tdp).i); pc.paste = 1;
  pc.ram = [mk('ram', cheap('ram', d=>d.type===mb.ram && d.mods<=mb.slots && d.gb>=4).i)];
  pc.psu = mk('psu', cheap('psu', d=>d.w>=need(pc)).i);
  const d = mk('disk', cheap('disk', d=>(d.type!=='NVMe'||mb.m2) && d.gb>=240 && age(d)<6).i); d.os = osName(); d.apps = {prehliadac:1}; pc.disk = [d];
  S.mon = mk('mon', cheap('mon', d=>age(d)<7).i);
}
function newYear(y){
  fresh(); if (y > 2010){ S.day = Math.round((new Date(y,0,4) - START)/86400000); S.money = 700; S.inv = []; S.offers = []; S.mail = []; S.chats = {};
    const me = myPc(); eraPC(me); cryptoAt(y);
    mail('Strýko Fero','Vitaj v dielni!','Ahoj Michal,\n\npíše sa rok '+y+'. Nechal som ti dielňu, starší kancelársky počítač a 700 € do začiatku. Náradie si kúp sám.\n\nZákazky chodia do Pošty a Správ, diely objednávaš v e-shope (otvoríš ho v Prehliadači). Nájom je 200 € mesačne.\n\nDržím palce!\nFero');
    genOffer('virus', true); }
  U.v='dielna'; U.pc=null; U.app=null; U.W={}; closeSheet(); save(); render(); toast('Nová hra od roku '+y+'.');
}
function cryptoAt(y){ const c = cr(); c.p.bit = 0.06 * Math.pow(2.2, y-2010); if (y>=2015) c.p.eter = 1.2 * Math.pow(1.9, y-2015); }

// ---------- UI pomocné ----------
function sheet(h){ const s = $('#sheet'); s.innerHTML = '<div class="in">'+h+'</div>'; s.hidden = false; s.style.display = 'flex'; }
function closeSheet(){ const s = $('#sheet'); s.hidden = true; s.style.display = 'none'; }
let tt; function toast(t){ const e = $('#toast'); e.textContent = t; e.style.display='block'; clearTimeout(tt); tt = setTimeout(()=>e.style.display='none', 2600); }
function note(t){ S.log.unshift(dstr()+' '+tstr()+' – '+t); S.log = S.log.slice(0,40); toast(t); }
const unreadMail = () => S.mail.filter(m=>!m.read).length;
const unreadChat = () => Object.values(S.chats).filter(c=>!c.read).length;

// ---------- ikony a miestnosti ----------
const SV = d => '<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>';
const RI = {
  dielna: SV('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>'),
  predajna: SV('<path d="M3 9l1.5-5h15L21 9M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 13v8h14v-8M10 21v-5h4v5"/>'),
  sklad: SV('<path d="M3 21V8l9-5 9 5v13M7 21v-8h10v8M7 17h10"/>'),
  bazar: SV('<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
  zakazky: SV('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>'),
  moj: SV('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
  moon: SV('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  star: SV('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
  plus: SV('<path d="M12 5v14M5 12h14"/>'), up: SV('<path d="M12 19V5M5 12l7-7 7 7"/>'), book: SV('<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3"/><path d="M20 4v14h-7"/>'), gear: SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'), learn: SV('<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"/>')
};
// Krok 2: sem pribudnú obrázky miestností z Gemini, napr. {dielna:'img/dielna.jpg'}
const ROOMIMG = {dielna:'img/dielna.jpg?v=1', predajna:'img/predajna.jpg?v=1', bazar:'img/bazar.jpg?v=1', sklad:'img/sklad.jpg?v=1'};
const TABS = [['dielna','Dielňa'],['predajna','Predajňa'],['sklad','Sklad'],['bazar','Bazár'],['zakazky','Zákazky'],['moj','Môj PC']];
function sceneH(id, t, sub, chips){
  const img = ROOMIMG[id];
  return '<div class="scene sc-'+id+(img?' img':'')+'"'+(img?' style="background-image:linear-gradient(180deg,#0000 30%,#000c),url('+img+')"':'')+'><div class="scx"><span class="scico">'+RI[id]+'</span><div><h2>'+t+'</h2><p>'+sub+'</p></div></div>'+(chips&&chips.length?'<div class="scch">'+chips.map(c=>'<span>'+c+'</span>').join('')+'</div>':'')+'</div>';
}

const TOD = {sun:SV('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'), eve:SV('<path d="M7 15.5a5 5 0 0 1 10 0"/><path d="M3 15.5h18M6 19h12M12 4.5v3M5.2 8.2l1.9 1.9M18.8 8.2l-1.9 1.9"/>'), moon:SV('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>')};
const WALLET = SV('<path d="M4 7.5V6a2 2 0 0 1 2-2h11v3.5"/><rect x="3" y="7.5" width="18" height="13" rx="2.5"/><path d="M21 12h-4.5a2 2 0 0 0 0 4H21"/><circle cx="16.8" cy="14" r=".6"/>');
function todK(){ const h = S.min/60; return h>=20 || h<6 ? 'moon' : h>=17 ? 'eve' : 'sun'; }
function moneyFx(diff){ if (typeof document==='undefined' || !diff) return; const b = document.querySelector('#top .m'); if (!b) return;
  b.classList.remove('up','dn'); void b.offsetWidth; b.classList.add(diff>0?'up':'dn');
  const r = b.getBoundingClientRect(), e = document.createElement('div'); e.className = 'mfx '+(diff>0?'up':'dn'); e.textContent = (diff>0?'+':'−')+eur(Math.abs(diff));
  e.style.left = (r.left + r.width/2)+'px'; e.style.top = (r.bottom - 6)+'px'; document.body.appendChild(e); setTimeout(()=>e.remove(), 1500); }
function top(){
  const k = todK(), pct = Math.max(0, Math.min(100, (S.min-360)/(23*60-360)*100));
  $('#top').innerHTML = '<span class="tod '+k+'" title="'+({sun:'Deň',eve:'Večer',moon:'Noc'}[k])+'">'+TOD[k]+'</span><div class="tl"><b>'+DAYS[date().getDay()]+' '+dstr()+'</b><span class="clk">'+tstr()+'</span></div><span class="sp"></span><span class="chip rep" title="Reputácia">'+RI.star+S.rep+'</span><button class="m'+(S.money<0?' neg':'')+'" data-a="fin" aria-label="Financie">'+WALLET+'<span>'+eur(S.money)+'</span></button><button class="slp" data-a="sleepmenu" aria-label="Spať">'+RI.moon+'</button><i class="dbar '+k+'" aria-hidden="true"><i style="width:'+pct.toFixed(1)+'%"></i></i>';
  if (U.lastMoney!=null && U.lastMoney!==S.money){ const d = Math.round(S.money - U.lastMoney); if (d) setTimeout(()=>moneyFx(d), 0); }
  U.lastMoney = S.money;
  const badge = {moj: unreadMail()+unreadChat(), zakazky: S.jobs.length, dielna: S.walk && !S.walk.end && !(offerById(S.walk.id)||{}).state ? 1 : 0};
  $('#tabs').innerHTML = TABS.map(([v,n])=>'<button class="'+(U.v===v||(v==='dielna'&&U.v==='bench')||(v==='moj'&&U.v==='screen')?'on':'')+'" data-a="tab" data-x="'+v+'"><i>'+RI[v]+'</i><span>'+n+'</span>'+(badge[v]?'<span class="dot">'+badge[v]+'</span>':'')+'</button>').join('');
}
const wKey = a => a+'|'+({mail:U.mailOpen, chat:U.chat, web:(U.site||'')+(U.cat||''), set:U.setp, shop:U.cat}[a]||'');
function render(){
  if (typeof document!=='undefined'){ U.ws = U.ws||{}; document.querySelectorAll('.win[data-w] .bd').forEach(b=>{ const a = b.parentNode.dataset.w; U.ws[a] = {k:wKey(a), t:b.scrollTop}; }); }
  _render();
  if (typeof document!=='undefined') document.querySelectorAll('.win[data-w] .bd').forEach(b=>{ const a = b.parentNode.dataset.w, s = U.ws[a];
    const ck = a==='chat' && U.chat && S.chats[U.chat] ? U.chat+':'+S.chats[U.chat].m.length : null;
    if (ck && U.chatK!==ck){ b.scrollTop = b.scrollHeight; U.chatK = ck; } else if (s && s.k===wKey(a)) b.scrollTop = s.t; });
}
function _render(){
  top(); const a = $('#app'); tutCheck();
  if (U.v==='dielna') a.innerHTML = vDielna();
  else if (U.v==='bench') a.innerHTML = vBench();
  else if (U.v==='moj') a.innerHTML = vScreen(myPc(), true);
  else if (U.v==='screen') a.innerHTML = vScreen(pcById(U.pc), false);
  else if (U.v==='sklad') a.innerHTML = vSklad();
  else if (U.v==='zakazky') a.innerHTML = vZakazky();
  else if (U.v==='predajna') a.innerHTML = vPredajna();
  else if (U.v==='bazar') a.innerHTML = vBazar();
  if (S.tut < TUT.length && !S.tutOff && U.v!=='moj' && U.v!=='screen') a.insertAdjacentHTML('afterbegin', tutH());
  if (S.tut < TUT.length && !S.tutOff && (U.v==='moj'||U.v==='screen')) a.insertAdjacentHTML('afterbegin', '<div class="tmini" data-a="tmore"><b>Výuka:</b> '+esc(TUT[S.tut].d)+'</div>');
  if (U.task) a.insertAdjacentHTML('beforeend', taskH());
  if (typeof window!=='undefined' && U.lastV !== U.v+U.app+U.site){ a.classList.remove('fade'); void a.offsetWidth; a.classList.add('fade'); U.lastV = U.v+U.app+U.site; }
  fitMon();
  save();
}

// ---------- pohľady ----------
function pcCard(pc){
  const j = S.jobs.find(x=>x.pc==pc.id); const r = boot(pc);
  return '<div class="card"><h3>'+esc(pc.nm)+'</h3><p class="mute">'+(pc.own==='me'?'Tvoj počítač':pc.own==='stock'?(pc.sale?'Na predaj za '+eur(pc.sale)+' · '+CHN[chOk(pc.ch)?pc.ch:defCh()]:'Zostava na predaj – zatiaľ nevystavená'):'Zákazka · termín '+dstr(j?j.due:S.day))+'</p>'
    +'<p class="mute">'+(pc.cpu?esc(dd(pc.cpu).n):'bez procesora')+' · '+(pc.gpu?esc(dd(pc.gpu).n):'bez grafiky')+'</p>'
    +'<div class="row"><button class="p" data-a="bench" data-x="'+pc.id+'">Na stôl</button>'+(pc.own==='stock'&&r.st==='desk'?'<button data-a="pcsale" data-x="'+pc.id+'">'+(pc.sale?'Cena':'Predať')+'</button>':'')+(r.st==='desk'?'<span class="tag ok">funguje</span>':'<span class="tag b">nefunguje</span>')+'</div></div>';
}
const WK = {virus:'Pomalý počítač plný vírusov', os:'Nespúšťa sa systém', dust:'Prehrieva sa a vypína', broken:'Pokazený diel', apps:'Inštalácia programov', upg:'Vylepšenie počítača', build:'Nový počítač na mieru'};
function walkH(){ const w = S.walk; if (!w) return ''; const o = offerById(w.id); if (!o) return '';
  const done = o.state || w.end, budget = o.budget;
  return '<div class="card walk'+(done?' end':'')+'"><div class="wkhd"><div class="wkfig">'+ava(o.cust,'xl')+'<span class="wkcnt"></span></div><div><small>ZÁKAZNÍK PRI PULTE</small><h3>'+esc(o.cust)+'</h3><span class="wkt">'+(WK[o.type]||'Zákazka')+' · termín '+o.due+' dni</span></div></div>'
   +'<div class="wklog">'+w.log.slice(-4).map(m=>'<div class="wkm '+(m.me?'r':'l')+'">'+esc(m.t)+'</div>').join('')+'</div>'
   +(done ? '<div class="wkend">'+(o.state==='acc'?'✓ Zákazka prijatá za '+eur(o.fee)+' – počítač je v dielni.':'Zákazník odišiel.')+'</div><button class="p" data-a="walkx">OK</button>'
   : '<div class="wkoff"><span>'+(budget?'Bonus za prácu':'Ponúka za prácu')+(o.parts?' (+ diel '+eur(o.parts)+')':'')+(budget?' · rozpočet '+eur(budget):'')+'</span><b>'+eur(w.cur)+'</b></div>'
     +'<div class="wkbt"><button class="p" data-a="walkok">Beriem za '+eur(w.cur)+'</button><button class="no" data-a="walkno">Odmietnuť</button></div>'
     +'<p class="wkq">Pýtať viac:</p><div class="wkask">'+[15,30,50].map(x=>'<button data-a="walkask" data-x="'+x+'">'+eur(Math.round(w.base*(1+x/100)))+'<small>+'+x+' %</small></button>').join('')+'</div>')+'</div>';
}
function walkAsk(pct){ const w = S.walk, o = w && offerById(w.id); if (!o || o.state) return; const ask = Math.round(w.base*(1+pct/100));
  if (ask <= w.cur) return toast('To už ponúka sám.');
  w.log.push({me:1, t:'Za túto prácu by som pýtal '+eur(ask)+'.'});
  if (ask <= w.max){ w.log.push({me:0, t:pick(['Dobre, platí. Tu je počítač.','No dobre, dohodnuté.','Hm… tak nech je po vašom.'])}); o.fee = ask; w.cur = ask; accept(o.id); beep(SND.cash); return; }
  w.pat--;
  if (w.pat <= 0){ w.log.push({me:0, t:pick(['To je na mňa moc. Skúsim to inde, dovidenia.','Za toľko nie, ďakujem. Idem inam.'])}); o.state = 'dec'; w.end = 1; render(); return; }
  const c = Math.round(w.cur + (Math.min(ask, w.max) - w.cur)*0.55); w.cur = Math.max(w.cur, c);
  w.log.push({me:0, t:pick(['To je veľa. Dám vám ','Hmm, toľko nemám. Môžem dať ','Skúsme sa stretnúť niekde v strede – ']) + eur(w.cur)+'.'}); render(); }
function vDielna(){
  const here = S.pcs.filter(p=>p.own!=='me' || U.myOpen);
  let h = '';
  h += roomH() + walkH();
  h += '<div class="hero"><h2>Tvoja dielňa</h2><p class="mute">Opravuj, skladaj a predávaj počítače. Večer choď spať – objednávky prídu ráno.</p><div class="acts"><button class="p" data-a="newpc">'+RI.plus+'Nová zostava</button><button data-a="mybench">'+RI.up+'Upgrade môjho PC</button><button data-a="guide">'+RI.book+'Príručka</button><button data-a="gset">'+RI.gear+'Nastavenia hry</button>'+(S.tutOff||S.tut>=TUT.length?'<button data-a="tuton">'+RI.learn+'Výuka</button>':'')+'</div></div>';
  h += '<h3 class="sec">Počítače v dielni</h3>';
  const list = S.pcs.filter(p=>p.own!=='me' || p.onBench);
  h += list.length ? '<div class="grid">'+list.map(pcCard).join('')+'</div>' : '<p class="mute">Zatiaľ tu nič nie je. Prijmi zákazku v Pošte alebo Správach.</p>';
  h += '<h3 class="sec">Náradie</h3><div class="card">'+(Object.keys(S.tools).length ? Object.keys(S.tools).map(t=>'<span class="tag o">'+esc(TL[t].n)+(TL[t].uses?' ×'+S.tools[t]:'')+'</span>').join(' ') : '<span class="mute">Žiadne. Skrutky povoľuješ mincou (montáž 3× pomalšia).</span>')+'</div>';
  if (S.log.length) h += '<h3 class="sec">Denník</h3><div class="card mute">'+S.log.slice(0,6).map(esc).join('<br>')+'</div>';
  return h;
}
function slotH(pc, k, cls, st, label){
  const p = k==='ram' ? (pc.ram.length?pc.ram:null) : k==='disk' ? (pc.disk.length?pc.disk:null) : pc[k];
  const f = Array.isArray(p) ? p.length : !!p; const bk = U.seeBroken===k && (Array.isArray(p) ? p.some(x=>x.b) : p && p.b);
  const deco = !f ? '' : k==='ram' ? '<div class="sticks">'+Array.from({length:dd(pc.mobo).slots},(_,i)=>'<i class="'+(i<ramMods(pc)?'in':'')+'"></i>').join('')+'</div>' : (k==='gpu' ? '<i class="fan" style="left:18%"></i><i class="fan" style="left:58%"></i>' : k==='psu' ? '<i class="fan" style="left:8%"></i>' : k==='cool' ? '<i class="fan big"></i>' : '');
  const txt = deco + (!f ? label : Array.isArray(p) ? (k==='ram' ? '<em>'+ramGb(pc)+' GB '+dd(p[0]).type+'</em>' : p.map(x=>dd(x).type+' '+dd(x).gb+'GB').join('<br>')) : '<em>'+esc(dd(p).n)+'</em>');
  const pop = U.pop===k ? ' pop' : '';
  return '<div class="slot '+cls+(f?' f':'')+(bk?' bk':'')+pop+'" style="'+st+'" data-a="slot" data-x="'+k+'">'+txt+'</div>';
}
// ---------- Dizajn 2.0: realistická skrinka na stole ----------
const MBG = { // geometria dosky v skrinke (% fotky skrinky) a prvky na doske (% dosky)
  ATX: {img:'mb_atx', w:46, h:55, sock:[.50,.32], ram:[.70,.04,.16,.47], pcie:.57},
  mATX:{img:'mb_matx', w:46, h:43, sock:[.50,.32], ram:[.70,.05,.15,.56], pcie:.63},
  ITX: {img:'mb_itx', w:32, h:31, sock:[.48,.46], ram:[.76,.02,.08,.81], pcie:.88}
};
const mbg = m => MBG[m.form==='ITX'||/ITX/i.test(m.n)?'ITX':m.form==='mATX'?'mATX':'ATX'];
function fanSvg(n){ return '<svg viewBox="-50 -50 100 100" class="fan"><circle r="48" fill="#15171b" stroke="#2c3038" stroke-width="3"/><g class="rot">'+Array.from({length:n||7},(_,i)=>'<path transform="rotate('+(i*360/(n||7))+')" d="M4 -9 C 22 -30, 40 -18, 42 -6 C 30 -8, 16 -4, 6 4 Z" fill="#2b2f37"/>').join('')+'<circle r="13" fill="#1d2026" stroke="#3a3f48"/></g></svg>'; }
function cpuSvg(d){ const amd = d.br==='AMD';
  return '<svg viewBox="0 0 48 48"><defs><linearGradient id="bIhs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f3f6"/><stop offset=".55" stop-color="#b3bbc5"/><stop offset="1" stop-color="#dfe3e8"/></linearGradient></defs><rect width="48" height="48" rx="2" fill="#1f5a3c"/><rect x="5" y="5" width="38" height="38" rx="3" fill="url(#bIhs)" stroke="#8a929c" stroke-width=".6"/><text x="24" y="21" font-size="8" fill="'+(amd?'#222':'#0071c5')+'" text-anchor="middle" font-family="Arial" font-weight="800">'+(amd?'AMD':'intel')+'</text><text x="24" y="29" font-size="3.6" fill="#3b424c" text-anchor="middle" font-family="Arial" font-weight="700">'+esc(d.n.replace(/^(Intel |AMD )/,'').slice(0,18))+'</text><path d="M7 41l3-3" stroke="#d4a32a" stroke-width="1.4"/></svg>'; }
function ramSvg(d){ const hs = {DDR3:'#1d3a7a',DDR4:'#26292f',DDR5:'#3a3f4a'}[d.type], rgb = d.type==='DDR4'||d.type==='DDR5';
  return '<svg viewBox="0 0 14 100" preserveAspectRatio="none"><rect x="1" y="2" width="12" height="94" rx="1" fill="#1f6b3a"/>'+(hs?'<rect x="0" y="0" width="14" height="88" rx="1.5" fill="'+hs+'"/><rect x="0" y="0" width="3" height="88" fill="#ffffff18"/>':[0,1,2,3,4,5,6,7].map(i=>'<rect x="3" y="'+(6+i*10.5)+'" width="8" height="7" fill="#15171b"/>').join(''))+(rgb?'<rect class="rgb" x="1" y="0" width="12" height="5" rx="1.5" fill="#7a5cff"/>':'')+'<rect x="1" y="94" width="12" height="6" fill="#d4a32a"/></svg>'; }
function gpuSvg(d){ const c = BRC[d.br]||'#888', pic = partPic(d), fans = pic==='gpu3'?3:pic==='gpu1'?1:2;
  return '<svg viewBox="0 0 300 44" preserveAspectRatio="none"><defs><linearGradient id="bGpu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f48"/><stop offset=".5" stop-color="#22252b"/><stop offset="1" stop-color="#14161a"/></linearGradient></defs>'
   +'<rect x="0" y="0" width="7" height="44" fill="#9aa3ad"/><rect x="7" y="3" width="293" height="38" rx="3" fill="url(#bGpu)" stroke="#4a4f58"/>'
   +'<rect class="rgb" x="12" y="5" width="'+(pic==='gpub'?80:160)+'" height="3" rx="1.5" fill="'+c+'"/>'
   +Array.from({length:7},(_,i)=>'<rect x="'+(200+i*12)+'" y="14" width="6" height="18" rx="1" fill="#0d0f12"/>').join('')
   +'<text x="16" y="28" font-size="11" fill="#c9d0da" font-family="Arial" font-weight="800" letter-spacing="1.5">'+(d.br==='NVIDIA'?'GEFORCE':d.br==='AMD'?'RADEON':'ARC')+'</text>'
   +'<text x="16" y="37" font-size="6" fill="#8a94a3" font-family="Arial">'+esc(d.n)+' · '+fans+(fans>1?' ventilátory':' ventilátor')+'</text>'
   +'<rect x="262" y="0" width="20" height="4" fill="#111"/></svg>'; }
function psuSvg(d){ return '<svg viewBox="0 0 200 60" preserveAspectRatio="none"><rect width="200" height="60" rx="3" fill="#1b1d22" stroke="#3a3f48"/><rect x="110" y="10" width="80" height="40" rx="2" fill="#e9ecf0"/><text x="150" y="27" font-size="10" fill="#222" text-anchor="middle" font-family="Arial" font-weight="800">'+d.w+' W</text><text x="150" y="40" font-size="6" fill="#555" text-anchor="middle" font-family="Arial">'+esc(d.n.slice(0,22))+'</text>'+Array.from({length:6},(_,i)=>'<rect x="'+(12+i*14)+'" y="12" width="8" height="36" rx="2" fill="#0d0f12"/>').join('')+'</svg>'; }
function diskSvg(d){ if (d.type==='NVMe') return '<svg viewBox="0 0 100 16" preserveAspectRatio="none"><rect width="100" height="16" rx="1" fill="#1b3d2a"/><rect x="20" y="3" width="22" height="10" fill="#15171b"/><rect x="48" y="3" width="22" height="10" fill="#15171b"/><rect width="8" height="16" fill="#d4a32a"/><circle cx="95" cy="8" r="2.5" fill="#c9ced6"/></svg>';
  const ssd = d.type==='SSD'; return '<svg viewBox="0 0 100 22" preserveAspectRatio="none"><rect width="100" height="22" rx="2" fill="'+(ssd?'#2a2d33':'#a7afb9')+'"/><rect x="'+(ssd?30:8)+'" y="4" width="'+(ssd?60:54)+'" height="14" rx="1.5" fill="'+(ssd?'#e8ebef':'#fff')+'"/><text x="'+(ssd?60:35)+'" y="14" font-size="7" fill="#222" text-anchor="middle" font-family="Arial" font-weight="700">'+d.type+' '+(d.gb>=1000?(d.gb/1000)+'TB':d.gb+'GB')+'</text></svg>'; }
function coolSvg(d){ const pic = partPic(d);
  if (pic==='coolbox') return '<svg viewBox="-55 -55 110 110"><circle r="54" fill="#c3c9d1"/>'+Array.from({length:36},(_,i)=>'<path transform="rotate('+i*10+')" d="M0 -54V-44" stroke="#8a929c" stroke-width="2"/>').join('')+'<g transform="scale(.9)">'+fanSvg(7).replace(/<\/?svg[^>]*>/g,'')+'</g></svg>';
  if (pic==='coolaio') return '<svg viewBox="-50 -50 100 100"><circle r="47" fill="#1a1c21" stroke="#3a3f48" stroke-width="3"/><circle class="rgb" r="38" fill="none" stroke="#5fb0ff" stroke-width="4"/><circle r="30" fill="#2b2f37"/><text y="4" font-size="11" fill="#c9d0da" text-anchor="middle" font-family="Arial" font-weight="800">AIO</text></svg>';
  return '<svg viewBox="0 0 100 120" preserveAspectRatio="none"><rect x="6" y="8" width="72" height="104" rx="2" fill="#b9c0c9"/>'+Array.from({length:22},(_,i)=>'<rect x="6" y="'+(10+i*4.6)+'" width="72" height="1.6" fill="#7d8690"/>').join('')+[16,30,44,58].map(x=>'<rect x="'+x+'" y="2" width="6" height="8" rx="3" fill="#c88a5a"/>').join('')+'<rect x="80" y="4" width="14" height="112" rx="2" fill="#1d2026"/><rect x="84" y="8" width="6" height="104" fill="#2b2f37"/></svg>'; }

function bp(k, st, inner, extra, cls){ // časť skrinky: pozícia + animovaný obsah
  const pop = U.pop===k ? ' pop pop-'+k : '';
  return '<div class="bp bp-'+k+(cls||'')+pop+'" style="'+st+'" data-a="slot" data-x="'+k+'"'+(extra||'')+'><div class="bpi">'+inner+'</div></div>';
}
function emptyZ(k, st, lab){ return '<div class="bz-empty" style="'+st+'" data-a="slot" data-x="'+k+'"><span>+ '+lab+'</span></div>'; }
function rigH(pc){
  const sb = k => U.seeBroken===k && (Array.isArray(pc[k]) ? pc[k].some(x=>x.b) : pc[k] && pc[k].b) ? ' bk' : '';
  let h = '<div class="rig'+(U.spin?' on':'')+'"><div class="mat"></div>';
  if (!pc.case) return h + emptyZ('case','left:10%;top:6%;width:80%;height:86%','Skrinka – ťukni a vlož') + '</div>';
  h += '<div class="pcase'+(/béžov/i.test(dd(pc.case).n)?' beige':'')+'"><img class="cimg" src="img/case_open.webp?v=1" alt="">';
  const L = 11.5, T = 11;
  if (pc.mobo){
    const m = dd(pc.mobo), g = mbg(m), W = g.w, H = g.h;
    h += bp('mobo','left:'+L+'%;top:'+T+'%;width:'+W+'%;height:'+H+'%','<img src="img/parts/'+g.img+'.webp?v=2" alt="">','',sb('mobo'));
    const sx = L + W*g.sock[0], sy = T + H*g.sock[1];
    if (pc.cpu) h += bp('cpu','left:'+(sx-W*.09)+'%;top:'+(sy-W*.09*1.0)+'%;width:'+(W*.18)+'%;aspect-ratio:1',cpuSvg(dd(pc.cpu))+(pc.paste&&!pc.cool?'<i class="paste"></i>':''),'',sb('cpu'));
    else h += emptyZ('cpu','left:'+(sx-W*.09)+'%;top:'+(sy-W*.09)+'%;width:'+(W*.18)+'%;aspect-ratio:1','CPU');
    if (pc.cool){ const cd = dd(pc.cool), pic = partPic(cd);
      if (pic==='coolaio') h += '<svg class="tubes" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M'+(sx-2)+' '+(sy-4)+' C '+(sx-4)+' 16, '+(sx-10)+' 10, 22 6" /><path d="M'+(sx+2)+' '+(sy-4)+' C '+(sx+4)+' 16, '+(sx+12)+' 10, 52 6"/></svg><div class="rad"><i>'+fanSvg(7)+'</i><i>'+fanSvg(7)+'</i></div>';
      const cw = pic==='coolbox'?W*.34:pic==='coolaio'?W*.26:W*.36;
      h += bp('cool','left:'+(sx-cw/2)+'%;top:'+(sy-cw/2*(pic==='cooltower'?1.25:1))+'%;width:'+cw+'%;aspect-ratio:'+(pic==='cooltower'?'0.83':'1'),coolSvg(cd),'',sb('cool')); }
    else if (pc.cpu) h += emptyZ('cool','left:'+(sx-W*.17)+'%;top:'+(sy+W*.1)+'%;width:'+(W*.34)+'%;height:5%','Chladič');
    const rx = L + W*g.ram[0], ry = T + H*g.ram[1], rw = W*g.ram[2], rh = H*g.ram[3], n = m.slots||4;
    if (pc.ram.length){ let i = 0; const mods = []; for (const p of pc.ram) for (let k=0;k<(dd(p).mods||1);k++) mods.push(p);
      h += bp('ram','left:'+rx+'%;top:'+ry+'%;width:'+rw+'%;height:'+rh+'%','<div class="dimms">'+Array.from({length:n},(_,i)=>'<i>'+(mods[i]?ramSvg(dd(mods[i])):'')+'</i>').join('')+'</div>','',sb('ram')); }
    else h += emptyZ('ram','left:'+rx+'%;top:'+ry+'%;width:'+rw+'%;height:'+rh+'%','RAM');
    const gy = T + H*g.pcie;
    if (pc.gpu){ const pic = partPic(dd(pc.gpu)), gw = pic==='gpu3'?62:pic==='gpu1'?40:52;
      h += bp('gpu','left:3%;top:'+(gy-3.8)+'%;width:'+gw+'%;height:7.6%',gpuSvg(dd(pc.gpu)),'',sb('gpu')); }
    else h += emptyZ('gpu','left:4%;top:'+(gy-2.5)+'%;width:48%;height:5%','Grafika');
    const nv = pc.disk.filter(x=>dd(x).type==='NVMe');
    if (nv.length) h += '<div class="bp-nvme" style="left:'+(L+W*.2)+'%;top:'+(gy-8)+'%;width:'+(W*.36)+'%;height:2.4%">'+diskSvg(dd(nv[0]))+'</div>';
  } else h += emptyZ('mobo','left:'+L+'%;top:'+T+'%;width:46%;height:55%','Základná doska');
  if (pc.psu) h += bp('psu','left:5%;top:76.5%;width:50%;height:14%',psuSvg(dd(pc.psu)),'',sb('psu'));
  else h += emptyZ('psu','left:5%;top:76.5%;width:50%;height:14%','Zdroj');
  const sd = pc.disk.filter(x=>dd(x).type!=='NVMe' || !pc.mobo);
  if (pc.disk.length) h += bp('disk','left:61%;top:75%;width:18%;height:16%','<div class="sleds">'+sd.slice(0,3).map(x=>'<i>'+diskSvg(dd(x))+'</i>').join('')+'</div>'+(sd.length?'':'<span class="bpl">NVMe na doske</span>'),'',sb('disk'));
  else h += emptyZ('disk','left:61%;top:75%;width:18%;height:16%','Disk');
  if (pc.dust > 5) h += '<div class="dust2'+(U.dusted?' clear':'')+'" style="opacity:'+Math.min(.75,(U.dusted||pc.dust)/120)+'"></div>';
  else if (U.dusted) h += '<div class="dust2 clear" style="opacity:'+Math.min(.75,U.dusted/120)+'"></div>';
  h += '<button class="casetag" data-a="slot" data-x="case">'+esc(dd(pc.case).n)+'</button>';
  return h + '</div></div>';
}

function vBench(){ setTimeout(()=>{ U.pop = null; U.dusted = 0; }, 0);
  const pc = pcById(U.pc); if (!pc){ U.v='dielna'; return vDielna(); }
  const j = S.jobs.find(x=>x.pc==pc.id), t = temps(pc);
  let h = '<div class="bhead"><button class="back" data-a="tab" data-x="dielna" aria-label="Späť">‹</button><div><h2>'+esc(pc.nm)+'</h2><span class="mute">'+(pc.own==='me'?'Tvoj počítač':pc.own==='stock'?'Zostava na predaj':'Zákazka · '+esc(j?j.cust:''))+'</span></div>'+(j?ava(j.cust,'bh'):'')+'</div>';
  h += '<div class="bwrap"><div class="bh">';
  if (j) h += '<div class="hint"><b>Zákazka:</b> '+esc(j.txt)+'<br><span class="mute">Termín do '+dstr(j.due)+(j.budget?' · rozpočet '+eur(j.budget):'')+'</span><br><b>Postup:</b> '+HINT[j.type].join(' → ')+'</div>';
  if (pc.own==='me') h += '<div class="hint">Toto je tvoj počítač. Keď skončíš s upgradom, zapni ho – ak funguje, vráti sa na tvoj stôl.</div>';
  h += '</div><div class="bl">'+rigH(pc)+'</div><div class="bc">';
  const pw = need(pc), ok = !pc.psu || dd(pc.psu).w >= pw;
  h += '<div class="bstat"><span class="'+(pc.paste||!pc.cpu?'':'warn')+'">Pasta: '+(pc.paste?'nanesená':'chýba')+'</span><span class="'+(pc.dust>40?'warn':'')+'">Prach '+pc.dust+' %</span><span class="'+(ok?'':'warn')+'">Odber ~'+pw+' W'+(pc.psu?' / '+dd(pc.psu).w+' W':'')+'</span>'+(t?'<span>CPU ~'+t.cpu+' °C</span>':'')+'</div>';
  h += '<div class="bacts"><button class="p" data-a="power">'+SV('<path d="M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0"/>')+'Zapnúť</button><button data-a="clean">'+SV('<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8"/>')+'Vyčistiť prach</button><button data-a="paste">'+SV('<path d="M7 3h10v6l-3 3v8h-4v-8L7 9z"/>')+'Naniesť pastu</button>';
  if (j) h += '<button class="g" data-a="hand" data-x="'+j.id+'">'+SV('<path d="M5 12l5 5L20 7"/>')+'Odovzdať</button><button class="r" data-a="giveup" data-x="'+j.id+'">'+SV('<path d="M6 6l12 12M18 6L6 18"/>')+'Vzdať</button>';
  if (pc.own==='stock') h += '<button class="g" data-a="sell">'+SV('<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/>')+(pc.sale?'Na predaj za '+eur(pc.sale)+' – upraviť':'Dať na predaj')+'</button>';
  return h + '</div><p class="mute" style="text-align:center;margin-top:8px">Ťukni na diel alebo prázdne miesto v skrinke.</p></div></div>';
}
const HINT = {
  virus:['Zapni PC','na ploche spusti Antivírus','Odovzdaj'],
  os:['Kúp Inštalačný USB kľúč (E-shop → Náradie)','zapni PC','nainštaluj systém','Odovzdaj'],
  dust:['Kúp stlačený vzduch a pastu','Vyčisti prach','vyber chladič, nanes pastu, vlož chladič','zapni a over','Odovzdaj'],
  broken:['Zapni PC a sleduj príznaky (POST karta ukáže presný diel)','objednaj nový diel','vymeň pokazený','zapni (pri novom disku nainštaluj systém)','Odovzdaj'],
  upg:['Pozri, čo PC má','objednaj diel podľa požiadavky a rozpočtu','vymeň ho (pozor na watty zdroja)','zapni a over','Odovzdaj'],
  apps:['Zapni PC','otvor Inštalátor a nainštaluj, čo zákazník chce','Odovzdaj'],
  skola:['Na svojom PC otvor Kancelária','vyber štýl, obsah a obrázky presne podľa zadania','Odovzdaj'],
  build:['Objednaj skrinku, dosku, CPU, chladič, RAM, zdroj, disk, príp. grafiku','poskladaj (pasta pod chladič!)','nainštaluj systém z USB','spusti benchmark','Odovzdaj']
};
function partInfo(d){
  const s = (a,b)=>'<dt>'+a+'</dt><dd>'+b+'</dd>';
  let x = '';
  if (d.k==='cpu') x = s('Pätica',d.sock)+s('Jadrá / vlákna',d.c+' / '+d.t)+s('Takt',d.ghz+' GHz')+s('TDP',d.tdp+' W')+s('Integr. grafika',d.ig?'áno':'nie')+s('Herný výkon',d.sc)+s('Pasuje do dosiek',DB.mobo.filter(m=>m.sock===d.sock).map(m=>m.n).join(', '));
  if (d.k==='gpu') x = s('VRAM',d.vram+' GB')+s('Spotreba',d.tdp+' W')+s('Herný výkon',d.sc)+s('Odporúčaný zdroj','≥ '+(Math.ceil((d.tdp+170)/50)*50)+' W');
  if (d.k==='mobo') x = s('Pätica',d.sock)+s('RAM',d.ram+', '+d.slots+' sloty')+s('Formát',d.form)+s('M.2 (NVMe)',d.m2?'áno':'nie')+s('Výstup grafiky',d.ig?'áno (integrovaná na doske)':'len s grafikou v CPU');
  if (d.k==='ram') x = s('Typ',d.type)+s('Kapacita',d.gb+' GB ('+d.mods+' modul'+(d.mods>1?'y':'')+')')+s('Frekvencia',d.mhz+' MHz');
  if (d.k==='psu') x = s('Výkon',d.w+' W')+s('Kvalita',{A:'výborná',B:'dobrá',C:'lacná'}[d.q]);
  if (d.k==='disk') x = s('Typ',d.type)+s('Kapacita',d.gb+' GB')+s('Rýchlosť',d.spd+'× HDD');
  if (d.k==='cool') x = s('Uchladí',d.w+' W');
  if (d.k==='case') x = s('Max. doska',d.form);
  if (d.k==='mon') x = s('Uhlopriečka',d.inch)+s('Rozlíšenie',d.res)+s('Obnovovacia frekv.',d.hz+' Hz');
  return '<dl class="stat">'+s('Vydané',(d.m?d.m+'/':'')+d.y)+x+'</dl>';
}
function ramSwapOk(pc, p){ const mb = pc && pc.mobo && dd(pc.mobo), d = dd(p); return !!(mb && p.k==='ram' && !p.b && pc.ram.length && d.type===mb.ram && d.mods<=mb.slots && ramMods(pc)+d.mods > mb.slots); }
function slotSheet(k){
  const pc = pcById(U.pc); let h = '<h3>'+KN[k]+'</h3>';
  const cur = k==='ram'||k==='disk' ? pc[k] : pc[k] ? [pc[k]] : [];
  for (const p of cur){ const d = dd(p); h += '<div class="card"><b>'+esc(d.n)+'</b>'+(p.b && (U.seeBroken===k||S.tools.tester&&k==='psu')?' <span class="tag b">POKAZENÝ</span>':'')+(p.os?' <span class="tag ok">'+p.os+'</span>':'')+partInfo(d)
    +(k==='psu'&&S.tools.tester?'<p>Tester zdrojov: <b>'+(p.b?'zdroj je mŕtvy':'zdroj je v poriadku')+'</b></p>':'')
    +'<button data-a="rm" data-x="'+k+'" data-y="'+p.u+'">Vybrať</button></div>'; }
  const inv = S.inv.filter(p=>p.k===k);
  if (inv.length){ h += '<p class="mute">Zo skladu:</p><div class="list">'+inv.map(p=>{ const c = compat(pc,p); return '<div class="it"><div><b>'+esc(dd(p).n)+'</b>'+(p.b?' <span class="tag b">pokazený</span>':'')+'<br><span class="mute">'+esc(ramSwapOk(pc,p)?'Nezmestí sa k súčasnej – vymeň ju':c||'Pasuje')+'</span></div>'+(ramSwapOk(pc,p)?'<button class="p" data-a="ramswap" data-y="'+p.u+'">Vymeniť</button>':'<button '+(c?'disabled':'class="p"')+' data-a="ins" data-y="'+p.u+'">Vložiť</button>')+'</div>'; }).join('')+'</div>'; }
  else if (!cur.length || k==='ram' || k==='disk') h += '<p class="mute">V sklade nemáš žiadny diel tohto typu. Objednaj ho v E-shope na svojom PC.</p>';
  sheet(h+'<button data-a="close">Zavrieť</button>');
}
function vSklad(){
  const g = {}; for (const p of S.inv) (g[p.k]=g[p.k]||[]).push(p);
  const val = S.inv.reduce((a,p)=>a+(p.b?0:price(dd(p))),0);
  let h = sceneH('sklad','Sklad','Diely, monitory a tovar na predaj',[S.inv.length+' ks', 'hodnota '+eur(val), S.inv.filter(p=>p.b).length+' pokazených']);
  if (!S.inv.length) h += '<p class="mute">Sklad je prázdny. Diely objednávaš v E-shope na svojom počítači.</p>';
  for (const k in g) h += '<h3 class="sec">'+KN[k]+' ('+g[k].length+')</h3><div class="card list">'+g[k].map(p=>'<div class="it"><div class="thumb'+(p.b?' bk':'')+'">'+prodImg(dd(p))+'</div><div><b>'+esc(dd(p).n)+'</b>'+(p.b?' <span class="tag b">pokazený</span>':'')+'<br><span class="mute">Hodnota '+eur(p.b?0:price(dd(p)))+'</span></div>'+(k==='mon'?'<button data-a="setmon" data-y="'+p.u+'">Pripojiť k môjmu PC</button>':'')+(p.b && p.nw!=null && S.day-p.nw<=14?'<button class="g" data-a="rma" data-y="'+p.u+'">Reklamovať ('+eur(p.paid||0)+')</button>':'')+(p.b && REP[k]!=null?'<button data-a="repair" data-y="'+p.u+'">Opraviť</button>':'')+(!p.b && S.biz && S.biz.esh?'<button data-a="list" data-y="'+p.u+'">'+(p.list?'V e-shope za '+eur(p.list):'Do e-shopu')+'</button>':'')+'<button data-a="sellpart" data-y="'+p.u+'">'+(p.b?'Vyhodiť':'Predať za '+eur(Math.round(price(dd(p))*0.5)))+'</button></div>').join('')+'</div>';
  return h;
}
function vZakazky(){
  let h = sceneH('zakazky','Zákazky','Rozrobená práca, termíny a úspechy',[S.jobs.length+' rozrobených', 'hotových '+S.stats.done, 'reputácia '+S.rep]);
  if (!S.jobs.length) h += '<p class="mute">Nemáš žiadne rozrobené zákazky. Ponuky chodia do Pošty a Správ na tvojom PC.</p>';
  for (const j of S.jobs) h += '<div class="card job"><div class="jh">'+ava(j.cust,'big')+'<div><h3>'+esc(j.cust)+'</h3><span>Termín '+dstr(j.due)+(j.due<=S.day?' · <b class="late">dnes!</b>':'')+'</span></div><b class="jfee">'+eur(j.fee)+'</b></div><p class="jtx">'+esc(j.txt)+'</p><p class="mute">Odmena za prácu '+eur(j.fee)+(j.budget?' · rozpočet '+eur(j.budget):'')+(j.parts?' · + diel '+eur(j.parts):'')+'</p>'+(j.type==='skola'?'<span class="tag o">Sprav v Kancelárii na svojom PC</span>':j.wait?'<span class="tag o">Príde zajtra ráno</span>':'<button class="p" data-a="bench" data-x="'+j.pc+'">Otvoriť na stole</button>')+'</div>';
  const pend = S.offers.filter(o=>!o.state);
  if (pend.length) h += '<p class="mute">Nevybavené ponuky: '+pend.length+' – nájdeš ich v Pošte a Správach na svojom PC.</p>';
  return h + achH() + '<h3>Štatistika</h3><div class="card"><dl class="stat"><dt>Hotové zákazky</dt><dd>'+S.stats.done+'</dd><dt>Zarobené</dt><dd>'+eur(S.stats.earned)+'</dd><dt>Reputácia</dt><dd>'+S.rep+'</dd><dt>Zľava v obchode</dt><dd>'+Math.round(S.disc*100)+' %</dd></dl></div>';
}

// ---------- obrazovka PC ----------
function vPredajna(){
  const b = biz(), st = S.pcs.filter(p=>p.own==='stock'), sale = st.filter(p=>p.sale);
  let h = sceneH('predajna','Predajňa', b.shop?(b.emp.predavac?'Otvorené – predavač obsluhuje zákazníkov':'Predajňa stojí, chýba predavač'):'Zatiaľ predávaš len cez Bazár', ['v predaji '+sale.length, 'zostáv '+st.length, 'e-shop '+(b.esh?'beží':'nie')]);
  h += '<h3 class="sec">Zostavy na predaj</h3>'+(st.length?'<div class="grid">'+st.map(pcCard).join('')+'</div>':'<p class="mute">Nemáš žiadne zostavy. Poskladaj PC, nainštaluj systém a daj ho na predaj.</p>');
  h += '<div class="acts one"><button class="p" data-a="newpc">'+RI.plus+'Nová zostava na predaj</button></div>';
  return h + '<h3 class="sec">Firma</h3>' + firmaH();
}
function vBazar(){
  const body = bazarH(), st = S.pcs.filter(p=>p.own==='stock' && p.sale);
  return sceneH('bazar','Bazár','Kúp lacno, oprav a predaj so ziskom',['ponuky dnes '+(S.bz||[]).length, 'tvoje inzeráty '+st.length]) + '<div class="card list bz">'+body+'</div>';
}
function vScreen(pc, mine){
  if (!pc) return '<p>PC nenájdené.</p>';
  let h = mine ? '' : '<div class="row" style="justify-content:space-between"><h2>'+esc(pc.nm)+'</h2><button data-a="bench" data-x="'+pc.id+'">Späť k skrinke</button></div>';
  if (mine && pc.onBench) return h+'<div class="hint">Tvoj počítač je rozobratý na stole v dielni. Dokonči upgrade a zapni ho. Kým nefunguje, máš k dispozícii núdzový mobil.</div><button class="p" data-a="bench" data-x="'+pc.id+'">Ísť k nemu</button>'+mobile();
  const r = mine ? boot(pc) : (U.scr||boot(pc));
  if (mine && r.st!=='desk') return '<div class="hint">Tvoj počítač nefunguje: '+esc(r.msg||'')+'</div><button class="p" data-a="mybench">Dať ho na stôl a opraviť</button>'+mobile();
  if (!mine && U.bios) return h + '<div class="mon sub"><div class="scr">'+biosH(pc)+'</div></div>';
  if (!mine && U.anim==='post') return h + '<div class="mon sub"><div class="scr post post2">'+postH(r)+'</div>'+(r.L && r.L.length ? '<button class="biosbtn" data-a="bios">DEL – vstúpiť do BIOSu</button>' : '')+'</div>';
  if (!mine && U.anim==='logo') return h + '<div class="mon sub"><div class="scr oslogo"><div class="logo"><i></i><i></i><i></i><i></i></div><b>'+esc(osDisk(pc).os)+'</b><div class="dots">'+'<i></i>'.repeat(5)+'</div><p>Spúšťa sa systém…</p></div></div>';
  h += '<div class="mon'+(mine?'':' sub')+'"><div class="scr '+({desk:'desk',noos:'bios',bios:'bios',hot:'post',err:'post'}[r.st])+(r.st==='desk'&&mine&&uiS().dark?' dk':'')+(r.st==='desk'&&mine&&S.night?' night':'')+'"'+(r.st==='desk'?' style="'+deskStyle(mine)+'"':'')+'>';
  if (r.st==='err') h += '<div class="perr"><b>'+SV('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>')+' Počítač nenaštartoval</b>'+esc(r.msg + postCode(r))+'</div>';
  else if (r.st==='hot') h += '<div class="phd"><b class="plogo">MegaBIOS</b><span>Energy Saver</span></div>'+esc((r.L||[]).join('\n'))+'\n\n<span class="phot">'+esc(r.msg)+'</span>';
  else if (r.st==='bios') h += '<b class="bt1">MegaBIOS UEFI</b><br><br>'+(r.L||[]).map(esc).join('<br>')+'<br><br>'+esc(r.msg+postCode(r))+'<br><br><button data-a="bios">Otvoriť BIOS</button>';
  else if (r.st==='noos') h += U.inst ? instH(pc) : '<b class="bt1">MegaBIOS UEFI</b><br><br>'+(r.L||[]).map(esc).join('<br>')+'<br><br>'+esc(r.msg)+'<br><br><button data-a="instos">Spustiť inštaláciu '+osName()+' z USB</button>';
  else h += deskH(pc, mine);
  return h + '</div></div>';
}
const INST = ['Kopírujú sa súbory systému','Pripravujú sa súbory na inštaláciu','Inštalujú sa funkcie','Inštalujú sa aktualizácie','Dokončuje sa inštalácia'];
const INSTF = [0, .2, .45, .72, .9, 1];
function instH(pc){
  if (U.instDone) return '<div class="inst2 done" style="position:absolute;inset:0"><div class="ibox"><div class="logo"><i></i><i></i><i></i><i></i></div><h3>'+osName()+' je nainštalovaný</h3><p>Inštalácia trvala '+U.instT+' minút herného času.</p><div class="isteps">'+INST.map(t=>'<div class="ok">'+SV('<path d="M5 12l5 5L20 7"/>')+t+'</div>').join('')+'</div><button data-a="instok">Reštartovať teraz</button></div></div>';
  return '<div class="inst2" style="position:absolute;inset:0"><div class="ibox"><div class="ih"><div class="logo"><i></i><i></i><i></i><i></i></div><div><b>Inštalácia '+osName()+'</b><span>Stav</span></div></div><div class="isteps" id="isteps">'+INST.map((t,i)=>'<div class="'+(i?'':'cur')+'"><i></i>'+t+'<em></em></div>').join('')+'</div><div class="ibar"><i id="ibar"></i></div><p class="ipct"><b id="ipct">0 %</b> · počítač sa môže niekoľkokrát reštartovať</p></div></div>';
}
function instAnim(){ const t0 = Date.now(); clearInterval(U.ii);
  U.ii = setInterval(()=>{ const p = Math.min(1, (Date.now()-t0)/4500), b = document.getElementById('ibar'), st = document.getElementById('isteps');
    if (!b || !st || U.instDone){ if (U.instDone || p>=1) clearInterval(U.ii); return; }
    b.style.width = (p*100)+'%'; document.getElementById('ipct').textContent = Math.floor(p*100)+' %';
    [...st.children].forEach((e,i)=>{ const a = INSTF[i], z = INSTF[i+1]; e.className = p>=z ? 'ok' : p>=a ? 'cur' : ''; const em = e.querySelector('em'); if (em) em.textContent = p>=z ? '' : p>=a ? Math.floor((p-a)/(z-a)*100)+' %' : ''; });
  }, 120); }
function bootSec(pc){ const d = osDisk(pc); const spd = d ? dd(d).spd : 1; return Math.round(10 + 40/Math.sqrt(spd) + 400/Math.max(40,cpuScore(pc)) + stDelay(pc, d)); }
function animBoot(pc, r){ clearTimeout(U.at); U.at = setTimeout(()=>{ if (U.anim!=='post') return; if (r.st==='desk'){ U.anim = 'logo'; render(); const d = osDisk(pc); U.at = setTimeout(()=>{ U.anim = 0; render(); toast('Štart systému trval '+bootSec(pc)+' s'); }, 600 + 2600/Math.sqrt(dd(d).spd)); } else { U.anim = 0; render(); } }, 1800); }
function temps(pc){ if (!pc.cpu || !pc.cool) return null; const c = dd(pc.cpu), w = dd(pc.cool).w; const oc = pc.oc && unlocked(c) ? pc.oc : 0; return {cpu:Math.round(30 + c.tdp*(1+oc*0.18)/w*38 + (pc.paste?0:35) + pc.dust*0.25), fan:Math.round(Math.min(100, 30 + c.tdp/w*45 + pc.dust*0.3))}; }
function postH(r){
  if (!(r.L && r.L.length)) return '<div class="phd"><b class="plogo">MegaBIOS</b></div><div class="pl"><div style="animation-delay:.1s">Inicializácia…</div></div><span class="blink">█</span>';
  const L = r.L.slice(1), d = i => 'animation-delay:'+(0.25+i*0.2).toFixed(2)+'s';
  return '<div class="phd"><b class="plogo">MegaBIOS</b><span>'+esc(r.L[0])+'<br>Energy Saver · ACPI</span></div><div class="pl">'+L.map((t,i)=>'<div style="'+d(i)+'">'+esc(t).replace(/(OK)$/,'<b class="pok">$1</b>')+'</div>').join('')+'<div style="'+d(L.length)+'">USB zariadenia: 2 klávesnica/myš</div><div style="'+d(L.length+1)+'">'+(r.st==='desk'?'Spúšťam z disku…':'Hľadám zavádzacie zariadenie…')+' <span class="blink">█</span></div></div><div class="pft">DEL: Setup · F8: Boot menu · F12: Sieť</div>';
}
const brow = (l, v, c) => '<div class="br'+(c?' '+c:'')+'"><span>'+l+'</span><b>'+v+'</b></div>';
function gauge(t){ const p = Math.max(0, Math.min(100, (t-20)/90*100)), c = t>85 ? '#ff5466' : t>70 ? '#ffb347' : '#3ccf8e'; return '<div class="gg"><i style="width:'+p+'%;background:'+c+'"></i></div>'; }
function biosH(pc){
  const tabs = [['main','Hlavné'],['mon','Monitor'],['oc','Pamäť / OC'],['boot','Štart'],['exit','Ukončiť']];
  let h = '<nav class="bnav">'+tabs.map(t=>'<button class="'+(U.bios===t[0]?'on':'')+'" data-a="btab" data-x="'+t[0]+'">'+t[1]+'</button>').join('')+'</nav><div class="bb">';
  const c = dd(pc.cpu), T = temps(pc), rm = pc.xmp?dd(pc.ram[0]).mhz:Math.min(dd(pc.ram[0]).mhz, {DDR:400,DDR2:667,DDR3:1333,DDR4:2133,DDR5:4800}[dd(pc.ram[0]).type]);
  if (U.bios==='main') h += (T?'<div class="bcards"><div><span>CPU</span><b>'+T.cpu+' °C</b>'+gauge(T.cpu)+'</div><div><span>Pamäť</span><b>'+ramGb(pc)+' GB</b><small>'+rm+' MHz</small></div><div><span>Ventilátor</span><b>'+T.fan+' %</b>'+gauge(20+T.fan*0.9)+'</div></div>':'')
    + '<div class="bsec">'+brow('Dátum', dstr())+brow('Procesor', esc(c.n))+brow('Jadrá / frekvencia', c.c+' jadier · '+c.ghz+' GHz')+brow('Základná doska', esc(dd(pc.mobo).n))+brow('Pamäť', ramGb(pc)+' GB '+dd(pc.mobo).ram+' @ '+rm+' MHz')+brow('Grafika', pc.gpu?esc(dd(pc.gpu).n):'integrovaná')+brow('Disky', pc.disk.map(d=>d.b?'chyba':esc(dd(d).n)).join(', ')||'—')+'</div>';
  if (U.bios==='mon') h += T ? '<div class="bsec">'+brow('Teplota CPU', T.cpu+' °C'+(T.cpu>85?' – PRÍLIŠ VYSOKÁ!':''), T.cpu>85?'bad':'')+gauge(T.cpu)+brow('Ventilátor CPU', T.fan+' %')+brow('Chladič', esc(dd(pc.cool).n)+' (do '+dd(pc.cool).w+' W)')+brow('TDP procesora', c.tdp+' W')+brow('Teplovodivá pasta', pc.paste?'áno':'NIE', pc.paste?'':'bad')+brow('Prach', pc.dust+' %', pc.dust>=70?'bad':'')+brow('Napätie zdroja 12V', need(pc)>dd(pc.psu).w?'11.4 V (preťažený)':'12.08 V', need(pc)>dd(pc.psu).w?'bad':'')+'</div>' : '<div class="bsec">Bez údajov.</div>';
  if (U.bios==='oc') h += '<div class="bsec">'+(unlocked(c) ? brow('Násobič CPU', (c.ghz*(1+(pc.oc||0)*0.06)).toFixed(2)+' GHz')+brow('Pretaktovanie', (pc.oc||0)+' / 3')+'<div class="bopts">'+[0,1,2,3].map(x=>'<button class="'+((pc.oc||0)===x?'on':'')+'" data-a="oc" data-x="'+x+'">'+(x?'+'+x*6+' %':'Bez OC')+'</button>').join('')+'</div>'+brow('Teplota pri záťaži', T.cpu+' °C'+(T.cpu>90?' – nestabilné, PC padne!':''), T.cpu>90?'bad':'') : '<p class="bnote">Procesor '+esc(c.n)+' je zamknutý – nedá sa pretaktovať.</p>')+'</div>'
    + '<div class="bsec">'+brow('XMP profil pamäte', pc.xmp?'ZAPNUTÝ':'vypnutý', pc.xmp?'okc':'')+'<p class="bnote">XMP spustí RAM na plnej rýchlosti ('+dd(pc.ram[0]).mhz+' MHz). Rýchlejšia RAM pridá výkon procesoru (od 1600 MHz).</p><div class="bopts"><button class="on" data-a="xmp">'+(pc.xmp?'Vypnúť XMP':'Zapnúť XMP')+'</button></div></div>';
  if (U.bios==='boot') h += '<div class="bsec"><p class="bnote">Poradie spúšťania</p>'+pc.disk.map((d,i)=>'<div class="bboot'+(osDisk(pc)===d?' on':'')+'"><span>'+(osDisk(pc)===d?'▶':(i+1)+'.')+'</span><div>'+(d.b?'chyba disku':esc(dd(d).n)+'<small>'+(d.os?d.os:'prázdny')+'</small>')+'</div>'+(d.os&&!d.b&&osDisk(pc)!==d?'<button data-a="bootu" data-x="'+d.u+'">Spúšťať z neho</button>':'')+'</div>').join('')+brow('USB kľúč', S.tools.usb?'pripojený':'—')+'</div>';
  if (U.bios==='exit') h += '<div class="bsec"><p class="bnote">Zmeny sa uložia a počítač sa reštartuje.</p><div class="bopts"><button class="on" data-a="bexit">Uložiť zmeny a reštartovať</button></div></div>';
  return '<div class="bios bios2" style="position:absolute;inset:0"><div class="bhd"><b>MegaBIOS</b><span>UEFI Setup Utility</span><em>'+dstr()+' · '+tstr()+'</em></div>'+h+'</div><div class="bft">Ťukni na záložku · F10: Uložiť · Esc: Ukončiť</div></div>';
}
const ICO = {hw:'<rect x="6" y="6" width="12" height="12" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>', files:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10h18"/>', taskmgr:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6 15l3-4 3 3 3-6 3 4"/>', social:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="10" r="2.3"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M14.5 19c.3-2.2 1.6-4 4-4 2 0 3 1.4 3.3 3"/>', news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>', isp:'<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.2" r="1.2"/>', hry:'<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v5M4.5 12.5h5"/><circle cx="16" cy="11" r="1"/><circle cx="18" cy="14" r="1"/>', kasino:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.3"/><circle cx="16" cy="16" r="1.3"/><circle cx="12" cy="12" r="1.3"/>', shop:'<path d="M3 4h2l2.5 11h11L21 7H6.5"/><circle cx="9" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>', mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', chat:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>', bazar:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>', parnik:'<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v5M4.5 12.5h5"/><circle cx="16" cy="11" r="1"/><circle cx="18" cy="14" r="1"/>', set:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>', bench:'<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-6"/>', av:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>', bank:'<path d="M3 9l9-5 9 5M5 9v8M10 9v8M14 9v8M19 9v8M3 20h18"/>', inst:'<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M4 15v4h16v-4"/>', office:'<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h4"/>', tub:'<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>', crypto:'<circle cx="12" cy="12" r="9"/><path d="M10 7v10M13 7v10M9 8h4.5a2.2 2.2 0 0 1 0 4.4H9h5a2.3 2.3 0 0 1 0 4.6H9"/>', firma:'<path d="M4 21V7l8-4 8 4v14"/><path d="M9 21v-5h6v5M8 9h2M14 9h2M8 13h2M14 13h2"/>', web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>', apps:'<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>'};
const DA = [['web','Prehliadač','#1a73e8'],['apps','Aplikácie','#6c5ce7'],['shop','E-shop','#ff7a1a'],['mail','Pošta','#2f7df6'],['chat','Správy','#22b573'],['parnik','Parník','#2a475e'],['bazar','Bazár','#c9a227'],['office','Kancelária','#2e86de'],['tub','VideoTub','#e53935'],['crypto','Krypto','#f39c12'],['firma','Firma','#4a5d78'],['bank','Banka','#16a085'],['inst','Inštalátor','#27ae60'],['bench','Benchmark','#8e44ad'],['av','Antivírus','#d63031'],['set','Nastavenia','#5f6f86'],['social','Kamoši','#1877f2'],['files','Prieskumník','#e8a400'],['taskmgr','Správca úloh','#1f8a4c'],['hw','Môj hardvér','#0b7285']];
const TITLE = {web:'Prehliadač',apps:'Aplikácie',shop:'E-shop Komponenty.sk',mail:'Pošta',chat:'Správy',bazar:'Bazár',parnik:'Parník – herný obchod',set:'Nastavenia',bench:'3D Mark Lite',av:'Antivírus',bank:'Banka',office:'Kancelária',inst:'Inštalátor programov',tub:'VideoTub – tvoj kanál',crypto:'KryptoBurza',firma:'Moja firma',social:'Kamoši – sociálna sieť',news:'Zemplín24',isp:'Optinet',hry:'Hry.sk',kasino:'Automaty',files:'Prieskumník',taskmgr:'Správca úloh',hw:'Môj hardvér – prehľad a upgrade'};
const XCOL = {social:'#1877f2', news:'#c0392b', isp:'#0097a7', hry:'#43a047', kasino:'#8e24aa'};
const ico = (k, small) => { const a = DA.find(x=>x[0]===k)||['','',XCOL[k]||'#555']; return '<i class="ic'+(small?' s':'')+'" style="background:'+a[2]+'"><svg viewBox="0 0 24 24">'+(ICO[k]||'')+'</svg></i>'; };
const LOGO = '<span class="logo4"><i></i><i></i><i></i><i></i></span>';
// ---------- okná WinOS (viac okien, panel úloh) ----------
const wctx = () => U.v==='moj' ? 'me' : 'pc'+U.pc;
function wins(){ U.W = U.W||{}; return U.W[wctx()] = U.W[wctx()] || []; }
function wTop(){ const w = wins().filter(x=>!x.min); return w.length ? w[w.length-1] : null; }
function syncApp(){ const t = wTop(); U.app = t ? t.a : null; }
const smallScr = () => typeof window!=='undefined' && (window.innerWidth < 820 || window.innerHeight < 560);
function resetAppState(a){ if (a==='web') U.site = null; if (a==='mail') U.mailOpen = null; if (a==='chat') U.chat = null; if (a==='bench') U.bres = null; if (a==='set') U.setp = null; if (a==='files') U.fx = null; }
function openWin(a){ const W = wins(); let w = W.find(x=>x.a===a);
  if (w){ W.splice(W.indexOf(w),1); W.push(w); if (w.min){ w.min = 0; U.wAnim = {a, k:'rest'}; } }
  else { U.wN = (U.wN||0) + 1; W.push({a, min:0, max:0, x:null, y:null, o:U.wN % 6}); U.wAnim = {a, k:'open'}; resetAppState(a); }
  syncApp(); }
function winEl(a){ return document.querySelector('.win[data-w="'+a+'"]'); }
function winAnimOut(a, cls, fn){ const e = typeof document!=='undefined' && winEl(a); if (!e){ fn(); return render(); } e.classList.add(cls); setTimeout(()=>{ fn(); render(); }, 190); }
function winH(w, i, pc, mine, small){
  const an = U.wAnim && U.wAnim.a===w.a ? ' w'+U.wAnim.k : '', top = wTop()===w;
  const pos = (small || w.max) ? '' : (w.x!=null ? 'left:'+w.x+'px;top:'+w.y+'px;' : 'left:calc(5% + '+(w.o*26)+'px);top:calc(3% + '+(w.o*22)+'px);');
  return '<div class="win'+(small||w.max?' max':' fl')+(top?' act':'')+an+'" data-w="'+w.a+'" style="z-index:'+(10+i)+';'+pos+'"><div class="tb">'+ico(w.a,1)+'<span>'+esc(TITLE[w.a])+'</span>'
    +'<button class="wbtn" data-a="wmin" data-x="'+w.a+'" aria-label="Minimalizovať"><svg viewBox="0 0 12 12"><path d="M2 6.5h8"/></svg></button>'
    +(small?'':'<button class="wbtn" data-a="wmax" data-x="'+w.a+'" aria-label="Maximalizovať"><svg viewBox="0 0 12 12">'+(w.max?'<path d="M3.5 4.5h5v5h-5zM5 4.5V2.5h5v5H8.5"/>':'<path d="M2.5 2.5h7v7h-7z"/>')+'</svg></button>')
    +'<button class="wbtn x" data-a="wclose" data-x="'+w.a+'" aria-label="Zavrieť"><svg viewBox="0 0 12 12"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7"/></svg></button></div><div class="bd">'+appH(w.a, pc, mine)+'</div></div>';
}
const WP = [['vlna','Modrá vlna'],['tatry','Tatry'],['mesto','Neónové mesto'],['plamen','Žiara'],['les','Hmla v lese'],['kopce','Zelené kopce']];
function uiS(){ S.ui = S.ui || {wp:'vlna', ac:'#1a73e8', dark:0}; return S.ui; }
function deskStyle(mine){ const u = uiS(); return mine ? 'background-image:url(img/wp/'+u.wp+'.webp?v=1);--wa:'+u.ac : 'background-image:url(img/wp/vlna.webp?v=1);--wa:#1a73e8'; }
function deskH(pc, mine){
  const apps = DA.filter(a=>(mine ? ['hw','files','web','mail','chat','social','parnik','zv','ff','office','bench','pred','promo','rel','apps','set'] : ['files','av','bench','inst','mig','rel','set']).includes(a[0]));
  const badge = mine ? {mail:unreadMail(), chat:unreadChat()} : {};
  const W = wins(), small = smallScr(); syncApp(); const top = wTop();
  let h = '<div class="icons">'+apps.map(a=>'<button class="ico" data-a="app" data-x="'+a[0]+'">'+ico(a[0])+(badge[a[0]]?'<b class="ib">'+badge[a[0]]+'</b>':'')+'<span>'+a[1]+'</span></button>').join('')+'</div>';
  W.forEach((w,i)=>{ if (w.min || (small && w!==top)) return; h += winH(w, i, pc, mine, small); });
  U.wAnim = null;
  if (U.start) h += '<div class="startm"><div class="su"><i class="avt">'+(mine?'<img src="img/faces/f1.webp?v=1" alt="">':'U')+'</i><div><b>'+(mine?'Michal':'Používateľ')+'</b><br><span>'+esc(osDisk(pc).os)+'</span></div></div><div class="sg">'+apps.concat(DA.filter(a=>a[0]==='taskmgr')).map(a=>'<button class="ico sm" data-a="app" data-x="'+a[0]+'">'+ico(a[0],1)+'<span>'+a[1]+'</span></button>').join('')+'</div><button class="pwr" data-a="shutdown">⏻ Vypnúť</button></div>';
  const dls = mine ? Object.keys(S.dl) : [];
  const dlp = dls.length ? Math.floor(dls.reduce((a,id)=>a + S.dl[id]/GM.find(g=>g.id==id).gb, 0)/dls.length*100) : 0;
  return h + '<div class="task"><button class="sb'+(U.start?' on':'')+'" data-a="start" aria-label="Štart">'+LOGO+'</button><div class="tapps">'+W.map(w=>'<button class="tapp'+(w===top?' on':'')+(w.min?' mn':'')+'" data-a="wtask" data-x="'+w.a+'" aria-label="'+esc(TITLE[w.a])+'">'+ico(w.a,1)+'<span>'+esc(DA.find(x=>x[0]===w.a)[1])+'</span></button>').join('')+'</div>'+(dls.length?'<button class="dlind" data-a="app" data-x="parnik">↓ '+dlp+' %</button>':'')+'<span class="tray">'+tstr()+'<br>'+dstr()+'</span></div>';
}
function mobile(){ return '<h3 style="margin-top:14px">Mobil</h3><div class="card"><div class="row"><button data-a="mob" data-x="mail">Pošta'+(unreadMail()?' ('+unreadMail()+')':'')+'</button><button data-a="mob" data-x="chat">Správy'+(unreadChat()?' ('+unreadChat()+')':'')+'</button><button data-a="mob" data-x="shop">E-shop</button></div></div>'+(U.mob?'<div class="card" style="background:#f3f5f8;color:#16202e">'+appH(U.mob, null, true)+'</div>':''); }

const WBAN = {shop:['komponenty','Komponenty.sk','Diely a náradie pre servis · doručenie do rána'], bazar:['bazar','Bazár.sk','Kúp a predaj použité veci'], tub:['videotub','VideoTub','Tvoj kanál, videá a živé vysielanie'], bank:['banka','Banka24','Internetbanking · bezpečne a rýchlo'], crypto:['krypto','KryptoBurza','BitMinca a EterKoin – obchoduj 24/7']};
function appH(app, pc, mine){ const h = appH0(app, pc, mine), b = WBAN[app];
  return b ? '<div class="wban w-'+app+'" style="background-image:linear-gradient(90deg,#000b,#0004 55%,#0000),url(img/web/'+b[0]+'.webp?v=1)"><div><b>'+b[1]+'</b><span>'+b[2]+'</span></div></div>'+h : h; }
function appH0(app, pc, mine){
  if (app==='web') return webH(pc, mine);
  if (app==='apps') return appsH(pc, mine);
  if (app==='set') return setH(pc, mine);
  if (app==='bench') return bench2H(pc, mine);
  if (app==='pred') return predH();
  if (app==='promo') return promoH();
  if (app==='mine') return mineH(pc, mine);
  if (app==='mig') return migH(pc, mine);
  if (app==='av'){ const d = osDisk(pc); const sc = U.scanned===pc.id;
    if (!sc) return '<div class="avh">'+ico('av')+'<div><h3>Ochrana počítača</h3><p class="mute">Posledná kontrola: nikdy. Spusti úplnú kontrolu systému.</p></div></div><button data-a="avscan">Spustiť úplnú kontrolu ('+(15+Math.round(20/dd(d).spd))+' min)</button>';
    if (!d.vir) return '<div class="avh ok">'+ico('av')+'<div><h3>Počítač je chránený</h3><p class="mute">Nenašli sa žiadne hrozby.</p></div></div><button data-a="avscan">Skontrolovať znova</button>';
    return '<div class="avh bad">'+ico('av')+'<div><h3>Nájdené hrozby: '+d.vir+'</h3><p class="mute">Odporúčame ich hneď odstrániť.</p></div></div><div class="list">'+Array.from({length:d.vir},(_,i)=>'<div class="it"><div><b>'+THREATS[(i*5+d.vir)%THREATS.length]+'</b><br><span class="mute">'+FILES[(i*3+1)%FILES.length]+'</span></div><span class="tag b">'+(i%3?'stredné':'vysoké')+'</span></div>').join('')+'</div><button data-a="avclean">Odstrániť všetky ('+(10+d.vir*4)+' min)</button>'; }
  if (app==='shop') return shopH();
  if (app==='mail') return mailH();
  if (app==='chat') return chatH();
  if (app==='bazar') return bazarH();
  if (app==='parnik') return parnik2H(pc);
  if (app==='inst') return instAppH(pc);
  if (app==='office') return officeH();
  if (app==='tub') return tubH();
  if (app==='crypto') return cryptoH();
  if (app==='firma') return firmaH();
  if (app==='news') return newsH();
  if (app==='isp') return ispH();
  if (app==='hry') return hryH();
  if (app==='kasino') return slotH();
  if (app==='social') return socialH();
  if (app==='files') return fxH(pc, mine);
  if (app==='hw') return hwH(mine ? pc : myPc());
  if (app==='taskmgr') return tmH(pc, mine);
  if (app==='bank') return '<h3>Banka</h3><dl class="stat"><dt>Zostatok</dt><dd>'+eur(S.money)+'</dd><dt>Zarobené celkovo</dt><dd>'+eur(S.stats.earned)+'</dd><dt>Minuté v e-shope</dt><dd>'+eur(S.spent)+'</dd><dt>Mesačné náklady</dt><dd>nájom 200 € + internet '+NET[S.net][1]+' €</dd></dl>';
  return '';
}
// ---------- Nastavenia WinOS (ako vo Windows) ----------
const SC = [['sys','Systém','Informácie o počítači','#2f7df6','<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',1],
 ['disp','Obrazovka','Rozlíšenie, Hz, nočné svetlo','#00a2c7','<rect x="3" y="5" width="18" height="11" rx="1.5"/><path d="M9 20h6"/><circle cx="12" cy="10.5" r="2.4"/>',0],
 ['pers','Prispôsobenie','Tapeta, farby, režim','#d4497a','<circle cx="12" cy="12" r="8.5"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/><path d="M12 20.5c-1.5 0-2-1.5-1-2.5s1-3 3-3h3"/>',0],
 ['stor','Úložisko','Disky a obsadené miesto','#7b61ff','<rect x="4" y="5" width="16" height="6" rx="1.5"/><rect x="4" y="13" width="16" height="6" rx="1.5"/><path d="M7.5 8h.01M7.5 16h.01"/>',1],
 ['net','Sieť a internet','Pripojenie, rýchlosť, tarify','#0f9d58','<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.2" r="1.2"/>',0],
 ['sec','Zabezpečenie a antivírus','Ochrana, firewall','#e0533d','<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',1],
 ['apps','Aplikácie','Nainštalované programy','#6c5ce7','<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',1],
 ['upd','Aktualizácie','WinOS Update, ovládače','#1a73e8','<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4.5h-4.5"/>',1],
 ['snd','Zvuk','Hlasitosť a výstup','#f39c12','<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',0],
 ['pwr','Napájanie a výkon','Profil výkonu, zdroj, teploty','#27ae60','<path d="M12 3v8M7 6.2a7.5 7.5 0 1 0 10 0"/>',1],
 ['acc','Účty','Tvoj profil','#5f6f86','<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',1]];
const sico = c => '<i class="sic" style="background:'+c[3]+'"><svg viewBox="0 0 24 24">'+c[4]+'</svg></i>';
const srow = (l, v, sub) => '<div class="srow"><div><span>'+l+'</span>'+(sub?'<small>'+sub+'</small>':'')+'</div><b>'+v+'</b></div>';
const tgl = (on, a, x) => '<button class="tgl'+(on?' on':'')+'" data-a="'+a+'"'+(x!=null?' data-x="'+x+'"':'')+' aria-label="Prepínač"><i></i></button>';
const ISP = ['DSL Štart','Optika 50','Optika 100','Optika 300','Optika Giga'];
const RES = ['800×600','1024×768','1280×720','1280×1024','1366×768','1440×900','1600×900','1680×1050','1920×1080','2560×1080','2560×1440','3440×1440','3840×2160'];
const rpx = r => { const m = String(r).split('×'); return (+m[0]||1920)*(+m[1]||1080); };
function resF(){ if (!S.res || !S.mon) return 1; return Math.max(0.6, Math.min(1.9, Math.sqrt(rpx(dd(S.mon).res)/rpx(S.res)))); }
function setH(pc, mine){
  const cats = SC.filter(c=>mine || c[5]), cur = cats.find(c=>c[0]===U.setp) || cats[0];
  const nav = '<div class="snav">'+(mine?'<div class="sprof"><img src="img/faces/f1.webp?v=1" alt=""><div><b>Michal</b><span>Miestny účet · správca</span></div></div>':'<div class="sprof"><i class="avt">U</i><div><b>'+esc(pc.nm)+'</b><span>Počítač zákazníka</span></div></div>')
    + cats.map(c=>'<button class="sni'+(c===cur?' on':'')+'" data-a="setp" data-x="'+c[0]+'">'+sico(c)+'<div><b>'+c[1]+'</b><span>'+c[2]+'</span></div><em>›</em></button>').join('')+'</div>';
  return '<div class="sset'+(U.setp?' has':'')+'">'+nav+'<div class="spage" data-p="'+cur[0]+'"><button class="sback" data-a="setp" data-x="">‹ Nastavenia</button><h2 class="sh">'+sico(cur)+cur[1]+'</h2>'+setPage(cur[0], pc, mine)+'</div></div>';
}
function setPage(p, pc, mine){
  const d = osDisk(pc), T = temps(pc);
  if (p==='sys'){ const c = dd(pc.cpu), r0 = pc.ram[0] && dd(pc.ram[0]);
    return '<div class="scard shero">'+(pc.case?'<div class="shimg">'+prodImg(dd(pc.case))+'</div>':'')+'<div><b>'+(mine?'MICHAL-PC':'PC-'+pc.id)+'</b><span>'+esc(d.os)+' · '+(mine?'tvoj počítač':esc(pc.nm))+'</span>'+(pc.bench?'<em>Skóre 3D Mark: '+pc.bench+'</em>':'')+'</div></div>'
      +'<div class="scard">'+srow('Procesor', esc(c.n), c.c+' jadier / '+c.t+' vlákien · '+c.ghz+' GHz'+(pc.oc&&unlocked(c)?' · pretaktovaný +'+pc.oc*6+' %':''))
      +srow('Grafika', pc.gpu?esc(dd(pc.gpu).n):'integrovaná', pc.gpu?dd(pc.gpu).vram+' GB VRAM · '+(d.drv===pc.gpu.i?'ovládače nainštalované':'<span class="bad">chýbajú ovládače</span>'):'')
      +srow('Pamäť RAM', ramGb(pc)+' GB', r0 ? r0.type+' · '+(pc.xmp?r0.mhz:Math.min(r0.mhz,{DDR:400,DDR2:667,DDR3:1333,DDR4:2133,DDR5:4800}[r0.type]))+' MHz · '+ramMods(pc)+' modul(y)'+(pc.xmp?' · XMP':'') : '')
      +srow('Základná doska', esc(dd(pc.mobo).n), dd(pc.mobo).sock+' · '+dd(pc.mobo).form)
      +srow('Zdroj', esc(dd(pc.psu).n), 'záťaž asi '+Math.round(need(pc)/dd(pc.psu).w*100)+' %')
      +(pc.cool?srow('Chladič', esc(dd(pc.cool).n), T?'teplota CPU '+T.cpu+' °C':''):'')
      +srow('Disky', pc.disk.filter(x=>!x.b).length+' ks', pc.disk.map(x=>x.b?'chyba':esc(dd(x).n)).join(', '))
      +srow('Herný výkon', 'CPU '+cpuScore(pc)+' · GPU '+gpuScore(pc))+'</div>'
      +'<div class="row"><button data-a="app" data-x="taskmgr">Správca úloh</button><button class="ghost" data-a="app" data-x="files">Prieskumník</button></div>'+(mine?'<p class="mute">Premenovanie, aktivácia: WinOS je aktivovaný digitálnou licenciou.</p>':'');
  }
  if (p==='disp'){ const m = dd(S.mon), nat = m.res, nw = rpx(nat), rs = RES.filter(r=>rpx(r)<=nw && +r.split('×')[0] <= +nat.split('×')[0]); if (!rs.includes(nat)) rs.push(nat);
    return '<div class="scard shero"><div class="shimg">'+prodImg(m)+'</div><div><b>'+esc(m.n)+'</b><span>'+m.inch+' · natívne '+nat+' · do '+m.hz+' Hz</span><em>Pripojený cez '+(m.y>=2014?'DisplayPort':m.y>=2008?'HDMI':'VGA')+'</em></div></div>'
      +'<h4 class="sst">Rozlíšenie obrazovky</h4><div class="scard sopts">'+rs.reverse().map(r=>{ const on = (S.res||nat)===r; return '<button class="sopt'+(on?' on':'')+'" data-a="res" data-x="'+(r===nat?'':r)+'"><i></i><span>'+r+(r===nat?' <small>(odporúčané)</small>':'')+'</span></button>'; }).join('')+'</div>'
      +'<p class="mute">Nižšie rozlíšenie odľahčí grafiku – v hrách na tvojom PC pridá FPS (teraz ×'+resF().toFixed(2)+'), ale obraz je menej ostrý.</p>'
      +'<h4 class="sst">Obnovovacia frekvencia</h4><div class="chipsel">'+[60,75,144,165,170,180,240].filter(z=>z<=m.hz).map(z=>'<button class="'+(S.hz===z?'on':'')+'" data-a="hz" data-x="'+z+'">'+z+' Hz</button>').join('')+'</div>'
      +'<div class="scard">'+srow('Nočné svetlo', tgl(S.night,'night'), 'Teplejšie farby večer, menej modrého svetla')+'</div>';
  }
  if (p==='pers'){ const u = uiS();
    return '<div class="sprev" style="background-image:url(img/wp/'+u.wp+'.webp?v=1)"><div class="spw'+(u.dark?' dk':'')+'" style="--wa:'+u.ac+'"><i></i><i></i><i></i></div><div class="spt" style="background:'+(u.dark?'#0b1220e8':'#0a1222c0')+'"><i style="background:'+u.ac+'"></i></div></div>'
      +'<h4 class="sst">Pozadie</h4><div class="wpg">'+WP.map(([k,n])=>'<button class="wpt'+(u.wp===k?' on':'')+'" data-a="wp" data-x="'+k+'"><img src="img/wp/'+k+'_t.webp?v=1" alt="" loading="lazy"><span>'+n+'</span></button>').join('')+'</div>'
      +'<h4 class="sst">Farba zvýraznenia</h4><div class="acg">'+['#1a73e8','#0f9d58','#e0533d','#ff7a1a','#8e44ad','#d4497a','#00a2c7','#5f6f86'].map(c=>'<button class="acc'+(u.ac===c?' on':'')+'" style="background:'+c+'" data-a="uac" data-x="'+c+'" aria-label="Farba '+c+'"></button>').join('')+'</div>'
      +'<h4 class="sst">Režim</h4><div class="seg"><button class="'+(u.dark?'':'on')+'" data-a="theme" data-x="0">☀ Svetlý</button><button class="'+(u.dark?'on':'')+'" data-a="theme" data-x="1">☾ Tmavý</button></div>';
  }
  if (p==='stor'){ const tot = pc.disk.filter(x=>!x.b).reduce((a,x)=>a+dd(x).gb,0), apps = Object.keys(d.apps||{}).reduce((a,id)=>a+(APPS.find(x=>x.id===id)||{gb:0}).gb,0), games = Object.keys(d.games||{}).reduce((a,id)=>a+GM.find(x=>x.id===id).gb,0), drv = d.drv!=null?1:0, used = usedGb(d);
    const seg = [['Systém',20,'#2f7df6'],['Aplikácie',apps,'#7b61ff'],['Hry',games,'#ff7a1a'],['Ovládače',drv,'#0f9d58'],['Súbory a dočasné',(fsx(d,pc), fsGb(d)),'#f2b400']];
    const dls = mine ? Object.keys(S.dl) : [];
    return '<div class="scard"><div class="stb"><b>'+Math.round(used)+' GB</b> obsadených z '+tot+' GB<span>voľných '+Math.max(0,Math.round(tot-used))+' GB</span></div><div class="sbar">'+seg.map(s=>s[1]>0?'<i style="width:'+Math.max(0.6,s[1]/tot*100)+'%;background:'+s[2]+'"></i>':'').join('')+'</div>'
      +'<div class="sleg">'+seg.map(s=>'<span><i style="background:'+s[2]+'"></i>'+s[0]+' '+(Math.round(s[1]*10)/10)+' GB</span>').join('')+'</div></div>'
      +'<h4 class="sst">Disky</h4><div class="scard">'+pc.disk.map(x=>{ const g = dd(x); return '<div class="sdisk"><div class="shimg sm">'+prodImg(g)+'</div><div><b>'+esc(g.n)+'</b><span>'+(x.b?'<span class="bad">disk nefunguje</span>':g.type+' · '+(g.gb>=1000?(g.gb/1000)+' TB':g.gb+' GB')+' · rýchlosť '+g.spd+'× HDD'+(x===d?' · systémový (C:)':x.os?' · '+x.os:' · dátový'))+'</span></div></div>'; }).join('')+'</div>'
      +(dls.length?'<h4 class="sst">Práve sa sťahuje</h4><div class="scard">'+dls.map(id=>{ const g = GM.find(x=>x.id==id); return srow(esc(g.n), Math.floor(S.dl[id]/g.gb*100)+' %', S.dl[id].toFixed(1)+' / '+g.gb+' GB'); }).join('')+'</div>':'')
      +'<h4 class="sst">Obsah systémového disku</h4><div class="scard">'+srow('WinOS','20 GB')+Object.keys(d.apps||{}).map(a=>srow(esc(APPS.find(x=>x.id===a).n), APPS.find(x=>x.id===a).gb+' GB')).join('')+Object.keys(d.games||{}).map(g=>srow(esc(GM.find(x=>x.id===g).n), GM.find(x=>x.id===g).gb+' GB','hra')).join('')+(drv?srow('Ovládače grafiky','1 GB'):'')+srow('Dočasné súbory', gbS(d.fs.tmp), 'dá sa vyčistiť')+srow('Stiahnuté a kôš', gbS(d.fs.dl.concat(d.fs.bin).reduce((a,x)=>a+x.gb,0)))+'</div><div class="row"><button data-a="fxclean">Čistenie disku</button><button class="ghost" data-a="app" data-x="files">Otvoriť Prieskumník</button></div>';
  }
  if (p==='net'){ const n = NET[S.net], sp = U.spd;
    return '<div class="scard snet"><div class="sneti"><svg viewBox="0 0 24 24"><path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.2" r="1.2"/></svg></div><div><b>Ethernet · Pripojené</b><span>'+ISP[S.net]+' · '+n[0]+' Mbps · '+n[1]+' €/mesiac</span></div></div>'
      +'<div class="scard sspeed">'+(sp==='run'?'<div class="spdrun"><div class="spdg"><i></i></div><b>Meriam rýchlosť…</b><span>Sťahovanie a odosielanie</span></div>'
        : sp && sp.d ? '<div class="spdres"><div><small>↓ Sťahovanie</small><b>'+sp.d+'</b><span>Mbps</span></div><div><small>↑ Odosielanie</small><b>'+sp.u+'</b><span>Mbps</span></div><div><small>Odozva</small><b>'+sp.p+'</b><span>ms</span></div></div><button class="ghost" data-a="speedt">Merať znova</button>'
        : '<p class="mute">Zisti, akú rýchlosť ti poskytovateľ naozaj dáva.</p><button data-a="speedt">Spustiť test rýchlosti</button>')+'</div>'
      +(mine?'<h4 class="sst">Tarify poskytovateľa</h4><div class="targ">'+NET.map((t,i)=>[t,i]).filter(([t])=>t[2]<=date().getFullYear()).map(([t,i])=>'<div class="tar'+(S.net===i?' on':'')+'"><b>'+t[0]+' <small>Mbps</small></b><span>'+ISP[i]+'</span><em>'+t[1]+' € / mes.</em><small class="mute">Hra 50 GB za '+Math.max(1,Math.round(50*1024*8/t[0]/60))+' min</small>'+(S.net===i?'<span class="tag ok">tvoj tarif</span>':'<button data-a="net" data-x="'+i+'">Prejsť</button>')+'</div>').join('')+'</div><p class="mute">Zmena tarifu platí hneď, platíš ho od ďalšieho mesiaca.</p>':'');
  }
  if (p==='sec'){ const sc = U.scanned===pc.id, pro = (d.apps||{}).avpro, bad = sc && d.vir;
    return '<div class="scard ssec '+(bad?'bad':'ok')+'"><svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'+(bad?'<path d="M12 8v5M12 16h.01"/>':'<path d="M8.5 12l2.5 2.5 4.5-5"/>')+'</svg><div><b>'+(bad?'Nájdené hrozby: '+d.vir:sc?'Počítač je chránený':'Ochrana je zapnutá')+'</b><span>'+(sc?'Posledná kontrola: dnes':'Úplná kontrola ešte neprebehla')+'</span></div></div>'
      +'<div class="scard">'+srow('Antivírus', pro?'Antivírus Pro':'WinOS Obranca', pro?'chráni pred vírusmi z warezu (riziko 8 %)':'základná ochrana – warez nakazí PC v 45 % prípadov')
      +(mine?srow('Firewall', tgl(S.fw!==0,'fw'), 'Blokuje podozrivé pripojenia'):srow('Firewall','zapnutý'))+srow('Ochrana pri sťahovaní', pro?'rozšírená':'základná')+srow('Aktualizácie zabezpečenia', updBehind(pc,d)>=3?'<span class="bad">'+updBehind(pc,d)+' mes. pozadu</span>':updBehind(pc,d)>=1?'čaká '+updBehind(pc,d)+' mes.':'aktuálne', 'Posledná inštalácia '+dshort(fsx(d,pc).upd))+'</div>'
      +'<div class="row"><button data-a="app" data-x="av">Otvoriť Antivírus</button>'+(pro?'':'<button class="ghost" data-a="app" data-x="inst">Inštalovať Antivírus Pro</button>')+'</div>';
  }
  if (p==='apps'){ const has = APPS.filter(a=>a.id==='drv' ? (pc.gpu && d.drv===pc.gpu.i) : (d.apps||{})[a.id]), ng = Object.keys(d.games||{}).length;
    return '<div class="scard">'+srow('Nainštalované programy', has.length+' z '+APPS.length)+srow('Hry', ng)+'</div><div class="scard">'+(has.length?has.map(a=>srow(esc(a.n), a.gb+' GB')).join(''):'<p class="mute">Zatiaľ len programy, ktoré prišli so systémom.</p>')+'</div><button data-a="app" data-x="inst">Otvoriť Inštalátor programov</button>';
  }
  if (p==='upd') return updPage(pc, d, mine);
  if (p==='snd'){ const v = S.vol==null ? 70 : S.vol;
    return '<div class="scard">'+srow('Zvuk', tgl(!S.mute,'sndt'), 'Pípanie pri štarte, pokladnička, zvonček')+'</div>'
      +'<h4 class="sst">Hlasitosť · '+v+' %</h4><div class="volb">'+[0,25,50,75,100].map(x=>'<button class="'+(v===x?'on':'')+'" data-a="vol" data-x="'+x+'"><i style="height:'+(8+x/4)+'px"></i>'+x+'</button>').join('')+'</div>'
      +'<div class="scard">'+srow('Výstup', 'Reproduktory', 'Realtek High Definition Audio')+srow('Vstup', S.vid&&S.vid.mic?'Mikrofón':'Mikrofón na webkamere')+'</div>';
  }
  if (p==='pwr'){ const ld = Math.round(need(pc)/dd(pc.psu).w*100);
    return (mine?'<h4 class="sst">Profil výkonu</h4><div class="pwrg">'+[['usp','Úsporný','−15 % výkonu, tichší'],['vyv','Vyvážený','odporúčaný'],['vyk','Maximálny','+6 % v hrách a teste']].map(([k,n,t])=>'<button class="'+((S.pw||'vyv')===k?'on':'')+'" data-a="pw" data-x="'+k+'"><b>'+n+'</b><span>'+t+'</span></button>').join('')+'</div>':'')
      +'<h4 class="sst">Zdroj</h4><div class="scard"><div class="stb"><b>'+need(pc)+' W</b> z '+dd(pc.psu).w+' W<span>'+ld+' %</span></div><div class="sbar"><i style="width:'+Math.min(100,ld)+'%;background:'+(ld>100?'#e0533d':ld>80?'#f39c12':'#0f9d58')+'"></i></div><p class="mute">'+(ld>100?'Zdroj nestačí – pri záťaži sa PC vypne.':ld>80?'Zdroj je na hrane.':'Zdroj má rezervu.')+'</p></div>'
      +(T?'<h4 class="sst">Teploty</h4><div class="scard">'+srow('Procesor', '<span class="'+(T.cpu>85?'bad':'')+'">'+T.cpu+' °C</span>')+srow('Ventilátor CPU', T.fan+' %')+srow('Prach v PC', pc.dust+' %')+'</div>':'');
  }
  if (p==='acc'){ if (!mine){ const j = S.jobs.find(x=>x.pc==pc.id); return '<div class="scard shero">'+(j?ava(j.cust,'big'):'<i class="avt big">U</i>')+'<div><b>'+esc(j?j.cust:'Používateľ')+'</b><span>Miestny účet</span></div></div>'; }
    return '<div class="scard shero"><img class="sava" src="img/faces/f1.webp?v=1" alt=""><div><b>Michal</b><span>michal@posta.sk · správca</span><em>Majiteľ servisu PC</em></div></div><div class="scard">'+srow('Reputácia', S.rep+' ★')+srow('Hotové zákazky', S.stats.done)+srow('Zarobené celkovo', eur(S.stats.earned))+srow('Zostatok na účte', eur(S.money))+'</div><div class="row"><button data-a="app" data-x="web">Otvoriť Banku24 v prehliadači</button></div>';
  }
  return '';
}
function fps(pc, g, mine){ let f = Math.min(cpuScore(pc)/g.cr, gpuScore(pc)*(mine?resF():1)/g.gr) * 60; if (ramGb(pc) < (g.y>=2018?8:4)) f *= 0.7; f = Math.round(f); return mine ? Math.min(f, S.hz) : f; }
function benchH(pc, mine){
  if (U.bres && U.bres.pc===pc.id){ const b = U.bres;
    if (b.hot) return '<h3>Modrá obrazovka!</h3><p>Počas testu sa procesor prehrial ('+temps(pc).cpu+' °C) a systém spadol. Zníž pretaktovanie v BIOSe alebo daj lepší chladič.</p><button data-a="brun">Znova</button>';
    if (b.off) return '<h3>Výpadok!</h3><p>Uprostred testu počítač zhasol. Zdroj '+dd(pc.psu).w+' W nestačí, PC potrebuje okolo '+need(pc)+' W.</p><button data-a="brun">Znova</button>';
    return '<h3>Výsledok: '+b.pts+' bodov</h3><p class="mute">Procesor '+cpuScore(pc)+' · Grafika '+gpuScore(pc)+'</p><div class="bar"><i style="width:'+Math.min(100,b.pts/300)+'%"></i></div><h3 style="margin-top:10px">Odhad FPS (1080p, vysoké)</h3>'
      +GM.filter(g=>g.y<=date().getFullYear()).map(g=>'<p>'+g.n+': <b>'+fps(pc,g,mine)+' FPS</b></p>').join('')+(mine?'<p class="mute">FPS sú obmedzené frekvenciou monitora ('+S.hz+' Hz).</p>':'')+'<button data-a="brun">Spustiť znova</button>'; }
  return '<h3>3D Mark Lite</h3><p>Zaťaží procesor aj grafiku a zmeria výkon. Trvá 10 minút.</p><button data-a="brun">Spustiť test</button>';
}
const CATS = [['cpu','Procesory'],['gpu','Grafiky'],['mobo','Dosky'],['ram','RAM'],['psu','Zdroje'],['disk','Disky'],['cool','Chladiče'],['case','Skrinky'],['mon','Monitory'],['tool','Náradie']];
function shopH(){
  U.sort = U.sort || 'new'; U.brand = U.brand || 'all';
  let h = '<div class="shead"><b>Komponenty.sk</b><span>'+(S.disc?'servisná zľava '+Math.round(S.disc*100)+' %':'doprava zadarmo do rána')+'</span></div>';
  h += shopBan() + '<div class="cats">'+CATS.map(c=>'<button class="'+(U.cat===c[0]?'on':'')+'" data-a="cat" data-x="'+c[0]+'">'+c[1]+'</button>').join('')+'</div>';
  if (U.cat==='tool') h += '<div class="pgrid">'+Object.values(TL).map(t=>'<div class="pcard">'+toolImg()+'<b>'+esc(t.n)+'</b><p class="mute">'+esc(t.d)+'</p><div class="pfoot"><span class="pr">'+eur(t.pr)+'</span>'+(S.tools[t.id]&&!t.uses?'<span class="tag ok">máš</span>':'<button data-a="add" data-x="tool" data-y="'+t.id+'">Do košíka</button>')+'</div></div>').join('')+'</div>';
  else {
    let items = U.cat==='deal' ? dealItems() : DB[U.cat].filter(inShop);
    const brands = [...new Set(items.map(d=>d.br).filter(Boolean))], socks = [...new Set(items.map(d=>d.sock).filter(Boolean))], types = [...new Set(items.map(d=>d.type).filter(Boolean))];
    if (U.brand!=='all') items = items.filter(d=>d.br===U.brand);
    if (U.sock && items.some(d=>d.sock)) items = items.filter(d=>!d.sock || d.sock===U.sock);
    if (U.rt && items.some(d=>d.type||d.ram)) items = items.filter(d=>(d.type||d.ram)===U.rt);
    if (U.maxp) items = items.filter(d=>buyPrice(d)<=U.maxp);
    const perf = d => d.sc || d.w || d.gb || d.hz || d.spd || 0;
    items.sort({new:(a,b)=>(b.y*12+(b.m||1))-(a.y*12+(a.m||1)), pa:(a,b)=>buyPrice(a)-buyPrice(b), pd:(a,b)=>buyPrice(b)-buyPrice(a), perf:(a,b)=>perf(b)-perf(a)}[U.sort]);
    h += '<div class="filt"><label>Zoradiť<select data-ch="sort">'+[['new','Najnovšie'],['pa','Cena ↑'],['pd','Cena ↓'],['perf',U.cat==='cpu'||U.cat==='gpu'?'Výkon':'Parametre']].map(o=>'<option value="'+o[0]+'"'+(U.sort===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label>'
      +(brands.length>1?'<label>Značka<select data-ch="brand"><option value="all">Všetky</option>'+brands.map(b=>'<option'+(U.brand===b?' selected':'')+'>'+b+'</option>').join('')+'</select></label>':'')
      +(socks.length>1?'<label>Pätica<select data-ch="sock"><option value="">Všetky</option>'+socks.map(b=>'<option'+(U.sock===b?' selected':'')+'>'+b+'</option>').join('')+'</select></label>':'')
      +((U.cat==='ram'||U.cat==='mobo')?'<label>Typ RAM<select data-ch="rt"><option value="">Všetky</option>'+[...new Set(items.concat(DB[U.cat].filter(inShop)).map(d=>d.type||d.ram))].map(b=>'<option'+(U.rt===b?' selected':'')+'>'+b+'</option>').join('')+'</select></label>':'')
      +'<label>Do ceny<select data-ch="maxp"><option value="0">Bez limitu</option>'+[50,100,150,200,300,500,800,1200].map(v=>'<option value="'+v+'"'+(U.maxp===v?' selected':'')+'>'+v+' €</option>').join('')+'</select></label></div>';
    h += '<p class="mute">'+items.length+' produktov</p><div class="pgrid">'+items.map(d=>'<div class="pcard">'+prodImg(d)+'<b>'+esc(d.n)+'</b><div class="chips">'+specChips(d)+'</div><div class="pfoot"><span class="pr">'+priceTag(d)+(mktF(d.k)>1?' <small class="up">↑</small>':'')+'</span><button class="ghost" data-a="info" data-x="'+d.k+'" data-y="'+d.i+'">Detail</button><button data-a="add" data-x="'+d.k+'" data-y="'+d.i+'">Kúpiť</button></div></div>').join('')+'</div>';
  }
  const tot = U.cart.reduce((a,c)=>a+c.p,0);
  if (U.cart.length) h += '<button class="cartbar" data-a="cart"><span>Košík · '+U.cart.length+' ks</span><b>'+eur(tot)+' ▸</b></button>';
  if (!S.disc || (S.disc<0.15 && S.spent>=5000)) h += S.spent>=1500 ? (S.discAsk?'<p class="mute">Čakáš na odpoveď o zľave.</p>':'<button data-a="askdisc">Požiadať o servisnú zľavu</button>') : '<p class="mute">Po nákupe za 1 500 € môžeš požiadať o servisnú zľavu (zatiaľ '+eur(S.spent)+').</p>';
  return h;
}
function specChips(d){ const c = ({cpu:[d.sock,d.c+' jadier',d.ghz+' GHz','výkon '+d.sc], gpu:[d.vram+' GB',d.tdp+' W','výkon '+d.sc], mobo:[d.sock,d.ram,d.form], ram:[d.type,d.gb+' GB',d.mhz+' MHz'], psu:[d.w+' W','kvalita '+d.q], disk:[d.type,d.gb>=1000?(d.gb/1000)+' TB':d.gb+' GB'], cool:['do '+d.w+' W'], case:[d.form], mon:[d.inch,d.res,d.hz+' Hz']})[d.k]||[]; return c.concat([String(d.y)]).map(x=>'<span>'+esc(x)+'</span>').join(''); }
function shortSpec(d){ return ({cpu:d.sock+' · '+d.c+'j/'+d.t+'v · výkon '+d.sc, gpu:d.vram+' GB · '+d.tdp+' W · výkon '+d.sc, mobo:d.sock+' · '+d.ram+' · '+d.form, ram:d.type+' · '+d.mhz+' MHz', psu:d.w+' W', disk:d.type+' · '+d.gb+' GB', cool:'do '+d.w+' W', case:d.form, mon:d.inch+' · '+d.res+' · '+d.hz+' Hz'})[d.k]+' · '+d.y; }
const hashS = t => { let h = 7; for (const c of String(t)) h = (h*31 + c.charCodeAt(0)) >>> 0; return h; };
const ini = n => String(n).replace(/^(Pán|Pani|Strýko|Teta)\s+/,'').replace(/[()–-].*$/,'').trim().split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase() || '?';
const FIRM = /Komponenty|Správca|Banka|\.sk|úrad|Kuriér|VideoTub|Parník|Bazár/i;
function faceOf(n){ n = String(n); if (n==='Ja' || n==='Michal') return 1; if (/pizzer/i.test(n)) return 8; if (/Fero/.test(n)) return 3; if (FIRM.test(n)) return 0;
  if (STUD.includes(n)) return /^(Nina|Laura|Ema)/.test(n) ? 5 : 4;
  const f = n.split(/\s+/)[0], fem = /ová$/.test(n) || (/a$/.test(f) && !/^(Pán|Kuba)$/.test(f)) || /^Pani/.test(n);
  return (fem ? [2,5,7] : [3,6,4])[hashS(n)%3]; }
function ava(n, cls){ const f = faceOf(n);
  if (f) return '<i class="ava'+(cls?' '+cls:'')+'"><img src="img/faces/f'+f+'.webp?v=1" alt="" loading="lazy" decoding="async"></i>';
  return '<i class="ava firm'+(cls?' '+cls:'')+'" style="background:hsl('+(hashS(n)%360)+',42%,40%)">'+esc(ini(n))+'</i>'; }
const dshort = d => d===S.day ? 'dnes' : d===S.day-1 ? 'včera' : (x => x.getDate()+'. '+(x.getMonth()+1)+'.')(date(d));
const snip = t => String(t).replace(/^(Ahoj|Dobrý deň|Zdravím)[^\n]*\n+/,'').replace(/\s+/g,' ').slice(0,90);
function offerBox(o, chat){
  if (o.state) return '<div class="offer done"><b>'+(o.state==='acc'?'✓ Zákazku si prijal':'Zákazku si odmietol')+'</b></div>';
  if (o.exp < S.day) return '<div class="offer done"><b>Ponuka vypršala</b></div>';
  return '<div class="offer"><small>PONUKA ZÁKAZKY</small><p>'+offerTerms(o)+'</p><div class="ofbt">'+(chat ? '<button data-a="acc" data-x="'+o.id+'" data-y="dnes">Dnes</button><button data-a="acc" data-x="'+o.id+'" data-y="zajtra">Zajtra</button>' : '<button data-a="acc" data-x="'+o.id+'">Prijať</button>')+'<button class="no" data-a="dec" data-x="'+o.id+'">'+(chat?'Nemám čas':'Odmietnuť')+'</button></div></div>';
}
function mailH(){
  if (U.mailOpen){ const m = S.mail.find(x=>x.id==U.mailOpen); m.read = 1; const o = m.offer && offerById(m.offer);
    return '<div class="ml"><div class="mlbar"><button class="mback" data-a="mailopen" data-x="">'+SV('<path d="M15 5l-7 7 7 7"/>')+'Doručená pošta</button></div><div class="mlv"><h2>'+esc(m.subj)+'</h2><div class="mlfrom">'+ava(m.from,'big')+'<div><b>'+esc(m.from)+'</b><span>komu: ja · '+dstr(m.day)+'</span></div></div><div class="mlbody">'+esc(m.body)+'</div>'+(o?offerBox(o):'')+'</div></div>'; }
  const un = unreadMail();
  return '<div class="ml"><div class="mlh"><div><b>Doručená pošta</b><span>'+(un?un+' neprečítaných':'všetko prečítané')+'</span></div><span class="mlcnt">'+S.mail.length+'</span></div>'+(S.mail.length ? S.mail.map(m=>{ const o = m.offer && offerById(m.offer), live = o && !o.state && o.exp>=S.day;
    return '<div class="mlr'+(m.read?'':' un')+'" data-a="mailopen" data-x="'+m.id+'">'+ava(m.from)+'<div class="mlt"><div class="mlf"><b>'+esc(m.from)+'</b><time>'+dshort(m.day)+'</time></div><div class="mls">'+(live?'<em>Zákazka</em>':'')+esc(m.subj)+'</div><div class="mlp">'+esc(snip(m.body))+'</div></div></div>'; }).join('') : '<p class="mlempty">Žiadne e-maily.</p>')+'</div>';
}
const offerTerms = o => o.type==='skola' ? 'Termín: do '+o.due+' dní · odmena '+eur(o.fee) : 'Termín: do '+o.due+' dní · '+(o.budget ? 'rozpočet '+eur(o.budget)+(o.type==='upg'?' (diel + práca)':' (diely + práca)')+' + bonus '+eur(o.fee) : 'za prácu '+eur(o.fee)+(o.parts?' + uhradí diel '+eur(o.parts):''));
function chatH(){
  if (U.chat){ const c = S.chats[U.chat]; c.read = 1;
    return '<div class="cht conv"><div class="chh"><button class="mback" data-a="chatopen" data-x="" aria-label="Späť">'+SV('<path d="M15 5l-7 7 7 7"/>')+'</button>'+ava(U.chat)+'<div><b>'+esc(U.chat)+'</b><span>'+(c.m.length%3?'aktívny pred chvíľou':'online')+'</span></div></div><div class="chb"><div class="chday">'+dstr()+'</div>'+c.m.map((x,i)=>{ const o = x.offer && offerById(x.offer), nx = c.m[i+1], last = !nx || nx.me!==x.me;
      return '<div class="cm '+(x.me?'r':'l')+(last?' last':'')+'">'+(!x.me ? (last ? ava(U.chat,'sm') : '<i class="ava sm gh"></i>') : '')+'<div class="msg '+(x.me?'r':'l')+'">'+esc(x.t)+(o && !o.state && o.exp>=S.day ? offerBox(o, 1) : '')+'</div></div>'; }).join('')+'</div></div>'; }
  const ks = Object.keys(S.chats);
  return '<div class="cht"><div class="mlh"><div><b>Správy</b><span>'+(unreadChat()?unreadChat()+' nových konverzácií':'žiadne nové správy')+'</span></div></div>'+(ks.length ? ks.map(k=>{ const c = S.chats[k], l = c.m[c.m.length-1];
    return '<div class="chr'+(c.read?'':' un')+'" data-a="chatopen" data-x="'+esc(k)+'">'+ava(k)+'<div class="mlt"><div class="mlf"><b>'+esc(k)+'</b>'+(c.read?'':'<i class="udot"></i>')+'</div><div class="mlp">'+(l.me?'Ty: ':'')+esc(l.t.slice(0,70))+(l.t.length>70?'…':'')+'</div></div></div>'; }).join('') : '<p class="mlempty">Zatiaľ ti nikto nepísal. Spokojní zákazníci sa ozvú sem.</p>')+'</div>';
}
function bazarH(){
  const st = S.pcs.filter(p=>p.own==='stock');
  return bzBuyH() + '<h3>Bazár – tvoje inzeráty</h3><p class="mute">Poskladaj PC v dielni (Nová zostava), nainštaluj systém a daj ho na predaj. Kupec sa ozve väčšinou do pár dní.</p>'+(st.length ? '<div class="list">'+st.map(p=>'<div class="it"><div class="thumb">'+(p.case?prodImg(dd(p.case)):'')+'</div><div><b>'+esc(p.nm)+'</b><br><span class="mute">Hodnota dielov '+eur(pcValue(p))+(p.sale?' · inzerát za '+eur(p.sale):' · nie je v predaji')+'</span></div></div>').join('')+'</div>' : '<p>Nemáš žiadne zostavy.</p>');
}
const GCOV = {strelec16:'vojna', strelec:'vojna', vojna:'vojna', mafia:'mesto', mesto:'mesto', rally:'zavody', cesta:'zavody', fm10:'futbal', futbal:'futbal', farma:'farma', kocky:'rytier', horor:'horor'};
const GGEN = {vojna:'Akcia · strieľačka', mesto:'Akcia · otvorený svet', zavody:'Preteky', futbal:'Šport', farma:'Simulátor', rytier:'Dobrodružstvo', horor:'Horor'};
function gameCov(g){ const c = GCOV[g.id];
  return '<div class="gcov'+(c?' img':' cards')+'" style="background:'+(c ? 'url(img/games/'+c+'.webp?v=1) center/cover' : 'radial-gradient(circle at 30% 25%,#2e8b57,#0f3d24 75%)')+'">'+(c?'':'<i class="cd a">A♠</i><i class="cd b">K♥</i>')+'<span>'+esc(g.n)+'</span></div>'; }
const gGenre = g => GEN24[g.id] || GGEN[GCOV[g.id]] || 'Kartová hra';
function parnikH(pc){
  const d = osDisk(pc), has = d.games||{}, L = GM.filter(g=>g.y<=date().getFullYear()), own = L.filter(g=>has[g.id]).length;
  return '<div class="pk"><div class="pkh"><b>PARNÍK</b><nav><span class="on">OBCHOD</span><span>KNIŽNICA · '+own+'</span></nav></div><div class="pknet">'+SV('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>')+'Internet '+NET[S.net][0]+' Mbps (~'+(NET[S.net][0]/8*0.92).toFixed(1)+' MB/s) · sťahuje sa, kým plynie čas – aj v noci</div><div class="pkl">'+L.map(g=>'<div class="pkg'+(has[g.id]?' own':'')+'">'+gameCov(g)+'<div class="pki"><b>'+esc(g.n)+'</b><span class="pkg2">'+gGenre(g)+'</span><span class="pkm">'+g.gb+' GB · '+g.y+(has[g.id]?' · <em>v knižnici</em>':'')+'</span>'+(S.dl[g.id]!=null?'<div class="pkdl"><i style="width:'+Math.floor(S.dl[g.id]/g.gb*100)+'%"></i></div><span class="pkm">Sťahuje sa '+S.dl[g.id].toFixed(1)+' / '+g.gb+' GB</span>':'')
    +'<div class="pkb">'+(has[g.id] ? '<button class="play" data-a="play" data-x="'+g.id+'">▶ Hrať</button>' : S.dl[g.id]!=null ? '<button data-a="dlwait" data-x="'+g.id+'">Počkať</button>' : '<button class="buy" data-a="buyg" data-x="'+g.id+'">'+eur(g.pr)+'</button><button class="wz" data-a="warez" data-x="'+g.id+'">Zadarmo z warezu</button>')+'</div></div></div>').join('')+'</div></div>';
}

// ---------- verzia 2: škola, VideoTub, krypto, firma ----------
const STUD = ['Tomáš (8.A)','Nina z gymnázia','Kubo zo SPŠ','Laura (1.B)','Samo (9.C)','Ema z obchodky'];
const OPT = {st:['jednoduchý','moderný','farebný'], len:['krátky','podrobný'], img:['s obrázkami','bez obrázkov']};
const OPTN = {st:'Štýl', len:'Obsah', img:'Obrázky'};
function officeH(){
  const js = S.jobs.filter(j=>j.type==='skola');
  const rib = '<div class="ofr"><div class="ofapp">'+ico('office',1)+'<b>Kancelária</b><span>'+(js.length?'Zákazka.docx':'Dokument1')+'</span></div><nav><span class="on">Domov</span><span>Vložiť</span><span>Návrh</span><span>Zobraziť</span></nav></div>';
  if (!js.length) return '<div class="ofc">'+rib+'<div class="ofp"><div class="ofdoc"><h3>Kancelária</h3><p>Tu robíš prezentácie a weby pre študentov a firmy. Zatiaľ nemáš žiadnu takú zákazku – študenti ti píšu do Správ.</p></div></div></div>';
  const j = js.find(x=>x.id==U.ofj) || js[0]; U.ofj = j.id; U.of = U.of || {};
  const t = Math.round(90 * Math.min(1.5, Math.max(0.5, 2500/Math.max(1,points(myPc())))));
  const o = U.of, stc = {jednoduchý:'s1', moderný:'s2', farebný:'s3'}[o.st]||'s0';
  return '<div class="ofc">'+rib+(js.length>1?'<div class="ofjobs">'+js.map(x=>'<button class="'+(x===j?'on':'')+'" data-a="ofj" data-x="'+x.id+'">'+esc(x.cust)+'</button>').join('')+'</div>':'')
   +'<div class="ofp"><div class="ofdoc"><small>ZADANIE · '+esc(j.cust)+' · '+(j.want.kind==='web'?'webová stránka':'prezentácia')+'</small><p>'+esc(j.txt)+'</p></div>'
   +'<div class="ofgrid"><div>'+Object.keys(OPT).map(k=>'<div class="ofo"><b>'+OPTN[k]+'</b><div class="seg">'+OPT[k].map(v=>'<button class="'+(o[k]===v?'on':'')+'" data-a="of" data-x="'+k+'" data-y="'+v+'">'+v+'</button>').join('')+'</div></div>').join('')+'</div>'
   +'<div class="ofprev '+stc+(j.want.kind==='web'?' web':'')+'"><div class="pv"><i class="pt"></i>'+(o.img==='s obrázkami'?'<i class="pimg2"></i>':'')+'<i class="pl"></i><i class="pl s"></i>'+(o.len==='podrobný'?'<i class="pl"></i><i class="pl s"></i><i class="pl"></i>':'')+'</div><span>Náhľad</span></div></div>'
   +'<div class="offoot"><span>'+SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')+'asi '+t+' min · rýchlejší PC = rýchlejšia práca</span><button class="send" data-a="ofsend">Spraviť a poslať</button></div></div></div>';
}
function ofSend(){
  const j = S.jobs.find(x=>x.id==U.ofj); if (!j) return; const o = U.of||{};
  if (Object.keys(OPT).some(k=>!o[k])) return toast('Vyber štýl, obsah aj obrázky.');
  const t = Math.round(90 * Math.min(1.5, Math.max(0.5, 2500/Math.max(1,points(myPc())))));
  runTask({title:'Pracujem na zákazke: '+j.want.kind, min:t, lines:['Zbieram podklady…','Navrhujem vzhľad ('+o.st+')…','Píšem obsah ('+o.len+')…',(o.img==='s obrázkami'?'Hľadám obrázky…':'Upravujem text…'),'Posielam študentovi…'], done:()=>ofSend2(j, o)}); }
function ofSend2(j, o){
  const hit = Object.keys(OPT).filter(k=>o[k]===j.want[k]).length; j.tries++;
  if (hit===3 || (hit===2 && Math.random()<0.5)){ S.money += j.fee; S.stats.earned += j.fee; S.stats.done++; S.rep += 1; S.cust[j.cust] = S.cust[j.cust]||{ok:0,bad:0}; S.cust[j.cust].ok++; chat(j.cust, 'Super, presne toto som chcel! Posielam '+j.fee+' €. Ďakujem!'); S.jobs = S.jobs.filter(x=>x!==j); toast('Študent je spokojný: +'+eur(j.fee)); }
  else if (j.tries < 2){ const miss = Object.keys(OPT).filter(k=>o[k]!==j.want[k]).map(k=>OPTN[k].toLowerCase()); chat(j.cust, 'Hmm, nie celkom. Nesedí mi '+miss.join(' a ')+'. Prerobíš to?'); toast('Študent chce úpravy – pozri Správy.'); }
  else { const p = Math.round(j.fee/2); S.money += p; S.rep -= 1; chat(j.cust, 'No… dám ti aspoň '+p+' €, ale nie je to ono.'); S.jobs = S.jobs.filter(x=>x!==j); toast('Študent nebol spokojný. Reputácia −1.'); }
  U.of = {};
}
// VideoTub
function yt(){ S.yt = S.yt || {subs:0, vids:[], views:0, earned:0, lastDone:0, foll:0}; return S.yt; }
const VTH = v => /prach/i.test(v.n)?'img/case_open.webp':/vírus|mŕtvy|zachránil/i.test(v.n)?'img/dielna.jpg':/grafik/i.test(v.n)?'img/sklad.jpg':/setup/i.test(v.n)?'img/predajna.jpg':'img/bazar.jpg';
const VCOM = ['Super video, konečne niekto, kto to vysvetlí normálne!','Mne sa stalo presne to isté, vďaka!','Koľko si si za to pýtal?','Môžeš spraviť video o chladení?','Ten prach bol šialený 😂','Odporúčam, opravoval mi notebook, ide ako nový.','Daj aj stream z dielne!','Aký máš ty počítač?','Pozdrav z Michaloviec!','Kde sa dá kúpiť ten skrutkovač?'];
function tubH(){
  const y = yt(), mon = y.subs >= 100, pts = points(myPc()); U.tt = U.tt || 'studio';
  let h = '<div class="vt"><div class="vth">'+ava('Michal','big')+'<div><b>Michalova dielňa</b><span>'+Math.floor(y.subs)+' odberateľov · '+y.vids.length+' videí</span></div></div>'
    +'<nav class="vtn">'+[['studio','Štúdio'],['vids','Videá'],['com','Komentáre']].map(t=>'<button class="'+(U.tt===t[0]?'on':'')+'" data-a="tt" data-x="'+t[0]+'">'+t[1]+'</button>').join('')+'</nav>';
  if (U.tt==='vids') return h + (y.vids.length ? '<div class="vgrid">'+y.vids.slice().reverse().map(v=>'<div class="vcard"><div class="vthumb" style="background-image:url('+VTH(v)+'?v=1)"><i>▶</i><em>'+(5+hashS(v.n)%13)+':'+String(hashS(v.n+v.d)%60).padStart(2,'0')+'</em></div><b>'+esc(v.n)+'</b><span>'+Math.floor(v.v)+' zhliadnutí · '+(S.day-v.d? 'pred '+(S.day-v.d)+' d':'dnes')+'</span></div>').join('')+'</div>' : '<p class="vte">Zatiaľ nemáš žiadne videá.</p>')+'</div>';
  if (U.tt==='com'){ const rn = srand(S.day*3+y.vids.length); const C = y.vids.slice(-6).reverse().flatMap(v=>Array.from({length:Math.min(3, Math.floor(v.v/40)+ (v.v>5?1:0))},()=>[pick2(rn,NAMES), pick2(rn,VCOM), v.n]));
    return h + (C.length ? C.map(c=>'<div class="vcm">'+ava(c[0])+'<div><b>'+esc(c[0])+'</b><small>pod videom „'+esc(c[2])+'“</small><p>'+esc(c[1])+'</p></div></div>').join('') : '<p class="vte">Komentáre prídu, keď budú mať tvoje videá pozretia.</p>')+'</div>'; }
  h += '<div class="vstats"><div><span>Odberatelia</span><b>'+Math.floor(y.subs)+'</b></div><div><span>Zhliadnutia</span><b>'+Math.floor(y.views)+'</b></div><div><span>Zarobené</span><b>'+eur(y.earned)+'</b></div><div><span>Speňaženie</span><b class="'+(mon?'ok':'')+'">'+(mon?'zapnuté':Math.floor(y.subs)+' / 100')+'</b></div></div>';
  if (!S.tools.kamera) return h + '<div class="vbox"><b>Na natáčanie potrebuješ webkameru</b><p>Kúpiš ju v E-shope → Náradie.</p></div></div>';
  const fresh = S.stats.done > y.lastDone, ok = S.net>=1 && pts>=2500;
  h += '<div class="vbox"><b>🎬 Natočiť video</b><p>'+(fresh?'Máš novú hotovú zákazku – video z opravy bude zaujímavejšie.':'Video bez novej práce bude mať menej pozretí. Sprav najprv zákazku.')+' Strih trvá podľa výkonu tvojho PC.</p><button data-a="video">Natočiť a zostrihať ('+Math.round(120*Math.min(1.6,Math.max(0.6,2500/Math.max(1,pts))))+' min)</button></div>';
  h += '<div class="vbox live"><b>● Živé vysielanie</b><p>Potrebuješ internet aspoň 50 Mbps a PC s aspoň 2 500 bodmi v benchmarku (máš '+pts+').</p><button '+(ok?'':'disabled')+' data-a="stream">Streamovať 2 hodiny</button></div>';
  return h + '</div>';
}
// sociálna sieť Kamoši
function soc(){ S.soc = S.soc || {fol:Object.keys(S.cust).length, posts:[], last:-1}; return S.soc; }
const SPOST = [['oprava','Hotová oprava','Ďalší počítač zachránený! Zákazník odchádzal spokojný. Ak vám PC zlobí, ozvite sa – dielňa na Ortašoch, Petrovce nad Laborcom. 🔧'],['akcia','Akcia na PC','Mám na predaj repasované počítače za super ceny. Pozrite Bazár.sk alebo sa zastavte v dielni! 💻'],['dielna','Fotka z dielne','Dnes upratujem dielňu a pripravujem nové zostavy. Čo by ste chceli vidieť na VideoTube? 📸'],['tip','Tip na údržbu','Tip: aspoň raz za rok vyčistite PC od prachu a vymeňte pastu. Počítač bude tichší a nebude sa vypínať. 🧹']];
const SIMG = {oprava:'img/dielna.jpg', akcia:'img/predajna.jpg', dielna:'img/case_open.webp', tip:'img/sklad.jpg'};
function socialH(){ const so = soc(), rn = srand(S.day*5+11);
  const happy = Object.keys(S.cust).filter(n=>S.cust[n].ok>0);
  const feed = so.posts.slice(-6).map(p=>({me:1, ...p}))
    .concat(happy.slice(0,4).map((n,i)=>({n, t:pick2(rn,['Odporúčam servis na Ortašoch, počítač ide ako nový! ⭐⭐⭐⭐⭐','Rýchlo, lacno a poradil mi aj s ďalším. Palec hore 👍','Konečne mi nič nevyskakuje, vďaka Michal!','Spravil mi to ešte v ten deň. Super!']), d:S.day-i, l:R(3,25)})))
    .concat([{n:'Miro z pizzerie', t:'Dnes pizza Zemplínska za polovicu! 🍕 Petrovce, pri obchode.', d:S.day, l:R(10,60), img:null},{n:'Zuzana Nagyová', t:pick2(rn,['Krásny deň na Šírave ☀️','Kto ide v sobotu na hody?','Hľadám niekoho na doučovanie matiky pre syna.']), d:S.day-1, l:R(5,40)}])
    .sort((a,b)=>b.d-a.d);
  const can = so.last !== S.day;
  return '<div class="kam"><div class="kamh"><b>kamoši</b><span>'+so.fol+' sledujúcich</span></div>'
    +'<div class="kpost">'+ava('Michal')+'<div><b>Pridať príspevok za dielňu</b><p class="mute">'+(can?'Príspevok priláka nových sledujúcich a niekedy aj zákazníka (raz denne, 10 min).':'Dnes si už pridal príspevok. Zajtra môžeš znova.')+'</p>'+(can?'<div class="kbt">'+SPOST.map(p=>'<button data-a="spost" data-x="'+p[0]+'">'+p[1]+'</button>').join('')+'</div>':'')+'</div></div>'
    + feed.map(f=>{ const lk = f.me ? Math.min(f.l, Math.round(f.l*(S.day-f.d+1)/2)) : f.l;
      return '<div class="kf">'+'<div class="kfh">'+ava(f.me?'Michal':f.n)+'<div><b>'+esc(f.me?'PC servis Ortaše':f.n)+'</b><small>'+(S.day-f.d>0?'pred '+(S.day-f.d)+' d':'dnes')+'</small></div></div><p>'+esc(f.t)+'</p>'+(f.me&&SIMG[f.k]?'<div class="kimg" style="background-image:url('+SIMG[f.k]+'?v=1)"></div>':'')+'<div class="kfl">👍 '+lk+(f.me?' · 💬 '+Math.floor(lk/4):'')+'</div></div>'; }).join('')+'</div>';
}
function doVideo(){
  const y = yt(), pts = points(myPc()); const t = Math.round(120*Math.min(1.6,Math.max(0.6,2500/Math.max(1,pts))));
  runTask({title:'Natáčanie a strih videa', min:t, lines:['Nahrávam záznam z dielne…','Strihám zábery…','Pridávam titulky a hudbu…','Renderujem video…','Nahrávam na VideoTub…'], done:()=>doVideo2(y, pts)}); }
function doVideo2(y, pts){
  const fresh = S.stats.done > y.lastDone; y.lastDone = S.stats.done;
  const q = (fresh?2:1) + (S.tools.mikrofon?0.6:0) + Math.min(1, pts/6000);
  const n = pick(fresh?['Oprava dňa: zachránil som počítač!','Toto nechcete mať v PC – vírusy','Čistenie PC plného prachu','Ako vymeniť grafiku','Zákazník priniesol mŕtvy PC']:['Môj setup','Čo je v mojej dielni','Q&A s divákmi']);
  y.vids.push({n, v:0, q, d:S.day}); y.vids = y.vids.slice(-30); toast('Video „'+n+'“ je online.'); render();
}
function doStream(){ const y0 = yt(); runTask({title:'Živé vysielanie', min:120, line:p=>'● NAŽIVO  ·  divákov: '+Math.round((3 + y0.subs*0.02)*(0.6+p*0.8))+'  ·  '+Math.floor(p*120)+' min', done:doStream2}); }
function doStream2(){ const y = yt(); const v = Math.round(3 + y.subs*0.02 + Math.random()*5); const inc = Math.round(v*0.4 + (Math.random()<0.3?R(2,20):0)); S.money += inc; y.earned += inc; y.subs += v*0.3;
  sheet('<h3>Stream skončil</h3><p>Priemerne ťa sledovalo '+v+' ľudí. Dary a reklamy: <b>'+eur(inc)+'</b>.</p><button data-a="close">OK</button>'); render(); }
// krypto
function cr(){ S.cr = S.cr || {p:{bit:0.06, eter:0}, h:{bit:0, eter:0}, hist:{bit:[],eter:[]}}; return S.cr; }
const COIN = {bit:'BitMinca', eter:'EterKoin'};
function cryptoH(){
  const c = cr(); let h = '<p class="mute">Fiktívne kryptomeny. Cena sa každý deň mení – môže rásť aj padať. Investuj len to, čo môžeš stratiť.</p>';
  for (const k in COIN){ if (!c.p[k]) { h += '<p><b>'+COIN[k]+'</b> – zatiaľ neexistuje (príde v roku 2015).</p>'; continue; }
    const hs = c.hist[k].slice(-30), mx = Math.max(...hs, c.p[k]);
    h += '<div class="card"><b>'+COIN[k]+'</b>: '+c.p[k].toFixed(c.p[k]<1?4:2)+' € <span class="mute">· máš '+c.h[k].toFixed(4)+' ('+eur(c.h[k]*c.p[k])+')</span>'
      +'<div style="display:flex;align-items:flex-end;gap:1px;height:40px;margin:6px 0">'+hs.map(v=>'<i style="flex:1;background:#f39c12;height:'+Math.max(4,v/mx*100)+'%"></i>').join('')+'</div>'
      +'<div class="row">'+[10,50,200].map(a=>'<button data-a="cbuy" data-x="'+k+'" data-y="'+a+'">Kúpiť za '+a+' €</button>').join('')+'<button style="background:#c0392b" data-a="csell" data-x="'+k+'">Predať všetko</button></div></div>'; }
  return h;
}
function cryptoDay(){ const c = cr(); if (!c.p.eter && date().getFullYear()>=2015) c.p.eter = 1.2;
  for (const k in c.p){ if (!c.p[k]) continue; const crash = Math.random()<0.01 ? 0.6 : 1; c.p[k] *= Math.exp(0.0025 + (Math.random()*2-1)*0.09) * crash; c.hist[k].push(c.p[k]); c.hist[k] = c.hist[k].slice(-60); } }
// firma
function biz(){ S.biz = S.biz || {shop:0, esh:0, emp:{}}; return S.biz; }
const EMP = {technik:['Technik',1200,'Každé ráno za teba vybaví až 2 jednoduché zákazky (vírusy, systém, programy, prach).'], predavac:['Predavač',1100,'Predáva v kamennej predajni. Bez neho je predajňa zatvorená.'], spravca:['Správca e-shopu',900,'Spracúva objednávky e-shopu. Bez neho e-shop zarába polovicu.'], uctovnik:['Účtovník',450,'Rieši dane a papiere. Bez neho hrozí pokuta od daňového úradu.']};
function firmaH(){
  const b = biz(); let h = '<p class="mute">Ako rastie reputácia, môžeš rozšíriť dielňu na firmu. Mzdy a nájmy sa platia 1. v mesiaci.</p>';
  h += '<div class="card"><b>Kamenná predajňa</b><p class="mute">Predaj PC a dielov okoloidúcim. Otvorenie 3 000 €, nájom 350 €/mes. Potrebná reputácia 10.</p>'+(b.shop?'<span class="tag ok">otvorená</span>':'<button '+(S.rep>=10?'':'disabled')+' data-a="open" data-x="shop">Otvoriť predajňu</button>')+'</div>';
  h += '<div class="card"><b>E-shop</b><p class="mute">Predaj cez internet po celom Slovensku. Spustenie 900 €, hosting 30 €/mes. Potrebná reputácia 6.</p>'+(b.esh?'<span class="tag ok">beží</span>':'<button '+(S.rep>=6?'':'disabled')+' data-a="open" data-x="esh">Spustiť e-shop</button>')+'</div>';
  h += '<h3>Zamestnanci</h3>'+Object.keys(EMP).map(k=>'<div class="card"><b>'+EMP[k][0]+'</b> – '+eur(EMP[k][1])+'/mes.<p class="mute">'+EMP[k][2]+'</p>'+(b.emp[k]?'<button style="background:#c0392b" data-a="fire" data-x="'+k+'">Prepustiť</button>':'<button '+(empOk(k)?'':'disabled')+' data-a="hire" data-x="'+k+'">Zamestnať</button>'+(EMP2[k]&&!empOk(k)?'<span class="mute"> potrebná reputácia 4</span>':''))+'</div>').join('');
  if (b.esh){ const ls = S.inv.filter(p=>p.list); h += '<h3>Tovar v tvojom e-shope</h3>'+(ls.length?'<div class="list">'+ls.map(p=>'<div class="it"><div>'+esc(dd(p).n)+'</div><b>'+eur(p.list)+'</b></div>').join('')+'</div>':'<p class="mute">Nič nie je vystavené. V Sklade pri diele ťukni „Do e-shopu“.</p>'); }
  if (b.last) h += '<h3>Včerajší deň firmy</h3><p>'+esc(b.last)+'</p>';
  return h + staffH();
}
function nightly(L, newMonth){
  const b = biz(), y = yt(); cryptoDay(); osNightly(L);
  if (b.emp.technik){ let n = 0; for (const j of [...S.jobs]){ if (n>=2) break; const pc = pcById(j.pc); if (!pc || !['virus','os','apps','dust'].includes(j.type)) continue;
      const d = pc.disk.find(x=>!x.b); if (j.type==='os' || !d.os){ d.os = osName(); d.apps = {}; d.drv = pc.gpu?pc.gpu.i:null; } d.vir = 0; if (j.type==='apps') { d.apps = d.apps||{}; for (const a of j.need||[]) if (a==='drv') d.drv = pc.gpu.i; else d.apps[a]=1; } pc.dust = 0; pc.paste = 1;
      const pay = j.fee + j.parts; S.money += pay; S.stats.earned += pay; S.stats.done++; S.rep += 1; S.cust[j.cust].ok++; S.pcs = S.pcs.filter(x=>x!==pc); S.jobs = S.jobs.filter(x=>x!==j); n++; L.push('Technik vybavil zákazku pre '+j.cust+' (+'+eur(pay)+').'); } }
  staffNightly(L);
  if (Math.random() < 0.03){ const inShop = S.pcs.filter(p=>p.psu && !p.psu.b && p.own!=='me'); if (S.tools.prepat) L.push('V noci bol výpadok prúdu, ale prepäťová ochrana všetko ustála.'); else if (inShop.length){ const v = pick(inShop); v.psu.b = 1; L.push('V noci bol výpadok prúdu! V počítači '+v.nm+' odišiel zdroj. Kúp si prepäťovú ochranu.'); } }
  // videá
  let vv = 0; for (const v of y.vids){ const ag = S.day - v.d; const n = v.q * (40 + y.subs*0.25) * Math.max(0.03, 1/(1+ag*0.6)) * (0.6+Math.random()*0.8); v.v += n; vv += n; }
  if (vv){ y.views += vv; y.subs += vv*0.012; if (y.subs >= 100){ const inc = Math.round(vv/1000*2.5); if (inc){ S.money += inc; y.earned += inc; L.push('VideoTub: '+Math.floor(vv)+' zhliadnutí, zárobok '+eur(inc)+'.'); } } else if (vv>5) L.push('VideoTub: '+Math.floor(vv)+' zhliadnutí (speňaženie od 100 odberateľov).'); }
  // firma
  let inc = 0, txt = [];
  if (b.shop && b.emp.predavac){ const x = Math.round(R(30,100)*(1+S.rep/50)); inc += x; txt.push('predajňa '+eur(x)); }
  if (b.esh){ let x = Math.round(R(20,80)*(1+S.rep/60)); if (!b.emp.spravca) x = Math.round(x/2); inc += x; txt.push('e-shop '+eur(x)); }
  if (inc){ S.money += inc; b.last = 'Zisk '+eur(inc)+' ('+txt.join(', ')+')'; L.push('Firma zarobila '+eur(inc)+'.'); }
  if (newMonth && (b.shop||b.esh)){ let c = (b.shop?350:0) + (b.esh?30:0); for (const k in b.emp) if (b.emp[k]) c += EMP[k][1]; S.money -= c; L.push('Mzdy a nájmy firmy: '+eur(c)+'.');
    if (!b.emp.uctovnik && Math.random()<0.25){ S.money -= 300; L.push('Daňový úrad ti dal pokutu 300 € – chýbajú papiere. Zamestnaj účtovníka.'); } }
}

// ---------- verzia 3: programy, ovládače, bazár ----------
const APPS = [{id:'prehliadac',n:'Prehliadač Ohnivá líška',gb:0.4,t:5},{id:'office',n:'Kancelársky balík',gb:3,t:25},{id:'drv',n:'Ovládače grafiky',gb:1,t:10},{id:'strih',n:'Strih videa Pro',gb:4,t:20},{id:'avpro',n:'Antivírus Pro',gb:1,t:10},{id:'chat',n:'Chat a hovory',gb:0.5,t:5},{id:'hudba',n:'Hudobný prehrávač',gb:0.3,t:5}];
function usedGb(d){ return 20 + Object.keys(d.games||{}).reduce((a,id)=>a+GM.find(x=>x.id==id).gb,0) + Object.keys(d.apps||{}).reduce((a,id)=>a+(APPS.find(x=>x.id===id)||{gb:0}).gb,0) + (d.drv!=null?1:0) + fsGb(d); }
function instAppH(pc){
  const d = osDisk(pc); d.apps = d.apps||{};
  return '<p class="mute">Programy sa inštalujú na systémový disk. Rýchlosť závisí od disku.</p><div class="list">'+APPS.map(a=>{ const has = a.id==='drv' ? (pc.gpu && d.drv===pc.gpu.i) : d.apps[a.id];
    const na = a.id==='drv' && !pc.gpu;
    return '<div class="it"><div><b>'+a.n+'</b><br><span class="mute">'+a.gb+' GB'+(a.id==='drv'?(pc.gpu?' · pre '+esc(dd(pc.gpu).n)+(has?'':' – bez nich má grafika len ~55 % výkonu'):' · PC nemá samostatnú grafiku'):'')+(a.id==='avpro'?' · chráni pred vírusmi z warezu':'')+'</span></div>'+(has?'<span class="tag ok">nainštalované</span>':na?'':'<button data-a="iapp" data-x="'+a.id+'">Inštalovať</button>')+'</div>'; }).join('')+'</div>';
}
function instApp(id){
  const pc = curPc(), d = osDisk(pc), a = APPS.find(x=>x.id===id); const tot = pc.disk.filter(x=>!x.b).reduce((s,x)=>s+dd(x).gb,0);
  if (usedGb(d) + a.gb > tot) return toast('Na disku nie je miesto.');
  const t = Math.max(3, Math.round(a.t * 4 / (3 + dd(d).spd)));
  runTask({title:'Inštalácia: '+a.n, min:t, lines:['Sťahujem inštalačné súbory…','Rozbaľujem '+a.gb+' GB…','Inštalujem súčasti…','Vytváram odkazy…','Dokončujem…'], done:()=>{ if (id==='drv') d.drv = pc.gpu.i; else { d.apps = d.apps||{}; d.apps[id] = 1; } toast(a.n+' nainštalované.'); }});
}
const BZLOC = ['Michalovce','Michalovce','Sobrance','Humenné','Trebišov','Strážske','Vranov n. T.','Košice','Veľké Kapušany','Snina'];
const BZSELL = ['Jano','Peťo M.','Majka','Rasťo','Ferko77','Lukáš','Dano','Miška','Ondrej K.','Gabo','Zdeno','Vlado','Kika','Marcel'];
const BZCAT = [['','Všetko'],['pc','PC zostavy'],['cpu','Procesory'],['gpu','Grafiky'],['ram','RAM'],['mobo','Dosky'],['psu','Zdroje'],['disk','Disky'],['cool','Chladiče'],['case','Skrinky']];
const BZOK = ['Plne funkčné, vymenil som za lepšie.','Funguje bez problémov, nikdy nepretaktované.','Používané 2 roky na kancelársku prácu, ide ako hodinky.','Fungoval do poslednej chvíle, vyberal som ho sám.'];
const BZBAD = ['Netestované, predávam ako je.','Neviem, či ide – ostalo po synovi.','Zapína sa, ale niečo s ním nie je v poriadku.','Predávam bez záruky, na diely alebo opravu.'];
const BZWHY = ['Prechádzam na novší model.','Upratujem pivnicu, nech to nezavadzia.','Potrebujem peniaze na niečo iné.','Ostalo mi po upgrade.','Už to nepotrebujem.'];
const BZPICK = l => pick(['Osobný odber v '+l+'.','Osobne v '+l+', poštou nezasielam.','Pošlem aj na dobierku, alebo osobne v '+l+'.']);
const BZDEAL = ['Cena dohodou pri rýchlom jednaní.','Cena je konečná, nepíšte ponuky.','Pri rýchlom odbere spustím.','Volajte radšej večer.'];
function genBz(){
  S.bz = []; const n = R(9,15);
  for (let i=0;i<n;i++){ const loc = pick(BZLOC), seller = pick(BZSELL), base = {id:S.n++, loc, seller, h:R(1,22), views:R(8,420), top:Math.random()<0.12};
    if (Math.random()<0.35){ const pc = randomPC('stock', 9); S.pcs = S.pcs.filter(x=>x!==pc); pc.dust = R(30,95); let bad = 0; if (Math.random()<0.6){ bad = 1; const k = pick(['psu','ram','disk', pc.gpu?'gpu':'ram']); const p = k==='ram'?pc.ram[0]:k==='disk'?pc.disk[0]:pc[k]; p.b = 1; if (k==='disk') p.os = null; }
      if (Math.random()<0.4) osDisk(pc) && (osDisk(pc).vir = R(3,10));
      const spec = dd(pc.cpu).n+', '+ramGb(pc)+' GB RAM, '+(pc.gpu?dd(pc.gpu).n:'integrovaná grafika')+', '+dd(pc.disk[0]).n;
      S.bz.push(Object.assign(base, {k:'pc', pc, nm:pick(['Predám PC – ','Herný počítač ','Počítač zostava ','PC ','Stolový počítač '])+dd(pc.cpu).n+(pc.gpu?' + '+dd(pc.gpu).n:''), pr:Math.max(30, Math.round(pcValue(pc)*(0.38+Math.random()*0.18))),
        note:pick(bad && Math.random()<0.7 ? BZBAD : BZOK), desc:'Zostava: '+spec+'. '+pick(BZWHY)+' Skrinka má pár škrabancov, vnútri '+(pc.dust>60?'dosť prachu':'trochu prachu')+'. '+BZPICK(loc)+' '+pick(BZDEAL)})); }
    else { const k = pick(['cpu','gpu','gpu','ram','psu','mobo','disk','cool','case']); const L = DB[k].filter(x=>released(x) && age(x)<7); if (!L.length) continue; const d = pick(L); const bad = k!=='case' && k!=='cool' && Math.random()<0.35; const p = mk(k, d.i, bad?1:0);
      S.bz.push(Object.assign(base, {k, part:p, nm:pick(['','Predám ','Predám ',''])+d.n+pick([' (použitý)',' – lacno',' – plne funkčný','',' použitý']), pr:Math.max(5, Math.round(price(d)*(0.32+Math.random()*0.25))),
        note:pick(bad && Math.random()<0.7 ? BZBAD : BZOK), desc:pick(BZWHY)+' '+(Math.random()<0.5?'Pôvodná krabica nie je. ':'Aj s krabicou. ')+BZPICK(loc)+' '+pick(BZDEAL)})); }
  }
  bzWear();
}
const bzItem = b => b.part ? dd(b.part) : b.pc && b.pc.case ? dd(b.pc.case) : null;
const BZPR = [['','Akákoľvek'],['0-50','do 50 €'],['50-150','50 – 150 €'],['150-400','150 – 400 €'],['400-99999','nad 400 €']];
function bzBuyH(){
  if (!S.bz || (S.bz[0] && !S.bz[0].loc)) genBz();
  if (U.bzd){ const b = S.bz.find(x=>x.id==U.bzd); if (b){ const it = bzItem(b);
    return '<div class="bzs"><div class="bzhd"><button class="bzback" data-a="bzd" data-x="">‹ Späť na inzeráty</button></div><div class="bzdet"><div class="bzimg">'+(it?prodImg(it):'')+'</div><h3>'+esc(b.nm)+'</h3><div class="bzpr">'+eur(b.pr)+'</div>'
      +'<div class="bzmeta"><span>📍 '+esc(b.loc)+'</span><span>👤 '+esc(b.seller)+'</span><span>👁 '+b.views+'×</span><span>🕒 pred '+b.h+' h</span></div><p class="bzq2">„'+esc(b.note)+'“</p><p>'+esc(b.desc||'')+'</p>'
      +(b.pc?'<p class="bzspec">'+allParts(b.pc).map(p=>esc(dd(p).n)).join(' · ')+'</p>':'')
      +'<button class="p bzbuy" data-a="bzbuy" data-x="'+b.id+'">Kúpiť za '+eur(b.pr)+' a vyzdvihnúť (30 min)</button><p class="mute bzwarn">Bazár je bez záruky – diel môže byť pokazený.</p></div></div>'; } U.bzd = null; }
  const q = (U.bzq||'').toLowerCase(), pr = (U.bzp||'').split('-').map(Number), so = U.bzs||'new';
  let L = S.bz.filter(b=>(!U.bzc || b.k===U.bzc) && (!U.bzl || b.loc===U.bzl) && (!q || b.nm.toLowerCase().includes(q)) && (!U.bzp || (b.pr>=pr[0] && b.pr<=pr[1])));
  L.sort((a,b)=> (b.top-a.top) || (so==='pa' ? a.pr-b.pr : so==='pd' ? b.pr-a.pr : a.h-b.h));
  const locs = [...new Set(S.bz.map(b=>b.loc))];
  return '<div class="bzs"><div class="bzhd"><b>Bazár<span>.sk</span></b><small>'+S.bz.length+' inzerátov · nové každé ráno</small></div>'
    +'<div class="bzsearch"><input type="search" data-ch="bzq" placeholder="Hľadať, napr. GeForce…" value="'+esc(U.bzq||'')+'" enterkeyhint="search"></div>'
    +'<div class="bzcats">'+BZCAT.map(c=>'<button class="'+((U.bzc||'')===c[0]?'on':'')+'" data-a="bzc" data-x="'+c[0]+'">'+c[1]+'</button>').join('')+'</div>'
    +'<div class="bzfilt"><label>Cena<select data-ch="bzp">'+BZPR.map(o=>'<option value="'+o[0]+'"'+((U.bzp||'')===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label><label>Lokalita<select data-ch="bzl"><option value="">Všade</option>'+locs.map(l=>'<option'+(U.bzl===l?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label><label>Zoradiť<select data-ch="bzs">'+[['new','Najnovšie'],['pa','Najlacnejšie'],['pd','Najdrahšie']].map(o=>'<option value="'+o[0]+'"'+(so===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label></div>'
    +(L.length ? L.map(b=>{ const it = bzItem(b); return '<div class="bzad'+(b.top?' top':'')+'" data-a="bzd" data-x="'+b.id+'"><div class="bzth">'+(it?prodImg(it):'')+'</div><div class="bzt">'+(b.top?'<em>TOP</em>':'')+'<b>'+esc(b.nm)+'</b><p>„'+esc(b.note)+'“ '+esc((b.desc||'').slice(0,70))+'…</p><span>📍 '+esc(b.loc)+' · pred '+b.h+' h · '+b.views+'×</span></div><div class="bzp">'+eur(b.pr)+'</div></div>'; }).join('') : '<p class="bzempty">Nič sa nenašlo. Skús zmeniť filtre.</p>')+'</div>';
}
function bzBuy(id){
  const b = S.bz.find(x=>x.id==id); if (!b) return; if (S.money < b.pr) return toast('Nemáš dosť peňazí.');
  if (!act(30)) return; S.money -= b.pr; S.bz = S.bz.filter(x=>x!==b);
  U.bzd = null; if (b.pc){ b.pc.own = 'stock'; b.pc.nm = 'Bazárový PC #'+(S.pcs.filter(x=>x.own==='stock').length+1); S.pcs.push(b.pc); toast('Kúpené – PC je v dielni.'); }
  else { S.inv.push(b.part); toast('Kúpené – diel je v sklade.'); }
  render();
}

function fitMon(){ if (typeof window==='undefined') return; const m = document.querySelector('.mon'); if (!m) return; const tb = document.getElementById('tabs').getBoundingClientRect().height; const top = m.getBoundingClientRect().top + window.scrollY - window.scrollY; const h = Math.floor(window.innerHeight - top - tb - 10); m.style.height = Math.max(230, Math.min(900, h)) + 'px'; }
if (typeof window!=='undefined'){ window.addEventListener('resize', ()=>{ fitMon(); const sm = smallScr(); if (U.lastSmall!=null && sm!==U.lastSmall && (U.v==='moj'||U.v==='screen')) render(); U.lastSmall = sm; }); window.addEventListener('orientationchange', ()=>setTimeout(fitMon,300)); }
// ---------- prehliadač a aplikácie ----------
const SITES = [['shop','Komponenty.sk','www.komponenty.sk','Diely a náradie pre servis'],['bazar','Bazár.sk','www.bazar.sk','Kúp a predaj použité'],['tub','VideoTub','www.videotub.sk','Tvoj kanál, videá a stream'],['crypto','KryptoBurza','www.kryptoburza.sk','BitMinca a EterKoin'],['bank','Banka24','www.banka24.sk','Internetbanking'],['firma','Moja firma','portal.mojafirma.sk','Predajňa, e-shop, zamestnanci'],['news','Zemplín24','www.zemplin24.sk','Správy z regiónu a techniky'],['isp','Optinet','www.optinet.sk','Rýchlejší internet domov'],['hry','Hry.sk','www.hry.sk','Online hry zadarmo'],['kasino','Automaty Šťastie','www.automaty-stastie.sk','Hracie automaty (18+)'],['social','Kamoši','www.kamosi.sk','Sociálna sieť – príspevky a recenzie']];
function webH(pc, mine){
  const st = SITES.find(x=>x[0]===U.site);
  let h = '<div class="btabs"><span class="btab">'+(st?ico(st[0],1):'<i class="gfav"></i>')+'<span>'+(st?st[1]:'Nová karta')+'</span></span></div><div class="brw"><button data-a="site" data-x="" aria-label="Domov">'+SV('<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/>')+'</button><div class="url">'+SV('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')+'<span>'+(st?'<b>'+st[2].replace(/^www\./,'')+'</b>':'hladac.sk')+'</span></div><button data-a="site" data-x="'+(U.site||'')+'" aria-label="Obnoviť">'+SV('<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>')+'</button></div>';
  if (!st) return h + '<div class="home"><div class="hlogo">Hľadač</div><div class="sbox">'+SV('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>')+'<span>Hľadaj na webe alebo zadaj adresu</span></div><div class="tiles">'+SITES.map(x=>'<button class="tile" data-a="site" data-x="'+x[0]+'">'+ico(x[0])+'<b>'+x[1]+'</b><span>'+x[3]+'</span></button>').join('')+'</div></div>';
  return h + '<div class="sitebd">'+appH(st[0], pc, mine)+'</div>';
}
// ---------- internet: ďalšie weby ----------
function srand(n){ let x = (n*9301+49297) % 233280; return () => (x = (x*9301+49297) % 233280) / 233280; }
function newsH(){ const rn = srand(S.day+7), d = date(), m = d.getMonth(), y = d.getFullYear(), N = [];
  const nw = DB.cpu.concat(DB.gpu).filter(x=>x.y===y && (x.m||1)-1<=m && (x.m||1)-1>=m-2);
  nw.slice(0,2).forEach(x=>N.push(['Technika', 'Na trh prichádza '+x.n, 'Nový '+(x.k==='gpu'?'grafický čip':'procesor')+' od '+x.br+' má výkon '+x.sc+' bodov. Odporúčaná cena '+eur(x.pr)+'. Servisy čakajú záujem hráčov.']));
  const mk = MKT.find(e=>ym()>=e.a && ym()<=e.b); if (mk) N.push(['Ekonomika', 'Ceny komponentov stúpajú', mk.n]);
  const T = [[-6,3],[-3,6],[2,12],[7,17],[12,22],[15,26],[17,29],[16,28],[12,22],[7,16],[2,9],[-3,4]][m], t = Math.round(T[0] + rn()*(T[1]-T[0]));
  N.push(['Počasie', 'Michalovce: '+t+' °C, '+pick2(rn, t<1?['sneženie','mráz a jasno','zamračené']:t<15?['zamračené','prehánky','polojasno']:['slnečno','polojasno','búrky popoludní']), 'Na Zemplínskej šírave '+(t>20?'bude plno, voda má '+Math.round(t-3)+' °C.':'je pokoj, sezóna ešte nezačala.')]);
  N.push(['Internet', 'Najrýchlejší internet teraz '+Math.max(...NET.filter(n=>n[2]<=y).map(n=>n[0]))+' Mbps', 'Poskytovatelia v regióne ponúkajú nové tarify. Prechod je možný cez stránku Optinet.']);
  if (S.rep>=5) N.push(['Región', 'Servis počítačov v Petrovciach chvália ľudia', 'Malá dielňa na Ortašoch má už '+S.stats.done+' hotových zákaziek a reputáciu '+S.rep+'.']);
  const c = cr(); if (c.p.bit) N.push(['Krypto', 'BitMinca je na '+c.p.bit.toFixed(c.p.bit<10?3:0)+' €', 'Analytici varujú pred výkyvmi. Investujte len to, čo môžete stratiť.']);
  N.push(['Šport', pick2(rn,['Michalovce vyhrali derby 2:1','Futbalisti Petroviec remizovali 1:1','Hokejisti Dukly Michalovce vyhrali v predĺžení']), 'Fanúšikovia odchádzali spokojní, budúci týždeň sa hrá vonku.']);
  return '<div class="nws"><div class="nwh"><b>Zemplín<span>24</span></b><small>'+DAYS[d.getDay()]+' '+dstr()+'</small></div>'+N.map((n,i)=>'<article class="'+(i?'':'lead')+'"><em>'+n[0]+'</em><h4>'+esc(n[1])+'</h4><p>'+esc(n[2])+'</p></article>').join('')+'</div>';
}
const pick2 = (rn, a) => a[Math.floor(rn()*a.length)];
function ispH(){ const y = date().getFullYear();
  return '<div class="isp"><div class="isph"><b>Opti<span>net</span></b><small>Rýchly internet pre Zemplín</small></div><p class="mute">Tvoj tarif: <b>'+ISP[S.net]+' – '+NET[S.net][0]+' Mbps</b>. Rýchlejší internet = rýchlejšie sťahovanie hier a stream bez sekania.</p><div class="targ">'+NET.map((t,i)=>[t,i]).filter(([t])=>t[2]<=y).map(([t,i])=>'<div class="tar'+(S.net===i?' on':'')+'"><b>'+t[0]+' <small>Mbps</small></b><span>'+ISP[i]+'</span><em>'+t[1]+' € / mes.</em><small class="mute">Hra 50 GB za '+Math.max(1,Math.round(50*1024*8/t[0]/60))+' min</small>'+(S.net===i?'<span class="tag ok">tvoj tarif</span>':'<button data-a="net" data-x="'+i+'">Objednať</button>')+'</div>').join('')+'</div>'+(NET.some(t=>t[2]>y)?'<p class="mute">Rýchlejšie tarify pripravujeme – sledujte novinky.</p>':'')+'</div>';
}
function hryH(){ const g = U.mg, best = (S.web||{}).best||0;
  if (!g) return '<div class="hry"><div class="hryh"><b>Hry<span>.sk</span></b><small>Online hry zadarmo</small></div><div class="mgcard"><h4>Postreh</h4><p>Ťukaj na svietiace políčko čo najrýchlejšie. Kolo trvá 15 sekúnd (v hre 15 minút).</p><p class="mute">Tvoj rekord: <b>'+best+'</b></p><button data-a="mgstart">Hrať</button></div></div>';
  return '<div class="hry"><div class="mgtop"><span>Skóre: <b>'+g.sc+'</b></span><span id="mgt">'+(g.done?'Koniec':Math.max(0,Math.ceil(15-(Date.now()-g.t0)/1000))+' s')+'</span></div>'+(g.done
    ? '<div class="mgcard"><h4>Koniec kola!</h4><p>Skóre <b>'+g.sc+'</b>'+(g.sc>=best&&g.sc?' – nový rekord! 🏆':' · rekord '+best)+'</p><div class="row"><button data-a="mgstart">Znova</button><button class="ghost" data-a="mgend">Späť</button></div></div>'
    : '<div class="mgg">'+Array.from({length:9},(_,i)=>'<button class="'+(i===g.c?'on':'')+'" data-a="mgtap" data-x="'+i+'" aria-label="Políčko"></button>').join('')+'</div>')+'</div>';
}
const SYM = [['🍒',35],['🍋',30],['🔔',18],['⭐',12],['7',5]], SPAY = {'🍒':5,'🍋':8,'🔔':15,'⭐':30,'7':100};
function slotSym(){ let r = Math.random()*100; for (const [s,w] of SYM){ if ((r-=w)<0) return s; } return '🍒'; }
function slotH(){ const sl = U.slot || {r:['7','7','7']}; S.web = S.web||{};
  return '<div class="kas"><div class="sloth"><b>AUTOMATY ŠŤASTIE</b><small>Len pre 18+ · hraj zodpovedne</small></div><div class="reels'+(sl.t && Date.now()-sl.t<900?' roll':'')+'">'+sl.r.map((x,i)=>'<div class="reel" style="animation-delay:'+(i*0.12)+'s"><span>'+x+'</span></div>').join('')+'</div>'
    +'<div class="slres">'+(sl.w==null?'Zvoľ stávku a zatoč':sl.w>0?'Výhra '+eur(sl.w)+'!':'Nič tentokrát')+'</div>'
    +'<div class="slbt">'+[1,5,20].map(b=>'<button data-a="kspin" data-x="'+b+'">Zatočiť za '+b+' €</button>').join('')+'</div>'
    +'<p class="slpay">3× 🍒 ×5 · 3× 🍋 ×8 · 3× 🔔 ×15 · 3× ⭐ ×30 · 3× 7 ×100 · 2× 🍒 vráti stávku</p><p class="slnet">Za celý čas: <b class="'+((S.web.gamb||0)<0?'neg':'')+'">'+((S.web.gamb||0)>=0?'+':'−')+eur(Math.abs(S.web.gamb||0))+'</b> · automat v priemere vráti len 82 % stávok.</p></div>';
}
function appsH(pc, mine){ const ap = mine ? ['office','inst','bench','mig','mine','rel','ff','zv','av','set'] : ['office','inst','bench','mig','rel','av','set']; return '<p class="mute">Programy nainštalované v tomto počítači.</p><div class="tiles">'+ap.map(k=>'<button class="tile" data-a="app" data-x="'+k+'">'+ico(k)+'<b>'+DA.find(a=>a[0]===k)[1]+'</b></button>').join('')+'</div>'; }
// obrázky produktov
const BRC = {Intel:'#0071c5',AMD:'#e2401b',NVIDIA:'#76b900'};
// Krok 3: fotky dielov z Gemini (img/parts) + realistické CPU, RAM a disky kreslené kódom
function partPic(d){
  const k = d.k, n = d.n || '';
  if (k==='gpu') return d.tdp<=75 ? 'gpu1' : d.y<2014 ? 'gpub' : d.tdp>=250 ? 'gpu3' : 'gpu2';
  if (k==='mobo') return d.form==='ITX'||/ITX/i.test(n) ? 'moboitx' : d.form==='mATX' ? 'mobomatx' : 'moboatx';
  if (k==='psu') return d.q==='A' ? 'psumod' : 'psu';
  if (k==='cool') return /Liquid|Kraken|AIO/i.test(n) ? 'coolaio' : d.w<=70 ? 'coolbox' : 'cooltower';
  if (k==='case') return /béžov/i.test(n) || d.y<2005 ? 'casebeige' : d.y>=2019 ? 'caseglass' : 'caseblack';
  if (k==='mon') return d.y<2009 || /×1024/.test(d.res) ? 'monold' : 'monnew';
  return null;
}
function prodImg(d){
  const c = BRC[d.br] || null, k = d.k, pic = partPic(d);
  if (pic) return '<div class="pimg ph"><img src="img/parts/'+pic+'.webp?v=1" alt="" loading="lazy" decoding="async">'+(k==='gpu'&&c?'<i class="tint" style="background:'+c+'"></i><b class="brb" style="background:'+c+'">'+esc(d.br)+'</b>':'')+'</div>';
  let g = '';
  const defs = '<defs><linearGradient id="gIhs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset=".5" stop-color="#b9c0c9"/><stop offset="1" stop-color="#dfe3e8"/></linearGradient><linearGradient id="gHdd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dde2"/><stop offset="1" stop-color="#9aa3ad"/></linearGradient><filter id="gSh"><feDropShadow dx="0" dy="1.5" stdDeviation="1.4" flood-opacity=".35"/></filter></defs>';
  if (k==='cpu'){
    const amd = d.br==='AMD', mdl = esc(d.n.replace(/^(Intel |AMD )/,'').slice(0,18));
    g = '<g filter="url(#gSh)"><rect x="20" y="6" width="48" height="48" rx="2.5" fill="'+(amd?'#2c5b3a':'#1f5a3c')+'"/>'
      + (amd?'':'<path d="M20 20h3M20 30h3M20 40h3M65 20h3M65 30h3M65 40h3" stroke="#d4a32a" stroke-width="1"/>')
      + '<rect x="25" y="11" width="38" height="38" rx="3" fill="url(#gIhs)" stroke="#8a929c" stroke-width=".6"/></g>'
      + '<text x="44" y="25" font-size="7.5" fill="'+(amd?'#222':'#0071c5')+'" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800">'+(amd?'AMD':'intel')+'</text>'
      + '<text x="44" y="33" font-size="3.6" fill="#3b424c" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">'+mdl+'</text>'
      + '<text x="44" y="39" font-size="3" fill="#59616c" text-anchor="middle" font-family="monospace">'+esc(d.sock)+' · '+d.ghz+'GHz</text>'
      + '<path d="M27 46l3-3" stroke="#d4a32a" stroke-width="1.4"/>';
  } else if (k==='ram'){
    const old = d.type==='DDR'||d.type==='DDR2', hs = old ? null : ({DDR3:'#1d3a7a',DDR4:'#2a2d33',DDR5:'#3a3f4a'}[d.type]);
    g = '<g filter="url(#gSh)"><rect x="5" y="14" width="78" height="26" rx="1.5" fill="#1f6b3a"/>'
      + [0,1,2,3,4,5,6,7].map(i=>'<rect x="'+(9+i*9.2)+'" y="20" width="7" height="10" fill="#15171b"/>').join('')
      + (hs?'<path d="M5 12h78v20l-4 3H9l-4-3z" fill="'+hs+'"/><path d="M5 12h78v4H5z" fill="#ffffff22"/><path d="M12 22h30" stroke="#ffffff33" stroke-width="1.2"/>':'')
      + '<rect x="5" y="40" width="78" height="5" fill="#d4a32a"/><rect x="38" y="40" width="2.5" height="5" fill="#fff"/></g>'
      + '<rect x="50" y="'+(hs?18:31)+'" width="28" height="8" rx="1" fill="#fff" opacity=".92"/>'
      + '<text x="64" y="'+(hs?23.6:36.6)+'" font-size="3.6" fill="#222" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">'+esc(d.type)+' '+d.gb+'GB '+d.mhz+'</text>';
  } else if (k==='disk'){
    const cap = d.gb>=1000 ? (d.gb/1000)+'TB' : d.gb+'GB';
    if (d.type==='HDD') g = '<g filter="url(#gSh)"><rect x="18" y="5" width="52" height="50" rx="3" fill="url(#gHdd)"/><rect x="23" y="10" width="42" height="28" rx="2" fill="#fff"/><rect x="23" y="10" width="42" height="7" rx="2" fill="#2b3a55"/></g>'
      + '<text x="44" y="15.4" font-size="4" fill="#fff" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">HARD DRIVE</text>'
      + '<text x="44" y="27" font-size="8" fill="#222" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800">'+cap+'</text>'
      + '<text x="44" y="34" font-size="3.2" fill="#555" text-anchor="middle" font-family="monospace">SATA · 7200 RPM</text>'
      + [24,34,44,54,64].map(x=>'<circle cx="'+x+'" cy="47" r="1.3" fill="#7d8690"/>').join('');
    else if (d.type==='SSD') g = '<g filter="url(#gSh)"><rect x="14" y="10" width="60" height="40" rx="3" fill="#2a2d33"/><rect x="14" y="10" width="60" height="40" rx="3" fill="none" stroke="#4a4f58"/><rect x="20" y="16" width="48" height="16" rx="2" fill="#e8ebef"/></g>'
      + '<text x="44" y="23" font-size="4" fill="#222" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800">SSD '+cap+'</text>'
      + '<text x="44" y="29" font-size="3" fill="#555" text-anchor="middle" font-family="monospace">2.5" SATA III</text>';
    else g = '<g filter="url(#gSh)"><rect x="4" y="22" width="80" height="16" rx="1.5" fill="#1b3d2a"/><rect x="18" y="25" width="16" height="10" rx="1" fill="#15171b"/><rect x="38" y="25" width="16" height="10" rx="1" fill="#15171b"/><rect x="60" y="26" width="10" height="8" rx="1" fill="#2a2d33"/>'
      + '<rect x="4" y="23" width="7" height="14" fill="#d4a32a"/><circle cx="81" cy="30" r="2" fill="#c9ced6"/></g>'
      + '<text x="36" y="44" font-size="3.6" fill="#3b424c" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">NVMe M.2 '+cap+'</text>';
  }
  return '<svg class="pimg" viewBox="0 0 88 60">'+defs+g+'</svg>';
}
function toolImg(){ return '<svg class="pimg" viewBox="0 0 88 60"><path d="M30 46l20-20M52 18a8 8 0 1 0 6 6l-6-6z" stroke="#ff7a1a" stroke-width="5" fill="none" stroke-linecap="round"/></svg>'; }

// ---------- priebeh akcií ----------
function runTask(o){
  if (U.task) return;
  if (S.min + o.min > 23*60){ toast('Je neskoro. Choď spať a pokračuj ráno.'); return; }
  v24Task(o);
  if (typeof window === 'undefined'){ S.min += o.min; tick(o.min); o.done(); render(); return; }
  U.task = Object.assign({t0:Date.now(), dur:Math.min(7000, Math.max(2000, o.min*60))}, o); render();
}
function taskH(){ const t = U.task; return '<div class="taskov"><div class="tk"><b>'+esc(t.title)+'</b><div class="prog"><i id="tpb"></i></div><div class="tkr"><span id="tpl">'+esc(t.line?t.line(0):t.lines[0])+'</span><span id="tpp">0 %</span></div><p class="mute" style="margin:6px 0 0">Potrvá '+t.min+' min herného času.</p></div></div>'; }
if (typeof window !== 'undefined') setInterval(()=>{ const t = U.task; if (!t) return; const p = Math.min(1,(Date.now()-t.t0)/t.dur);
  const b = document.getElementById('tpb'); if (b){ b.style.width = (p*100)+'%'; const l = document.getElementById('tpl'); if (l) l.textContent = t.line ? t.line(p) : t.lines[Math.min(t.lines.length-1, Math.floor(p*t.lines.length))]; const q = document.getElementById('tpp'); if (q) q.textContent = Math.floor(p*100)+' %'; }
  if (p >= 1){ U.task = null; S.min += t.min; tick(t.min); t.done(); render(); } }, 120);
const FILES = ['C:\\WinOS\\system32\\kernel.dll','C:\\WinOS\\explorer.exe','C:\\Používatelia\\Dokumenty\\faktúra.pdf','C:\\Programy\\Prehliadač\\cache','C:\\Používatelia\\Stiahnuté\\setup.exe','C:\\WinOS\\temp\\~upd.tmp','C:\\Programy\\Hry\\save.dat','C:\\Používatelia\\Obrázky\\dovolenka.jpg','C:\\WinOS\\drivers\\net.sys','C:\\Programy\\Office\\word.exe'];
const THREATS = ['Trojan.Win32.Agent','Adware.PopUpKing','PUP.Optional.Toolbar','Worm.Autorun.USB','Spyware.KeyLogger','Trojan.Downloader.Gen','Adware.SearchHijack','Miner.CoinHidden','Backdoor.RemoteX','Ransom.FakeLock','PUP.Cleaner.Fake','Adware.CouponBar'];
// ---------- zvuky ----------
let AC;
function beep(seq){ if (S.mute) return; try{ AC = AC || new (window.AudioContext||window.webkitAudioContext)(); let t = AC.currentTime+0.02;
  for (const [f,d,g] of seq){ const o = AC.createOscillator(), v = AC.createGain(); o.type = 'square'; o.frequency.value = f; v.gain.value = 0.07 * (S.vol==null?70:S.vol)/100; o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t+d); t += d + (g||0.08); } }catch(e){} }
const SND = {ok:[[1000,0.12]], ram:[[700,0.5,0.15],[700,0.5,0.15],[700,0.5]], gpu:[[700,0.5,0.1],[1000,0.1],[1000,0.1],[1000,0.1]], err:[[300,0.3]], cash:[[1318,0.06,0.02],[1568,0.12]], bell:[[880,0.1,0.03],[1175,0.15]]};
function bootSound(r){ if (r.st==='err'){ if (r.part==='ram' || /RAM|pamäť/.test(r.msg)) beep(SND.ram); else if (/pípnutia|Pípne/.test(r.msg)) beep(SND.gpu); return; } if (r.L) beep(SND.ok); }

// ---------- nastavenia hry ----------
function settingsH(){ let code = ''; try{ code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }catch(e){}
  return '<h3>Nastavenia hry</h3><div class="row"><button data-a="mute">'+(S.mute?'Zapnúť zvuk':'Vypnúť zvuk')+'</button><button class="r" data-a="newgame">Nová hra</button><button data-a="fastasm">'+(S.fast?'Montáž po krokoch: vypnutá':'Montáž po krokoch: zapnutá')+'</button></div>'
   +'<h3 style="margin-top:12px">Úprava peňazí</h3><p class="mute">Na vyrovnanie chýb alebo na skúšanie. Máš '+eur(S.money)+'.</p><div class="row"><input id="monv" type="number" inputmode="numeric" placeholder="Suma v €" style="font-size:16px;padding:9px;border-radius:9px;border:1px solid var(--line);background:#0c0f14;color:#eef2f7;width:9em"><button class="g" data-a="money" data-x="+">Pridať</button><button data-a="money" data-x="-">Odobrať</button></div>'
   +'<h3 style="margin-top:12px">Záloha hry</h3><p class="mute">Skopíruj si tento kód (napríklad do poznámok). Ak by si o hru prišiel, vložíš ho nižšie a obnovíš ju.</p><textarea id="savecode" readonly style="width:100%;height:70px;font-size:11px;background:#0c0f14;color:#9aa6b8;border:1px solid var(--line);border-radius:8px">'+code+'</textarea><button data-a="copysave">Kopírovať kód</button>'
   +'<h3 style="margin-top:12px">Obnoviť hru zo zálohy</h3><textarea id="loadcode" style="width:100%;height:60px;font-size:16px;background:#0c0f14;color:#eef2f7;border:1px solid var(--line);border-radius:8px" placeholder="Sem vlož kód zálohy"></textarea><button data-a="loadsave">Obnoviť</button><br><br><button data-a="close">Zavrieť</button>'; }

// ---------- miestnosť ----------
function roomH(){
  const hr = S.min/60, night = hr>=20 || hr<7, eve = hr>=17 && !night;
  const bench = S.pcs.filter(p=>p.own!=='me' || p.onBench), pend = S.offers.filter(o=>!o.state && o.exp>=S.day).length, waitJ = S.jobs.filter(j=>j.wait).length;
  const mine = myPc(), ok = !mine.onBench && boot(mine).st==='desk', msg = unreadMail()+unreadChat();
  // pozície v % podľa obrázka img/dielna.jpg (16:9)
  const spot = (a,x,st,inner,lab) => '<div class="rs" style="'+st+'" data-a="'+a+'"'+(x?' data-x="'+x+'"':'')+'>'+inner+'<span>'+lab+'</span></div>';
  return '<div class="room photo '+(night?'night':eve?'eve':'')+'" style="background-image:url('+ROOMIMG.dielna+')">'
   + '<i class="scrn '+(ok?'on':'')+'" style="left:58.2%;top:39.8%;width:7.9%;height:8.4%"></i>'
   + spot('door','', 'left:1%;top:8%;width:18%;height:84%', (pend||waitJ?'<b class="bub">'+(pend+waitJ)+'</b>':''),'Dvere')
   + spot('gobench','', 'left:23%;top:50%;width:30%;height:36%', (bench.length?'<b class="bub">'+bench.length+'</b>':''),'Pracovný stôl')
   + spot('tab','moj', 'left:57%;top:38%;width:21%;height:34%', (msg?'<b class="bub">'+msg+'</b>':''),'Môj PC')
   + spot('tab','sklad', 'left:79%;top:5%;width:15%;height:50%', '','Police')
   + spot('tab','spanok', 'left:78%;top:62%;width:21%;height:34%', '','Posteľ')
   + '</div>';
}

// ---------- úspechy ----------
const ACH = [
 ['first','Prvá oprava',()=>S.stats.done>=1],['ten','Majster opráv – 10 zákaziek',()=>S.stats.done>=10],['fifty','Legenda servisu – 50 zákaziek',()=>S.stats.done>=50],
 ['k1','Prvá tisícka na účte',()=>S.money>=1000],['k10','10 000 € na účte',()=>S.money>=10000],['k100','Stotisícový servis',()=>S.money>=100000],
 ['rep10','Reputácia 10',()=>S.rep>=10],['rep30','Reputácia 30',()=>S.rep>=30],
 ['tools','Kompletné náradie',()=>['skrut2','naramok','tester','postkarta','usb'].every(t=>S.tools[t])],
 ['sold','Prvý predaný počítač',()=>S.stats.sold>=1],['yt','100 odberateľov',()=>S.yt && S.yt.subs>=100],
 ['shop','Vlastná predajňa',()=>S.biz && S.biz.shop],['esh','Vlastný e-shop',()=>S.biz && S.biz.esh],
 ['mypc','Herný počítač – môj PC má 5 000 bodov',()=>points(myPc())>=5000],['oc','Pretaktovač',()=>S.pcs.some(p=>p.oc)],
 ['y2015','Prežil si do roku 2015',()=>date().getFullYear()>=2015],['y2020','Rok 2020',()=>date().getFullYear()>=2020],['y2026','Súčasnosť – rok 2026',()=>date().getFullYear()>=2026]
];
function ach(){ S.ach = S.ach||{}; for (const [id,n,f] of ACH){ let ok = false; try{ ok = f(); }catch(e){} if (ok && !S.ach[id]){ S.ach[id] = S.day+1; note('Úspech odomknutý: '+n); } } }
function achH(){ S.ach = S.ach||{}; return '<h3>Úspechy ('+Object.keys(S.ach).length+'/'+ACH.length+')</h3><div class="card list">'+ACH.map(([id,n])=>'<div class="it"><div>'+(S.ach[id]?'<b>'+n+'</b>':'<span class="mute">'+n+'</span>')+'</div>'+(S.ach[id]?'<span class="tag ok">splnené</span>':'')+'</div>').join('')+'</div>'; }

// ---------- ovládač (gamepad) ----------
let gpI = -1, gpPrev = {};
function gpItems(){ const sh = $('#sheet'); const root = sh.hidden ? document : sh; return [...root.querySelectorAll('[data-a]')].filter(e=>e.offsetParent!==null && !e.disabled); }
function gpLoop(){
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const g = pads && [...pads].find(Boolean);
  if (g){ const pr = i => g.buttons[i] && g.buttons[i].pressed; const ax = g.axes || [];
    const st = {up:pr(12)||ax[1]<-0.6, dn:pr(13)||ax[1]>0.6, lf:pr(14)||ax[0]<-0.6, rt:pr(15)||ax[0]>0.6, a:pr(0), b:pr(1), lb:pr(4), rb:pr(5)};
    const once = k => st[k] && !gpPrev[k]; const it = gpItems();
    if (it.length){ if (once('dn')||once('rt')) gpI = (gpI+1) % it.length; if (once('up')||once('lf')) gpI = (gpI-1+it.length) % it.length;
      if (once('dn')||once('rt')||once('up')||once('lf')){ it.forEach(e=>e.style.outline=''); const e = it[Math.max(0,gpI)]; e.style.outline='3px solid #ff7a1a'; e.scrollIntoView({block:'nearest'}); }
      if (once('a') && it[gpI]) it[gpI].click(); }
    if (once('b')){ if (!$('#sheet').hidden) closeSheet(); else if (U.app) A.app(''); else A.tab('dielna'); gpI = -1; }
    if (once('rb')||once('lb')){ const T = TABS.map(t=>t[0]); const c = Math.max(0,T.indexOf(U.v)); A.tab(T[(c+(once('rb')?1:T.length-1))%T.length]); gpI = -1; }
    gpPrev = st; }
  requestAnimationFrame(gpLoop);
}
if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(gpLoop);
typeof window!=='undefined' && window.addEventListener('gamepadconnected', ()=>toast('Ovládač pripojený: šípky = pohyb, A = potvrdiť, B = späť, LB/RB = karty.'));

// ---------- výuka ----------
const jobPc = () => { const j = S.jobs[0]; return j && pcById(j.pc); };
const TUT = [
 {t:'Vitaj v dielni!', d:'Máš malú opravovňu počítačov, trochu peňazí a starší počítač. Výuka ťa krok za krokom prevedie prvou zákazkou.', x:'<p>V hre <b>opravuješ počítače</b> zákazníkom, <b>skladáš</b> nové a predávaš ich, objednávaš diely a náradie a postupne rastieš. Každý deň má čas: montáž, inštalácia aj testy niečo trvajú. Večer ideš spať a ráno prídu objednané diely aj nové zákazky.</p><p>Hore vidíš dátum, čas, <b>reputáciu</b> (dobrá práca = viac a lepších zákaziek) a peniaze. Každý mesiac platíš nájom 200 € a internet.</p>', man:1},
 {t:'Prečítaj si poštu', d:'Ťukni dole na „Môj PC“ a na ploche otvor Poštu. Čaká tam správa od strýka a prvá zákazka.', x:'<p>Na svojom počítači máš <b>Poštu</b> (zákazky od nových ľudí), <b>Správy</b> (píšu ti stáli zákazníci), <b>Prehliadač</b> (e-shop s dielmi, bazár, VideoTub, krypto, banka, firma), <b>Parník</b> (hry) a v <b>Aplikáciách</b> antivírus, benchmark a inštalátor.</p>', ok:()=>S.tf.mail},
 {t:'Prijmi zákazku', d:'Otvor e-mail „Pomalý počítač“ a daj „Prijať“. Počítač ti zákazníčka hneď prinesie.', x:'<p>Pri každej ponuke vidíš <b>termín</b> a <b>odmenu</b>. Ak zákazku nestihneš, zákazník si PC odnesie a klesne ti reputácia. Odmietnuť ponuku môžeš kedykoľvek, nič sa nestane.</p>', ok:()=>S.jobs.length || S.stats.done},
 {t:'Polož PC na stôl', d:'Choď do „Dielne“ (alebo „Zákazky“) a pri počítači zákazníčky ťukni „Na stôl“.', x:'<p>Na stole vidíš počítač zboku, s otvorenou bočnicou. Tu vkladáš a vyberáš diely, čistíš prach, nanášaš pastu a zapínaš ho.</p>', ok:()=>S.tf.bench},
 {t:'Pozri sa do skrinky', d:'Ťukni na niektorý diel v skrinke, napríklad na procesor alebo RAM. Uvidíš jeho parametre.', x:'<dl class="stat"><dt>Základná doska</dt><dd>Veľká zelená doska, na ktorú sa všetko pripája. Má päticu pre procesor a typ RAM.</dd><dt>Procesor (CPU)</dt><dd>„Mozog“ PC. Musí sedieť do <b>pätice</b> dosky (napr. LGA775, AM3).</dd><dt>Chladič</dt><dd>Sedí na procesore. Pod ním musí byť <b>teplovodivá pasta</b>, inak sa PC prehreje.</dd><dt>RAM</dt><dd>Operačná pamäť. Typ (DDR2, DDR3, DDR4…) musí sedieť s doskou.</dd><dt>Grafika</dt><dd>Kreslí obraz a hry. Bez nej treba procesor alebo dosku s integrovanou grafikou.</dd><dt>Zdroj</dt><dd>Dáva prúd. Musí mať dosť wattov pre procesor a grafiku.</dd><dt>Disk</dt><dd>Je na ňom systém a hry. HDD je pomalý, SSD a NVMe rýchle.</dd></dl>', ok:()=>S.tf.slot},
 {t:'Zapni počítač', d:'Zavri okno s dielom a ťukni „Zapnúť“. Uvidíš štart a plochu systému.', x:'<p>Pri zapnutí PC najprv prejde <b>POST</b> – kontrolu dielov. Ak je niečo zle, pípa, nemá obraz alebo sa vypne. Podľa príznakov hľadáš chybu. <b>POST karta</b> (náradie) ti rovno ukáže, ktorý diel je pokazený.</p>', ok:()=>S.tf.power},
 {t:'Odstráň vírusy', d:'Na ploche zákazníčkinho PC otvor Antivírus, spusti kontrolu a potom odstráň vírusy.', x:'<p>Vírusy spomaľujú počítač. Ak si budeš hry sťahovať z warezu, môžeš ich chytiť aj ty a budú ťa stáť peniaze.</p>', ok:()=>S.tf.av || S.stats.done},
 {t:'Odovzdaj zákazníčke', d:'Ťukni „Späť k skrinke“ a potom „Odovzdať zákazníkovi“. Dostaneš zaplatené.', x:'<p>Pred odovzdaním hra skontroluje, či je všetko v poriadku. Ak nie, povie ti, čo ešte chýba.</p>', ok:()=>S.stats.done},
 {t:'Kúp si náradie', d:'Na svojom PC otvor Prehliadač → Komponenty.sk → Náradie. Odporúčam lacný skrutkovač, pastu a antistatický náramok.', x:'<dl class="stat"><dt>Skrutkovač</dt><dd>Bez neho šrúbuješ mincou – všetko trvá 3× dlhšie.</dd><dt>Náramok</dt><dd>Chráni diely pred statickou elektrinou.</dd><dt>Pasta</dt><dd>Na procesor pod chladič.</dd><dt>Stlačený vzduch</dt><dd>Na čistenie prachu.</dd><dt>USB kľúč</dt><dd>Na inštaláciu systému.</dd><dt>POST karta, tester</dt><dd>Rýchla diagnostika pokazených dielov.</dd></dl><p>Objednávka príde ráno zadarmo, alebo expresom o 2 hodiny za 15 €.</p>', ok:()=>Object.keys(S.tools).length || S.orders.some(o=>o.items.some(i=>i.t))},
 {t:'Choď spať', d:'Ťukni dole „Spať“. Ráno dorazí tovar a nové zákazky.', x:'<p>V noci sa sťahujú hry, kuriér privezie tovar a zákazníci píšu. Pozor na termíny rozrobených zákaziek.</p>', ok:()=>S.day>=1},
 {t:'Postav si prvý počítač', d:'Nepovinné: v dielni daj „Nová zostava na predaj“, nakúp diely, poskladaj PC, nainštaluj systém a daj ho na Bazár.', x:'<p><b>Čo musí sedieť:</b></p><dl class="stat"><dt>Pätica</dt><dd>Procesor a doska rovnaká (napr. LGA1156).</dd><dt>RAM</dt><dd>Typ ako doska (DDR3…) a počet modulov ≤ sloty.</dd><dt>Formát</dt><dd>ATX doska nejde do mATX skrinky.</dd><dt>Zdroj</dt><dd>Watty ≥ procesor + grafika + ~70 W.</dd><dt>Chladič</dt><dd>Musí uchladiť TDP procesora, pod ním pasta.</dd><dt>Obraz</dt><dd>Grafika, alebo procesor či doska s integrovanou.</dd><dt>Systém</dt><dd>Disk + USB kľúč + inštalácia.</dd></dl><p>Postup: skrinka → doska → procesor → pasta → chladič → RAM → grafika → disk → zdroj → zapnúť → inštalovať systém.</p>', ok:()=>S.pcs.some(p=>p.own==='stock' && p.sale)}
];
function tutCheck(){ while (S.tut < TUT.length && !TUT[S.tut].man && TUT[S.tut].ok()){ S.tut++; if (S.tut < TUT.length) toast('Výuka: '+TUT[S.tut].t); } }
function tutH(){ const t = TUT[S.tut]; return '<div class="hint"><b>Výuka '+(S.tut+1)+'/'+TUT.length+': '+esc(t.t)+'</b><br>'+esc(t.d)+'<div class="row" style="margin-top:8px"><button data-a="tmore">Vysvetlenie</button>'+(t.man||S.tut===TUT.length-1?'<button class="p" data-a="tnext">'+(S.tut===TUT.length-1?'Hotovo':'Ďalej')+'</button>':'')+'<button style="background:none;color:var(--mute)" data-a="toff">Skryť výuku</button></div></div>'; }
const GUIDE = '<h3>Príručka</h3>'
 + '<h3>Ako zarábať</h3><p>Najviac na začiatku zarobíš na <b>službách</b> – čistenie vírusov, inštalácia systému, čistenie prachu, výmena pokazených dielov. Neskôr pribudnú <b>upgrady</b> (reputácia 3+) a <b>zostavy na mieru</b> (reputácia 6+). Môžeš aj skladať PC a predávať ich na Bazári.</p>'
 + '<h3>Diagnostika podľa príznakov</h3><dl class="stat"><dt>Nič sa nedeje</dt><dd>zdroj (over testerom zdrojov)</dd><dt>Točí sa, čierny obraz</dt><dd>doska alebo procesor</dd><dt>Dlhé pípanie</dt><dd>RAM</dd><dt>1 dlhé + 3 krátke</dt><dd>grafika</dd><dt>Po chvíli sa vypne</dt><dd>prehrievanie – prach, pasta, slabý chladič</dd><dt>Nenašiel sa disk</dt><dd>disk je mŕtvy alebo chýba</dd><dt>Nenašiel sa systém</dt><dd>preinštaluj systém z USB</dd><dt>Vypne sa v benchmarku</dt><dd>slabý zdroj</dd></dl>'
 + '<h3>Pätice a pamäte</h3><p class="mute">SocketA, 478, 939 – DDR · AM2 – DDR2 · LGA775 – DDR, DDR2 aj DDR3 (podľa dosky) · LGA1156, 1366, 1155, 1150, AM3, AM3+, FM1 – DDR3 · LGA1151, 1200, AM4 – DDR4 · LGA1700 – DDR4 alebo DDR5 · AM5, LGA1851 – DDR5</p>'
 + '<h3>Čas a peniaze</h3><p>Deň trvá od 8:00 do 23:00. Nájom 200 € a internet sa platia 1. v mesiaci. Diely starnú a zlacňujú, nové prichádzajú do obchodu podľa skutočných dátumov vydania. Po minutí 1 500 € môžeš obchod požiadať o servisnú zľavu.</p>'
 + '<button data-a="close">Zavrieť</button>';

// ---------- verzia 21: WinOS – súbory, aktualizácie, správca úloh ----------
const diskTot = pc => pc.disk.filter(x=>!x.b).reduce((a,x)=>a+dd(x).gb,0);
const gbS = g => g>=1000 ? (Math.round(g/100)/10)+' TB' : g>=1 ? (Math.round(g*10)/10)+' GB' : g<0.0005 ? '0 MB' : Math.max(1,Math.round(g*1024))+' MB';
const ymD = day => { const x = date(day); return x.getFullYear()*12 + x.getMonth(); };
const FXUSR = {doc:['Faktúry 2009.xlsx','Recept na koláč.docx','Životopis.docx','Zmluva o nájme.pdf','Daňové priznanie.pdf','Úlohy do školy.docx','Rozpočet domácnosti.xlsx'], img:['Dovolenka v Chorvátsku','Svadba Janky','Vianoce s rodinou','Výlet do Tatier','Narodeniny babky','Fotky z mobilu'], vid:['Video zo svadby.mp4','Krst malého.mp4','Dovolenka 4K.mp4']};
function fsx(d, pc, fresh){
  if (!d) return {tmp:0, dl:[], bin:[], usr:[], st:{}, hist:[], upd:S.day, auto:1};
  if (d.fs && !fresh) return d.fs;
  const mine = pc && pc.own==='me', f = {tmp:0.3, dl:[], bin:[], usr:[], st:{}, hist:[], upd:S.day, auto:1};
  if (!fresh){
    if (mine){ f.tmp = 1.4; f.upd = S.day - R(20,45); f.usr = [{n:'Cenník servisu.docx',gb:0.01,t:'doc',d:S.day-R(3,30)},{n:'Faktúry dielne.xlsx',gb:0.02,t:'doc',d:S.day-R(1,9)},{n:'Fotky z dielne',gb:0.6,t:'img',d:S.day-R(2,20)}]; f.dl = [{n:'Ovladac_tlaciarne.exe',gb:0.15,t:'exe',d:S.day-R(5,40)},{n:'Zostava pre zakaznika.pdf',gb:0.01,t:'doc',d:S.day-R(1,10)}]; }
    else {
      const tot = pc ? diskTot(pc) : 200, room = Math.max(0, tot*0.82 - usedGb(d));
      f.tmp = Math.min(room*0.3, R(2,12)); f.upd = S.day - R(30,420); let left = room - f.tmp;
      const add = (t, n, gb) => { if (gb <= left){ f.usr.push({n, gb, t, d:S.day-R(10,900)}); left -= gb; } };
      add('doc', pick(FXUSR.doc), 0.02); add('doc', pick(FXUSR.doc), 0.01); add('img', pick(FXUSR.img), R(3,25)/10); add('img', pick(FXUSR.img), R(3,18)/10); if (Math.random()<0.5) add('vid', pick(FXUSR.vid), R(15,60)/10);
      const dls = ['Setup_Prehliadac.exe','Hudba_mix.zip','Faktura_scan.pdf','Coupon_Printer_Free.exe','Hra_zadarmo_full.exe'];
      for (let i=0;i<R(1,3);i++){ const n = pick(dls), gb = /zip|Hra/.test(n) ? R(5,30)/10 : 0.05; if (gb <= left){ f.dl.push({n, gb, t:/zip/.test(n)?'zip':/pdf/.test(n)?'doc':'exe', d:S.day-R(5,300), vir: /Coupon|Hra_zadarmo/.test(n) && d.vir ? 1 : 0}); left -= gb; } }
    }
  }
  return d.fs = f;
}
const fsGb = d => { const f = d && d.fs; if (!f) return 0; const s = a => (a||[]).reduce((x,y)=>x+y.gb,0); return f.tmp + s(f.dl) + s(f.bin) + s(f.usr); };
// --- aktualizácie ---
function updList(pc, d){ const f = fsx(d, pc), mo = ym() - ymD(f.upd), days = S.day - f.upd, y = date().getFullYear(), m = String(date().getMonth()+1).padStart(2,'0'), L = [];
  if (mo >= 1) L.push({n:y+'-'+m+' Kumulatívna aktualizácia pre '+d.os+' pre systémy x64 (KB'+(5000000 + (ym()*7919)%899999)+')', gb:Math.min(1.4, 0.35+mo*0.04), t:'Zabezpečenie', min:Math.min(45, 12+mo*2)});
  if (mo >= 1) L.push({n:'Aktualizácia zásobníka služieb pre '+d.os+' (KB'+(5010000 + (ym()*313)%89999)+')', gb:0.02, t:'Systém', min:2});
  if (mo >= 2) L.push({n:'Kumulatívna aktualizácia pre .NET Framework 4.8', gb:0.08, t:'Zabezpečenie', min:4});
  if (days >= 3) L.push({n:'Aktualizácia definícií pre WinOS Obranca – KB2267602 (verzia 1.'+(380+(S.day%400))+'.'+(S.day*13%999)+'.0)', gb:0.1, t:'Definície', min:1});
  if (pc.gpu && !pc.gpu.b && d.drv !== pc.gpu.i) L.push({n:dd(pc.gpu).br+' – Display – '+dd(pc.gpu).n, gb:0.6, t:'Voliteľný ovládač', min:8, drv:1});
  return L; }
const osVer = s => +(String(s).match(/\d+/)||[0])[0];
const updBehind = (pc, d) => ym() - ymD(fsx(d, pc).upd);
function updInstall(pc, d, quiet){ const L = updList(pc, d), f = fsx(d, pc); if (!L.length) return 0;
  f.upd = S.day; f.hist = [{n:L[0].n, d:S.day}].concat(L.slice(1).map(u=>({n:u.n, d:S.day}))).concat(f.hist||[]).slice(0,12);
  if (L.some(u=>u.drv)) d.drv = pc.gpu.i; f.tmp += 0.3; return L.length; }
function updPage(pc, d, mine){ const f = fsx(d, pc), L = U.updChk===1 ? [] : updList(pc, d), nw = osName(), old = osVer(d.os) < osVer(nw), mo = updBehind(pc, d);
  const gb = L.reduce((a,u)=>a+u.gb,0), mins = Math.round(gb/(NET[S.net][0]/8/1024*60) + L.reduce((a,u)=>a+u.min,0));
  let h = '<div class="scard supd"><div class="sneti '+(U.updChk===1?'spin':'')+'"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4.5h-4.5"/></svg></div><div><b>'+(U.updChk===1?'Hľadám aktualizácie…':L.length?'K dispozícii sú aktualizácie':'Máš najnovšie aktualizácie')+'</b><span>'+esc(d.os)+' · zostava '+(19000+ymD(f.upd)%1000)+'.'+(100+((f.upd%900)+900)%900)+' · posledná inštalácia '+dshort(f.upd)+'</span></div></div>';
  if (mo >= 3) h += '<div class="hint upw">Systém nemá '+mo+' mesiacov bezpečnostné záplaty. Vírusy z warezu a podozrivých stránok majú ľahšiu cestu dnu.</div>';
  if (L.length) h += '<div class="scard">'+L.map(u=>srow(esc(u.n), gbS(u.gb), u.t)).join('')+'</div><button data-a="updall">Stiahnuť a nainštalovať ('+gbS(gb)+', asi '+mins+' min)</button>';
  h += '<button class="ghost" data-a="upd"'+(U.updChk===1?' disabled':'')+'>Vyhľadať aktualizácie</button>';
  if (old) h += '<h4 class="sst">Inovácia systému</h4><div class="scard shero"><div class="logo upl"><i></i><i></i><i></i><i></i></div><div><b>Inovácia na '+nw+' je pripravená</b><span>Zadarmo · ponechá aplikácie, hry a súbory · stiahne 4 GB a trvá asi '+Math.round(60 + 60/Math.sqrt(dd(d).spd))+' min</span></div></div><button data-a="upgos">Inovovať na '+nw+'</button>';
  if (mine) h += '<h4 class="sst">Rozšírené možnosti</h4><div class="scard">'+srow('Automatické aktualizácie', tgl(f.auto,'updauto'), 'Nainštalujú sa v noci, kým spíš')+'</div>';
  h += '<h4 class="sst">Ovládače</h4><div class="scard">'+srow('Grafická karta', pc.gpu?(d.drv===pc.gpu.i?'aktuálne':'<span class="bad">chýbajú</span>'):'integrovaná', pc.gpu?esc(dd(pc.gpu).n)+(d.drv===pc.gpu.i?'':' – bez ovládačov ~55 % výkonu, nainštaluj ich v Inštalátore alebo cez WinOS Update'):'')+srow('Čipová sada', 'aktuálne', esc(dd(pc.mobo).n))+srow('Sieťová karta','aktuálne')+'</div>';
  if ((f.hist||[]).length) h += '<h4 class="sst">História aktualizácií</h4><div class="scard">'+f.hist.slice(0,6).map(u=>srow(esc(u.n), dshort(u.d), 'Úspešne nainštalované')).join('')+'</div>';
  return h; }
// --- spúšťanie po štarte ---
function startItems(pc, d){ const a = d.apps||{}, I = [];
  if (a.chat) I.push(['chat','Chat a hovory','Stredný',4]); if (a.hudba) I.push(['hudba','Hudobný prehrávač','Nízky',2]); if (a.avpro) I.push(['avpro','Antivírus Pro','Vysoký',6]);
  if (pc.gpu && d.drv===pc.gpu.i) I.push(['drv','Ovládací panel grafiky','Nízky',1]); if (pc.own==='me' && Object.keys(d.games||{}).length) I.push(['parnik','Parník','Vysoký',7]); if (a.office) I.push(['office','Kancelária – rýchle spustenie','Stredný',3]);
  if (d.vir) I.push(['vir1','Updater32.exe (neznámy vydavateľ)','Vysoký',8]); if (d.vir > 6) I.push(['vir2','PopUpKing Helper','Stredný',5]);
  return I; }
const stDelay = (pc, d) => { const f = d && d.fs; return startItems(pc, d).reduce((s,i)=>s + (f && f.st && f.st[i[0]] ? 0 : i[3]), 0); };
// --- prieskumník ---
const FXI = {dir:['#f2b400','<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'], doc:['#2b579a','<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'], img:['#c2185b','<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>'], vid:['#7b1fa2','<rect x="3" y="5" width="14" height="14" rx="2"/><path d="M17 10l4-2v8l-4-2"/>'], exe:['#5f6f86','<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18M7 12l3 2-3 2M12 16h4"/>'], zip:['#ff8f00','<path d="M6 3h12v18H6z"/><path d="M11 3v2h2v2h-2v2h2v2h-2"/>'], sys:['#455a64','<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6v6H9z"/>'], game:['#2a475e','<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v5M4.5 12.5h5"/><circle cx="16" cy="11" r="1"/><circle cx="18" cy="14" r="1"/>'], app:['#6c5ce7','<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>'], drive:['#3c4858','<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h.01M11 12h6"/>'], bin:['#5c6878','<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'], cloud:['#1a73e8','<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>']};
const fxIco = t => { const i = FXI[t]||FXI.doc; return '<i class="fxi" style="--fc:'+i[0]+'"><svg viewBox="0 0 24 24">'+i[1]+'</svg></i>'; };
const FXNAV = [['pc','Tento počítač','drive'],['doc','Dokumenty','doc'],['img','Obrázky','img'],['vid','Videá','vid'],['dl','Stiahnuté','dir'],['game','Hry','game'],['app','Programy','app'],['bin','Kôš','bin']];
function fxRow(ic, n, meta, btns){ return '<div class="fxr">'+fxIco(ic)+'<div class="fxn"><b>'+esc(n)+'</b><span>'+meta+'</span></div>'+(btns||'')+'</div>'; }
function fxH(pc, mine){ const d = osDisk(pc), f = fsx(d, pc), v = U.fx || 'pc', tot = diskTot(pc), used = usedGb(d) + (mine ? Object.keys(S.dl).reduce((a,id)=>a+GM.find(x=>x.id==id).gb,0) : 0);
  const nav = '<div class="fxnav">'+FXNAV.map(n=>'<button class="'+(v===n[0]?'on':'')+'" data-a="fxgo" data-x="'+n[0]+'">'+fxIco(n[2])+'<span>'+n[1]+(n[0]==='bin'&&f.bin.length?' ('+f.bin.length+')':'')+'</span></button>').join('')+'</div>';
  const cur = FXNAV.find(n=>n[0]===v)||FXNAV[0];
  let b = '<div class="fxbar"><button data-a="fxgo" data-x="pc" aria-label="Späť">‹</button><div class="fxpath">'+(v==='pc'?'Tento počítač':'Tento počítač › '+(v==='game'||v==='app'?'C: › ':'')+cur[1])+'</div></div>';
  const del = (src, i) => '<button class="fxb" data-a="fxdel" data-x="'+src+'" data-y="'+i+'" aria-label="Odstrániť">'+SV('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>')+'</button>';
  if (v==='pc'){
    b += '<h4 class="sst">Zariadenia a jednotky</h4>'+pc.disk.map((x,i)=>{ const g = dd(x), sys = x===d, letter = sys ? 'C:' : String.fromCharCode(68+i-(pc.disk.indexOf(d)<i?1:0));
      if (x.b) return '<div class="fxdrv bad">'+fxIco('drive')+'<div><b>Neznáme zariadenie</b><span>Disk nereaguje</span></div></div>';
      const u = sys ? used : 0.1, p = Math.min(100, u/g.gb*100);
      return '<div class="fxdrv">'+fxIco('drive')+'<div><b>'+(sys?'Lokálny disk':'Dáta')+' ('+letter+')</b><span>'+esc(g.n)+' · '+g.type+'</span><div class="sbar"><i style="width:'+Math.max(1,p)+'%;background:'+(p>90?'#e0533d':'var(--wa,#1a73e8)')+'"></i></div><span>Voľné '+gbS(Math.max(0,g.gb-u))+' z '+gbS(g.gb)+'</span></div></div>'; }).join('')
      + '<h4 class="sst">Na uvoľnenie miesta</h4><div class="scard">'+srow('Dočasné súbory', gbS(f.tmp), 'Vyrovnávacia pamäť, logy, staré súbory aktualizácií')+srow('Kôš', gbS(f.bin.reduce((a,x)=>a+x.gb,0)), f.bin.length+' položiek')+srow('Stiahnuté', gbS(f.dl.reduce((a,x)=>a+x.gb,0)), f.dl.length+' súborov')+'</div><button data-a="fxclean">Čistenie disku C:</button>';
  }
  else if (v==='doc' || v==='img' || v==='vid'){ const items = f.usr.map((x,i)=>[x,i]).filter(([x])=>x.t===v);
    if (v==='vid' && mine){ const y = yt(); y.vids.slice().reverse().forEach(vd=>{ b += fxRow('cloud', vd.n+'.mp4', 'Uložené na VideoTub · '+Math.floor(vd.v)+' zhliadnutí'); }); }
    b += items.length ? items.map(([x,i])=>fxRow(x.t==='img'?'dir':x.t, x.n, (x.t==='img'?'Priečinok s fotkami · ':'')+gbS(x.gb)+' · '+dshort(x.d), mine?del('usr',i):'')).join('') : (v==='vid'&&mine&&yt().vids.length?'':'<p class="mute fxe">Priečinok je prázdny.</p>');
    if (!mine && items.length) b += '<p class="mute">Súbory zákazníka nemaž – patria jemu.</p>';
  }
  else if (v==='dl') b += (f.dl.length ? f.dl.map((x,i)=>fxRow(x.t, x.n, gbS(x.gb)+' · '+dshort(x.d)+(x.vir?' · <span class="bad">podozrivý</span>':''), del('dl',i))).join('') : '<p class="mute fxe">Priečinok Stiahnuté je prázdny.</p>');
  else if (v==='game'){ const g = Object.keys(d.games||{}).map(id=>GM.find(x=>x.id==id)).filter(Boolean);
    b += g.length ? g.map(x=>fxRow('game', x.n, gbS(x.gb)+' · C:\\Hry\\'+esc(x.n.replace(/\s+/g,'')), '<button class="fxt" data-a="fxun" data-x="g" data-y="'+x.id+'">Odinštalovať</button>')).join('') : '<p class="mute fxe">Žiadne nainštalované hry.</p>'; }
  else if (v==='app'){ const a = APPS.filter(x=>x.id==='drv' ? (pc.gpu && d.drv===pc.gpu.i) : (d.apps||{})[x.id]);
    b += fxRow('sys', d.os, '20 GB · systémové súbory – nedajú sa odstrániť') + (a.length ? a.map(x=>fxRow('app', x.n, gbS(x.gb), '<button class="fxt" data-a="fxun" data-x="a" data-y="'+x.id+'">Odinštalovať</button>')).join('') : '<p class="mute fxe">Žiadne ďalšie programy.</p>'); }
  else if (v==='bin') b += f.bin.length ? '<button data-a="fxempty">Vyprázdniť kôš ('+gbS(f.bin.reduce((a,x)=>a+x.gb,0))+')</button>'+f.bin.map((x,i)=>fxRow(x.t, x.n, gbS(x.gb)+' · odstránené '+dshort(x.del), '<button class="fxt ghost" data-a="fxrest" data-x="'+i+'">Obnoviť</button>')).join('') : '<p class="mute fxe">Kôš je prázdny.</p>';
  return '<div class="fx">'+nav+'<div class="fxm">'+b+'</div></div>';
}
// --- správca úloh ---
const VPROC = [['svch0st.exe','vir'],['MinerX – ťažba kryptomien','miner'],['PopUpKing Helper','vir'],['Updater32.exe','vir']];
function procs(pc, d, mine){ const f = fsx(d, pc), P = [], kill = (U.tmk||{})[pc.id] || {};
  const add = (n, ic, cpu, ram, disk, net, k) => { if (kill[n]===S.day) return; P.push({n, ic, cpu, ram, disk:disk||0, net:net||0, k:k||'sys'}); };
  add('Systém','sys',0.4,140); add('Prieskumník WinOS','dir',0.6,95); add('Správca okien plochy','sys',1.1,80); add('Služba hostiteľa: Sieťové služby','sys',0.2,35);
  add((d.apps||{}).avpro?'Antivírus Pro':'WinOS Obranca – služba Antimalware','sys',0.8,(d.apps||{}).avpro?210:160);
  for (const w of wins()) add(TITLE[w.a]||w.a, 'app', w.a==='bench'?2:w.a==='web'?3.5:w.a==='parnik'?2.5:1, w.a==='web'?520:w.a==='office'?260:w.a==='parnik'?310:150, 0, w.a==='web'?0.4:0, 'w:'+w.a);
  for (const s of startItems(pc, d)) if (!f.st[s[0]] && !/^vir/.test(s[0])) add(s[1]+(s[0]==='parnik'?'':' (na pozadí)'), 'app', 0.3, s[0]==='avpro'?60:s[0]==='parnik'?180:70, 0, 0, 'bg');
  if (mine && Object.keys(S.dl).length) add('Parník – sťahovanie', 'game', 4, 260, Math.round(NET[S.net][0]/8*0.9), NET[S.net][0]*0.92, 'bg');
  if (U.task) add(U.task.title, 'exe', 62, 900, 40, 0, 'bg');
  if (d.vir){ const n = Math.min(VPROC.length, Math.ceil(d.vir/3)); for (let i=0;i<n;i++){ const v = VPROC[i]; add(v[0], 'exe', v[1]==='miner'?Math.min(70, 25+d.vir*3):R(3,9), R(40,180), R(0,4), R(1,8)/10, 'vir'); } }
  return P; }
const TMT = [['proc','Procesy'],['perf','Výkon'],['st','Spúšťanie']];
function tmLoad(pc, d, mine){ const P = procs(pc, d, mine), rm = ramGb(pc)*1024, ram = P.reduce((a,p)=>a+p.ram,0) + 900;
  return {cpu:Math.min(100, P.reduce((a,p)=>a+p.cpu,0)*(60/Math.max(30, Math.min(160, cpuScore(pc))))), ram:Math.min(98, ram/rm*100), ramU:ram/1024, disk:Math.min(100, P.reduce((a,p)=>a+p.disk,0)/(dd(d).spd*1.2)+2), gpu:(wins().some(w=>w.a==='bench')||U.task&&/Hráš|3D Mark/.test(U.task.title))?95:3, net:P.reduce((a,p)=>a+p.net,0)}; }
function tmH(pc, mine){ const d = osDisk(pc), f = fsx(d, pc), t = U.tmt || 'proc', P = procs(pc, d, mine), L = tmLoad(pc, d, mine);
  let h = '<div class="tm"><div class="tmtab">'+TMT.map(x=>'<button class="'+(t===x[0]?'on':'')+'" data-a="tmtab" data-x="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>';
  if (t==='proc'){ const tot = '<div class="tmhd"><span>Názov</span><span>CPU<b>'+Math.round(L.cpu)+' %</b></span><span>Pamäť<b>'+Math.round(L.ram)+' %</b></span></div>';
    const cpuP = p => Math.min(99, p.cpu*(60/Math.max(30, Math.min(160, cpuScore(pc)))));
    h += tot + P.sort((a,b)=>b.cpu-a.cpu).map(p=>'<div class="tmr'+(p.k==='vir'?' vir':'')+'">'+fxIco(p.ic)+'<div class="tmn"><b>'+esc(p.n)+'</b><span>'+(p.k==='sys'?'Proces systému':p.k==='vir'?'Neznámy vydavateľ':p.k==='bg'?'Proces na pozadí':'Aplikácia')+(p.net?' · sieť '+(Math.round(p.net*10)/10)+' Mbps':'')+'</span></div><span class="tmc'+(cpuP(p)>30?' hi':'')+'">'+(Math.round(cpuP(p)*10)/10)+' %</span><span class="tmc">'+(p.ram>=1000?(p.ram/1024).toFixed(1)+' GB':Math.round(p.ram)+' MB')+'</span><button class="fxt ghost" data-a="tmkill" data-x="'+esc(p.n)+'">Ukončiť</button></div>').join('');
    if (d.vir) h += '<p class="hint upw">Podozrivé procesy od neznámeho vydavateľa zaťažujú procesor. Ukončenie pomôže len do reštartu – vírusy odstráni Antivírus.</p>';
  }
  if (t==='perf'){ const r = U.tmr || 'cpu', c = dd(pc.cpu), T = temps(pc), r0 = pc.ram[0] && dd(pc.ram[0]);
    const R5 = [['cpu','Procesor', Math.round(L.cpu)+' %', esc(c.n)+' · '+c.c+' jadier / '+c.t+' vlákien · '+(c.ghz*(1+(pc.oc&&unlocked(c)?pc.oc*0.06:0))).toFixed(2)+' GHz'+(T?' · '+T.cpu+' °C':'')],
      ['ram','Pamäť', L.ramU.toFixed(1)+'/'+ramGb(pc)+' GB', ramGb(pc)+' GB '+(r0?r0.type:'')+' · '+ramMods(pc)+' modul(y) · použité '+Math.round(L.ram)+' %'],
      ['disk','Disk 0 (C:)', Math.round(L.disk)+' %', esc(dd(d).n)+' · '+dd(d).type+' · obsadené '+gbS(usedGb(d))+' z '+gbS(dd(d).gb)],
      ['gpu','GPU 0', Math.round(L.gpu)+' %', pc.gpu&&!pc.gpu.b?esc(dd(pc.gpu).n)+' · '+dd(pc.gpu).vram+' GB VRAM'+(d.drv===pc.gpu.i?'':' · bez ovládača'):'Integrovaná grafika'],
      ['net','Ethernet', (Math.round(L.net*10)/10)+' Mbps', ISP[S.net]+' · linka '+NET[S.net][0]+' Mbps']];
    const cur = R5.find(x=>x[0]===r)||R5[0];
    h += '<div class="tmperf"><div class="tmres">'+R5.map(x=>'<button class="'+(x===cur?'on':'')+'" data-a="tmres" data-x="'+x[0]+'"><svg viewBox="0 0 60 24" class="tmsp"><polyline points="'+tmPts(x[0], 60, 24, L)+'"/></svg><div><b>'+x[1]+'</b><span id="tmv-'+x[0]+'">'+x[2]+'</span></div></button>').join('')+'</div>'
      +'<div class="tmbig tmlive" data-r="'+cur[0]+'"><div class="tmbh"><b>'+cur[1]+'</b><span>'+cur[3]+'</span></div><svg viewBox="0 0 300 120" preserveAspectRatio="none" class="tmg"><path d="M0 30H300M0 60H300M0 90H300M60 0V120M120 0V120M180 0V120M240 0V120" class="grid"/><polyline id="tmg" points="'+tmPts(cur[0], 300, 120, L)+'"/></svg><div class="tmbf"><span>60 sekúnd</span><b id="tmbv">'+cur[2]+'</b></div></div></div>';
  }
  if (t==='st'){ const I = startItems(pc, d);
    h += '<div class="scard">'+srow('Čas posledného spustenia (BIOS)', bootSec(pc)+' s', 'Programy po štarte predlžujú zapnutie systému')+'</div>'
      + (I.length ? '<div class="scard">'+I.map(i=>srow(esc(i[1]), tgl(!f.st[i[0]],'tmst',i[0]), (/^vir/.test(i[0])?'<span class="bad">Neznámy vydavateľ</span> · ':'')+'Vplyv na spustenie: '+i[2])).join('')+'</div>' : '<p class="mute">Po štarte sa nespúšťa žiadny ďalší program.</p>');
  }
  return h + '</div>'; }
function tmPts(r, w, hh, L){ U.tmh = U.tmh || {}; const base = r==='net' ? Math.min(100, L.net/NET[S.net][0]*100) : L[r];
  let a = U.tmh[r]; if (!a || a.length!==30){ a = U.tmh[r] = Array.from({length:30}, ()=>Math.max(0, Math.min(100, base + (Math.random()-0.5)*Math.max(4, base*0.3)))); }
  return a.map((v,i)=>(i*w/29).toFixed(1)+','+(hh - v/100*hh*0.94 - 1).toFixed(1)).join(' '); }
if (typeof window !== 'undefined') setInterval(()=>{ const box = document.querySelector('.tmlive'); if (!box || !U.tmh) return; const pc = curPc(); if (!pc) return; const d = osDisk(pc); if (!d) return;
  const L = tmLoad(pc, d, U.v==='moj');
  for (const r of ['cpu','ram','disk','gpu','net']){ const base = r==='net' ? Math.min(100, L.net/NET[S.net][0]*100) : L[r]; const a = U.tmh[r]; if (!a) continue; a.shift(); a.push(Math.max(0, Math.min(100, base + (Math.random()-0.5)*Math.max(4, base*0.3)))); }
  const r = box.dataset.r, el = document.getElementById('tmg'); if (el) el.setAttribute('points', tmPts(r, 300, 120, L));
  document.querySelectorAll('.tmres button').forEach(b=>{ const x = b.dataset.x, pl = b.querySelector('polyline'); if (pl) pl.setAttribute('points', tmPts(x, 60, 24, L)); });
  const v = U.tmh[r][29], txt = r==='ram' ? (v/100*ramGb(pc)).toFixed(1)+'/'+ramGb(pc)+' GB' : r==='net' ? (Math.round(v/100*NET[S.net][0]*10)/10)+' Mbps' : Math.round(v)+' %';
  const bv = document.getElementById('tmbv'); if (bv) bv.textContent = txt; const sv = document.getElementById('tmv-'+r); if (sv) sv.textContent = txt;
}, 1000);
function osNightly(L){ const pc = myPc(), d = pc && osDisk(pc); if (!d) return; const f = fsx(d, pc);
  f.tmp = Math.min(30, f.tmp + R(5,35)/100);
  if (f.auto && updList(pc, d).some(u=>/Kumulatívna/.test(u.n))){ const n = updInstall(pc, d); if (n) L.push('WinOS Update: v noci sa nainštalovalo '+n+' aktualizácií a počítač sa reštartoval.'); } }
const OSA = {
  fxgo(x){ U.fx = x || 'pc'; render(); },
  fxdel(src, i){ const pc = curPc(), d = osDisk(pc), f = fsx(d, pc), arr = f[src], it = arr && arr[+i]; if (!it) return; if (!act(1)) return;
    arr.splice(+i,1); f.bin.unshift(Object.assign({}, it, {del:S.day, src})); toast('Presunuté do Koša: '+it.n); render(); },
  fxrest(i){ const pc = curPc(), d = osDisk(pc), f = fsx(d, pc), it = f.bin[+i]; if (!it) return; f.bin.splice(+i,1); (f[it.src||'dl']).push(it); toast('Obnovené: '+it.n); render(); },
  fxempty(){ const pc = curPc(), f = fsx(osDisk(pc), pc), g = f.bin.reduce((a,x)=>a+x.gb,0); if (!act(1)) return; f.bin = []; toast('Kôš vyprázdnený, uvoľnené '+gbS(g)+'.'); render(); },
  fxclean(){ const pc = curPc(), d = osDisk(pc), f = fsx(d, pc), g = f.tmp + f.bin.reduce((a,x)=>a+x.gb,0); if (g < 0.05) return toast('Nie je čo čistiť.');
    runTask({title:'Čistenie disku C:', min:Math.max(3, Math.round(4 + g*1.5/dd(d).spd)), lines:['Počítam, koľko miesta sa dá uvoľniť…','Odstraňujem dočasné súbory…','Mažem staré súbory aktualizácií…','Vyprázdňujem kôš…'], done:()=>{ f.tmp = 0; f.bin = []; toast('Uvoľnené '+gbS(g)+' na disku C:.'); }}); },
  fxun(k, id){ const pc = curPc(), d = osDisk(pc);
    if (k==='g'){ const g = GM.find(x=>x.id==id); if (!g || !act(3)) return; delete d.games[id]; toast(g.n+' odinštalovaná – uvoľnené '+gbS(g.gb)+'.'); }
    else { const a = APPS.find(x=>x.id===id); if (!a || !act(2)) return; if (id==='drv') d.drv = null; else delete d.apps[id]; toast(a.n+' odinštalované.'); }
    render(); },
  updall(){ const pc = curPc(), d = osDisk(pc), L = updList(pc, d); if (!L.length) return toast('Žiadne aktualizácie.');
    const gb = L.reduce((a,u)=>a+u.gb,0), dl = Math.max(1, Math.round(gb/(NET[S.net][0]/8/1024*60))), mins = dl + L.reduce((a,u)=>a+u.min,0);
    runTask({title:'WinOS Update', min:mins, line:p=>p<dl/mins ? 'Sťahujem aktualizácie… '+(gb*p*mins/dl).toFixed(2)+' / '+gb.toFixed(2)+' GB' : p<0.85 ? 'Inštalujem: '+L[Math.min(L.length-1, Math.floor((p-dl/mins)/(0.85-dl/mins)*L.length))].n.slice(0,60)+'…' : 'Pracujeme na aktualizáciách '+Math.floor((p-0.85)/0.15*100)+' % – nevypínajte počítač', done:()=>{ const n = updInstall(pc, d); beep(SND.ok); toast('Nainštalované aktualizácie: '+n+'. Počítač sa reštartoval.'); }}); },
  upgos(){ const pc = curPc(), d = osDisk(pc), nw = osName(); if (osVer(d.os) >= osVer(nw)) return; const tot = diskTot(pc); if (usedGb(d) + 4 > tot) return toast('Na disku treba aspoň 4 GB voľného miesta.');
    const dl = Math.max(2, Math.round(4/(NET[S.net][0]/8/1024*60))), t = dl + Math.round(60 + 60/Math.sqrt(dd(d).spd));
    runTask({title:'Inovácia na '+nw, min:t, line:p=>p<dl/t ? 'Sťahujem '+nw+'… '+(4*p*t/dl).toFixed(1)+' / 4 GB' : p<0.6 ? 'Kontrolujem kompatibilitu a pripravujem inštaláciu…' : 'Inovujem '+nw+' '+Math.floor((p-0.6)/0.4*100)+' % – počítač sa niekoľkokrát reštartuje', done:()=>{ d.os = nw; const f = fsx(d, pc); f.upd = S.day; f.hist = [{n:'Inovácia na '+nw, d:S.day}].concat(f.hist||[]).slice(0,12); f.tmp += 3; beep(SND.ok); toast('Systém inovovaný na '+nw+'. Aplikácie, hry a súbory ostali.'); }}); },
  updauto(){ const pc = curPc(), f = fsx(osDisk(pc), pc); f.auto = f.auto ? 0 : 1; render(); },
  tmtab(x){ U.tmt = x; render(); },
  tmres(x){ U.tmr = x; render(); },
  tmst(x){ const pc = curPc(), f = fsx(osDisk(pc), pc); f.st[x] = f.st[x] ? 0 : 1; render(); },
  tmkill(n){ const pc = curPc(), d = osDisk(pc), p = procs(pc, d, U.v==='moj').find(x=>x.n===n); if (!p) return;
    if (p.k==='sys') return toast('Prístup zamietnutý – ukončenie procesu systému by zhodilo WinOS.');
    if (p.k.startsWith('w:')) return A.wclose(p.k.slice(2));
    if (U.task && p.n===U.task.title) return toast('Úlohu nechaj dobehnúť.');
    U.tmk = U.tmk || {}; U.tmk[pc.id] = U.tmk[pc.id] || {}; U.tmk[pc.id][n] = S.day; toast(p.k==='vir' ? 'Proces ukončený. Po reštarte sa vráti – spusti Antivírus.' : 'Proces '+n+' ukončený.'); render(); }
};

// ---------- verzia 22: Môj hardvér – prehľad, výkon a upgrade vlastného PC ----------
const HWK = [['gpu','Grafika'],['cpu','Procesor'],['ram','RAM'],['disk','Disk'],['psu','Zdroj'],['cool','Chladič'],['mon','Monitor'],['plat','Nová platforma']];
const newestG = () => GM.filter(g=>g.y<=date().getFullYear()).sort((a,b)=>b.y-a.y).slice(0,4);
function fpsAt(c, gs, g){ return Math.min(S.hz||60, Math.round(Math.min(c/g.cr, gs*resF()/g.gr)*60)); }
const curG = pc => pc.gpu && !pc.gpu.b ? dd(pc.gpu).sc : igScore(pc);
function mktPct(pc, k){ const mine = k==='cpu' ? dd(pc.cpu).sc : curG(pc), L = DB[k].filter(inShop); if (!L.length) return 50; return Math.round(L.filter(d=>d.sc<=mine).length/L.length*100); }
function hwRec(pc, k){ const mb = dd(pc.mobo), by = (a,f)=>a.sort(f);
  if (k==='gpu'){ const c = curG(pc); return by(DB.gpu.filter(d=>inShop(d) && d.sc > c*1.15), (a,b)=>(b.sc-c)/buyPrice(b)-(a.sc-c)/buyPrice(a)).slice(0,5).sort((a,b)=>a.sc-b.sc); }
  if (k==='cpu'){ const c = dd(pc.cpu).sc; return by(DB.cpu.filter(d=>inShop(d) && d.sock===mb.sock && d.sc > c*1.08), (a,b)=>(b.sc-c)/buyPrice(b)-(a.sc-c)/buyPrice(a)).slice(0,5).sort((a,b)=>a.sc-b.sc); }
  if (k==='ram'){ const g = ramGb(pc), seen = {}; return by(DB.ram.filter(d=>inShop(d) && d.type===mb.ram && d.mods<=mb.slots && d.gb > g), (a,b)=>buyPrice(a)-buyPrice(b)).filter(d=>!seen[d.gb] && (seen[d.gb]=1)).slice(0,4); }
  if (k==='disk'){ const b = osDisk(pc), s = b ? dd(b).spd : 1; return by(DB.disk.filter(d=>inShop(d) && (d.type!=='NVMe'||mb.m2) && (d.spd > s || d.gb >= dd(b).gb*2) && d.gb >= 120), (a,b2)=>b2.spd/buyPrice(b2)-a.spd/buyPrice(a)).slice(0,5); }
  if (k==='psu'){ const w = Math.max(need(pc)*1.4, dd(pc.psu).w+100); return by(DB.psu.filter(d=>inShop(d) && d.w >= w), (a,b)=>buyPrice(a)-buyPrice(b)).slice(0,4); }
  if (k==='cool'){ const t = dd(pc.cpu).tdp, w = Math.max(t*1.3, dd(pc.cool).w+15); return by(DB.cool.filter(d=>inShop(d) && d.w >= w), (a,b)=>buyPrice(a)-buyPrice(b)).slice(0,4); }
  if (k==='mon'){ const m = dd(S.mon); return by(DB.mon.filter(d=>inShop(d) && (d.hz > m.hz || rpx(d.res) > rpx(m.res))), (a,b)=>buyPrice(a)-buyPrice(b)).slice(0,5); }
  return []; }
function hwPlat(pc){ const c0 = dd(pc.cpu).sc, form = pc.case ? dd(pc.case).form : 'ATX';
  const cpus = DB.cpu.filter(d=>inShop(d) && d.sc > c0*1.35 && buyPrice(d) <= Math.max(150, S.money*0.45)).sort((a,b)=>b.sc/buyPrice(b)-a.sc/buyPrice(a));
  for (const c of cpus){ const mb = DB.mobo.filter(m=>inShop(m) && m.sock===c.sock && !(form==='mATX' && m.form==='ATX')).sort((a,b)=>buyPrice(a)-buyPrice(b))[0]; if (!mb) continue;
    const ram = DB.ram.filter(r=>inShop(r) && r.type===mb.ram && r.mods<=mb.slots && r.gb >= Math.max(8, ramGb(pc))).sort((a,b)=>buyPrice(a)-buyPrice(b))[0]; if (!ram) continue;
    const L = [c, mb, ram]; if (dd(pc.cool).w < c.tdp){ const cl = DB.cool.filter(x=>inShop(x) && x.w >= c.tdp).sort((a,b)=>buyPrice(a)-buyPrice(b))[0]; if (cl) L.push(cl); }
    return L; }
  return null; }
function hwFit(pc, p){ const d = dd(p), mb = dd(pc.mobo);
  if (p.b) return 'Diel je pokazený.';
  if (p.k==='mobo' || p.k==='case') return 'Dosku a skrinku vymeníš na stole v dielni.';
  if (p.k==='cpu'){ if (d.sock!==mb.sock) return 'Iná pätica ('+d.sock+'), doska má '+mb.sock+'.'; if (!S.tools.pasta) return 'Potrebuješ teplovodivú pastu.'; return ''; }
  if (p.k==='cool') return S.tools.pasta ? '' : 'Potrebuješ teplovodivú pastu.';
  if (p.k==='ram') return d.type!==mb.ram ? 'Doska berie '+mb.ram+'.' : d.mods > mb.slots ? 'Doska má len '+mb.slots+' sloty.' : '';
  if (p.k==='disk') return compat(pc, p);
  return ''; }
function hwH(pc){
  const c = dd(pc.cpu), d = osDisk(pc), T = temps(pc), k = U.hwk || 'gpu', G = newestG(), cs = cpuScore(pc), gs = gpuScore(pc), pts = points(pc);
  const pc1 = mktPct(pc,'cpu'), pg = mktPct(pc,'gpu'), lim = G[0] ? (cs/G[0].cr < gs*resF()/G[0].gr ? 'cpu' : 'gpu') : 'gpu';
  let h = '<div class="hw"><div class="scard shero">'+(pc.case?'<div class="shimg">'+prodImg(dd(pc.case))+'</div>':'')+'<div><b>MICHAL-PC</b><span>'+esc(d.os)+' · hodnota dielov '+eur(pcValue(pc))+'</span><em>Odhad 3D Mark: '+pts+' bodov'+(pc.bench?' · posledný test '+pc.bench:'')+'</em></div></div>';
  h += '<h4 class="sst">Výkon v porovnaní s obchodom</h4><div class="scard hwperf">'
    + [['Procesor', cs, pc1], ['Grafika', gs, pg]].map(([n,v,p])=>'<div class="hwbar"><div><b>'+n+'</b><span>skóre '+v+' · lepší ako '+p+' % ponuky</span></div><div class="sbar"><i style="width:'+Math.max(3,p)+'%;background:'+(p<30?'#e0533d':p<60?'#f39c12':'#0f9d58')+'"></i></div></div>').join('')
    + '<p class="hwlim">'+(lim==='cpu'?'⚠ V nových hrách ťa brzdí <b>procesor</b> – výmena grafiky by veľa nepridala.':'⚠ V nových hrách ťa brzdí <b>grafika</b>'+(pc.gpu && d.drv!==pc.gpu.i?' – a chýbajú jej ovládače (len 55 % výkonu)!':' – najviac pomôže nová grafika.'))+'</p></div>';
  if (G.length) h += '<h4 class="sst">FPS v najnovších hrách ('+(S.res||dd(S.mon).res)+', '+(S.hz||60)+' Hz)</h4><div class="scard">'+G.map(g=>{ const f = fps(pc,g,true); return '<div class="hwfps"><span>'+esc(g.n)+'</span><div class="sbar"><i style="width:'+Math.min(100,f/(S.hz||60)*100)+'%;background:'+(f<30?'#e0533d':f<55?'#f39c12':'#0f9d58')+'"></i></div><b>'+f+'</b></div>'; }).join('')+'</div>';
  const row = (p, sub) => { const x = dd(p); return '<div class="hwp"><div class="shimg sm'+(p.b?' bk':'')+'">'+prodImg(x)+'</div><div><small>'+KN[p.k]+'</small><b>'+esc(x.n)+'</b><span>'+sub+'</span></div><em>'+eur(p.b?0:price(x))+'</em></div>'; };
  h += '<h4 class="sst">Diely v počítači</h4><div class="scard">'
    + row(pc.cpu, c.c+' jadier · '+c.ghz+' GHz · '+c.sock+(T?' · '+T.cpu+' °C':'')+(pc.oc&&unlocked(c)?' · OC +'+pc.oc*6+' %':''))
    + (pc.gpu ? row(pc.gpu, dd(pc.gpu).vram+' GB · '+dd(pc.gpu).tdp+' W'+(pc.gpu.b?' · <span class="bad">pokazená</span>':d.drv===pc.gpu.i?'':' · <span class="bad">bez ovládača</span>')) : '<div class="hwp"><div class="shimg sm"></div><div><small>Grafika</small><b>Integrovaná grafika</b><span>skóre '+igScore(pc)+' – na hry slabá</span></div></div>')
    + row(pc.mobo, dd(pc.mobo).sock+' · '+dd(pc.mobo).ram+' · '+dd(pc.mobo).form+' · '+dd(pc.mobo).slots+' sloty RAM'+(dd(pc.mobo).m2?' · M.2':''))
    + pc.ram.map(r=>row(r, dd(r).type+' · '+dd(r).gb+' GB · '+dd(r).mhz+' MHz')).join('')
    + pc.disk.map(x=>row(x, dd(x).type+' · '+gbS(dd(x).gb)+(x===d?' · systémový':''))).join('')
    + row(pc.psu, dd(pc.psu).w+' W · záťaž '+Math.round(need(pc)/dd(pc.psu).w*100)+' %')
    + (pc.cool ? row(pc.cool, 'do '+dd(pc.cool).w+' W · procesor má '+c.tdp+' W') : '')
    + (pc.case ? row(pc.case, dd(pc.case).form) : '') + row(S.mon, dd(S.mon).inch+' · '+dd(S.mon).res+' · '+dd(S.mon).hz+' Hz') + '</div>';
  const inv = S.inv.filter(p=>['cpu','gpu','ram','disk','psu','cool','mon'].includes(p.k) && !p.b);
  if (inv.length) h += '<h4 class="sst">Diely na sklade</h4><div class="scard">'+inv.map(p=>{ const e = hwFit(pc, p); return '<div class="hwp"><div class="shimg sm">'+prodImg(dd(p))+'</div><div><small>'+KN[p.k]+'</small><b>'+esc(dd(p).n)+'</b><span>'+(e?'<span class="bad">'+esc(e)+'</span>':p.k==='ram'&&ramMods(pc)+dd(p).mods>dd(pc.mobo).slots?'nahradí súčasnú RAM':p.k==='ram'?'pridá sa k súčasnej RAM':p.k==='disk'?'pridá sa ako ďalší disk':'vymení súčasný diel – starý pôjde na sklad')+'</span></div>'+(e?'':'<button class="fxt" data-a="hwput" data-x="'+p.u+'">Namontovať</button>')+'</div>'; }).join('')+'</div>';
  h += '<h4 class="sst">Kúpiť upgrade</h4><div class="chipsel hwk">'+HWK.map(x=>'<button class="'+(k===x[0]?'on':'')+'" data-a="hwk" data-x="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>';
  if (k==='plat'){ const L = hwPlat(pc);
    h += L ? '<div class="scard hwplat"><p class="mute">Ak už procesor na tejto doske nemá kam rásť, vymeň platformu: procesor, dosku a RAM spolu.</p>'+L.map(x=>'<div class="hwp"><div class="shimg sm">'+prodImg(x)+'</div><div><small>'+KN[x.k]+'</small><b>'+esc(x.n)+'</b><span>'+esc(shortSpec(x))+'</span></div><em>'+eur(buyPrice(x))+'</em></div>').join('')
      +'<div class="stb"><b>'+eur(L.reduce((a,x)=>a+buyPrice(x),0))+'</b> spolu<span>procesor +'+Math.round((L[0].sc/dd(pc.cpu).sc-1)*100)+' %</span></div><button data-a="hwplat">Všetko do košíka</button><p class="mute">Dosku vymeníš na stole v dielni (Dielňa → Upgrade môjho PC). Starý procesor, dosku a RAM potom predáš.</p></div>' : '<p class="mute">Teraz v obchode nie je výhodná nová platforma do tvojho rozpočtu.</p>';
  } else { const L = hwRec(pc, k), base = pts;
    if (k==='psu') h += '<p class="mute">Tvoj PC potrebuje asi '+need(pc)+' W, zdroj má '+dd(pc.psu).w+' W. '+(need(pc) > dd(pc.psu).w*0.85 ? 'Je na hrane – silnejší sa oplatí.' : 'Rezerva stačí, silnejší treba až k výkonnejšej grafike.')+'</p>';
    if (k==='cool') h += '<p class="mute">Procesor má TDP '+c.tdp+' W, chladič zvládne '+dd(pc.cool).w+' W'+(T?' · teraz '+T.cpu+' °C':'')+'.</p>';
    h += L.length ? '<div class="pgrid hwrec">'+L.map(x=>{ let gain = '';
      if (k==='gpu'){ const ng = Math.round(x.sc*8 + cs*5 + Math.min(ramGb(pc),32)*12), w = need(pc) - (pc.gpu?dd(pc.gpu).tdp:0) + x.tdp; gain = '<span class="up">+'+Math.round((ng/base-1)*100)+' % v teste</span>'+(G[0]?'<span>'+esc(G[0].n)+': '+fps(pc,G[0],true)+' → '+fpsAt(cs, x.sc, G[0])+' FPS</span>':'')+(G[0] && cs/G[0].cr < x.sc*resF()/G[0].gr ? '<span>v nových hrách ťa potom obmedzí procesor</span>':'')+(w > dd(pc.psu).w ? '<span class="bad">treba zdroj aspoň '+Math.ceil(w/50)*50+' W</span>':''); }
      if (k==='cpu'){ const nc = Math.round(x.sc*cs/c.sc), ng = Math.round(gs*8 + nc*5 + Math.min(ramGb(pc),32)*12); gain = '<span class="up">+'+Math.round((ng/base-1)*100)+' % v teste</span>'+(G[0]?'<span>'+esc(G[0].n)+': '+fps(pc,G[0],true)+' → '+fpsAt(nc, gs, G[0])+' FPS</span>':'')+(x.tdp > dd(pc.cool).w ? '<span class="bad">treba silnejší chladič ('+x.tdp+' W)</span>':''); }
      if (k==='ram') gain = '<span class="up">'+ramGb(pc)+' → '+(ramMods(pc)+x.mods<=dd(pc.mobo).slots ? ramGb(pc)+x.gb : x.gb)+' GB</span><span>'+(ramMods(pc)+x.mods<=dd(pc.mobo).slots?'pridá sa k súčasnej':'nahradí súčasnú')+'</span>';
      if (k==='disk') gain = '<span class="up">'+(x.spd>dd(d).spd?'štart '+bootSec(pc)+' s → ~'+Math.max(8, Math.round(bootSec(pc) - 40/Math.sqrt(dd(d).spd) + 40/Math.sqrt(x.spd)))+' s':'viac miesta')+'</span><span>systém preinštaluješ na stole alebo použiješ ako dátový</span>';
      return '<div class="pcard">'+prodImg(x)+'<b>'+esc(x.n)+'</b><div class="chips">'+specChips(x)+'</div><div class="hwgain">'+gain+'</div><div class="pfoot"><span class="pr">'+eur(buyPrice(x))+'</span><button class="ghost" data-a="info" data-x="'+x.k+'" data-y="'+x.i+'">Detail</button><button data-a="add" data-x="'+x.k+'" data-y="'+x.i+'">Kúpiť</button></div></div>'; }).join('')+'</div>' : '<p class="mute">V obchode teraz nie je lepší kompatibilný diel'+(k==='cpu'?' pre päticu '+dd(pc.mobo).sock+' – pozri Novú platformu.':'.')+'</p>';
  }
  if (U.cart.length) h += '<button class="cartbar" data-a="cart"><span>Košík · '+U.cart.length+' ks</span><b>'+eur(U.cart.reduce((a,x)=>a+x.p,0))+' ▸</b></button>';
  h += '<div class="row hwact"><button class="ghost" data-a="mybench">Rozobrať na stole v dielni</button><button class="ghost" data-a="app" data-x="bench">Spustiť 3D Mark</button></div><p class="mute">Kúpené diely prídu na sklad. Grafiku, procesor, RAM, disk, zdroj, chladič a monitor namontuješ priamo tu, dosku a skrinku na stole v dielni.</p>';
  return h + '</div>'; }
const HWA = {
  hwk(x){ U.hwk = x; render(); },
  hwplat(){ const L = hwPlat(myPc()); if (!L) return; for (const x of L) U.cart.push({k:x.k, i:x.i, n:x.n, p:buyPrice(x)}); toast('Platforma pridaná do košíka ('+L.length+' ks).'); render(); },
  hwput(u){ const pc = myPc(), p = S.inv.find(x=>x.u==u); if (!pc || !p) return; const e = hwFit(pc, p); if (e) return toast(e);
    if (p.k==='mon') return A.setmon(null, p.u);
    const paste = p.k==='cpu' || p.k==='cool'; if (!act(SLOT_MIN[p.k] + 10 + (paste?5:0), 'tool')) return;
    S.inv = S.inv.filter(x=>x!==p); let old = [];
    if (p.k==='ram'){ if (ramMods(pc)+dd(p).mods <= dd(pc.mobo).slots) pc.ram.push(p); else { old = pc.ram; pc.ram = [p]; } }
    else if (p.k==='disk') pc.disk.push(p);
    else { if (pc[p.k]) old = [pc[p.k]]; pc[p.k] = p; if (paste){ useTool('pasta'); pc.paste = 1; } }
    S.inv.push(...old); beep([[520,0.03],[880,0.05]]);
    const d = osDisk(pc), w = need(pc) > dd(pc.psu).w;
    toast('Namontované: '+dd(p).n+(old.length?' · starý diel je na sklade':'')+(p.k==='gpu'&&d&&d.drv!==p.i?' · nainštaluj ovládače!':'')+(w?' · POZOR, slabý zdroj!':''));
    render(); }
};

// ---------- verzia 23: predaj PC a zamestnanci ----------
const CHN = {bazar:'Bazár.sk', shop:'Kamenná predajňa', esh:'Tvoj e-shop'};
const fairP = pc => Math.round(pcValue(pc)*1.18 + 40);
const defCh = () => { const b = biz(); return b.shop && b.emp.predavac ? 'shop' : 'bazar'; };
function chOk(ch){ const b = biz(); return ch==='bazar' || (ch==='shop' && b.shop) || (ch==='esh' && b.esh); }
function saleCh(pc, pr, ch){ const b = biz(); ch = chOk(ch) ? ch : 'bazar';
  const base = ch==='shop' ? (b.emp.predavac ? 0.72 : 0) : ch==='esh' ? (b.emp.spravca ? 0.55 : 0.32) : 0.45, tol = {bazar:1, shop:1.12, esh:1.06}[ch];
  const f = pr / Math.max(1, fairP(pc)) / tol; let c = f <= 1 ? base*(1 + (1-f)*2.4) : base*Math.max(0, 1 - (f-1)*2.3);
  return Math.max(0, Math.min(0.97, c * (1 + Math.min(0.3, Math.max(0, S.rep)/100)))); }
function sellSheet(id){ const pc = pcById(id); if (!pc) return; const b = biz(), fair = fairP(pc), v = pcValue(pc);
  U.sp = U.sp && U.sp.id===pc.id ? U.sp : {id:pc.id, pr:pc.sale || fair, ch:pc.ch && chOk(pc.ch) ? pc.ch : defCh()}; const sp = U.sp;
  const opts = [-15,-5,0,10,20,35,50].map(x=>Math.round(fair*(1+x/100)/5)*5);
  const chs = ['bazar','shop','esh'].map(k=>{ const ok = chOk(k), c = ok ? saleCh(pc, sp.pr, k) : 0;
    return '<button class="spch'+(sp.ch===k?' on':'')+'" data-a="spch" data-x="'+k+'"'+(ok?'':' disabled')+'><b>'+CHN[k]+'</b><span>'+(!ok?(k==='shop'?'otvor predajňu (rep. 10)':'spusti e-shop (rep. 6)'):k==='shop'&&!b.emp.predavac?'chýba predavač':'šanca predaja '+Math.round(c*100)+' % denne')+(k==='esh'&&ok?' · doprava −12 €':'')+'</span></button>'; }).join('');
  const prof = sp.pr - v - (sp.ch==='esh'?12:0);
  sheet('<h3>'+(pc.sale?'Upraviť predaj':'Dať na predaj')+': '+esc(pc.nm)+'</h3><p class="mute">Diely v obchode stoja '+eur(v)+'. Bežná cena hotovej zostavy je okolo '+eur(fair)+'. Vyššia cena = väčší zisk, ale predá sa pomalšie.</p>'
    +'<div class="sppr"><button data-a="spp" data-x="-10">−10</button><b>'+eur(sp.pr)+'</b><button data-a="spp" data-x="10">+10</button></div>'
    +'<div class="spopts">'+opts.map(x=>'<button class="'+(x===sp.pr?'on':'')+'" data-a="spp" data-x="='+x+'">'+eur(x)+'<small>'+(x===Math.round(fair/5)*5?'bežná':(x>fair?'+':'')+Math.round((x/fair-1)*100)+' %')+'</small></button>').join('')+'</div>'
    +'<p class="spprof">Zisk oproti dielom: <b class="'+(prof<0?'bad':'ok')+'">'+(prof<0?'−':'+')+eur(Math.abs(prof))+'</b></p>'
    +'<h4 class="sst2">Kde predávať</h4><div class="spchs">'+chs+'</div>'
    +'<div class="row"><button class="p" data-a="spok">'+(pc.sale?'Uložiť zmeny':'Vystaviť na predaj')+'</button>'+(pc.sale?'<button class="r" data-a="spoff">Stiahnuť z predaja</button>':'')+'<button data-a="close">Zrušiť</button></div>'); }
// --- zamestnanci ---
const EMP2 = {opravar:['Opravár',1500,'Každú noc vybaví až 3 zákazky: pokazené diely, upgrady, vírusy, systém, prach. Potrebné diely vezme zo skladu, alebo objedná, ak mu to povolíš.'], zostavovac:['Zostavovač PC',1400,'Skladá zostavy na mieru pre zákazníkov a ak chceš, aj zostavy na predaj. Diely vezme zo skladu, alebo objedná, ak mu to povolíš.']};
function perm(){ const b = biz(); b.perm = b.perm || {buy:0, lim:300, stock:0, sb:600, mk:20, ch:'bazar', max:2}; return b.perm; }
const empOk = k => EMP2[k] ? S.rep >= 4 : (biz().shop || biz().esh);
function staffH(){ const b = biz(), P = perm(); if (!b.emp.opravar && !b.emp.zostavovac) return '';
  const chip = (a, v, cur, lab) => '<button class="'+(cur===v?'on':'')+'" data-a="'+a+'" data-x="'+v+'">'+lab+'</button>';
  let h = '<h3>Pokyny pre zamestnancov</h3><div class="card stf">'
    +'<div class="stfr"><div><b>Smú objednávať tovar</b><span>Keď diel nie je na sklade, kúpia ho na Komponenty.sk z tvojich peňazí.</span></div><button class="tg2'+(P.buy?' on':'')+'" data-a="pbuy" aria-label="Prepínač"><i></i></button></div>'
    +(P.buy?'<div class="stfl"><span>Denný limit nákupov</span><div class="chips2">'+[100,300,600,1000,2000,5000].map(v=>chip('plim',v,P.lim,v+' €')).join('')+'</div></div>':'');
  if (b.emp.zostavovac) h += '<div class="stfr"><div><b>Stavať zostavy na predaj</b><span>Zostavovač poskladá PC s nainštalovaným systémom a dá ho na predaj.</span></div><button class="tg2'+(P.stock?' on':'')+'" data-a="pstock" aria-label="Prepínač"><i></i></button></div>'
    +(P.stock?'<div class="stfl"><span>Rozpočet na jednu zostavu</span><div class="chips2">'+[300,500,800,1200,2000].map(v=>chip('psb',v,P.sb,v+' €')).join('')+'</div></div>'
      +'<div class="stfl"><span>Marža na cenu dielov</span><div class="chips2">'+[10,20,30,40].map(v=>chip('pmk',v,P.mk,v+' %')).join('')+'</div></div>'
      +'<div class="stfl"><span>Kde predávať</span><div class="chips2">'+['bazar','shop','esh'].filter(chOk).map(v=>chip('pch',v,P.ch,CHN[v])).join('')+'</div></div>'
      +'<div class="stfl"><span>Najviac zostáv v predaji naraz</span><div class="chips2">'+[1,2,3,5].map(v=>chip('pmax',v,P.max,v)).join('')+'</div></div>':'');
  h += '</div>';
  if (b.wlog && b.wlog.length) h += '<h3>Práca zamestnancov (posledná noc)</h3><div class="card list">'+b.wlog.map(t=>'<div class="it"><div>'+esc(t)+'</div></div>').join('')+'</div>';
  return h; }
// zdroj dielov: sklad (zadarmo) alebo obchod (ak smú nakupovať)
function pool(k, pred, buy){ const out = [];
  for (const p of S.inv) if (p.k===k && !p.b && !p.list && pred(dd(p))) out.push({d:dd(p), p, c:0});
  if (buy) for (const d of DB[k]) if (inShop(d) && pred(d)) out.push({d, p:null, c:buyPrice(d)});
  return out.sort((a,b)=>a.c-b.c); }
function take(x, log){ if (x.p){ S.inv = S.inv.filter(q=>q!==x.p); return x.p; } const p = mk(x.d.k, x.d.i); p.nw = S.day; p.paid = x.c; S.money -= x.c; S.spent += x.c; log.cost += x.c; log.n++; return p; }
const budgetLeft = () => { const b = biz(), P = perm(); return P.buy ? Math.max(0, Math.min(S.money, P.lim - (b.sd||0))) : 0; };
function planBuild(B, tgt, buy){ // vráti najlacnejšiu zostavu s tgt bodmi do rozpočtu B (alebo najvýkonnejšiu, ak tgt = 0)
  const cpus = pool('cpu', ()=>1, buy); let best = null; const seen = {};
  for (const C of cpus){ const c = C.d; if (seen[c.i+':'+C.c]) continue; seen[c.i+':'+C.c] = 1; if (C.c > B) continue;
    const M = pool('mobo', m=>m.sock===c.sock, buy)[0]; if (!M) continue; const mb = M.d;
    const Rm = pool('ram', r=>r.type===mb.ram && r.mods<=mb.slots, buy).filter(r=>r.d.gb >= Math.min(8, Math.max(...DB.ram.filter(z=>z.type===mb.ram && released(z)).map(z=>z.gb)))).sort((a,b)=>a.c-b.c)[0]; if (!Rm) continue;
    const Dk = pool('disk', d=>(d.type!=='NVMe'||mb.m2) && d.gb>=120, buy)[0]; if (!Dk) continue;
    const Cl = pool('cool', d=>d.w>=c.tdp, buy)[0]; if (!Cl) continue;
    const Cs = pool('case', d=>mb.form!=='ATX' || d.form==='ATX', buy)[0]; if (!Cs) continue;
    const base = C.c + M.c + Rm.c + Dk.c + Cl.c + Cs.c; if (base > B) continue;
    const ig = c.ig ? 20 + Math.max(0,c.y-2010)*14 : mb.ig ? 15 : 0, cpuP = c.sc*(Rm.d.gb<4?0.75:1)*5 + Math.min(Rm.d.gb,32)*12;
    const gpus = [null].concat(pool('gpu', ()=>1, buy));
    for (const G of gpus){ if (!G && !ig) continue; const gs = G ? G.d.sc : ig, pts = Math.round(gs*8 + cpuP);
      if (tgt && pts < tgt + 5) continue; const w = c.tdp + (G?G.d.tdp:0) + 70; const Ps = pool('psu', d=>d.w>=w, buy)[0]; if (!Ps) continue;
      const cost = base + (G?G.c:0) + Ps.c; if (cost > B) continue;
      const better = !best || (tgt ? cost < best.cost : pts > best.pts || pts===best.pts && cost < best.cost);
      if (better) best = {C, M, Rm, Dk, Cl, Cs, G, Ps, cost, pts}; } }
  return best; }
function buildPC(pc, plan, log){ const t = x => take(x, log);
  pc.case = t(plan.Cs); pc.mobo = t(plan.M); pc.cpu = t(plan.C); pc.cool = t(plan.Cl); pc.paste = 1; pc.ram = [t(plan.Rm)]; pc.gpu = plan.G ? t(plan.G) : null; pc.psu = t(plan.Ps);
  const d = t(plan.Dk); d.os = osName(); d.apps = {}; d.vir = 0; d.drv = pc.gpu ? pc.gpu.i : null; pc.disk = [d]; pc.dust = 0; pc.bootU = d.u; }
function payJob(j, pc, who, L){ const pay = j.type==='build'||j.type==='upg' ? j.budget + Math.round(j.fee) : j.fee + j.parts;
  S.money += pay; S.stats.earned += pay; S.stats.done++; S.rep += 1; S.cust[j.cust] = S.cust[j.cust]||{ok:0,bad:0}; S.cust[j.cust].ok++;
  S.pcs = S.pcs.filter(x=>x!==pc); S.jobs = S.jobs.filter(x=>x!==j); L.push(who+' vybavil zákazku pre '+j.cust+' (+'+eur(pay)+').'); }
function fixSimple(j, pc){ const d = pc.disk.find(x=>!x.b); if (!d) return; if (j.type==='os' || !d.os){ d.os = osName(); d.apps = {}; d.drv = pc.gpu?pc.gpu.i:null; } d.vir = 0;
  if (j.type==='apps'){ d.apps = d.apps||{}; for (const a of j.need||[]) if (a==='drv') d.drv = pc.gpu && pc.gpu.i; else d.apps[a] = 1; }
  if (pc.gpu && !pc.gpu.b && ['upg','broken','build'].includes(j.type)) d.drv = pc.gpu.i; pc.dust = 0; pc.paste = 1; }
function repairJob(j, pc, log){ const buy = !!perm().buy, mb = pc.mobo && dd(pc.mobo);
  const pick1 = (k, pred) => { const L = pool(k, pred, buy).filter(x=>x.c <= budgetLeft()); return L[0] || null; };
  if (j.type==='broken'){ const bad = allParts(pc).find(p=>p.b); if (!bad) return fixSimple(j, pc), '';
    const o = dd(bad), k = bad.k;
    const pred = k==='ram' ? d=>d.type===mb.ram && d.mods<=mb.slots-(ramMods(pc)-o.mods) && d.gb>=o.gb : k==='gpu' ? d=>d.sc>=o.sc*0.9 : k==='psu' ? d=>d.w>=Math.max(o.w, need(pc)) : k==='disk' ? d=>d.gb>=Math.min(o.gb,240) && (d.type!=='NVMe'||mb.m2) : k==='cpu' ? d=>d.sock===mb.sock && d.sc>=o.sc*0.9 : k==='mobo' ? d=>d.sock===o.sock && d.ram===o.ram && d.form===o.form : ()=>0;
    const x = pick1(k, pred); if (!x) return 'chýba náhradný diel ('+KN[k]+')'+(buy?'':' – nemá povolené objednávať');
    const np = take(x, log); let os = null;
    if (k==='ram'){ pc.ram = pc.ram.filter(p=>p!==bad); pc.ram.push(np); } else if (k==='disk'){ os = bad.os; pc.disk = pc.disk.map(p=>p===bad?np:p); if (os || !osDisk(pc)){ np.os = osName(); np.apps = {}; np.drv = pc.gpu?pc.gpu.i:null; np.vir = 0; pc.bootU = np.u; } } else pc[k] = np;
    S.inv.push(bad); fixSimple(j, pc); return ''; }
  if (j.type==='upg'){
    if (j.what==='gpu'){ const x = pick1('gpu', d=>d.sc>=j.tgt); if (!x) return 'nenašiel grafiku so skóre '+j.tgt+(buy?' v limite':' na sklade');
      const w = need(pc) - (pc.gpu?dd(pc.gpu).tdp:0) + x.d.tdp; let ps = null;
      if (w > dd(pc.psu).w){ ps = pool('psu', d=>d.w>=w, buy).filter(z=>z.c + x.c <= budgetLeft())[0]; if (!ps) return 'nová grafika potrebuje zdroj '+Math.ceil(w/50)*50+' W, ten nemá'; }
      if (pc.gpu) S.inv.push(pc.gpu); pc.gpu = take(x, log); if (ps){ S.inv.push(pc.psu); pc.psu = take(ps, log); } fixSimple(j, pc); return ''; }
    const x = pick1('ram', d=>d.type===mb.ram && d.mods<=mb.slots && d.gb>=j.tgt); if (!x) return 'nenašiel RAM '+j.tgt+' GB'+(buy?' v limite':' na sklade');
    S.inv.push(...pc.ram); pc.ram = [take(x, log)]; fixSimple(j, pc); return ''; }
  fixSimple(j, pc); return ''; }
function staffNightly(L){ const b = biz(), P = perm(); b.sd = 0; const W = []; if (!b.emp.opravar && !b.emp.zostavovac){ b.wlog = []; return; }
  const run = (who, j, fn) => { const pc = pcById(j.pc); if (!pc || j.wait) return; const log = {cost:0, n:0}; const e = fn(j, pc, log); b.sd = (b.sd||0) + log.cost;
    const err = e || checkJob(j, pc); const buyT = log.n ? ' (nakúpil '+log.n+' ks za '+eur(log.cost)+')' : '';
    if (err){ W.push(who+': zákazka '+j.cust+' – nedokončil, '+err+'.'+buyT); return; } payJob(j, pc, who, W); if (buyT) W[W.length-1] += buyT; };
  if (b.emp.opravar){ let n = 0; for (const j of [...S.jobs]){ if (n >= 3) break; if (!['broken','upg','virus','os','apps','dust'].includes(j.type) || j.wait) continue; if (j.type==='upg' && !j.what) continue; n++; run('Opravár', j, repairJob); } }
  if (b.emp.zostavovac){ let n = 0;
    for (const j of [...S.jobs]){ if (n >= 2) break; if (j.type!=='build' || j.wait) continue; const pc = pcById(j.pc); if (!pc || allParts(pc).length) continue; n++;
      run('Zostavovač', j, (j, pc, log) => { const plan = planBuild(j.budget, j.tgt, !!perm().buy);
        if (!plan) return 'nezostavil PC so '+j.tgt+' bodmi do '+eur(j.budget)+(perm().buy?'':' len zo skladu');
        if (plan.cost > budgetLeft() && perm().buy){ const fromShop = [plan.C,plan.M,plan.Rm,plan.Dk,plan.Cl,plan.Cs,plan.G,plan.Ps].filter(x=>x&&!x.p).reduce((a,x)=>a+x.c,0); if (fromShop > budgetLeft()) return 'nákup '+eur(fromShop)+' by prekročil denný limit'; }
        buildPC(pc, plan, log); return ''; }); }
    if (P.stock){ const st = S.pcs.filter(p=>p.own==='stock' && p.sale && p.byEmp).length;
      if (st < P.max){ const plan = planBuild(P.sb, 0, !!P.buy);
        const shop = plan ? [plan.C,plan.M,plan.Rm,plan.Dk,plan.Cl,plan.Cs,plan.G,plan.Ps].filter(x=>x&&!x.p).reduce((a,x)=>a+x.c,0) : 0;
        if (plan && shop <= budgetLeft()){ const log = {cost:0, n:0}, val = [plan.C,plan.M,plan.Rm,plan.Dk,plan.Cl,plan.Cs,plan.G,plan.Ps].filter(Boolean).reduce((a,x)=>a+(x.p?price(x.d):x.c),0);
          b.nb = (b.nb||0) + 1; const pc = newPC('Zostava Z'+b.nb+' od zostavovača','stock'); buildPC(pc, plan, log); b.sd += log.cost; pc.byEmp = 1; pc.ch = chOk(P.ch) ? P.ch : 'bazar';
          pc.sale = Math.round(val*(1+P.mk/100)/5)*5; if (!S.pcs.includes(pc)) S.pcs.push(pc); W.push('Zostavovač poskladal '+pc.nm+' ('+plan.pts+' bodov) a dal ju na predaj za '+eur(pc.sale)+' – '+CHN[pc.ch]+(log.n?' · nakúpil '+log.n+' ks za '+eur(log.cost):'')+'.'); }
        else W.push('Zostavovač: na novú zostavu na predaj '+(P.buy?'nestačí denný limit alebo peniaze':'nemá diely na sklade – povoľ mu objednávať')+'.'); } } }
  if (!W.length) W.push('Žiadna práca – nie sú zákazky, ktoré by vedeli vybaviť.');
  b.wlog = W; L.push(...W); }
const SPA = {
  pcsale(id){ U.sp = null; sellSheet(+id); },
  spp(x){ const sp = U.sp; if (!sp) return; sp.pr = String(x)[0]==='=' ? +String(x).slice(1) : Math.max(10, sp.pr + (+x)); sellSheet(sp.id); },
  spch(x){ const sp = U.sp; if (!sp || !chOk(x)) return; sp.ch = x; sellSheet(sp.id); },
  spok(){ const sp = U.sp, pc = sp && pcById(sp.id); if (!pc) return; const r = boot(pc); if (r.st!=='desk') return toast('Na predaj musí PC fungovať aj so systémom.'); if (need(pc) > dd(pc.psu).w) return toast('Zdroj je na túto zostavu slabý.');
    pc.sale = sp.pr; pc.ch = sp.ch; U.sp = null; closeSheet(); toast('Na predaj za '+eur(pc.sale)+' – '+CHN[pc.ch]+'.'); render(); },
  spoff(){ const sp = U.sp, pc = sp && pcById(sp.id); if (!pc) return; pc.sale = 0; U.sp = null; closeSheet(); toast('Stiahnuté z predaja.'); render(); },
  pbuy(){ const P = perm(); P.buy = P.buy ? 0 : 1; render(); },
  plim(x){ perm().lim = +x; render(); }, pstock(){ const P = perm(); P.stock = P.stock ? 0 : 1; render(); },
  psb(x){ perm().sb = +x; render(); }, pmk(x){ perm().mk = +x; render(); }, pch(x){ perm().ch = x; render(); }, pmax(x){ perm().max = +x; render(); }
};
Object.assign(EMP, EMP2);

// ---------- verzia 24: benchmark 2.0, opotrebenie, akcie, predplatné, reklama, ťažba, Parník 2.0, presun systému ----------
function v24(){ S.v24 = S.v24 || {}; const V = S.v24; V.hist = V.hist||[]; V.hrs = V.hrs||{}; V.last = V.last||{}; V.load = V.load||0; V.sub = V.sub||{}; V.promo = V.promo||[]; V.free = V.free||{}; V.mined = V.mined||0;
  if (V.nextCpn==null) V.nextCpn = S.day + 10; if (V.br==null) V.br = 1; if (V.bq==null) V.bq = 2; return V; }
const jclone = x => x==null ? x : JSON.parse(JSON.stringify(x));
// --- opotrebenie dielov ---
const WR = {gpu:0.14, cpu:0.03, psu:0.05, cool:0.12, disk:0.05, mobo:0.02, ram:0.01}; // % zdravia za hodinu plnej záťaže
const hpOf = p => p && p.hp!=null ? p.hp : 100;
const wearF = p => { const h = hpOf(p); return !p || h >= 70 ? 1 : 0.62 + 0.38*h/70; };
const WKN = {gpu:'Grafika', cpu:'Procesor', psu:'Zdroj', cool:'Chladič', disk:'Disk', mobo:'Doska', ram:'RAM'};
const wParts = pc => [['gpu',pc.gpu],['cpu',pc.cpu],['mobo',pc.mobo],['psu',pc.psu],['cool',pc.cool],...pc.ram.map(r=>['ram',r]),...pc.disk.map(d=>['disk',d])].filter(x=>x[1]);
function wearPC(pc, min, load, ks, L){ if (!pc) return []; const T = temps(pc), heat = T ? (T.cpu>88?2.6:T.cpu>78?1.6:1) : 1, gt = gpuT(pc)||0, gheat = gt>88?2.2:gt>78?1.4:1, out = [], me = pc.own==='me';
  for (const [k,p] of wParts(pc)){ if (p.b || (ks && !ks.includes(k))) continue;
    let r = WR[k]*(k==='disk' && dd(p).type==='HDD' ? 2.4 : 1)*(k==='cpu'||k==='cool' ? heat : k==='gpu' ? gheat : 1)*load*min/60;
    if (me) r *= ({usp:0.8, vyv:1, vyk:1.25})[S.pw||'vyv']; if (k==='cpu' && pc.oc) r *= 1 + pc.oc*0.4; if ((pc.dust||0) > 60 && (k==='gpu'||k==='cool')) r *= 1.4;
    const h0 = hpOf(p); p.hp = Math.max(0, Math.round((h0 - r)*100)/100);
    if (p.hp <= 0){ p.b = 1; out.push((me?'Tvoj diel ':'Diel ')+dd(p).n+' doslúžil a pokazil sa!'); }
    else if (h0 >= 25 && p.hp < 25) out.push(dd(p).n+' je silno opotrebovaný ('+Math.round(p.hp)+' %) – zváž výmenu.'); }
  for (const m of out){ if (L) L.push(m); else note(m); } return out; }
function wearInit(pc){ for (const [k,p] of wParts(pc)) if (p.hp==null) p.hp = Math.max(8, Math.min(100, R(60,100) - Math.round(Math.max(0,age(dd(p)))*R(2,6)))); }
function bzWear(){ for (const b of S.bz||[]) if (b.part && b.part.hp==null && WR[b.k]) b.part.hp = R(28,96); }
function gpuT(pc){ return pc.gpu && !pc.gpu.b ? Math.round(46 + Math.min(32, dd(pc.gpu).tdp/9) + (pc.dust||0)*0.22 + (100-hpOf(pc.gpu))*0.12 + (pc.gpu.paste===0?14:0)) : null; } // v26: reálnejšie teploty veľkých grafík
// úlohy: hranie, stream, video a testy zaťažujú PC
function v24Task(o){ const t = o.title||'', V = v24(); let pc = null, ld = 0;
  if (/^Hráš: /.test(t)){ pc = myPc(); ld = 1; const n = t.slice(6); V.hrs[n] = (V.hrs[n]||0) + o.min/60; V.last[n] = S.day; }
  else if (t==='Živé vysielanie'){ pc = myPc(); ld = 0.9; }
  else if (t==='Natáčanie a strih videa'){ pc = myPc(); ld = 0.7; }
  else if (t==='3D Mark Lite'){ pc = curPc(); ld = 1.3; }
  if (!pc) return; if (pc.own==='me') V.load += o.min*ld/60;
  const d0 = o.done; o.done = function(){ d0.apply(this, arguments); wearPC(pc, o.min, ld);
    if (t==='3D Mark Lite' && U.bres && U.bres.pc===pc.id && !U.bres.off && !U.bres.hot) benchLog(pc, U.bres.pts); }; }
function benchLog(pc, pts){ pc.bh = (pc.bh||[]).concat([{d:S.day, p:pts, c:cpuScore(pc), g:gpuScore(pc)}]).slice(-30); }

// --- grafy ---
function gaugeSvg(v, max, lab){ const p = Math.max(0.001, Math.min(1, v/max)), a = Math.PI*(1-p), x = 100+80*Math.cos(a), y = 100-80*Math.sin(a);
  return '<svg class="v4g" viewBox="0 0 200 118"><defs><linearGradient id="v4gg" x1="0" x2="1"><stop offset="0" stop-color="#ff5466"/><stop offset=".5" stop-color="#ffb347"/><stop offset="1" stop-color="#3ccf8e"/></linearGradient></defs><path d="M20 100A80 80 0 0 1 180 100" stroke="#e3e8ef" stroke-width="14" fill="none" stroke-linecap="round"/><path class="v4arc" d="M20 100A80 80 0 0 1 '+x.toFixed(1)+' '+y.toFixed(1)+'" stroke="url(#v4gg)" stroke-width="14" fill="none" stroke-linecap="round"/><text x="100" y="90" text-anchor="middle" class="v4gv">'+v+'</text><text x="100" y="113" text-anchor="middle" class="v4gt">'+esc(lab)+'</text></svg>'; }
function lineSvg(series, cols, hh, mx0){ const w = 320; hh = hh||130; const all = series.flat(); const mx = Math.max(1, mx0||0, ...all)*1.08, n = Math.max(2, ...series.map(s=>s.length));
  const X = i => (i/(n-1))*(w-24)+14, Y = v => hh-12-(v/mx)*(hh-26);
  return '<svg class="v4ch" viewBox="0 0 '+w+' '+hh+'">'+[0,0.5,1].map(f=>'<line x1="14" x2="'+(w-10)+'" y1="'+Y(f*mx/1.08).toFixed(1)+'" y2="'+Y(f*mx/1.08).toFixed(1)+'"/><text x="'+(w-8)+'" y="'+(Y(f*mx/1.08)-3).toFixed(1)+'" text-anchor="end">'+Math.round(f*mx/1.08)+'</text>').join('')
    +series.map((s,k)=>s.length ? '<path d="M'+s.map((v,i)=>X(i).toFixed(1)+' '+Y(v).toFixed(1)).join(' L')+'" stroke="'+cols[k]+'" class="v4ln"/>'+(s.length<=30?s.map((v,i)=>'<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'" r="3" fill="'+cols[k]+'"/>').join(''):'') : '').join('')+'</svg>'; }
const fcol = f => f>=60 ? 'ok' : f>=30 ? 'mid' : 'bad';
const hbar = (l, v, max, txt, c) => '<div class="v4hb"><span>'+l+'</span><div><i class="'+(c||'')+'" style="width:'+Math.max(2,Math.min(100,v/max*100)).toFixed(1)+'%"></i></div><b>'+txt+'</b></div>';

// --- benchmark 2.0 ---
const BRES = [['720p',1280*720],['1080p',1920*1080],['1440p',2560*1440],['4K',3840*2160]];
const BQ = [['Nízke',1.75,1.15],['Stredné',1.3,1.06],['Vysoké',1,1],['Ultra',0.7,0.96]];
function fpsQ(pc, g, mine, ri, qi){ const V = v24(); ri = ri==null ? V.br : ri; qi = qi==null ? V.bq : qi;
  const rf = Math.pow(BRES[1][1]/BRES[ri][1], 0.8), q = BQ[qi]; let gp = gpuScore(pc)*rf*q[1]/g.gr*60; const cp = cpuScore(pc)/g.cr*60*q[2];
  const vr = pc.gpu && !pc.gpu.b ? dd(pc.gpu).vram : 99, needV = (g.y>=2020?6:g.y>=2015?3:1.5)*(ri>=2?1.5:1)*(qi>=3?1.3:1); let vl = 0;
  if (vr < needV){ gp *= Math.max(0.45, vr/needV); vl = 1; }
  let f = Math.min(gp, cp); if (ramGb(pc) < (g.y>=2018?8:4)) f *= 0.7; f = Math.max(0, Math.round(f)); const raw = f; if (mine) f = Math.min(f, S.hz||60);
  const lim = vl ? 'VRAM' : cp < gp ? 'CPU' : 'GPU'; return {f, raw, lim, low:Math.round(f*(lim==='CPU'?0.62:0.78)*(ramGb(pc)<8?0.85:1))}; }
const BT = [['sum','3D Mark'],['fps','FPS v hrách'],['test','Testy'],['hist','Štatistiky'],['hp','Zdravie']];
function bench2H(pc, mine){ const t = U.bt||'sum';
  const body = t==='fps' ? benchFps(pc, mine) : t==='test' ? benchTest(pc) : t==='hist' ? benchHist(pc, mine) : t==='hp' ? benchHp(pc, mine) : benchSum(pc, mine);
  return '<div class="v4b"><div class="v4tabs">'+BT.map(x=>'<button class="'+(t===x[0]?'on':'')+'" data-a="bmtab" data-x="'+x[0]+'">'+x[1]+'</button>').join('')+'</div><div class="v4bd">'+body+'</div></div>'; }
function topPts(){ const mx = k => Math.max(1, ...DB[k].filter(inShop).map(d=>d.sc)); return Math.round(mx('gpu')*8 + mx('cpu')*5 + 32*12); }
function benchSum(pc, mine){ const b = U.bres && U.bres.pc===pc.id ? U.bres : null, last = (pc.bh||[]).slice(-1)[0], prev = (pc.bh||[]).slice(-2,-1)[0];
  if (b && b.hot) return '<div class="v4warn"><b>Modrá obrazovka!</b><p>Počas testu sa procesor prehrial ('+temps(pc).cpu+' °C) a systém spadol. Zníž pretaktovanie v BIOSe alebo daj lepší chladič.</p></div><button data-a="brun">Spustiť znova</button>';
  if (b && b.off) return '<div class="v4warn"><b>Výpadok!</b><p>Uprostred testu počítač zhasol. Zdroj '+dd(pc.psu).w+' W nestačí, PC potrebuje okolo '+need(pc)+' W.</p></div><button data-a="brun">Spustiť znova</button>';
  const pts = b ? b.pts : last ? last.p : 0, top = topPts(), pct = Math.round(pts/top*100);
  let h = '<div class="v4hero">'+(pts ? gaugeSvg(pts, top, 'bodov · '+pct+' % najlepšieho PC v obchode') : '<div class="v4none">'+SV('<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-6"/>')+'<b>Ešte žiadny výsledok</b><span>Test zaťaží procesor aj grafiku na 10 minút.</span></div>')+'</div>';
  if (pts) h += '<div class="v4kpi"><div><span>Procesor</span><b>'+cpuScore(pc)+'</b></div><div><span>Grafika</span><b>'+gpuScore(pc)+'</b></div><div><span>RAM</span><b>'+ramGb(pc)+' GB</b></div><div><span>Zmena</span><b class="'+(prev && last && last.p<prev.p?'dn':'up')+'">'+(prev && last ? (last.p>=prev.p?'+':'')+(last.p-prev.p) : '–')+'</b></div></div>';
  if (pts){ const G = GM.filter(g=>g.y<=date().getFullYear()).sort((a,b)=>b.y-a.y).slice(0,4);
    h += '<h4>Najnovšie hry ('+BRES[v24().br][0]+', '+BQ[v24().bq][0].toLowerCase()+')</h4>'+G.map(g=>{ const r = fpsQ(pc, g, mine); return hbar(esc(g.n), r.f, Math.max(60, mine?S.hz:144), r.f+' FPS', fcol(r.f)); }).join('')+'<button class="ghost" data-a="bmtab" data-x="fps">Všetky hry a nastavenia ›</button>'; }
  return h+'<button class="p" data-a="brun">'+(pts?'Spustiť znova':'Spustiť test')+' (10 min)</button>'; }
function benchFps(pc, mine){ const V = v24(), G = GM.filter(g=>g.y<=date().getFullYear()).sort((a,b)=>b.y-a.y), R0 = G.map(g=>[g, fpsQ(pc, g, mine)]), mx = Math.max(60, mine ? S.hz : 144);
  const cnt = c => R0.filter(x=>fcol(x[1].f)===c).length;
  return '<div class="v4set"><span>Rozlíšenie</span><div class="seg">'+BRES.map((r,i)=>'<button class="'+(V.br===i?'on':'')+'" data-a="bres" data-x="'+i+'">'+r[0]+'</button>').join('')+'</div><span>Detaily</span><div class="seg">'+BQ.map((q,i)=>'<button class="'+(V.bq===i?'on':'')+'" data-a="bqual" data-x="'+i+'">'+q[0]+'</button>').join('')+'</div></div>'
    +'<div class="v4kpi"><div><span>Plynulo 60+</span><b class="up">'+cnt('ok')+'</b></div><div><span>Hrateľné</span><b>'+cnt('mid')+'</b></div><div><span>Seká sa</span><b class="dn">'+cnt('bad')+'</b></div><div><span>Monitor</span><b>'+(mine?S.hz+' Hz':'–')+'</b></div></div>'
    +R0.map(([g,r])=>'<div class="v4game">'+gameCov(g)+'<div class="v4gi"><b>'+esc(g.n)+'</b><div class="v4fb"><i class="'+fcol(r.f)+'" style="width:'+Math.max(3,Math.min(100,r.f/mx*100)).toFixed(1)+'%"></i><i class="lo" style="width:'+Math.max(1,Math.min(100,r.low/mx*100)).toFixed(1)+'%"></i></div><span>Ø <b>'+r.f+' FPS</b> · 1 % low '+r.low+(mine&&r.raw>r.f?' · bez limitu '+r.raw:'')+' · brzdí <em class="lim">'+r.lim+'</em></span></div></div>').join('')
    +'<p class="mute">Tmavší pásik = 1 % najhorších snímok (sekanie). '+(mine?'FPS obmedzuje monitor '+S.hz+' Hz.':'')+'</p>'; }
// testy
const diskSp = d => { const x = dd(d), hpF = hpOf(d) < 50 ? 0.7 : 1; if (x.type==='NVMe') return {r:Math.round(x.spd*250*hpF), w:Math.round(x.spd*212*hpF), r4:Math.round(55*hpF)}; if (x.type==='SSD') return {r:Math.round((480+x.spd*12)*hpF), w:Math.round((440+x.spd*10)*hpF), r4:Math.round(32*hpF)}; const r = Math.round((95 + Math.max(0,x.y-2003)*6)*hpF); return {r, w:Math.round(r*0.92), r4:0.7}; };
const BTS = {
  cpu:['Test procesora', 5, '<rect x="6" y="6" width="12" height="12" rx="1.5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>', 'Výkon jedného jadra aj všetkých jadier.'],
  ram:['Test pamäte RAM', 4, '<rect x="3" y="7" width="18" height="10" rx="1"/><path d="M7 10v4M11 10v4M15 10v4"/>', 'Priepustnosť a odozva pamäte, kontrola chýb.'],
  disk:['Test disku', 3, '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h.01M11 12h6"/>', 'Rýchlosť čítania, zápisu a malých súborov.'],
  stress:['Záťažový test', 15, '<path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z"/>', 'Plná záťaž CPU aj GPU, graf teplôt. Diely sa viac opotrebujú.'],
  diag:['Diagnostika hardvéru', 10, '<path d="M3 12h4l2-5 4 10 2-5h6"/>', 'Odhalí zdravie každého dielu a chyby disku (SMART).']
};
function btRes(pc, k){ const c = pc.cpu && dd(pc.cpu);
  if (k==='cpu'){ const sc = cpuScore(pc), th = c ? (c.t||c.c||1) : 1; return {s:Math.round(sc/Math.sqrt(th)*14), m:sc*10, txt:c?c.c+' jadier / '+th+' vlákien · '+c.ghz+' GHz':''}; }
  if (k==='ram'){ if (!pc.ram.length) return {bw:0, lat:0}; const r = dd(pc.ram[0]), ch = Math.min(2, pc.ram.length), mhz = r.mhz, err = pc.ram.some(x=>hpOf(x)<30) ? R(1,40) : 0;
    return {bw:Math.round(mhz*8*ch/1000*0.85*10)/10, lat:({DDR2:78,DDR3:62,DDR4:68,DDR5:74})[r.type]-(pc.xmp?6:0), ch, err}; }
  if (k==='disk'){ const d = osDisk(pc) || pc.disk.find(x=>!x.b); if (!d) return {r:0}; return Object.assign({n:dd(d).n}, diskSp(d)); }
  if (k==='stress'){ const T = temps(pc) || {cpu:40}, gT = gpuT(pc), cs = [], gs = []; for (let i=0;i<16;i++){ const e = 1-Math.exp(-i/3.5); cs.push(Math.round(34 + (T.cpu-34)*e + R(-2,2))); if (gT) gs.push(Math.round(32 + (gT-32)*e + R(-2,2))); }
    const off = need(pc) > dd(pc.psu).w, hot = T.cpu > 95 || (gT||0) > 96; return {cs, gs, max:Math.max(...cs), gmax:gT?Math.max(...gs):0, ok:!(off||hot), why:off?'Zdroj nestačí – PC sa vypol.':hot?'Prehriatie – systém spadol.':''}; }
  if (k==='diag') return {n:wParts(pc).filter(x=>hpOf(x[1])<60 && !x[1].b).length, bad:wParts(pc).filter(x=>x[1].b).length};
  return {}; }
function benchTest(pc){ const B = pc.bt||{};
  return '<p class="mute">Každý test zaberie herný čas. Výsledky sa uložia k tomuto počítaču.</p><div class="v4tests">'+Object.keys(BTS).map(k=>{ const t = BTS[k], r = B[k]; let res = '';
    if (r){ if (k==='cpu') res = '<div class="v4r"><span>1 jadro <b>'+r.s+'</b></span><span>Všetky jadrá <b>'+r.m+'</b></span></div><small>'+esc(r.txt||'')+'</small>';
      if (k==='ram') res = '<div class="v4r"><span>Priepustnosť <b>'+r.bw+' GB/s</b></span><span>Odozva <b>'+r.lat+' ns</b></span></div><small>'+(r.ch===2?'Dvojkanál':'Jednokanál – pridaj druhý modul pre vyšší výkon')+(r.err?' · <em class="bad">'+r.err+' chýb pamäte!</em>':' · bez chýb')+'</small>';
      if (k==='disk') res = '<div class="v4r"><span>Čítanie <b>'+r.r+' MB/s</b></span><span>Zápis <b>'+r.w+' MB/s</b></span><span>4K <b>'+r.r4+' MB/s</b></span></div><small>'+esc(r.n||'')+'</small>';
      if (k==='stress') res = lineSvg([r.cs, r.gs||[]], ['#ff7a1a','#1a73e8'], 110, 100)+'<div class="v4r"><span><i class="dot" style="background:#ff7a1a"></i>CPU max <b>'+r.max+' °C</b></span>'+(r.gmax?'<span><i class="dot" style="background:#1a73e8"></i>GPU max <b>'+r.gmax+' °C</b></span>':'')+'</div><small class="'+(r.ok?'':'bad')+'">'+(r.ok?'Stabilné – PC zvládol plnú záťaž.':esc(r.why))+'</small>';
      if (k==='diag') res = '<small class="'+(r.n||r.bad?'bad':'')+'">'+(r.bad?r.bad+' pokazený diel · ':'')+(r.n?r.n+' opotrebované diely – pozri kartu Zdravie':'Všetky funkčné diely sú v dobrom stave')+'</small>'; }
    return '<div class="v4t"><div class="v4th"><i>'+SV(t[2])+'</i><div><b>'+t[0]+'</b><span>'+t[3]+'</span></div></div>'+res+'<button data-a="btest" data-x="'+k+'">'+(r?'Znova':'Spustiť')+' · '+t[1]+' min</button></div>'; }).join('')+'</div>'; }
function benchHist(pc, mine){ const V = v24(), bh = pc.bh||[]; let h = '';
  h += '<h4>Skóre 3D Mark v čase</h4>'+(bh.length>=2 ? lineSvg([bh.map(x=>x.p)], ['#8e44ad'])+'<p class="mute">'+bh.length+' meraní · najlepšie '+Math.max(...bh.map(x=>x.p))+' bodov · prvé '+dshort(bh[0].d)+'</p>' : '<p class="mute">Graf sa zobrazí po aspoň 2 testoch 3D Mark.</p>');
  const med = k => { const L = DB[k].filter(inShop).map(d=>d.sc).sort((a,b)=>a-b); return L[Math.floor(L.length/2)]||1; };
  h += '<h4>Porovnanie s bežným PC v obchode</h4>'+hbar('Procesor', cpuScore(pc), Math.max(cpuScore(pc), med('cpu'))*1.15, Math.round(cpuScore(pc)/med('cpu')*100)+' %', cpuScore(pc)>=med('cpu')?'ok':'mid')
    +hbar('Grafika', gpuScore(pc), Math.max(gpuScore(pc), med('gpu'))*1.15, Math.round(gpuScore(pc)/med('gpu')*100)+' %', gpuScore(pc)>=med('gpu')?'ok':'mid')
    +hbar('RAM', ramGb(pc), Math.max(ramGb(pc), date().getFullYear()>=2020?16:date().getFullYear()>=2014?8:4)*1.15, ramGb(pc)+' GB', ramGb(pc)>=(date().getFullYear()>=2020?16:8)?'ok':'mid');
  if (mine){ const H = Object.entries(V.hrs).sort((a,b)=>b[1]-a[1]), tot = H.reduce((a,x)=>a+x[1],0);
    h += '<h4>Tvoje hranie</h4><div class="v4kpi"><div><span>Hodín hrania</span><b>'+Math.round(tot)+' h</b></div><div><span>Záťaž PC</span><b>'+Math.round(V.load)+' h</b></div><div><span>Vyťažené</span><b>'+eur(V.mined)+'</b></div><div><span>Testov</span><b>'+bh.length+'</b></div></div>'
      +(H.length ? H.slice(0,6).map(([n,x])=>hbar(esc(n), x, H[0][1], (Math.round(x*10)/10)+' h')).join('') : '<p class="mute">Zatiaľ si nehral žiadnu hru.</p>'); }
  return h; }
function benchHp(pc, mine){ const show = mine || (pc.diag!=null), P = wParts(pc);
  let h = show ? '' : '<div class="v4warn"><b>Stav dielov nepoznáš</b><p>Spusti Diagnostiku hardvéru v karte Testy – ukáže opotrebenie každého dielu.</p></div>';
  const du = Math.round(pc.dust||0); h += '<div class="v4dust">'+hbar('Prach v PC', du, 100, du+' %', du>60?'bad':du>30?'mid':'ok')+(du>30?'<small>Prach zvyšuje teploty a opotrebenie. Vyčisti PC v Dielni stlačeným vzduchom'+(mine?' (Môj PC → Upgrade môjho PC)':'')+'.</small>':'')+'</div>';
  h += '<div class="v4hp">'+P.map(([k,p])=>{ const v = hpOf(p), st = p.b ? 'pokazený' : v>=80 ? 'výborný' : v>=60 ? 'dobrý' : v>=35 ? 'opotrebovaný' : 'kritický', c = p.b||v<35 ? 'bad' : v<60 ? 'mid' : 'ok', life = p.b ? 0 : Math.round(v/(WR[k]*(k==='disk'&&dd(p).type==='HDD'?2.4:1)));
    return '<div class="v4hr"><div><b>'+WKN[k]+'</b><span>'+esc(dd(p).n)+'</span></div>'+(show ? '<div class="v4hpb"><i class="'+c+'" style="width:'+(p.b?100:v)+'%"></i></div><em class="'+c+'">'+(p.b?'✕':Math.round(v)+' %')+'</em><small>'+st+(p.b?'':' · vydrží ~'+life+' h záťaže')+'</small>' : '<em>?</em>')+'</div>'; }).join('')+'</div>';
  if (show){ const cool = pc.cool && !pc.cool.b && hpOf(pc.cool) < 90, gpu = pc.gpu && !pc.gpu.b && hpOf(pc.gpu) < 85;
    h += '<h4>Servis</h4><div class="v4svc">'+'<div><b>Vyčistiť a premazať ventilátory</b><span>Chladič CPU +45 % zdravia · 8 € · 20 min</span><button data-a="bsvc" data-x="cool"'+(cool?'':' disabled')+'>Servis</button></div>'
      +'<div><b>Nové podložky a pasta na grafiku</b><span>Grafika +22 % (najviac 92 %) · 18 € · 40 min</span><button data-a="bsvc" data-x="gpu"'+(gpu?'':' disabled')+'>Servis</button></div></div>'
      +'<p class="mute">Zdroj, disk, RAM a procesor sa opraviť nedajú – pri nízkom zdraví ich vymeň. Opotrebenie zrýchľuje teplo, prach, pretaktovanie, maximálny výkon a ťažba.</p>'; }
  return h; }

// --- akcie a zľavy ---
const SALEV = [{n:'Jarné zľavy',m:2,a:15,b:24,f:0.9,g:0.75},{n:'Letný výpredaj',m:6,a:1,b:14,f:0.85,g:0.5},{n:'Späť do školy',m:8,a:1,b:10,f:0.9,g:0.8},{n:'Black Friday',m:10,a:21,b:30,f:0.75,g:0.45},{n:'Vianočné zľavy',m:11,a:10,b:23,f:0.85,g:0.6}];
const saleEv = () => { const d = date(); return SALEV.find(e=>d.getMonth()===e.m && d.getDate()>=e.a && d.getDate()<=e.b) || null; };
function deals(){ if (U.dd && U.dd.d===S.day) return U.dd.L; const rn = srand(S.day*13+5), L = [];
  for (const k of ['cpu','gpu','gpu','ram','disk','mon','psu','mobo','cool','case','ssd']){ const kk = k==='ssd' ? 'disk' : k, c = DB[kk].filter(inShop); if (!c.length) continue; const d = c[Math.floor(rn()*c.length)];
    if (!L.some(x=>x.k===kk && x.i===d.i)) L.push({k:kk, i:d.i, f:1 - (10 + Math.floor(rn()*26))/100}); }
  U.dd = {d:S.day, L}; return L; }
const dealItems = () => deals().map(x=>DB[x.k][x.i]);
function saleF(d){ if (!S || !d) return 1; let f = 1; const e = saleEv(); if (e) f *= e.f; const dl = deals().find(x=>x.k===d.k && x.i===d.i); if (dl) f *= dl.f;
  const V = S.v24; if (V){ if (V.cpn && V.cpn.until >= S.day && (!V.cpn.k || V.cpn.k===d.k)) f *= V.cpn.f; if (V.sub && V.sub.prem) f *= 0.96; } return Math.max(0.5, f); }
function priceTag(d){ const f = saleF(d); if (f >= 0.995) return eur(buyPrice(d)); return '<s>'+eur(Math.round(price(d)*(1-S.disc)))+'</s> '+eur(buyPrice(d))+' <em class="v4off">−'+Math.round((1-f)*100)+' %</em>'; }
function shopBan(){ const e = saleEv(), V = v24(), c = V.cpn && V.cpn.until >= S.day ? V.cpn : null; let h = '';
  if (e) h += '<div class="v4ban ev"><b>'+e.n+'</b><span>Všetko o '+Math.round((1-e.f)*100)+' % lacnejšie do '+e.b+'. '+(e.m+1)+'.</span></div>';
  if (c) h += '<div class="v4ban cp"><b>Tvoja osobná akcia −'+Math.round((1-c.f)*100)+' %</b><span>'+(c.k?'Na '+KN[c.k].toLowerCase()+' ':'Na všetky diely ')+'ešte '+(c.until-S.day+1)+' '+(c.until-S.day?'dni':'deň')+'.</span></div>';
  return h + '<div class="v4ban dl"><b>Akcie dňa</b><span>'+deals().length+' produktov so zľavou až '+Math.round((1-Math.min(...deals().map(x=>x.f)))*100)+' % – každý deň nové.</span><button data-a="cat" data-x="deal">Pozrieť</button></div>'; }

// --- Parník 2.0 ---
function gPrice(g){ let p = g.pr; const e = saleEv(); if (e) p *= e.g; if (v24().sub.pplus) p *= 0.8; if (srand(hashS(g.id)+Math.floor(S.day/7)*31)() < 0.2) p *= 0.6; return Math.round(p); }
const gStars = g => (3 + (hashS(g.id)%20)/10).toFixed(1);
function gotm(){ const L = GM.filter(g=>g.y<=date().getFullYear() && g.pr>0); return L.length ? L[Math.floor(srand(ym()*7+3)()*L.length)] : null; }
function pkCard(g, pc, has){ const V = v24(), me = myPc(), r = me ? fpsQ(me, g, true, 1, 2) : null, p = gPrice(g), dl = S.dl[g.id]!=null, h = V.hrs[g.n];
  return '<div class="pkg'+(has[g.id]?' own':'')+'">'+gameCov(g)+'<div class="pki"><b>'+esc(g.n)+'</b><span class="pkg2">'+gGenre(g)+' · ★ '+gStars(g)+'</span><span class="pkm">'+g.gb+' GB · '+g.y+(has[g.id]?' · <em>v knižnici</em>':'')+(h?' · '+(Math.round(h*10)/10)+' h':'')+'</span>'
    +(r?'<span class="v4fps '+fcol(r.f)+'">Na tvojom PC ~'+r.f+' FPS</span>':'')
    +(dl?'<div class="pkdl"><i style="width:'+Math.floor(S.dl[g.id]/g.gb*100)+'%"></i></div><span class="pkm">Sťahuje sa '+S.dl[g.id].toFixed(1)+' / '+g.gb+' GB</span>':'')
    +'<div class="pkb">'+(has[g.id] ? '<button class="play" data-a="play" data-x="'+g.id+'">▶ Hrať</button><button class="wz" data-a="pkdel" data-x="'+g.id+'">Odinštalovať</button>' : dl ? '<button data-a="dlwait" data-x="'+g.id+'">Počkať</button>'
      : (p<g.pr?'<span class="v4gd">−'+Math.round((1-p/g.pr)*100)+' %</span>':'')+'<button class="buy" data-a="buyg2" data-x="'+g.id+'">'+(p<g.pr?'<s>'+eur(g.pr)+'</s> ':'')+(p?eur(p):'Zadarmo')+'</button>'+(p?'<button class="wz" data-a="warez" data-x="'+g.id+'">Warez</button>':''))+'</div></div></div>'; }
function parnik2H(pc){ const V = v24(), d = osDisk(pc), has = d.games||{}, L = GM.filter(g=>g.y<=date().getFullYear()).sort((a,b)=>b.y-a.y), t = U.pkt||'shop', e = saleEv(), own = L.filter(g=>has[g.id]);
  const free = Math.max(0, diskTot(pc) - usedGb(d) - Object.keys(S.dl).reduce((a,id)=>a+GM.find(x=>x.id==id).gb,0));
  let h = '<div class="pk"><div class="pkh"><b>PARNÍK</b><nav>'+[['shop','OBCHOD'],['sale','VÝPREDAJ'],['lib','KNIŽNICA · '+own.length]].map(x=>'<button class="'+(t===x[0]?'on':'')+'" data-a="pkt" data-x="'+x[0]+'">'+x[1]+'</button>').join('')+'</nav></div>'
    +'<div class="pknet">'+SV('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>')+'Internet '+NET[S.net][0]+' Mbps · voľné miesto '+gbS(free)+'</div>';
  if (e) h += '<div class="v4pkev"><b>'+e.n.toUpperCase()+'</b><span>Hry až o '+Math.round((1-e.g)*100)+' % lacnejšie</span></div>';
  if (t==='lib') return h + '<div class="pkl">'+(own.length||Object.keys(S.dl).length ? L.filter(g=>has[g.id] || S.dl[g.id]!=null).map(g=>pkCard(g, pc, has)).join('') : '<p class="v4emp">Knižnica je prázdna. Kúp si hru v Obchode.</p>')+'</div></div>';
  const gm = gotm();
  h += V.sub.pplus ? (gm ? '<div class="v4plus"><div><b>PARNÍK PLUS · hra mesiaca</b><span>'+esc(gm.n)+(V.free[ym()]?' – už si ju získal':' – zadarmo pre teba')+'</span></div>'+(V.free[ym()]||has[gm.id]?'':'<button data-a="pkfree">Získať</button>')+'</div>' : '')
    : '<div class="v4plus up"><div><b>PARNÍK PLUS</b><span>−20 % na hry a každý mesiac hra zadarmo · 4 €/mes.</span></div><button data-a="app" data-x="pred">Viac</button></div>';
  let G = L; if (t==='sale') G = L.filter(g=>!has[g.id] && gPrice(g) < g.pr);
  if (t==='shop'){ const hero = L.find(g=>!has[g.id]); if (hero){ const p = gPrice(hero);
    h += '<div class="v4hero2">'+gameCov(hero)+'<div><span>NOVINKA</span><b>'+esc(hero.n)+'</b><em>'+gGenre(hero)+' · ★ '+gStars(hero)+'</em>'+(S.dl[hero.id]!=null?'':'<button data-a="buyg2" data-x="'+hero.id+'">'+(p<hero.pr?'<s>'+eur(hero.pr)+'</s> ':'')+(p?eur(p):'Zadarmo')+'</button>')+'</div></div>'; } }
  return h + '<div class="pkl">'+(G.length ? G.map(g=>pkCard(g, pc, has)).join('') : '<p class="v4emp">Dnes nie sú žiadne zľavy. Výpredaje bývajú v lete, na Black Friday a pred Vianocami, plus týždenné akcie.</p>')+'</div></div>'; }

// --- predplatné ---
const SUBS = [['pplus','Parník Plus',4,'−20 % na všetky hry a každý mesiac jedna hra zadarmo.','#2a475e',2010],['prem','Komponenty Premium',9,'Extra −4 % na všetky diely a osobné akcie chodia častejšie.','#ff7a1a',2010],['cloud','Cloud 200 GB',2,'Každú noc zálohuje systém, programy a hry tvojho PC. Keď disk odíde, obnovíš všetko na nový disk.','#1a73e8',2012],['tubp','VideoTub Kreatív',6,'Lepšie odporúčanie tvojich videí: +30 % zhliadnutí a odberateľov.','#e53935',2014]];
function predH(){ const V = v24(), e = saleEv(), y = date().getFullYear(), tot = SUBS.filter(s=>V.sub[s[0]]).reduce((a,s)=>a+s[2],0);
  return '<div class="v4sub"><div class="v4subh"><b>Moje predplatné</b><span>Mesačne platíš '+eur(tot)+' · strhne sa 1. deň v mesiaci</span></div>'+(e?'<div class="v4ban ev"><b>'+e.n+'</b><span>Prvý mesiac každého predplatného len za 1 €.</span></div>':'')
    +SUBS.map(s=>{ const on = V.sub[s[0]]!=null, ok = y >= s[5];
      return '<div class="v4sc" style="--sc:'+s[4]+'"><div class="v4sct"><b>'+s[1]+'</b><span>'+eur(s[2])+' / mes.</span></div><p>'+s[3]+'</p>'+(on ? '<div class="v4r"><span class="tag ok">aktívne od '+dshort(V.sub[s[0]])+'</span><button class="ghost" data-a="suboff" data-x="'+s[0]+'">Zrušiť</button></div>' : ok ? '<button data-a="subon" data-x="'+s[0]+'">Predplatiť'+(e?' za 1 €':' za '+eur(s[2]))+'</button>' : '<span class="mute">Dostupné od roku '+s[5]+'</span>')+'</div>'; }).join('')+'</div>'; }

// --- reklama a propagácia ---
const PROMO = [['letak','Letáky v Michalovciach',40,7,'Každý deň šanca na zákazníka navyše.',0],['kamosi','Sponzorovaný príspevok na Kamošoch',60,7,'Viac správ od zákazníkov.',0],['tub','Propagácia videí na VideoTube',30,5,'Dvojnásobok zhliadnutí tvojich videí.',0],['hladac','Reklama vo vyhľadávači',90,10,'E-shop zarába výrazne viac.',1],['radio','Reklama v Rádiu Zemplín',250,14,'+2 zákazky denne a predajňa zarába o polovicu viac.',2]];
function promoOk(p){ const b = biz(); return p[5]===1 ? (b.esh ? '' : 'Potrebuješ e-shop (Firma).') : p[5]===2 ? (S.rep>=10 ? '' : 'Potrebuješ reputáciu aspoň 10.') : ''; }
function promoH(){ const V = v24(), act0 = V.promo.filter(p=>p.until >= S.day);
  return '<div class="v4sub"><div class="v4subh"><b>Reklama a propagácia</b><span>Zaplať kampaň a príde viac zákazníkov, zhliadnutí a predajov.</span></div>'
    +(act0.length ? '<h4>Bežiace kampane</h4>'+act0.map(a=>{ const p = PROMO.find(x=>x[0]===a.id), left = a.until-S.day+1; return '<div class="v4pa"><b>'+p[1]+'</b><div class="v4hpb"><i class="ok" style="width:'+(left/p[3]*100)+'%"></i></div><span>ešte '+left+' d · '+a.n+' efektov</span></div>'; }).join('') : '')
    +'<h4>Nová kampaň</h4>'+PROMO.map(p=>{ const why = promoOk(p), on = act0.some(a=>a.id===p[0]);
      return '<div class="v4sc" style="--sc:#f39c12"><div class="v4sct"><b>'+p[1]+'</b><span>'+eur(p[2])+' · '+p[3]+' dní</span></div><p>'+p[4]+'</p>'+(on?'<span class="tag ok">beží</span>':why?'<span class="mute">'+why+'</span>':'<button data-a="promobuy" data-x="'+p[0]+'">Spustiť kampaň</button>')+'</div>'; }).join('')+'</div>'; }

// --- ťažba kryptomien ---
function mineProf(){ const y = date().getFullYear() + date().getMonth()/12; return y<2013?0.2 : y<2017?0.35 : y<2018.5?1.4 : y<2020.8?0.45 : y<2022.5?1.2 : y<2022.75?0.4 : 0.12; }
function mineEst(pc){ if (!pc || !pc.gpu || pc.gpu.b || (pc.psu && pc.psu.b)) return null; const g = gpuScore(pc), kwh = (dd(pc.gpu).tdp + 60)*10/1000, el = Math.round(kwh*0.16*100)/100, inc = Math.round(g/100*mineProf()*100)/100;
  return {hash:Math.round(g/12*10)/10, kwh:Math.round(kwh*10)/10, el, inc, net:Math.round((inc-el)*100)/100, wear:Math.round(WR.gpu*3*(gpuT(pc)>80?1.6:1)*10)/10}; }
function mineH(pc, mine){ if (!mine) return '<p class="mute">Ťažbu môžeš spustiť len na svojom počítači.</p>'; const V = v24(), e = mineEst(pc);
  if (!e) return '<div class="v4warn"><b>Bez grafickej karty to nepôjde</b><p>Ťažba potrebuje funkčnú grafickú kartu a zdroj.</p></div>';
  const g = pc.gpu;
  return '<div class="v4mine"><div class="v4mh'+(V.mine?' on':'')+'"><div class="v4rig">'+Array.from({length:3},()=>'<i></i>').join('')+'</div><div><b>'+(V.mine?'Ťaží sa každú noc':'Ťažba je vypnutá')+'</b><span>'+esc(dd(g).n)+' · '+e.hash+' MH/s</span></div></div>'
    +'<div class="v4kpi"><div><span>Príjem / noc</span><b class="up">'+e.inc.toFixed(2)+' €</b></div><div><span>Elektrina</span><b class="dn">−'+e.el.toFixed(2)+' €</b></div><div><span>Čistý zisk</span><b class="'+(e.net>=0?'up':'dn')+'">'+e.net.toFixed(2)+' €</b></div><div><span>Grafika</span><b>'+Math.round(hpOf(g))+' %</b></div></div>'
    +hbar('Ziskovosť trhu', mineProf(), 1.4, Math.round(mineProf()/1.4*100)+' %', mineProf()>=1?'ok':mineProf()>=0.4?'mid':'bad')
    +'<p class="mute">PC ťaží v noci 10 hodín. Odmena ide do BitMince v KryptoBurze. Grafika sa opotrebuje asi o '+e.wear+' % za noc, viac pri prachu a teple. Najviac sa oplatí počas kryptohorúčok.</p>'
    +'<p>Spolu vyťažené: <b>'+eur(V.mined)+'</b></p><button class="'+(V.mine?'':'p')+'" data-a="minet">'+(V.mine?'Zastaviť ťažbu':'Spustiť ťažbu cez noc')+'</button></div>'; }

// --- presun systému a aplikácií na iný disk ---
function migT(src, t, gb){ const s = Math.min(diskSp(src).r, diskSp(t).w); return Math.max(8, Math.round(gb*1024/s/60*1.4 + 6)); }
function migH(pc, mine){ const src = osDisk(pc), V = v24(), D = pc.disk.filter(x=>!x.b);
  let h = '<div class="v4sub"><div class="v4subh"><b>Presun systému</b><span>Skopíruje WinOS, programy, hry a súbory na iný disk a nastaví z neho štart.</span></div>';
  if (src){ const gb = usedGb(src); h += '<div class="v4mig"><div class="v4dk on">'+SV('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h.01M11 12h6"/>')+'<div><b>'+esc(dd(src).n)+'</b><span>Teraz: '+esc(src.os)+' · '+gbS(gb)+' dát</span></div></div>';
    const T = D.filter(x=>x!==src);
    h += T.length ? T.map(t=>{ const fit = dd(t).gb >= gb + 5; return '<div class="v4arw">↓</div><div class="v4dk">'+SV('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h.01M11 12h6"/>')+'<div><b>'+esc(dd(t).n)+'</b><span>'+dd(t).type+' · '+gbS(dd(t).gb)+(t.os?' · má '+esc(t.os)+' – prepíše sa':'')+'</span></div>'+(fit?'<button data-a="migrun" data-x="'+t.u+'">Presunúť · '+migT(src,t,gb)+' min</button>':'<em class="bad">Málo miesta</em>')+'</div>'; }).join('')
      : '<p class="v4emp">V počítači je len jeden disk. Vlož ďalší disk (napr. rýchlejšie SSD) v Dielni a potom sem.</p>';
    h += '</div><label class="v4chk"><button class="tgl'+(U.mwipe?' on':'')+'" data-a="mwipe" aria-label="Prepínač"><i></i></button>Po presune vymazať pôvodný disk (uvoľní miesto)</label>'; }
  else h += '<p class="v4emp">Počítač nemá disk so systémom.</p>';
  if (mine && V.bk){ const T = D.filter(x=>!x.os); h += '<h4>Obnova z Cloudu</h4><p class="mute">Záloha z '+dshort(V.bk.d)+': '+esc(V.bk.os||'')+', '+Object.keys(V.bk.games||{}).length+' hier.</p>'+(T.length ? T.map(t=>'<button data-a="migrest" data-x="'+t.u+'">Obnoviť na '+esc(dd(t).n)+'</button>').join('') : '<p class="mute">Na obnovu treba prázdny disk bez systému.</p>'); }
  return h+'</div>'; }

// --- noc ---
function v24Night(L, nm){ const V = v24(), pc = myPc(), b = biz(), y = yt();
  if (pc){ pc.dust = Math.min(100, (pc.dust||0) + 0.15); wearPC(pc, 60, 0.2, null, L); }
  if (V.mine && pc){ const e = mineEst(pc); if (!e){ V.mine = 0; L.push('Ťažba sa zastavila – PC nemá funkčnú grafiku alebo zdroj.'); }
    else { S.money -= e.el; const c = cr(); if (c.p.bit > 0) c.h.bit += e.inc / c.p.bit; else S.money += e.inc; V.mined += e.inc; L.push('Ťažba cez noc: '+e.inc.toFixed(2)+' € v BitMinci, elektrina −'+e.el.toFixed(2)+' €.'); wearPC(pc, 600, 0.3, ['gpu','psu','cool'], L); } }
  if (nm){ const c = SUBS.filter(s=>V.sub[s[0]]!=null).reduce((a,s)=>a+s[2],0); if (c){ S.money -= c; L.push('Predplatné: −'+eur(c)+'.'); } }
  if (V.sub.cloud && pc){ const d = osDisk(pc); if (d) V.bk = {d:S.day, os:d.os, apps:jclone(d.apps), games:jclone(d.games), drv:d.drv, fs:jclone(d.fs)}; }
  V.promo = V.promo.filter(p=>p.until >= S.day);
  const on = id => V.promo.find(p=>p.id===id); let offers = 0;
  if (on('letak') && Math.random()<0.6){ genOffer(); offers++; on('letak').n++; }
  if (on('kamosi') && Math.random()<0.55){ genOffer(); offers++; on('kamosi').n++; }
  if (on('radio')){ genOffer(); genOffer(); offers += 2; on('radio').n += 2; if (b.shop && b.emp.predavac){ const x = R(25,70); S.money += x; L.push('Rádio priviedlo do predajne viac ľudí: +'+eur(x)+'.'); } }
  if (on('hladac') && b.esh){ const x = R(25,90); S.money += x; on('hladac').n++; L.push('Reklama vo vyhľadávači: e-shop +'+eur(x)+'.'); }
  if (offers) L.push('Reklama priniesla '+offers+' '+(offers>1?'nové ponuky':'novú ponuku')+'.');
  const mult = (on('tub')?1:0) + (V.sub.tubp?0.3:0);
  if (mult && y.vids.length){ let vv = 0; for (const v of y.vids){ const ag = S.day - v.d, n = v.q*(40 + y.subs*0.25)*Math.max(0.03, 1/(1+ag*0.6))*mult; v.v += n; vv += n; } y.views += vv; y.subs += vv*0.012; if (on('tub')) on('tub').n++; if (vv > 5) L.push('Propagácia na VideoTube: +'+Math.floor(vv)+' zhliadnutí.'); }
  const e = saleEv(), yr = date().getFullYear();
  if (e && V.evm !== e.n+yr){ V.evm = e.n+yr; mail('Komponenty.sk – akcie', e.n+': všetko o '+Math.round((1-e.f)*100)+' % lacnejšie', 'Dobrý deň,\n\nzačína '+e.n+'! Do '+e.b+'. '+(e.m+1)+'. máte všetky diely o '+Math.round((1-e.f)*100)+' % lacnejšie a k tomu každý deň nové Akcie dňa.\n\nTím Komponenty.sk');
    mail('Parník', e.n+' v Parníku', 'Hry sú teraz až o '+Math.round((1-e.g)*100)+' % lacnejšie. Pozri kartu Výpredaj.'); L.push('Začína '+e.n+' – zľavy v E-shope aj v Parníku.'); }
  if (S.day >= V.nextCpn){ const k = Math.random()<0.4 ? null : pick(['cpu','gpu','ram','disk','mon','psu']), f = k ? pick([0.75,0.8]) : 0.85;
    V.cpn = {k, f, until:S.day+2}; V.nextCpn = S.day + (V.sub.prem ? R(10,16) : R(18,30));
    mail('Komponenty.sk – obchod','Akcia len pre teba: −'+Math.round((1-f)*100)+' %','Ahoj Michal,\n\nďakujeme, že u nás nakupuješ. Na 3 dni máš zľavu '+Math.round((1-f)*100)+' % '+(k?'na '+KN[k].toLowerCase():'na všetky diely')+'. Zľava sa započíta automaticky v E-shope.\n\nTím Komponenty.sk'); }
}

const V24A = {
  bmtab(x){ U.bt = x; render(); },
  bres(x){ v24().br = +x; render(); }, bqual(x){ v24().bq = +x; render(); },
  btest(k){ const pc = curPc(), t = BTS[k]; if (!pc || !t) return; if (k!=='diag' && k!=='disk' && boot(pc).st!=='desk') return toast('PC musí byť zapnutý so systémom.');
    const ph = {cpu:['Výpočty jedného jadra','Všetky jadrá – kompresia','Šifrovanie AES','Fyzikálna simulácia'], ram:['Zápis do pamäte','Čítanie','Kopírovanie','Hľadanie chýb'], disk:['Sekvenčné čítanie','Sekvenčný zápis','Náhodné 4K čítanie','Náhodný 4K zápis'], stress:['Zahrievanie','Plná záťaž CPU','Plná záťaž GPU','CPU + GPU naraz'], diag:['Procesor a doska','Pamäť RAM','Grafika','Disky – SMART','Zdroj a chladenie']}[k];
    runTask({title:t[0], min:t[1], line:p=>ph[Math.min(ph.length-1, Math.floor(p*ph.length))]+(k==='stress' && temps(pc) ? '  ·  CPU '+Math.round(34+(temps(pc).cpu-34)*Math.min(1,p*1.6))+' °C' : ''), done:()=>{
      pc.bt = pc.bt||{}; const r = btRes(pc, k); pc.bt[k] = Object.assign({d:S.day}, r);
      if (k==='stress') wearPC(pc, 15, 3); if (k==='diag') pc.diag = S.day; U.bt = k==='diag' ? 'hp' : 'test'; if (U.app!=='bench') openWin('bench'); render(); }}); },
  bsvc(k){ const pc = curPc(); if (!pc) return; const c = {cool:[8,20,'Servis chladiča'], gpu:[18,40,'Servis grafiky']}[k], p = pc[k]; if (!c || !p || p.b) return; if (S.money < c[0]) return toast('Nemáš dosť peňazí.');
    runTask({title:c[2], min:c[1], line:p2=>p2<0.5?'Rozoberám a čistím…':'Mažem a skladám…', done:()=>{ S.money -= c[0]; p.hp = k==='cool' ? Math.min(100, hpOf(p)+45) : Math.min(92, Math.max(hpOf(p), Math.min(92, hpOf(p)+22))); note(dd(p).n+': zdravie '+Math.round(p.hp)+' %.'); }}); },
  buyg2(id){ const g = GM.find(x=>x.id==id), p = gPrice(g); if (S.money < p) return toast('Nemáš dosť peňazí.'); if (!spaceOk(g)) return toast('Na disku nie je miesto.'); S.money -= p; S.dl[id] = 0; toast(p ? 'Kúpené za '+eur(p)+' – sťahuje sa.' : 'Pridané do knižnice – sťahuje sa.'); render(); },
  pkt(x){ U.pkt = x; render(); },
  pkfree(){ const V = v24(), g = gotm(); if (!g || !V.sub.pplus || V.free[ym()]) return; if (!spaceOk(g)) return toast('Na disku nie je miesto.'); V.free[ym()] = 1; S.dl[g.id] = 0; toast(g.n+' je tvoja – sťahuje sa.'); render(); },
  pkdel(id){ const d = myDisk(), g = GM.find(x=>x.id==id); if (!d || !d.games || !d.games[id]) return; delete d.games[id]; toast(g.n+' odinštalovaná – uvoľnené '+g.gb+' GB.'); render(); },
  subon(id){ const V = v24(), s = SUBS.find(x=>x[0]===id); if (!s || V.sub[id]!=null) return; const p = saleEv() ? 1 : s[2]; if (S.money < p) return toast('Nemáš dosť peňazí.'); S.money -= p; V.sub[id] = S.day; note('Predplatné '+s[1]+' aktivované ('+eur(p)+').'); render(); },
  suboff(id){ const V = v24(); delete V.sub[id]; toast('Predplatné zrušené.'); render(); },
  promobuy(id){ const V = v24(), p = PROMO.find(x=>x[0]===id); if (!p || promoOk(p) || V.promo.some(a=>a.id===id && a.until>=S.day)) return; if (S.money < p[2]) return toast('Nemáš dosť peňazí.');
    S.money -= p[2]; V.promo.push({id, until:S.day+p[3]-1, n:0}); note('Kampaň „'+p[1]+'“ beží '+p[3]+' dní.'); beep(SND.cash); render(); },
  minet(){ const V = v24(); V.mine = V.mine ? 0 : 1; toast(V.mine ? 'Ťažba pobeží každú noc.' : 'Ťažba zastavená.'); render(); },
  mwipe(){ U.mwipe = !U.mwipe; render(); },
  migrun(u){ const pc = curPc(), src = pc && osDisk(pc), t = pc && pc.disk.find(x=>x.u==u && !x.b); if (!src || !t || t===src) return; const gb = usedGb(src); if (dd(t).gb < gb + 5) return toast('Na cieľovom disku nie je miesto.'); const wipe = !!U.mwipe, m = migT(src, t, gb);
    runTask({title:'Presun systému na '+dd(t).n, min:m, line:p=>(p<0.15?'Pripravujem oddiely':p<0.85?'Kopírujem '+gbS(gb*Math.min(1,(p-0.15)/0.7))+' / '+gbS(gb):'Nastavujem štart z nového disku'), done:()=>{
      for (const k of ['os','apps','games','drv','vir','fs']) t[k] = jclone(src[k]); pc.bootU = t.u;
      if (wipe){ src.os = null; src.apps = {}; src.games = {}; src.drv = null; src.vir = 0; src.fs = null; }
      note('Systém presunutý na '+dd(t).n+'. Štart bude '+(dd(t).spd > dd(src).spd ? 'rýchlejší.' : 'rovnaký alebo pomalší.')); }}); },
  migrest(u){ const pc = myPc(), V = v24(), t = pc && pc.disk.find(x=>x.u==u && !x.b), bk = V.bk; if (!t || !bk) return; const gb = 20 + Object.keys(bk.games||{}).reduce((a,id)=>a+(GM.find(x=>x.id==id)||{gb:0}).gb,0);
    if (dd(t).gb < gb + 5) return toast('Záloha sa na tento disk nezmestí.'); const m = Math.round(15 + gb*1024/(NET[S.net][0]/8*0.9)/60/3);
    runTask({title:'Obnova z Cloudu', min:Math.min(600, m), line:p=>'Sťahujem zálohu '+gbS(gb*p)+' / '+gbS(gb), done:()=>{ t.os = bk.os; t.apps = jclone(bk.apps)||{}; t.games = jclone(bk.games)||{}; t.drv = bk.drv; t.fs = jclone(bk.fs); t.vir = 0; pc.bootU = t.u; note('Systém obnovený zo zálohy.'); }}); }
};

// nové aplikácie
Object.assign(ICO, {pred:'<path d="M4 7h16v10H4z"/><path d="M4 11h16M8 15h3"/>', promo:'<path d="M3 10v4h3l6 4V6L6 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>', mine:'<path d="M14 4l6 6-3 1-3-3-1-3zM13 8L4 17l3 3 9-9"/>', mig:'<rect x="2" y="4" width="8" height="6" rx="1"/><rect x="14" y="14" width="8" height="6" rx="1"/><path d="M6 10v4a3 3 0 0 0 3 3h5M12 15l2 2-2 2"/>'});
DA.push(['pred','Predplatné','#e84393'], ['promo','Reklama','#f39c12'], ['mine','Ťažba','#c0392b'], ['mig','Presun systému','#0984e3']);
Object.assign(TITLE, {pred:'Predplatné', promo:'Reklama a propagácia', mine:'Ťažba kryptomien', mig:'Presun systému a aplikácií', bench:'3D Mark – benchmark a diagnostika'});
CATS.unshift(['deal','🔥 Akcie']);
const GEN24 = {tank:'Akcia · tanky', hokej:'Šport · hokej', drak:'RPG · fantasy', zombi:'Horor · prežitie', velke:'Akcia · otvorený svet', formula:'Preteky · F1', kamion:'Simulátor · kamióny', arena:'Akcia · battle royale', fu18:'Šport · futbal', ticha:'Horor', koruna:'RPG · stredovek', hviezd:'Sci-fi · vesmír', kamion2:'Simulátor · kamióny', bloky:'Logická hra'};
Object.assign(GCOV, {tank:'vojna', hokej:'futbal', drak:'rytier', zombi:'horor', velke:'mesto', formula:'zavody', kamion:'zavody', arena:'vojna', fu18:'futbal', ticha:'horor', koruna:'rytier', hviezd:'mesto', kamion2:'zavody'});

// ---------- akcie ----------
const A = {
  tab(v){ if (v==='spanok') return sheet(sleepH()); U.v = v; U.app = null; U.mob = null; render(); scrollTo(0,0); },
  sleep(x){ closeSheet(); sleep(+x||1); },
  sleepmenu(){ sheet(sleepH()); },
  walkok(){ const w = S.walk, o = w && offerById(w.id); if (!o || o.state) return; o.fee = w.cur; w.log.push({me:1,t:'Dobre, beriem to.'}); w.log.push({me:0,t:'Super, ďakujem! Tu je počítač.'}); accept(o.id); beep(SND.cash); },
  walkno(){ const w = S.walk, o = w && offerById(w.id); if (!o) return; o.state = 'dec'; w.end = 1; w.log.push({me:1,t:'Prepáčte, teraz to nestíham.'}); w.log.push({me:0,t:'Nevadí, dovidenia.'}); render(); },
  walkask(x){ walkAsk(+x); },
  walkx(){ S.walk = null; render(); },
  mgstart(){ if (!act(15)) return; U.mg = {t0:Date.now(), sc:0, c:R(0,8)}; clearInterval(U.mgi);
    U.mgi = setInterval(()=>{ const g = U.mg; if (!g){ clearInterval(U.mgi); return; } const left = 15-(Date.now()-g.t0)/1000; const e = document.getElementById('mgt'); if (e) e.textContent = Math.max(0,Math.ceil(left))+' s';
      if (left<=0){ clearInterval(U.mgi); g.done = 1; S.web = S.web||{}; if (g.sc > (S.web.best||0)) S.web.best = g.sc; render(); } }, 200); render(); },
  mgtap(x){ const g = U.mg; if (!g || g.done) return; if (+x===g.c){ g.sc++; let n; do n = R(0,8); while(n===g.c); g.c = n; } else g.sc = Math.max(0, g.sc-1); render(); },
  mgend(){ U.mg = null; render(); },
  kspin(b){ b = +b; if (S.money < b) return toast('Nemáš dosť peňazí.'); if (!act(2)) return; S.web = S.web||{};
    const r = [slotSym(), slotSym(), slotSym()]; let w = 0;
    if (r[0]===r[1] && r[1]===r[2]) w = b*SPAY[r[0]]; else if (r.filter(x=>x==='🍒').length===2) w = b;
    S.money += w - b; S.web.gamb = (S.web.gamb||0) + w - b; U.slot = {r, w, t:Date.now()}; if (w>b) beep(SND.cash); render(); setTimeout(()=>{ if (U.slot && Date.now()-U.slot.t>=880) render(); }, 920); },
  bzd(x){ U.bzd = x ? +x : null; render(); },
  bzc(x){ U.bzc = x; render(); },
  fin(){ sheet(finH()); },
  newyear(y){ sheet('<h3>Nová hra od roku '+y+'?</h3><p>Súčasná hra sa prepíše. Ak si ju chceš nechať, najprv si skopíruj zálohu v Nastaveniach hry.</p><div class="row"><button class="r" data-a="newyear2" data-x="'+y+'">Začať od '+y+'</button><button data-a="fin">Späť</button></div>'); },
  newyear2(y){ newYear(+y); },
  tnext(){ S.tut++; render(); },
  iapp(x){ instApp(x); },
  bzbuy(x){ bzBuy(x); },
  ofj(x){ U.ofj = +x; U.of = {}; render(); },
  of(k, v){ U.of = U.of||{}; U.of[k] = v; render(); },
  ofsend(){ ofSend(); },
  video(){ doVideo(); },
  tt(x){ U.tt = x; render(); },
  spost(k){ const so = soc(); if (so.last===S.day) return; if (!act(10)) return; const p = SPOST.find(x=>x[0]===k); const gain = R(1,4) + Math.max(0, Math.floor(S.rep/3));
    so.last = S.day; so.fol += gain; so.posts.push({k, t:p[2], d:S.day, l:R(4,10) + Math.round(so.fol*0.4)}); so.posts = so.posts.slice(-20); toast('Príspevok zverejnený: +'+gain+' sledujúcich'); render(); },
  stream(){ doStream(); },
  cbuy(k, a){ a = +a; if (S.money < a) return toast('Nemáš dosť peňazí.'); const c = cr(); S.money -= a; c.h[k] += a / c.p[k]; toast('Kúpené '+COIN[k]+' za '+eur(a)); render(); },
  csell(k){ const c = cr(); const v = Math.round(c.h[k]*c.p[k]); if (!c.h[k]) return; S.money += v; c.h[k] = 0; toast('Predané za '+eur(v)); render(); },
  open(x){ const b = biz(); const cost = x==='shop'?3000:900; if (S.money < cost) return toast('Nemáš dosť peňazí ('+eur(cost)+').'); S.money -= cost; b[x] = 1; toast(x==='shop'?'Predajňa otvorená! Zamestnaj predavača.':'E-shop spustený!'); render(); },
  hire(k){ biz().emp[k] = 1; toast(EMP[k][0]+' zamestnaný.'); render(); },
  fire(k){ biz().emp[k] = 0; toast(EMP[k][0]+' prepustený.'); render(); },
  pw(x){ S.pw = x; render(); },
  toff(){ S.tutOff = 1; render(); },
  tuton(){ S.tutOff = 0; if (S.tut >= TUT.length) S.tut = 0; render(); },
  tmore(){ const t = TUT[S.tut]; sheet('<h3>'+esc(t.t)+'</h3><p>'+esc(t.d)+'</p>'+t.x+'<div class="row">'+(t.man?'<button class="p" data-a="tnext2">Ďalej</button>':'')+'<button data-a="close">Rozumiem</button></div>'); },
  tnext2(){ closeSheet(); S.tut++; render(); },
  guide(){ sheet(GUIDE); },
  close: closeSheet,
  bench(id){ S.tf.bench = 1; clearTimeout(U.at); U.anim = 0; U.bios = 0; U.pc = +id; U.v = 'bench'; U.scr = null; U.inst = 0; U.seeBroken = 0; render(); scrollTo(0,0); },
  mybench(){ const p = myPc(); p.onBench = 1; U.pc = p.id; U.v='bench'; render(); },
  newpc(){ const p = newPC('Zostava #'+(S.pcs.filter(x=>x.own==='stock').length+1),'stock'); A.bench(p.id); },
  slot(k){ S.tf.slot = 1; slotSheet(k); },
  ins(_, u){ asmStart('in', null, +u); },
  rm(k, u){ asmStart('out', k, +u); },
  asmstep(i){ asmStep(i, U.el); },
  asmcancel(){ U.asm = null; closeSheet(); },
  fastasm(){ S.fast = !S.fast; sheet(settingsH()); },
  clean(){ const pc = pcById(U.pc); if (!S.tools.vzduch) return toast('Potrebuješ stlačený vzduch (E-shop → Náradie).'); if (!pc.case) return; if (S.min+20 > 23*60) return toast('Je neskoro.'); useTool('vzduch'); runTask({title:'Čistenie od prachu', min:20, lines:['Vyfukujem prach z chladiča…','Čistím ventilátory grafiky…','Čistím zdroj…','Vysávam dno skrinky…'], done:()=>{ U.dusted = pc.dust; pc.dust = 0; toast('Vyčistené. Prach je preč.'); }}); },
  paste(){ const pc = pcById(U.pc); if (!pc.cpu) return toast('Najprv vlož procesor.'); if (pc.cool) return toast('Pastu nanášaš na procesor, keď je chladič dole.'); if (!S.tools.pasta) return toast('Nemáš teplovodivú pastu.'); if (!act(5)) return; useTool('pasta'); pc.paste = 1; toast('Pasta nanesená. Teraz vlož chladič.'); render(); },
  power(go){ const pc = pcById(U.pc); if (!go && U.v==='bench' && pc.case && pc.psu && !pc.psu.b){ U.spin = 1; render(); beep([[180,0.25],[240,0.2]]); return setTimeout(()=>{ U.spin = 0; A.power(1); }, 1100); } if (!act(2)) return; S.tf.power = 1; const r = boot(pc); U.seeBroken = S.tools.postkarta && r.part ? r.part : 0;
    if (pc.own==='me' && r.st==='desk'){ pc.onBench = 0; U.v='moj'; toast('Tvoj PC funguje a je späť na stole!'); return render(); }
    U.scr = r; U.v = 'screen'; U.W = U.W||{}; U.W['pc'+pc.id] = []; U.app = null; U.bios = 0; U.anim = 'post'; render(); scrollTo(0,0); bootSound(r); animBoot(pc, r); },
  bios(){ U.anim = 0; U.bios = 'main'; clearTimeout(U.at); render(); },
  btab(x){ U.bios = x; render(); },
  oc(x){ pcById(U.pc).oc = +x; render(); },
  xmp(){ const pc = pcById(U.pc); pc.xmp = !pc.xmp; render(); },
  bootu(x){ pcById(U.pc).bootU = +x; render(); },
  bexit(){ const pc = pcById(U.pc); U.bios = 0; U.scr = boot(pc); U.anim = 'post'; render(); animBoot(pc, U.scr); },
  instos(){ const pc = pcById(U.pc)||myPc(); if (!S.tools.usb) return toast('Potrebuješ Inštalačný USB kľúč (E-shop → Náradie).'); const d = pc.disk.find(x=>!x.b); const t = Math.round(30 + 70/Math.sqrt(dd(d).spd)); if (!act(t)) return; d.os = osName(); d.vir = 0; d.games = {}; d.apps = {}; d.drv = null; U.inst = 1; U.instT = t; U.instDone = 0; U.anim = 0; render(); instAnim(); clearTimeout(U.at); U.at = setTimeout(()=>{ U.instDone = 1; render(); }, 4500); },
  instok(){ U.inst = 0; const pc = pcById(U.pc); U.scr = boot(pc); U.anim = 'post'; render(); animBoot(pc, U.scr); },
  door(){ const n = S.offers.filter(o=>!o.state && o.exp>=S.day).length; if (n) { U.v='moj'; openWin('mail'); S.tf.mail = 1; toast('Nové ponuky nájdeš v Pošte a Správach.'); } else toast(S.jobs.some(j=>j.wait)?'Zákazník príde zajtra ráno.':'Pred dverami nikto nie je.'); render(); },
  gobench(){ const b = S.pcs.filter(p=>p.own!=='me' || p.onBench); if (b.length===1) return A.bench(b[0].id); toast(b.length?'Vyber počítač zo zoznamu nižšie.':'Na stole nič nie je. Prijmi zákazku alebo začni novú zostavu.'); },
  gset(){ sheet(settingsH()); },
  mute(){ S.mute = !S.mute; save(); sheet(settingsH()); },
  newgame(){ sheet('<h3>Začať novú hru?</h3><p>Súčasná hra sa vymaže. Ak si ju chceš nechať, najprv si skopíruj zálohu.</p><div class="row"><button class="r" data-a="newgame2">Áno, nová hra</button><button data-a="gset">Späť</button></div>'); },
  newgame2(){ fresh(); U.W = {}; U.v='dielna'; U.pc=null; closeSheet(); render(); toast('Nová hra začala.'); },
  copysave(){ const t = $('#savecode'); try{ navigator.clipboard.writeText(t.value).then(()=>toast('Kód skopírovaný.'), ()=>{ t.select(); toast('Označ a skopíruj kód ručne.'); }); }catch(e){ t.select(); } },
  loadsave(){ try{ const j = JSON.parse(decodeURIComponent(escape(atob($('#loadcode').value.trim())))); if (!j.pcs || j.day==null) throw 0; S = j; U.W = {}; U.v='dielna'; U.pc=null; closeSheet(); render(); toast('Hra obnovená.'); }catch(e){ toast('Kód zálohy je neplatný.'); } },
  start(){ U.start = !U.start; render(); },
  shutdown(){ U.start = 0; wins().length = 0; U.app = null; if (U.v==='moj'){ toast('Svoj PC nechávaš zapnutý – je to tvoja kancelária.'); return render(); } A.bench(U.pc); },
  app(x){ U.start = 0; if (!x){ const t = wTop(); return t ? A.wclose(t.a) : render(); } if (x==='mail') S.tf.mail = 1; if (x==='shop') S.tf.shop = 1; openWin(x); render(); },
  wclose(a){ U.start = 0; winAnimOut(a, 'wout', ()=>{ const W = wins(); const i = W.findIndex(w=>w.a===a); if (i>=0) W.splice(i,1); resetAppState(a); syncApp(); }); },
  wmin(a){ U.start = 0; winAnimOut(a, 'wmin', ()=>{ const w = wins().find(w=>w.a===a); if (w) w.min = 1; syncApp(); }); },
  wmax(a){ const w = wins().find(w=>w.a===a); if (w){ w.max = !w.max; U.wAnim = {a, k:'max'}; } render(); },
  wtask(a){ U.start = 0; const w = wins().find(w=>w.a===a); if (w && w===wTop()) return A.wmin(a); openWin(a); render(); },
  setp(x){ U.setp = x || null; render(); },
  wp(x){ uiS().wp = x; render(); },
  uac(x){ uiS().ac = x; render(); },
  theme(x){ uiS().dark = +x; render(); },
  night(){ S.night = !S.night; render(); },
  res(x){ S.res = x || null; toast(x ? 'Rozlíšenie '+x : 'Natívne rozlíšenie'); render(); },
  sndt(){ S.mute = !S.mute; render(); },
  vol(x){ S.vol = +x; render(); beep(SND.ok); },
  fw(){ S.fw = S.fw===0 ? 1 : 0; render(); },
  upd(){ U.updChk = 1; render(); setTimeout(()=>{ U.updChk = 2; render(); }, 1800); },
  speedt(){ if (U.spd==='run') return; U.spd = 'run'; render(); const m = NET[S.net][0];
    setTimeout(()=>{ U.spd = {d:Math.round(m*(0.86+Math.random()*0.12)*10)/10, u:Math.round(m*(m>=300?0.9:0.2)*(0.85+Math.random()*0.1)*10)/10, p:R(4, m>=100?14:32)}; render(); }, 2800); },
  mob(x){ if (x==='mail') S.tf.mail = 1; U.mob = U.mob===x ? null : x; U.mailOpen=null; U.chat=null; render(); },
  avscan(){ const pc = curPc(); const d = osDisk(pc); const n = d.vir||0, tot = 120000 + R(0,90000);
    runTask({title:'Antivírus – úplná kontrola', min:15+Math.round(20/dd(d).spd), line:p=>FILES[Math.floor(p*40)%FILES.length]+'  ·  '+Math.floor(p*tot).toLocaleString('sk')+' súborov  ·  hrozby: '+Math.floor(p*n), done:()=>{ U.scanned = pc.id; if (n) beep(SND.err); }}); },
  avclean(){ const pc = curPc(); const d = osDisk(pc); const n = d.vir;
    runTask({title:'Odstraňujem hrozby', min:10+n*4, line:p=>'Do karantény: '+THREATS[(Math.floor(p*n)*5+n)%THREATS.length]+'  ('+Math.min(n,Math.floor(p*n)+1)+'/'+n+')', done:()=>{ d.vir = 0; S.tf.av = 1; toast('Všetky hrozby odstránené.'); }}); },
  brun(){ const pc = curPc(); const T = temps(pc); const base = Math.max(5, Math.round(gpuScore(pc)/3)), ph = ['Grafický test 1 – Les','Grafický test 2 – Mesto','Test procesora – fyzika','Kombinovaný test'];
    runTask({title:'3D Mark Lite', min:10, line:p=>ph[Math.min(3,Math.floor(p*4))]+'  ·  '+Math.max(1,Math.round(base*(0.75+Math.random()*0.5)*(p>0.5&&p<0.75?0.8:1)))+' FPS', done:()=>{ U.bres = {pc:pc.id, off: need(pc) > dd(pc.psu).w, hot: T && T.cpu > 90, pts: points(pc)}; pc.bench = U.bres.pts; }}); },
  cat(x){ U.cat = x; U.brand='all'; U.sock=''; U.rt=''; render(); },
  site(x){ U.site = x || null; render(); },
  info(k, i){ const d = DB[k][i]; sheet('<h3>'+esc(d.n)+'</h3><p class="mute">'+(d.br||KN[k])+' · cena '+eur(buyPrice(d))+'</p>'+partInfo(d)+'<button data-a="close">Zavrieť</button>'); },
  add(k, i){ if (k==='tool'){ const t = TL[i]; U.cart.push({t:i, n:t.n, p:t.pr}); } else { const d = DB[k][i]; U.cart.push({k, i:+i, n:d.n, p:buyPrice(d)}); } toast('Pridané do košíka'); render(); },
  cartclear(){ U.cart = []; render(); },
  cart(){ const tot = U.cart.reduce((a,c)=>a+c.p,0); if (!U.cart.length) return closeSheet();
    sheet('<h3>Košík</h3><div class="list">'+U.cart.map((c,i)=>'<div class="it"><div>'+esc(c.n)+'<br><span class="mute">'+eur(c.p)+'</span></div><button data-a="cartrm" data-x="'+i+'">Odobrať</button></div>').join('')+'</div><p>Spolu <b>'+eur(tot)+'</b> · máš '+eur(S.money)+'</p><div class="skipg"><button class="p" data-a="order2" data-x="0"><b>Doručiť ráno</b><span>zadarmo</span></button><button data-a="order2" data-x="1"><b>Expres o 2 hodiny</b><span>+15 €</span></button><button data-a="order2" data-x="2"><b>Vyzdvihnúť hneď</b><span>+10 % ('+eur(Math.round(tot*1.1))+'), 45 min</span></button></div><div class="row"><button data-a="cartclear2">Vyprázdniť</button><button data-a="close">Späť do obchodu</button></div>'); },
  cartrm(i){ U.cart.splice(+i,1); render(); A.cart(); },
  cartclear2(){ U.cart = []; closeSheet(); render(); },
  order2(x){ closeSheet(); A.order(x); },
  order(ex){ if (ex==='2'){ const tot = Math.round(U.cart.reduce((a,c)=>a+c.p,0)*1.1); if (tot > S.money) return toast('Nemáš dosť peňazí.'); if (S.min+45 > 23*60) return toast('Predajňa je už zatvorená.'); const items = U.cart.map(c=>c.t?{t:c.t}:{k:c.k,i:c.i,p:Math.round(c.p*1.1)}); U.cart = [];
      runTask({title:'Cesta do predajne Komponenty.sk', min:45, lines:['Cestujem do mesta…','Hľadám tovar v regáloch…','Platím pri pokladni…','Cesta späť do dielne…'], done:()=>{ S.money -= tot; S.spent += tot; deliver({items}); }}); return; }
    const tot = U.cart.reduce((a,c)=>a+c.p,0) + (ex==='1'?15:0); if (tot > S.money) return toast('Nemáš dosť peňazí.');
    if (ex==='1' && S.min > 20*60) return toast('Expres už dnes nestihne prísť.');
    S.money -= tot; S.spent += tot; S.orders.push({items:U.cart.map(c=>c.t?{t:c.t}:{k:c.k,i:c.i,p:c.p}), d: ex==='1'?S.day:S.day+1, mn: ex==='1'?S.min+120:0}); U.cart = []; toast(ex==='1'?'Kuriér príde o 2 hodiny.':'Objednané – príde zajtra ráno.'); render(); },
  askdisc(){ S.discAsk = S.day+1; mail('Ja','Žiadosť o servisnú zľavu','Dobrý deň, mám malý servis počítačov a nakupujem u vás pravidelne. Dali by ste mi servisnú zľavu?'); S.mail[0].read=1; toast('E-mail odoslaný. Odpoveď príde zajtra.'); render(); },
  mailopen(x){ U.mailOpen = x ? +x : null; render(); },
  chatopen(x){ U.chat = x || null; render(); },
  acc(id, when){ accept(+id, when); },
  dec(id){ decline(+id); },
  hand(id){ handOver(+id); },
  giveup(id){ sheet('<h3>Vzdať zákazku?</h3><p>Zákazník si PC odnesie a reputácia klesne o 2.</p><div class="row"><button class="r" data-a="giveup2" data-x="'+id+'">Vzdať</button><button data-a="close">Späť</button></div>'); },
  giveup2(id){ giveUp(+id); },
  sell(){ const pc = pcById(U.pc); if (pc.sale){ pc.sale = 0; return render(); } const r = boot(pc); if (r.st!=='desk') return toast('Na predaj musí PC fungovať aj so systémom.'); if (need(pc) > dd(pc.psu).w) return toast('Zdroj je na túto zostavu slabý.');
    const p = Math.round(pcValue(pc)*1.18 + 40); pc.sale = p; toast('Inzerát pridaný za '+eur(p)+'.'); render(); },
  repair(_, u){ repairPart(+u); },
  rma(_, u){ const p = S.inv.find(x=>x.u==u); if (!p) return; S.money += p.paid||0; S.inv = S.inv.filter(x=>x!==p); beep(SND.cash); sheet('<h3>Reklamácia uznaná</h3><p>Komponenty.sk ti vrátili <b>'+eur(p.paid||0)+'</b> za '+esc(dd(p).n)+'.</p><button data-a="close">OK</button>'); render(); },
  money(sign){ const v = Math.round(+(document.getElementById('monv')||{}).value || 0); if (!v) return toast('Zadaj sumu.'); S.money += sign==='-' ? -v : v; save(); render(); sheet(settingsH()); toast((sign==='-'?'Odobraté ':'Pridané ')+eur(v)); },
  list(_, u){ listSheet(+u); },
  list2(u, pr){ const p = S.inv.find(x=>x.u==u); p.list = +pr || 0; closeSheet(); toast(p.list ? 'Vystavené v e-shope za '+eur(p.list) : 'Stiahnuté z predaja.'); render(); },
  sellpart(_, u){ const p = S.inv.find(x=>x.u==u); if (!p.b) S.money += Math.round(price(dd(p))*0.5); S.inv = S.inv.filter(x=>x!==p); render(); },
  setmon(_, u){ const p = S.inv.find(x=>x.u==u); S.inv = S.inv.filter(x=>x!==p); S.inv.push(S.mon); S.mon = p; S.hz = 60; S.res = null; toast('Monitor pripojený. Nastav Hz v Nastaveniach.'); render(); },
  hz(x){ S.hz = +x; render(); },
  net(i){ S.net = +i; toast('Internet zmenený. Platíš od ďalšieho mesiaca.'); render(); },
  buyg(id){ const g = GM.find(x=>x.id==id), d = myDisk(); if (S.money < g.pr) return toast('Nemáš dosť peňazí.'); if (!spaceOk(g)) return toast('Na disku nie je miesto.'); S.money -= g.pr; S.dl[id] = 0; render(); },
  warez(id){ const g = GM.find(x=>x.id==id); if (!spaceOk(g)) return toast('Na disku nie je miesto.'); S.dl[id] = 0; if (Math.random() < ((myDisk().apps||{}).avpro ? 0.08 : 0.45)){ myDisk().vir = (myDisk().vir||0) + R(3,8); } toast('Sťahuješ z warezu… dúfaj, že bez vírusov.'); render(); },
  dlwait(id){ const g = GM.find(x=>x.id==id); const gbMin = NET[S.net][0]/8/1024*60; const m = Math.max(1, Math.ceil((g.gb - S.dl[id])/gbMin)); const mm = Math.min(m, 23*60 - S.min); if (mm < 1) return toast('Je neskoro, sťahovanie pobeží cez noc.'); const st = S.dl[id];
    runTask({title:'Sťahovanie: '+g.n, min:mm, line:p=>{ const v = Math.min(g.gb, st + gbMin*mm*p); return v.toFixed(1)+' / '+g.gb+' GB  ·  '+(NET[S.net][0]/8*0.92).toFixed(1)+' MB/s'; }, done:()=>{}}); },
  play(id){ const g = GM.find(x=>x.id==id); const pc = myPc(); const f = fps(pc,g,true);
    runTask({title:'Hráš: '+g.n, min:60, line:p=>'FPS: '+Math.max(1,Math.round(f*(0.85+Math.random()*0.3)))+'  ·  '+Math.floor(p*60)+' min', done:()=>sheet('<div class="pk playres">'+gameCov(g)+'<div><h3>'+g.n+'</h3><span class="pkg2">'+gGenre(g)+'</span></div></div><p>Hodinu si si zahral.</p><p>Priemer: <b>'+f+' FPS</b> '+(f<30?'– seká sa to, PC na túto hru nestačí.':f<60?'– hrateľné.':'– plynulé!')+'</p><button data-a="close">OK</button>')}); }
};
A.sell = () => A.pcsale(U.pc);
if (A.ramswap) throw new Error('Akcia už existuje: ramswap');
A.ramswap = (_, u) => { const pc = pcById(U.pc), p = S.inv.find(x=>x.u==u); if (!pc || !p || !ramSwapOk(pc, p)) return;
  if (!act(SLOT_MIN.ram, 'tool')) return; const old = pc.ram; pc.ram = []; S.inv.push(...old); closeSheet();
  toast('Vybraté: '+old.map(x=>dd(x).n).join(', ')+' – teraz vlož novú RAM.'); asmStart('in', 'ram', p.u); render(); };
for (const k in SPA){ if (A[k]) throw new Error('Akcia už existuje: '+k); A[k] = SPA[k]; }
for (const k in HWA){ if (A[k]) throw new Error('Akcia už existuje: '+k); A[k] = HWA[k]; }
for (const k in OSA){ if (A[k]) throw new Error('Akcia už existuje: '+k); A[k] = OSA[k]; }
for (const k in V24A){ if (A[k]) throw new Error('Akcia už existuje: '+k); A[k] = V24A[k]; }
{ const _wz = A.warez; A.warez = (id) => { const d = myDisk(), v0 = d ? (d.vir||0) : 0; _wz(id); if (!d || S.dl[id]==null) return; const g = GM.find(x=>x.id==id), f = fsx(d, myPc());
    if (updBehind(myPc(), d) >= 3 && d.vir===v0 && Math.random() < 0.15) d.vir = (d.vir||0) + R(2,5);
    f.dl.unshift({n:g.n.replace(/[^A-Za-z0-9]+/g,'_')+'_crack_setup.exe', gb:0.05, t:'exe', d:S.day, vir:d.vir>v0?1:0}); };
  const _ia = A.iapp; A.iapp = (x) => { const t0 = U.task; _ia(x); if (U.task && U.task!==t0){ const pc = curPc(), a = APPS.find(z=>z.id===x); fsx(osDisk(pc), pc).dl.unshift({n:a.n.replace(/[^A-Za-z0-9]+/g,'_')+'_setup.exe', gb:Math.min(0.4, a.gb*0.15), t:'exe', d:S.day}); } };
  const _io = A.instos; A.instos = () => { const pc = pcById(U.pc)||myPc(), d = pc && pc.disk.find(x=>!x.b); _io(); if (d && U.inst && !U.instDone) fsx(d, pc, true); }; }
// ---------- verzia 25: bazár 2.0, sklad 2.0, poruchy pri zákazkách, grafika a animácie ----------
function v25(){ S.v25 = S.v25 || {}; const V = S.v25; V.sel = V.sel||{}; V.rev = V.rev||{}; V.my = V.my||[]; V.ph = V.ph||{}; V.ship = V.ship||[]; V.toRate = V.toRate||[]; V.rpt = V.rpt||[]; V.ban = V.ban||{}; V.cmp = V.cmp||[]; V.me = V.me||{r:0, n:0}; V.shopLog = V.shopLog||[]; V.bzLog = V.bzLog||[]; return V; }
const fairUsed = (p, st) => { const base = price(dd(p)); return Math.max(3, Math.round(base * ((st||(p.b?'parts':'ok'))==='parts' ? 0.18 : (0.42 + 0.22*hpOf(p)/100)))); };
const chanOf = p => p.ad ? 'ad' : p.sp ? 'shop' : p.list ? 'esh' : '';
function unlistPart(p){ if (!p) return; const V = v25(); if (p.ad){ V.my = V.my.filter(a=>a.id!==p.ad); delete V.ph[p.ad]; } delete p.ad; delete p.sp; delete p.vyp; p.list = 0; }
const stars = (v, cls) => { const r = Math.round(v*2)/2; let h = ''; for (let i=1;i<=5;i++) h += '<i class="'+(r>=i?'f':r>=i-0.5?'h':'')+'">★</i>'; return '<span class="v5st'+(cls?' '+cls:'')+'">'+h+'</span>'; };

// --- predajcovia na Bazári: hodnotenie, podvodníci ---
const BZSCAM = ['Novy_predajca_8821','tech_deals_sk','Predam_lacno24','Marian.K.1999','gpu_outlet_eu','PC_Diely_Vypredaj','Kristina.M88','Lacne_grafiky'];
const BZSCLOC = ['Bratislava','Žilina','Nitra','Nemecko (zahraničie)','Praha (CZ)','Budapešť (HU)'];
const BZSCNOTE = ['Úplne nová, ešte v fólii. Predávam lebo som dostal dve.','Plne funkčné, ako nové. Rýchly predaj!','Super cena len dnes, mám viac záujemcov.'];
const REVOK = ['Všetko v poriadku, odporúčam.','Rýchla a korektná dohoda.','Diel funguje, predajca ochotný.','Super komunikácia, vďaka!','Bez problémov, kúpil by som znova.'];
const REVMID = ['Trochu meškal, ale diel ide.','Opis nesedel úplne presne.','Ok, ale cenu nechcel spustiť ani o euro.'];
const REVBAD = ['Diel nefungoval, peniaze nevrátil.','Neodporúčam, poslal niečo iné.','Po zaplatení prestal odpovedať!'];
function sellerInfo(n){ const V = v25(), h = hashS(n), scam = BZSCAM.includes(n) || /^Predajca_\d+$/.test(n), x = V.sel[n] || {r:0, n:0};
  const n0 = scam ? (h%3===0 ? 1 + h%2 : 0) : 3 + h%57, r0 = scam ? n0*5 : n0*(3.5 + (h%16)/10);
  const cnt = n0 + x.n, avg = cnt ? Math.min(5, (r0 + x.r)/cnt) : 0, yr = date().getFullYear();
  return {cnt, avg, scam, ban:!!V.ban[n], since: scam ? 'účet založený pred '+(1 + h%6)+' dňami' : 'na Bazári od roku '+Math.min(yr, 2004 + h%Math.max(1, yr-2004)), ver: !scam && cnt>=30 && avg>=4.5}; }
function bzEnrich(b){ if (b.pr0 != null) return b; b.pr0 = b.pr; const fin = /konečná/.test(b.desc||'');
  b.min = Math.round(b.pr * (b.scam ? 0.4 : fin ? 0.96 : 0.7 + Math.random()*0.2)); b.pat = fin ? 1 : R(1,3); b.ship = !b.scam && !b.pc && (/dobierku/.test(b.desc||'') || (!/nezasielam/.test(b.desc||'') && Math.random() < 0.45)); return b; }
function bzFlags(b){ const si = sellerInfo(b.seller), it = b.part ? dd(b.part) : null, F = [];
  if (si.cnt < 3) F.push('Nový účet s minimom hodnotení');
  if (it && age(it) < 4 && b.pr < price(it)*0.4 && (b.scam || !b.part.b)) F.push('Cena je podozrivo nízka (nový stojí '+eur(price(it))+')');
  if (b.scam) F.push('Len platba vopred na účet, osobný odber nie je možný');
  if (/zahraničie|CZ|HU/.test(b.loc)) F.push('Predajca je ďaleko alebo v zahraničí');
  if (si.avg && si.avg < 3.2) F.push('Slabé hodnotenie predajcu');
  return F; }
const _genBz5 = genBz;
genBz = function(){ _genBz5(); const V = v25();
  const extra = R(9,14);
  for (let i=0;i<extra;i++){ const loc = pick(BZLOC), seller = pick(BZSELL.concat(['Stano','Igor P.','Bea','Michal z Ortáš','Robo','Paľo T.','Erika','Šimon'])), base = {id:S.n++, loc, seller, h:R(1,46), views:R(5,380), top:Math.random()<0.08};
    const k = pick(['cpu','gpu','gpu','ram','ram','psu','mobo','disk','disk','cool','case','mon','mon']), L = DB[k].filter(x=>released(x) && age(x) < (k==='mon'||k==='case' ? 14 : 11)); if (!L.length) continue;
    const d = pick(L), old = age(d) >= 7, bad = k!=='case' && Math.random() < (old ? 0.42 : 0.3), p = mk(k, d.i, bad?1:0); if (WR[k]) p.hp = R(old?15:30, 97);
    S.bz.push(Object.assign(base, {k, part:p, nm:pick(['','Predám ','Predám ','Lacno ',''])+d.n+pick([' (použitý)',' – lacno',' – plne funkčný','',' použitý',' – rýchly predaj',old?' – retro':'']), pr:Math.max(4, Math.round(price(d)*(old?0.25+Math.random()*0.3:0.32+Math.random()*0.28))),
      note:pick(bad && Math.random()<0.65 ? BZBAD : BZOK), desc:pick(BZWHY)+' '+(Math.random()<0.5?'Pôvodná krabica nie je. ':'Aj s krabicou a bločkom. ')+BZPICK(loc)+' '+pick(BZDEAL)})); }
  const nS = S.day < 3 ? 0 : R(1,3), pool = BZSCAM.filter(n=>!V.ban[n]);
  for (let i=0;i<nS;i++){ const k = pick(['gpu','gpu','cpu','mon','ram']), L = DB[k].filter(x=>released(x) && age(x) < 3 && price(x) > 120); if (!L.length) continue; const d = pick(L), p = mk(k, d.i, 1);
    const seller = pool.length ? pick(pool) : 'Predajca_'+R(1000,9999), loc = pick(BZSCLOC);
    S.bz.push({id:S.n++, loc, seller, h:R(1,8), views:R(40,600), top:Math.random()<0.25, k, part:p, scam:1, nm:pick(['NOVÁ ','Predám ','TOP stav – ',''])+d.n+pick([' – výpredaj',' len dnes',' ako nová','']), pr:Math.max(15, Math.round(price(d)*(0.22+Math.random()*0.14))),
      note:pick(BZSCNOTE), desc:'Platba vopred na účet, posielam kuriérom hneď po pripísaní. Osobný odber nie je možný, som pracovne mimo. Na otázky odpovedám len cez SMS.'}); }
  for (const b of S.bz){ if (b.pc && !b.pc.flt && Math.random() < 0.25) addFault(b.pc, pick(['caps','gpupaste','cable','bios','fan','conn'])); bzEnrich(b); }
  S.bz.sort((a,b)=>a.h-b.h);
};
function bzRemove(b){ S.bz = S.bz.filter(x=>x!==b); U.bzd = null; }
function bzBought(b, pr){ const V = v25(); if (b.part) b.part.paid = pr; V.toRate.unshift({n:b.seller, nm:b.nm, d:S.day}); V.toRate = V.toRate.slice(0,6); V.bzLog.unshift({d:S.day, t:'Kúpené: '+b.nm, x:-pr}); V.bzLog = V.bzLog.slice(0,30); }
function bzTake(b, pr){ if (S.money < pr) return toast('Nemáš dosť peňazí.'); S.money -= pr; bzRemove(b);
  if (b.pc){ b.pc.own = 'stock'; b.pc.nm = 'Bazárový PC #'+(S.pcs.filter(x=>x.own==='stock').length+1); S.pcs.push(b.pc); toast('Kúpené – PC je v dielni.'); }
  else { S.inv.push(b.part); toast('Kúpené – diel je v sklade.'); }
  bzBought(b, pr); beep(SND.cash); closeSheet(); render(); }
const _bzBuy5 = bzBuy;
bzBuy = function(id){ const b = S.bz.find(x=>x.id==id); if (!b) return; bzEnrich(b);
  if (b.scam) return toast('Predajca nepredáva osobne – len poštou s platbou vopred.');
  if (b.neg && b.neg.end) return toast('Predajca s tebou už nechce obchodovať.');
  const n0 = S.bz.length, pr = b.pr; _bzBuy5(id); if (S.bz.length < n0){ bzBought(b, pr); render(); } };
function bzNeg(id, pct){ const b = S.bz.find(x=>x.id==id); if (!b) return; bzEnrich(b); const n = b.neg = b.neg || {log:[], pat:b.pat, end:0}; if (n.end || n.ok) return;
  const offer = Math.max(1, Math.round(b.pr*(1 - pct/100))); n.log.push({me:1, t:'Dobrý deň, dal by som '+eur(offer)+'. Platí?'});
  if (b.scam){ n.log.push({me:0, t:pick(['Ok platí! Pošli peniaze na účet, hneď posielam.','Dohodnuté, ale len platba vopred. Ešte dnes to pošlem.','Beriem, máš to za '+eur(offer)+'. Číslo účtu ti pošlem SMS.'])}); b.pr = offer; n.ok = 1; return render(); }
  if (offer >= b.min){ n.log.push({me:0, t:pick(['Dobre, platí. Môžete si to prísť zobrať.','No tak dobre, dohodnuté.','Ok, za '+eur(offer)+' to je vaše.'])}); b.pr = offer; n.ok = 1; beep(SND.ok); return render(); }
  n.pat--;
  if (n.pat <= 0){ n.log.push({me:0, t:pick(['Za toľko to nedám. Hľadajte inde.','Nie, ďakujem. Pre vás už inzerát neplatí.','To je výsmech. Dovidenia.'])}); n.end = 1; beep(SND.err); return render(); }
  b.pr = Math.max(b.min, Math.round(b.pr - (b.pr - Math.max(b.min, offer))*0.45)); n.log.push({me:0, t:pick(['Najnižšie môžem ísť na ','Dám to za ','Tak stretnime sa niekde v strede – '])+eur(b.pr)+'.'}); render(); }
function bzTry(id){ const b = S.bz.find(x=>x.id==id); if (!b || b.scam) return; if (b.neg && b.neg.end) return toast('Predajca s tebou už nechce obchodovať.'); if (!act(50)) return;
  let ok = true, msg = '';
  if (b.pc){ const r = boot(b.pc); ok = r.st==='desk'; msg = ok ? 'PC naštartoval do systému.'+((b.pc.flt && !b.pc.flt.fixed && ['gpupaste','fan','pixel'].includes(b.pc.flt.id))?' Pri skúšaní sa ti však zdal dosť hlučný a horúci.':'')+((osDisk(b.pc)||{}).vir ? ' Systém je pomalý, vyskakujú reklamy.' : '') : 'PC nenaštartoval: '+r.msg; }
  else { const p = b.part, d = dd(p); ok = !p.b; msg = ok ? 'Predajca ti diel zapojil do svojho PC – funguje.'+(p.hp!=null?' Odhadom je opotrebovaný na '+Math.round(100-p.hp)+' %.':'') : ({gpu:'Karta nedáva obraz, ventilátory sa ani nepohnú.', psu:'Zdroj po zapojení cvakne a nič.', ram:'Počítač s touto RAM stále pípa.', cpu:'S procesorom počítač nenabehne.', mobo:'Doska sa nezapne, svieti len LED.', disk:'Disk cvaká a systém ho nevidí.', mon:'Monitor bliká a po chvíli zhasne.', cool:'Ventilátor sa netočí.'})[p.k] || 'Diel nefunguje.'; if (d) {} }
  const half = Math.max(1, Math.round(b.pr*(ok ? 1 : 0.45)));
  sheet('<div class="v5try '+(ok?'rg':'rb')+'"><div class="v5tryi">'+(bzItem(b)?prodImg(bzItem(b)):'')+'<i></i></div><h3>'+(ok?'Vyskúšané – funguje':'Pri skúšaní: nefunguje!')+'</h3><p>'+esc(msg)+'</p>'+(ok?'':'<p class="mute">Predajca: „No… tak vám to dám za '+eur(half)+', ako je.“</p>')
    +'<div class="row"><button class="'+(ok?'g':'p')+'" data-a="v5bztake" data-x="'+b.id+'" data-y="'+half+'">Kúpiť za '+eur(half)+'</button><button data-a="close">Odísť bez kúpy</button></div></div>'); render(); }
function bzShip(id){ const b = S.bz.find(x=>x.id==id); if (!b || !b.ship || b.scam) return; const V = v25(), cost = Math.round(b.pr*1.05) + 4; if (S.money < cost) return toast('Nemáš dosť peňazí.');
  S.money -= cost; V.ship.push({d:S.day+1, part:b.part, nm:b.nm, s:b.seller, pr:cost, ok:BZOK.includes(b.note)}); bzRemove(b); beep(SND.cash); toast('Zaplatené cez Bezpečnú platbu – balík príde zajtra ráno.'); render(); }
function bzPre(id){ const b = S.bz.find(x=>x.id==id); if (!b || !b.scam) return; const V = v25(); if (S.money < b.pr) return toast('Nemáš dosť peňazí.');
  S.money -= b.pr; V.ship.push({d:S.day+1, scam:1, nm:b.nm, s:b.seller, pr:b.pr}); bzRemove(b); toast('Zaplatené prevodom. Predajca sľúbil poslať balík zajtra.'); render(); }
function sellerSheet(n){ const si = sellerInfo(n), V = v25(), mine = (V.rev[n]||[]).slice(0,4), h = hashS(n);
  const gen = si.cnt ? [0,1,2].map(i=>{ const s = si.scam ? 5 : Math.max(1, Math.min(5, Math.round(si.avg + ((h>>(i*3))%3) - 1))); return {s, t: s>=4 ? REVOK[(h+i)%REVOK.length] : s>=3 ? REVMID[(h+i)%REVMID.length] : REVBAD[(h+i)%REVBAD.length], me:0}; }).slice(0, Math.min(3, si.cnt)) : [];
  const L = mine.map(r=>({s:r.s, t:r.t, me:1})).concat(gen);
  sheet('<div class="v5sel"><div class="v5selh">'+ava(n,'big')+'<div><h3>'+esc(n)+(si.ver?' <em class="v5ver">✓ Overený</em>':'')+'</h3>'+(si.cnt?stars(si.avg)+' <b>'+si.avg.toFixed(1)+'</b> <span class="mute">('+si.cnt+' hodnotení)</span>':'<span class="mute">Zatiaľ bez hodnotení</span>')+'<p class="mute">'+esc(si.since)+'</p></div></div>'
    +(si.ban?'<div class="v5warnb">Účet bol zablokovaný pre podvod.</div>':si.cnt<3?'<div class="v5warnb">Pozor: nový účet. Nikdy neplať vopred neznámemu predajcovi.</div>':'')
    +'<h4>Hodnotenia</h4>'+(L.length ? L.map(r=>'<div class="v5rev">'+stars(r.s,'sm')+'<span>'+esc(r.t)+(r.me?' <em>(tvoje)</em>':'')+'</span></div>').join('') : '<p class="mute">Žiadne recenzie.</p>')+'<button data-a="close">Zavrieť</button></div>'); }
function rateSeller(i, s){ const V = v25(), it = V.toRate[i]; if (!it) return; s = +s; const x = V.sel[it.n] = V.sel[it.n] || {r:0, n:0}; x.r += s; x.n++;
  (V.rev[it.n] = V.rev[it.n]||[]).unshift({s, t: s>=4 ? pick(REVOK) : s>=3 ? pick(REVMID) : pick(REVBAD), d:S.day}); V.toRate.splice(i,1); toast('Ďakujeme za hodnotenie predajcu '+it.n+'.'); render(); }
function reportScam(i){ const V = v25(), it = V.toRate[i]; if (!it || !it.scam) return; V.ban[it.n] = 1; V.rpt.push({d:S.day+R(4,9), pr:it.pr||0, s:it.n, ok:Math.random()<0.4}); V.toRate.splice(i,1);
  sheet('<h3>Podvod nahlásený</h3><p>Bazár.sk zablokoval účet <b>'+esc(it.n)+'</b>. Prípad si preverí aj tvoja banka – o výsledku ti napíšu do pošty o pár dní.</p><p class="mute">Nabudúce: neplať vopred neznámym predajcom, uprednostni osobný odber alebo Bezpečnú platbu.</p><button data-a="close">OK</button>'); render(); }

// --- vlastné inzeráty ---
const ADPH = [['none','Bez fotky'],['stol','Na stole'],['krab','V krabici'],['own','Vlastná fotka']];
const ADST = [['ok','Plne funkčné'],['used','Používané'],['parts','Na diely']];
function adPhoto(ph, d, id, own){ const src = own || (ph==='own' && v25().ph[id]);
  if (ph==='own' && src) return '<div class="v5ph own"><img src="'+src+'" alt=""></div>';
  if (ph==='stol') return '<div class="v5ph stol">'+prodImg(d)+'<i class="fl"></i></div>';
  if (ph==='krab') return '<div class="v5ph krab"><i class="bx"></i>'+prodImg(d)+'<i class="fl"></i></div>';
  return '<div class="v5ph none">'+SV('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>')+'<span>bez fotky</span></div>'; }
const phF = ph => ({none:0.45, stol:1, krab:1.15, own:1.35})[ph] || 1;
function meInfo(){ const m = v25().me; return {cnt:m.n, avg: m.n ? m.r/m.n : 0}; }
function adChance(a, p){ const fair = fairUsed(p, a.st), ratio = a.pr / Math.max(1, fair), mi = meInfo();
  const rf = mi.cnt ? Math.max(0.55, Math.min(1.25, 0.6 + (mi.avg-2.5)*0.25)) : 0.9, tf = a.top && a.top >= S.day ? 1.6 : 1;
  return Math.max(0.01, Math.min(0.85, 0.3 * phF(a.ph) * rf * tf * Math.max(0.08, 1.8 - ratio*1.1))); }
function newAdH(){ const a = U.v5ad, free = S.inv.filter(p=>!chanOf(p));
  if (!a || !S.inv.find(p=>p.u==a.u)) return '<div class="v5pad"><p class="v5h">Čo chceš predať?</p><p class="v5sm">Vyber diel zo skladu. Pridanie inzerátu zaberie 10 minút (fotenie a popis).</p>'
    + (free.length ? '<div class="v5pick">'+free.map(p=>'<button class="v5pk" data-a="v5adp" data-x="'+p.u+'"><span class="v5pkt">'+prodImg(dd(p))+'</span><b>'+esc(dd(p).n)+'</b><small>'+(p.b?'pokazený · na diely':'odhad '+eur(fairUsed(p)))+'</small></button>').join('')+'</div>' : '<p class="bzempty">V sklade nemáš nič voľné. Tovar v predajni, e-shope alebo v inzerátoch sa sem nezobrazuje.</p>') + '</div>';
  const p = S.inv.find(x=>x.u==a.u), d = dd(p), fair = fairUsed(p, a.st), ttl = d.n + ({ok:' – plne funkčné', used:' – používané', parts:' – na diely'})[a.st];
  const c = adChance(Object.assign({}, a, {top:0}), p), days = Math.max(1, Math.round(1/c));
  return '<div class="v5pad"><button class="v5lnk" data-a="v5adx">‹ Vybrať iný diel</button>'
    + '<div class="v5prev"><div class="v5prevp">'+adPhoto(a.ph, d, 0, a.ph==='own' ? a.own : null)+'</div><div><small>NÁHĽAD INZERÁTU</small><b>'+esc(ttl)+'</b><div class="bzpr">'+eur(a.pr)+'</div><span class="v5sm">📍 Michalovce · 👤 Ty'+(meInfo().cnt?' · '+meInfo().avg.toFixed(1)+' ★':'')+'</span></div></div>'
    + '<p class="v5h">Fotka</p><div class="v5chips">'+ADPH.map(o=>'<button class="'+(a.ph===o[0]?'on':'')+'" data-a="v5adph" data-x="'+o[0]+'">'+o[1]+'</button>').join('')+'</div>'
    + (a.ph==='own' ? '<label class="v5up">'+SV('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>')+'<span>'+(a.own?'Zmeniť fotku':'Odfotiť alebo vybrať z galérie')+'</span><input type="file" accept="image/*" data-v5ph></label>' : '')
    + '<p class="v5sm">'+({none:'Inzeráty bez fotky si skoro nikto nepozrie.', stol:'Fotka na stole – bežný inzerát.', krab:'S pôvodnou krabicou pôsobí diel dôveryhodnejšie.', own:'Skutočná fotka zaujme najviac ľudí.'})[a.ph]+'</p>'
    + '<p class="v5h">Stav v popise</p><div class="v5chips">'+ADST.map(o=>'<button class="'+(a.st===o[0]?'on':'')+'" data-a="v5adst" data-x="'+o[0]+'">'+o[1]+'</button>').join('')+'</div>'
    + (p.b && a.st!=='parts' ? '<div class="v5warnb">Diel je pokazený! Ak ho predáš ako funkčný, kupec ho vráti, budeš musieť vrátiť peniaze a dostaneš zlé hodnotenie.</div>' : '')
    + '<p class="v5h">Cena <span class="v5sm">· odhad trhu '+eur(fair)+' · nový v obchode '+eur(price(d))+'</span></p><div class="sppr v5ppr"><button data-a="v5adpr" data-x="-5">−5</button><b>'+eur(a.pr)+'</b><button data-a="v5adpr" data-x="5">+5</button></div>'
    + '<div class="v5chips">'+[[0.8,'Rýchly predaj'],[1,'Podľa trhu'],[1.15,'+15 %'],[1.3,'+30 %']].map(([f,t])=>'<button class="'+(a.pr===Math.max(1,Math.round(fair*f))?'on':'')+'" data-a="v5adpr" data-x="='+Math.max(1,Math.round(fair*f))+'">'+t+' · '+eur(fair*f)+'</button>').join('')+'</div>'
    + '<p class="v5est">Odhad: predá sa '+(days<=1?'asi do 1 – 2 dní':'približne za '+days+' dní')+' · záujem '+'<i class="v5bar"><i style="width:'+Math.round(c*100/0.85)+'%"></i></i></p>'
    + '<button class="bzbuy v5pub" data-a="v5adpub">Zverejniť inzerát (10 min)</button></div>'; }
function myAdsH(){ const V = v25(), mi = meInfo(), st = S.pcs.filter(p=>p.own==='stock');
  let h = '<div class="v5pad"><div class="v5me">'+ava('Michal Erdélyi','big')+'<div><b>Tvoj profil predajcu</b>'+(mi.cnt?stars(mi.avg)+' <b>'+mi.avg.toFixed(1)+'</b> <span class="v5sm">('+mi.cnt+' hodnotení)</span>':'<span class="v5sm">Zatiaľ bez hodnotení – predaj prvý diel.</span>')+'</div></div>';
  if (!V.my.length) h += '<p class="bzempty">Nemáš žiadne inzeráty dielov. Ťukni na „+ Pridať inzerát“.</p>';
  for (const a of V.my){ const p = S.inv.find(x=>x.u==a.u); if (!p) continue; const d = dd(p), c = adChance(a, p);
    h += '<div class="v5ad"><div class="v5adh"><div class="v5adp">'+adPhoto(a.ph, d, a.id)+'</div><div><b>'+esc(a.t)+'</b><div class="bzpr">'+eur(a.pr)+'</div><span class="v5sm">'+(S.day-a.d===0?'dnes pridaný':'online '+(S.day-a.d)+' d')+' · 👁 '+a.views+'×'+(a.top>=S.day?' · <em class="v5top">TOP</em>':'')+'</span><i class="v5bar"><i style="width:'+Math.round(c*100/0.85)+'%"></i></i></div></div>'
      + (a.offers||[]).map((o,i)=>'<div class="v5off">'+ava(o.n,'sm')+'<span><b>'+esc(o.n)+'</b> ponúka <b>'+eur(o.x)+'</b></span><button class="ok" data-a="v5adok" data-x="'+a.id+'" data-y="'+i+'">Prijať</button><button data-a="v5adno" data-x="'+a.id+'" data-y="'+i+'">Nie</button></div>').join('')
      + '<div class="v5adb"><button data-a="v5adcut" data-x="'+a.id+'">Zlacniť o 10 %</button><button data-a="v5adtop" data-x="'+a.id+'"'+(a.top>=S.day?' disabled':'')+'>Topovať (3 €)</button><button class="del" data-a="v5addel" data-x="'+a.id+'">Stiahnuť</button></div></div>'; }
  h += '<p class="v5h" style="margin-top:16px">Zostavy PC na predaj</p><p class="v5sm">Poskladaj PC v dielni (Nová zostava), nainštaluj systém a daj ho na predaj. Kupec sa ozve väčšinou do pár dní.</p>'
    + (st.length ? st.map(p=>'<div class="v5adh pcrow"><div class="v5adp">'+(p.case?prodImg(dd(p.case)):'')+'</div><div><b>'+esc(p.nm)+'</b><span class="v5sm">Hodnota dielov '+eur(pcValue(p))+(p.sale?' · inzerát za '+eur(p.sale):' · nie je v predaji')+'</span></div></div>').join('') : '<p class="v5sm">Nemáš žiadne zostavy.</p>');
  if (V.bzLog.length) h += '<p class="v5h" style="margin-top:16px">História na Bazári</p>'+V.bzLog.slice(0,8).map(x=>'<div class="v5log"><span>'+dshort(x.d)+'</span><span>'+esc(x.t)+'</span><b class="'+(x.x<0?'dn':'up')+'">'+(x.x<0?'−':'+')+eur(Math.abs(x.x))+'</b></div>').join('');
  return h + '</div>'; }
function adPublish(){ const a = U.v5ad, V = v25(); if (!a) return; const p = S.inv.find(x=>x.u==a.u); if (!p) return;
  if (a.ph==='own' && !a.own) return toast('Najprv pridaj fotku, alebo vyber inú možnosť.'); if (!act(10)) return;
  unlistPart(p); const id = S.n++, d = dd(p); p.ad = id;
  V.my.unshift({id, u:p.u, pr:a.pr, ph:a.ph, st:a.st, d:S.day, views:0, offers:[], t:d.n + ({ok:' – plne funkčné', used:' – používané', parts:' – na diely'})[a.st]});
  if (a.ph==='own' && a.own){ V.ph[id] = a.own; const ks = Object.keys(V.ph); if (ks.length > 8) for (const k of ks.slice(0, ks.length-8)) if (!V.my.some(m=>m.id==k)) delete V.ph[k]; }
  U.v5ad = null; U.v5bzt = 'my'; beep(SND.bell); toast('Inzerát zverejnený. Záujemcovia sa ozvú v noci.'); render(); }
function adSell(a, pr, buyer, L){ const V = v25(), p = S.inv.find(x=>x.u==a.u); if (!p) return; S.inv = S.inv.filter(x=>x!==p); delete p.ad; V.my = V.my.filter(x=>x!==a); delete V.ph[a.id];
  S.money += pr; S.stats.earned += pr; V.bzLog.unshift({d:S.day, t:'Predané: '+a.t, x:pr}); V.bzLog = V.bzLog.slice(0,30);
  if (p.b && a.st!=='parts') V.cmp.push({d:S.day+1, pr, part:p, n:buyer, t:a.t});
  else if (Math.random() < 0.75){ const s = a.st==='ok' && p.hp!=null && p.hp < 40 ? R(3,4) : R(4,5); V.me.r += s; V.me.n++; }
  const t = 'Bazár: '+buyer+' kúpil '+a.t+' za '+eur(pr)+'.'; if (L) L.push(t); else { toast(t); beep(SND.cash); } }

// --- poruchy pri zákazkách ---
const FLT = {
  caps:{n:'Nafúknuté kondenzátory na doske', sh:'kondenzátory', fee:[45,70], sym:'Počítač sa sám reštartuje a niekedy sa vôbec nezapne. Občas z neho cítiť zvláštny zápach.', fix:'Vymeniť kondenzátory spájkovačkou', min:50, fx:'solder'},
  gpupaste:{n:'Vyschnutá pasta na grafike', sh:'pasta na grafike', fee:[30,45], sym:'V hrách sa po pár minútach obraz zasekne a počítač spadne. Grafika je horúca ako žehlička.', fix:'Rozobrať grafiku, vyčistiť a naniesť novú pastu', min:35, fx:'paste'},
  conn:{n:'Zlomený napájací konektor grafiky', sh:'konektor grafiky', fee:[40,60], sym:'Počítač sa zapne, ventilátory idú, ale monitor ostane čierny. Pri sťahovaní niečo prasklo.', fix:'Prispájkovať nový konektor', min:40, fx:'solder'},
  pixel:{n:'Mŕtvy pixel na monitore', sh:'pixel', fee:[20,32], sym:'Doniesol som aj monitor – v strede obrazovky stále svieti jeden bod a strašne ma to otravuje.', fix:'Oživiť pixel programom a jemnou masážou panelu', min:30, fx:'pixel'},
  cable:{n:'Odpojený kábel', sh:'kábel', fee:[20,32], sym:'Po sťahovaní nábytku sa počítač už nespustí poriadne.', fix:'Zapojiť kábel na miesto', min:5, fx:'cable'},
  bios:{n:'Poškodený BIOS', sh:'BIOS', fee:[35,55], sym:'Počas aktualizácie BIOSu vypadol prúd. Teraz sa ventilátory roztočia naplno a nič viac.', fix:'Preflashovať BIOS', min:25, fx:'flash'},
  fan:{n:'Pokazený ventilátor', sh:'ventilátor', fee:[25,40], sym:'Počítač strašne rachotí a pri hrách sa vypína.', fix:'Vymeniť ventilátor', min:15, fx:'fan'}
};
const CABLE = {pin24:'24-pin napájanie dosky', cpu8:'8-pin napájanie procesora', sata:'SATA kábel disku', pcie:'PCIe napájanie grafiky'};
const FANK = {cool:'chladiča procesora', gpu:'grafickej karty', psu:'zdroja'};
const fltLoc = f => f.id==='caps'||f.id==='bios' ? 'mobo' : f.id==='gpupaste'||f.id==='conn' ? 'gpu' : f.id==='cable' ? (f.sub==='sata'?'disk':f.sub==='pcie'?'gpu':'psu') : f.id==='fan' ? f.sub : null;
const fltPart = (pc, k) => k==='disk' ? pc.disk[0] : k ? pc[k] : null;
function addFault(pc, id){ if (id==='conn' && !pc.gpu) id = 'caps'; const f = {id, found:0, fixed:0};
  if (id==='cable') f.sub = pick(['pin24','cpu8','sata'].concat(pc.gpu?['pcie']:[]));
  if (id==='fan') f.sub = pick(['cool','psu'].concat(pc.gpu?['gpu','gpu']:[]));
  if (id==='gpupaste' && !pc.gpu){ f.id = 'fan'; f.sub = 'cool'; }
  const p = fltPart(pc, fltLoc(f)); f.u = p ? p.u : null; pc.flt = f; return f; }
function fltOn(pc){ const f = pc && pc.flt; if (!f || f.fixed) return false; const k = fltLoc(f); if (!k) return true; const p = fltPart(pc, k);
  if (!p) return false; if (p.u !== f.u){ f.fixed = 1; f.rep = 1; return false; } return true; }
const fltSym = f => f.id==='cable' ? ({pin24:'Stlačím tlačidlo a nič, ani ventilátor sa nepohne.', cpu8:'Ventilátory sa točia, ale obraz nie je a nič nepípa.', sata:'Píše to, že nenašiel disk. Mám tam fotky!', pcie:'Ventilátory idú, ale monitor je čierny.'})[f.sub] : f.id==='fan' ? ({cool:'Strašne to rachotí a po chvíli sa to samo vypne.', gpu:'Pri hrách to rachotí ako traktor a hra spadne.', psu:'Zo zadu to rachotí a smrdí horúcim.'})[f.sub] : FLT[f.id].sym;
const _boot5 = boot;
boot = function(pc){ const r = _boot5(pc); if (!pc || !fltOn(pc) || r.st==='err') return r; const f = pc.flt;
  if (f.id==='cable'){
    if (f.sub==='pin24') return {st:'err', msg:'Stláčaš tlačidlo… nič. Ani ventilátor sa nepohne, hoci zdroj je zapojený do zásuvky.'};
    if (f.sub==='cpu8') return {st:'err', msg:'Ventilátory sa točia, monitor čierny, nič nepípa.', code:'C1', part:'cpu'};
    if (f.sub==='pcie') return {st:'err', msg:'Jedno dlhé a tri krátke pípnutia, obraz nejde.', code:'d6', part:'gpu'};
    if (f.sub==='sata' && (r.st==='desk' || r.st==='noos')) return {st:'bios', L:(r.L||[]).map(x=>/^Disk 1:/.test(x)?'Disk 1: NEPRIPOJENÝ':x), msg:'Nenašlo sa žiadne zariadenie na spustenie (No bootable device).'};
    return r; }
  if (f.id==='conn') return {st:'err', msg:'Ventilátory idú, grafika nedáva obraz. Jedno dlhé a tri krátke pípnutia.', code:'d6', part:'gpu'};
  if (f.id==='caps') return {st:'err', msg:'PC sa zapne, po pár sekundách cvakne a reštartuje sa. Znova… a znova.', code:'d0', part:'mobo'};
  if (f.id==='bios') return {st:'err', msg:'Ventilátory sa roztočia naplno, monitor ostane čierny a nič nepípa.', code:'FF', part:'mobo'};
  if (f.id==='fan' && f.sub==='cool') return {st:'hot', L:r.L||[], msg:'Teplota CPU: '+(96+pc.id%5)+' °C! Ventilátor chladiča sa netočí – počítač sa po chvíli sám vypol.'};
  return r; };
const _gpuT5 = gpuT;
gpuT = function(pc){ const t = _gpuT5(pc); if (t==null || !fltOn(pc)) return t; const f = pc.flt; return f.id==='gpupaste' || (f.id==='fan' && f.sub==='gpu') ? t + 38 : t; };
const _cj5 = checkJob;
checkJob = function(j, pc){ if (pc && fltOn(pc)) return pc.flt.found ? 'Porucha ešte nie je opravená: '+FLT[pc.flt.id].n.toLowerCase()+'.' : 'Zákazník hovorí, že problém stále trvá. Nájdi príčinu cez Diagnostiku na stole.'; return _cj5(j, pc); };
const _rm5 = remove;
remove = function(pc, slot, u, now){ const f = pc && pc.flt, had = f && !f.fixed && f.id==='cable' && fltLoc(f)===slot ? fltPart(pc, slot) : null; _rm5(pc, slot, u, now);
  if (had && !(slot==='disk' ? pc.disk.includes(had) : pc[slot]===had)){ f.fixed = 1; f.rep = 1; } };
const _go5 = genOffer;
genOffer = function(type, first, walk){ if (!first && type==null && S.day>=2 && Math.random() < 0.26) return genFault(walk); return _go5(type, first, walk); };
function genFault(walk){ const id = pick(['caps','caps','gpupaste','conn','pixel','cable','cable','bios','fan','fan']);
  const pc = randomPC('cust'); S.pcs = S.pcs.filter(p=>p!==pc); const f = addFault(pc, id), F = FLT[f.id];
  const known = Object.keys(S.cust).filter(n=>S.cust[n].ok>0), back = known.length && Math.random()<0.45, cust = back ? pick(known) : pick(NAMES);
  const bonus = 1 + Math.min(0.3, Math.max(0,S.rep)*0.02), fee = Math.round(R(F.fee[0], F.fee[1])*bonus), txt = fltSym(f)+' Viete zistiť, čo mu je, a opraviť to?';
  const o = {id:S.n++, type:'fault', cust, via: walk?'walk':back?'chat':'mail', exp:S.day+(walk?0:2), fee, parts:0, txt, pc, due:R(2,4)};
  S.offers.push(o);
  if (o.via==='walk'){ S.walk = {id:o.id, base:fee, cur:fee, max:Math.round(fee*(1.12+Math.random()*0.45)), pat:R(1,3), log:[{me:0,t:'Dobrý deň! '+txt}], end:0}; return; }
  if (o.via==='mail') mail(cust, 'Porucha počítača', txt, o.id); else chat(cust, 'Čau, to som zas ja! '+txt, o.id); }
WK.fault = 'Porucha – treba nájsť príčinu';
HINT.fault = ['Zapni PC a sleduj príznaky','Diagnostika na stole – nájdi príčinu','oprav poruchu (alebo vymeň chybný diel)','zapni a over','Odovzdaj'];
const DGC = [
  ['vis','Vizuálna kontrola','Otvoríš bočnicu a lupou prezrieš dosku, káble, konektory a ventilátory.',12,'scan','<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l6 6"/>'],
  ['post','Sledovať štart (POST)','Zapneš PC a sleduješ LED, pípania a POST kód.',5,'post','<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M8 12h2M12 12h4"/>'],
  ['volt','Zmerať napätia','Multimetrom premeriaš zdroj a napájanie dosky (treba multimeter).',8,'volt','<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 7h6v4H9zM10 15l-2 6M14 15l2 6"/>'],
  ['stress','Záťažový test grafiky','Pustíš 3D záťaž a sleduješ teploty grafiky (PC musí nabehnúť).',15,'stress','<path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z"/>'],
  ['mon','Test monitora','Celoplošné farby odhalia mŕtve a zaseknuté pixely.',5,'pixel','<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>']
];
const FIND = f => f.id==='caps' ? ['vis','volt'] : f.id==='gpupaste' ? ['stress','vis'] : f.id==='conn' ? ['vis'] : f.id==='pixel' ? ['mon'] : f.id==='cable' ? (f.sub==='sata'||f.sub==='pcie' ? ['vis'] : ['vis','volt']) : f.id==='bios' ? ['post'] : f.id==='fan' ? (f.sub==='psu' ? ['vis','volt'] : ['vis','stress']) : [];
const fltFound = f => f.id==='cable' ? 'Kábel „'+CABLE[f.sub]+'“ je vytiahnutý z konektora.' : f.id==='fan' ? 'Ventilátor '+FANK[f.sub]+' sa netočí – ložisko je zadreté a lopatky drhnú.' : ({caps:'Pri pätici procesora sú tri nafúknuté kondenzátory s hnedým povlakom na vrchu.', gpupaste:'Grafika ide po minúte na vyše 100 °C. Pasta pod chladičom je vyschnutá na prach.', conn:'Napájací konektor PCIe na grafike je vylomený, dva piny sú odtrhnuté od plošného spoja.', pixel:'Na zelenej ploche svieti v strede obrazovky jeden čierny bod – zaseknutý alebo mŕtvy pixel.', bios:'POST kód FF a nič viac – čip BIOSu je poškodený po zlyhanej aktualizácii.'})[f.id];
const dgMin = k => { const c = DGC.find(x=>x[0]===k); return Math.max(3, Math.round(c[3] * (S.tools.multimeter && (k==='vis'||k==='volt') ? 0.5 : 1) * (k==='post' && S.tools.postkarta ? 0.6 : 1))); };
function diagSheet(){ const pc = pcById(U.pc); if (!pc) return; const f = fltOn(pc) ? pc.flt : null, mm = S.tools.multimeter, dg = pc.dg||{};
  sheet('<div class="v5dgs"><h3>Diagnostika</h3><p class="mute">Zisti, čo počítaču je. '+(mm?'Multimeter a lupa ti zrýchľujú prácu.':'S multimetrom a lupou (E-shop → Náradie) to pôjde 2× rýchlejšie a odomkneš meranie napätí.')+'</p><div class="v5dg">'
    + DGC.map(c=>{ const dis = c[0]==='volt' && !mm; return '<button class="v5dgb'+(dg[c[0]]?' done':'')+'" data-a="v5dg" data-x="'+c[0]+'"'+(dis?' disabled':'')+'><i>'+SV(c[5])+'</i><span><b>'+c[1]+'</b><small>'+c[2]+'</small></span><em>'+dgMin(c[0])+' min'+(dg[c[0]]?'<br>'+esc(dg[c[0]]):'')+'</em></button>'; }).join('')
    + '</div>'+(f && f.found ? '<div class="v5found"><b>Nájdená porucha:</b> '+esc(FLT[f.id].n)+'<button class="p" data-a="v5fix">Opraviť</button></div>' : '')+'<button data-a="close">Zavrieť</button></div>'); }
function diagRun(k){ const pc = pcById(U.pc); if (!pc) return; const c = DGC.find(x=>x[0]===k); if (!c) return; if (k==='volt' && !S.tools.multimeter) return toast('Potrebuješ multimeter (E-shop → Náradie).');
  if (!pc.case) return toast('Najprv musí byť PC v skrinke.'); const r = boot(pc);
  if (k==='stress' && r.st!=='desk') return toast('Záťažový test potrebuje PC, ktorý nabehne do systému.');
  if (k==='mon' && r.st==='err') return toast('Monitor otestuješ, až keď PC dáva obraz.');
  closeSheet();
  const lines = {vis:['Odkladám bočnicu…','Prezerám dosku lupou…','Kontrolujem káble a konektory…','Skúšam ventilátory…'], post:['Zapínam PC…','Sledujem LED na doske…','Počúvam pípania…','Čítam POST kód…'], volt:['Meriam 12 V vetvu…','Meriam 5 V a 3,3 V…','Meriam napájanie pätice…','Zapisujem hodnoty…'], stress:['Spúšťam 3D záťaž…','Teplota grafiky stúpa…','Sledujem takty a pády…','Vyhodnocujem…'], mon:['Biela plocha…','Červená plocha…','Zelená plocha…','Modrá a čierna plocha…']}[k];
  runTask({title:'Diagnostika: '+c[1], min:dgMin(k), lines, fx:c[4], done:()=>{ const f = fltOn(pc) ? pc.flt : null; pc.dg = pc.dg||{};
    if (f && FIND(f).includes(k)){ f.found = 1; pc.dg[k] = 'porucha!'; beep(SND.bell);
      return sheet('<div class="v5res rb"><i>'+SV(c[5])+'</i><h3>Našiel si poruchu!</h3><p><b>'+esc(FLT[f.id].n)+'</b></p><p>'+esc(fltFound(f))+'</p><p class="mute">Oprava: '+esc(FLT[f.id].fix)+(f.id==='bios'?(dd(pc.mobo).y>=2016?' – doska má USB BIOS Flashback, stačí USB kľúč.':' – stará doska, treba Programátor BIOS.'):'')+'. Alebo vymeň celý chybný diel.</p><button class="p" data-a="v5fix">Opraviť teraz</button> <button data-a="close">Neskôr</button></div>'); }
    let t = '';
    if (k==='vis') t = 'Nič podozrivé na doske ani kábloch. Prach v PC: '+Math.round(pc.dust||0)+' %'+(pc.paste?'':', na procesore chýba pasta')+'.';
    if (k==='post') t = r.st==='err' ? 'PC nenabehne: '+r.msg+(r.code&&S.tools.postkarta?' POST kód '+r.code+'.':'') : 'Štart prebehol normálne, BIOS hlási všetky diely.';
    if (k==='volt') t = pc.psu && pc.psu.b ? 'Zdroj nedáva žiadne napätie – zdroj je mŕtvy.' : 'Napätia sú v norme: 12,1 V · 5,0 V · 3,3 V.';
    if (k==='stress'){ const g = gpuT(pc); t = g ? 'Grafika sa ustálila na '+g+' °C – '+(g>90?'dosť horúca, skontroluj prach.':'v poriadku.') : 'PC nemá samostatnú grafiku.'; }
    if (k==='mon') t = 'Na farebných plochách nie sú žiadne chybné pixely.';
    pc.dg[k] = 'OK'; sheet('<div class="v5res rg"><i>'+SV(c[5])+'</i><h3>'+esc(c[1])+': bez nálezu</h3><p>'+esc(t)+'</p><button data-a="v5diag">Ďalšia kontrola</button> <button data-a="close">Zavrieť</button></div>'); }}); }
function fixRun(){ const pc = pcById(U.pc); if (!pc || !fltOn(pc)) return toast('Na tomto PC nie je žiadna známa porucha.'); const f = pc.flt, F = FLT[f.id];
  if (!f.found) return toast('Najprv nájdi príčinu cez Diagnostiku.');
  let min = F.min, cost = 0, title = 'Oprava: '+F.n, lines = ['Pripravujem náradie…','Rozoberám…','Opravujem…','Skladám a kontrolujem…'], ch = 1;
  if (f.id==='caps'){ if (!S.tools.spajk) return toast('Potrebuješ spájkovačku (E-shop → Náradie).'); if (!S.tools.kondenzatory) return toast('Potrebuješ sadu kondenzátorov (E-shop → Náradie, 12 €).'); lines = ['Vyberám dosku zo skrinky…','Odsávam cín zo starých kondenzátorov…','Spájkujem nové kondenzátory…','Kontrolujem polaritu…']; ch = 0.88; }
  if (f.id==='conn'){ if (!S.tools.spajk) return toast('Potrebuješ spájkovačku (E-shop → Náradie).'); lines = ['Vyberám grafiku…','Odspájkovávam zvyšky konektora…','Spájkujem nový konektor…','Meriam spoje…']; ch = 0.82; }
  if (f.id==='gpupaste'){ if (!S.tools.pasta) return toast('Potrebuješ teplovodivú pastu (E-shop → Náradie).'); lines = ['Vyberám grafiku a odskrutkovávam chladič…','Čistím starú pastu izopropylom…','Nanášam novú pastu…','Skladám chladič a testujem…']; }
  if (f.id==='bios'){ const nw = dd(pc.mobo).y >= 2016; if (nw && !S.tools.usb) return toast('Potrebuješ USB kľúč (E-shop → Náradie) – doska má BIOS Flashback.'); if (!nw && !S.tools.programator) return toast('Stará doska: potrebuješ Programátor BIOS (E-shop → Náradie).');
    lines = nw ? ['Sťahujem BIOS od výrobcu…','Kopírujem súbor na USB…','Držím tlačidlo Flashback…','Doska bliká – flashuje sa…'] : ['Pripájam klip na čip BIOSu…','Mažem poškodený obsah…','Zapisujem nový BIOS…','Overujem zápis…']; }
  if (f.id==='fan' && !S.tools.ventilatory){ cost = 12; min += 20; lines = ['Bežím po ventilátor do obchodu vedľa…','Vyberám starý ventilátor…','Montujem nový…','Skúšam otáčky…']; if (S.money < cost) return toast('Nemáš 12 € na nový ventilátor.'); }
  else if (f.id==='fan') lines = ['Vyberám starý ventilátor…','Beriem náhradný zo sady…','Montujem nový…','Skúšam otáčky…'];
  if (f.id==='pixel' && f.dead){ cost = 45; min = 40; title = 'Výmena panelu monitora'; lines = ['Rozoberám rám monitora…','Vyberám poškodený panel…','Vkladám nový panel…','Testujem farby…']; if (S.money < cost) return toast('Nový panel stojí 45 €.'); }
  else if (f.id==='pixel'){ ch = 0.7; lines = ['Púšťam blikajúce farby na pixel…','Jemne masírujem panel handričkou…','Znova blikajúce farby…','Kontrolujem…']; }
  if (f.id==='cable') lines = ['Otváram bočnicu…','Hľadám odpojený kábel…','Zapájam '+CABLE[f.sub]+'…','Hotovo'];
  if (S.min + min > 23*60) return toast('Je neskoro. Choď spať a pokračuj ráno.');
  closeSheet();
  if (f.id==='caps') useTool('kondenzatory'); if (f.id==='gpupaste') useTool('pasta'); if (f.id==='fan' && S.tools.ventilatory) useTool('ventilatory'); if (cost) S.money -= cost;
  runTask({title, min, lines, fx:f.id==='pixel'&&f.dead?'scan':F.fx, done:()=>{
    if (Math.random() < ch){ f.fixed = 1; if (f.id==='gpupaste' && pc.gpu) pc.gpu.hp = Math.min(100, hpOf(pc.gpu)+10); if (f.id==='fan' && f.sub!=='psu' && pc[f.sub]) pc[f.sub].hp = Math.min(100, hpOf(pc[f.sub])+25); beep(SND.cash);
      sheet('<div class="v5res rg"><i>'+SV('<path d="M5 12l5 5L20 7"/>')+'</i><h3>Opravené!</h3><p>'+esc(F.n)+' – hotovo.</p><p class="mute">Zapni PC a over, že všetko ide. Potom môžeš zákazku odovzdať.</p><button class="p" data-a="close">Super</button></div>'); }
    else if (f.id==='pixel'){ f.dead = 1; beep(SND.err); sheet('<div class="v5res rb"><h3>Pixel je naozaj mŕtvy</h3><p>Program ani masáž nepomohli. Pomôže už len výmena panelu (45 €, 40 min), alebo zákazníkovi vysvetli situáciu a vzdaj zákazku.</p><button class="p" data-a="v5fix">Vymeniť panel (45 €)</button> <button data-a="close">Neskôr</button></div>'); }
    else { beep(SND.err); sheet('<div class="v5res rb"><h3>Nepodarilo sa</h3><p>Spoj nedrží – skús to ešte raz'+(f.id==='caps'?' (spotrebuje sa ďalší kondenzátor)':'')+', alebo vymeň celý diel.</p><button class="p" data-a="v5fix">Skúsiť znova</button> <button data-a="close">Neskôr</button></div>'); } }}); }
const _vBench5 = vBench;
vBench = function(){ let h = _vBench5(); const pc = pcById(U.pc); if (!pc || U.v!=='bench') return h;
  const on = fltOn(pc), f = pc.flt;
  h = h.replace('<button data-a="clean">', '<button class="v5dgbtn" data-a="v5diag">'+SV('<path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v3a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="12" r="2"/>')+'Diagnostika</button>'+(on && f.found ? '<button class="p v5fixb" data-a="v5fix">'+SV('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>')+'Opraviť: '+esc(FLT[f.id].sh)+'</button>' : '')+'<button data-a="clean">');
  if (f && (f.found || f.fixed)) h = h.replace('</div><div class="bl">', '<div class="v5flt '+(on?'rb':'rg')+'"><i>'+SV(on?'<path d="M12 3l9 16H3zM12 10v4M12 17h.01"/>':'<path d="M5 12l5 5L20 7"/>')+'</i><div><b>'+(on?'Porucha: ':'Opravené: ')+esc(FLT[f.id].n)+'</b><span>'+esc(on?fltFound(f):f.rep?'Chybný diel bol vymenený.':'Porucha je odstránená.')+'</span></div></div></div><div class="bl">');
  return h; };

// --- sklad 2.0 ---
const SKF = [['','Všetko'],['ok','Funkčné'],['bad','Pokazené'],['free','Voľné (nevystavené)'],['sale','V predaji'],['old','Staré (mimo obchodov)'],['worn','Opotrebované']];
const SKS = [['new','Najnovšie prijaté'],['vd','Hodnota ↓'],['va','Hodnota ↑'],['name','Názov A–Z'],['age','Najstaršie'],['hp','Zdravie ↑'],['cat','Podľa kategórie']];
const KICO = {cpu:'<rect x="6" y="6" width="12" height="12" rx="1.5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>', gpu:'<rect x="2" y="7" width="20" height="10" rx="2"/><circle cx="8" cy="12" r="2.5"/><circle cx="16" cy="12" r="2.5"/>', mobo:'<rect x="4" y="3" width="16" height="18" rx="1.5"/><rect x="8" y="7" width="5" height="5"/><path d="M15 6v10M8 16h4"/>', ram:'<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M7 11v2M11 11v2M15 11v2M3 18h18"/>', psu:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="10" cy="12" r="3.5"/><path d="M17 9v6"/>', disk:'<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="12" cy="11" r="4"/><path d="M8 17h3"/>', cool:'<circle cx="12" cy="12" r="8"/><path d="M12 12l4-5M12 12l-5-3M12 12l1 6"/>', case:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M9 6h6M12 17h.01"/>', mon:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'};
const isOld = p => { const d = dd(p); return !p.b && released(d) && (!inShop(d) || age(d) >= 6); };
function skList(){ const q = (U.v5sq||'').toLowerCase(), c = U.v5sc||'', f = U.v5sf||'', so = U.v5ss||'new';
  let L = S.inv.filter(p=>(!c || p.k===c) && (!q || dd(p).n.toLowerCase().includes(q)) && (!f || (f==='ok'&&!p.b) || (f==='bad'&&p.b) || (f==='free'&&!chanOf(p)&&!p.b) || (f==='sale'&&chanOf(p)) || (f==='old'&&isOld(p)) || (f==='worn'&&!p.b&&hpOf(p)<50)));
  const v = p => p.b ? 0 : price(dd(p));
  if (so==='new') L = L.slice().reverse(); else L.sort((a,b)=> so==='vd' ? v(b)-v(a) : so==='va' ? v(a)-v(b) : so==='name' ? dd(a).n.localeCompare(dd(b).n,'sk') : so==='age' ? age(dd(b))-age(dd(a)) : so==='hp' ? hpOf(a)-hpOf(b) : (Object.keys(KN).indexOf(a.k)-Object.keys(KN).indexOf(b.k)) || v(b)-v(a));
  return L; }
vSklad = function(){ const b = biz(), I = S.inv, val = I.reduce((a,p)=>a+(p.b?0:price(dd(p))),0), paid = I.reduce((a,p)=>a+(p.paid||0),0), sale = I.filter(chanOf), bad = I.filter(p=>p.b), old = I.filter(isOld);
  let h = sceneH('sklad','Sklad','Diely, monitory a tovar na predaj',[I.length+' ks', 'hodnota '+eur(val), bad.length+' pokazených']);
  h += '<div class="v5kpi"><div><span>Hodnota skladu</span><b data-v5cnt="'+val+'">'+eur(val)+'</b></div><div><span>Nakúpené za</span><b>'+eur(paid)+'</b></div><div><span>V predaji</span><b>'+sale.length+' ks</b></div><div><span>Staré diely</span><b class="'+(old.length?'warn':'')+'">'+old.length+' ks</b></div></div>';
  const cnt = {}; for (const p of I) cnt[p.k] = (cnt[p.k]||0) + 1; const ks = Object.keys(KN).filter(k=>cnt[k]), mx = Math.max(1, ...Object.values(cnt));
  h += '<div class="v5rack"><div class="v5rk">'+(ks.length ? ks.map((k,i)=>'<button class="v5box'+(U.v5sc===k?' on':'')+'" style="--i:'+i+';--h:'+(38+Math.round(cnt[k]/mx*52))+'%" data-a="v5skc" data-x="'+(U.v5sc===k?'':k)+'"><i>'+SV(KICO[k])+'</i><b>'+cnt[k]+'</b><span>'+KN[k]+'</span></button>').join('') : '<p class="v5rke">Regály sú prázdne. Diely objednávaš v E-shope na svojom počítači alebo na Bazári.</p>')+'</div><div class="v5rkb"></div></div>';
  if (!I.length) return h;
  h += '<div class="v5tool"><input type="search" data-ch="v5sq" placeholder="Hľadať v sklade…" value="'+esc(U.v5sq||'')+'" enterkeyhint="search"><label>Zobraziť<select data-ch="v5sf">'+SKF.map(o=>'<option value="'+o[0]+'"'+((U.v5sf||'')===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label><label>Zoradiť<select data-ch="v5ss">'+SKS.map(o=>'<option value="'+o[0]+'"'+((U.v5ss||'new')===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label></div>';
  h += '<div class="v5bulk"><button data-a="v5old"'+(old.length?'':' disabled')+'>'+SV('<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>')+'Výpredaj starých ('+old.length+')</button><button data-a="v5scrap"'+(bad.length?'':' disabled')+'>'+SV('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>')+'Pokazené do šrotu ('+bad.length+')</button></div>';
  const L = skList();
  h += '<div class="v5cnt">'+L.length+' z '+I.length+' položiek'+(U.v5sc||U.v5sf||U.v5sq?' · <button class="v5lnk" data-a="v5skreset">zrušiť filtre</button>':'')+'</div>';
  h += L.length ? '<div class="v5sk">'+L.map((p,i)=>{ const d = dd(p), ch = chanOf(p), hp = hpOf(p), val = p.b ? 0 : price(d);
    return '<button class="v5skr'+(p.b?' bk':'')+'" style="--i:'+Math.min(i,14)+'" data-a="v5it" data-x="'+p.u+'"><span class="v5skt'+(p.b?' bk':'')+'">'+prodImg(d)+'</span><span class="v5skm"><b>'+esc(d.n)+'</b><small>'+KN[p.k]+' · '+(d.y)+(WR[p.k]&&!p.b?' · <i class="v5hp '+(hp<35?'bad':hp<60?'mid':'ok')+'"><i style="width:'+Math.round(hp)+'%"></i></i>':'')+'</small><span class="v5tags">'+(p.b?'<em class="b">pokazený</em>':'')+(ch==='shop'?'<em class="s">predajňa '+eur(p.sp)+'</em>':ch==='esh'?'<em class="e">e-shop '+eur(p.list)+'</em>':ch==='ad'?'<em class="a">bazár</em>':'')+(isOld(p)?'<em class="o">starý</em>':'')+(p.vyp?'<em class="o">výpredaj</em>':'')+'</span></span><span class="v5skv"><b>'+eur(val)+'</b>'+(p.paid?'<small>kúpené '+eur(p.paid)+'</small>':'')+'</span></button>'; }).join('')+'</div>' : '<p class="mute">Nič nezodpovedá filtrom.</p>';
  return h; };
function itemSheet(u){ const p = S.inv.find(x=>x.u==u); if (!p) return closeSheet(); const d = dd(p), b = biz(), ch = chanOf(p), val = p.b ? 0 : price(d), hp = hpOf(p);
  const rma = p.b && p.nw!=null && S.day-p.nw<=14;
  sheet('<div class="v5its"><div class="v5ith"><div class="v5iti">'+prodImg(d)+'</div><div><small>'+KN[p.k].toUpperCase()+'</small><h3>'+esc(d.n)+'</h3><div class="v5tags">'+(p.b?'<em class="b">pokazený</em>':'<em class="g">funkčný</em>')+(ch==='shop'?'<em class="s">v predajni za '+eur(p.sp)+'</em>':ch==='esh'?'<em class="e">v e-shope za '+eur(p.list)+'</em>':ch==='ad'?'<em class="a">inzerát na Bazári</em>':'')+'</div></div></div>'
    + '<div class="v5kpi sm"><div><span>Hodnota</span><b>'+eur(val)+'</b></div><div><span>Na Bazári</span><b>~'+eur(fairUsed(p))+'</b></div><div><span>Kúpené za</span><b>'+(p.paid?eur(p.paid):'–')+'</b></div>'+(WR[p.k]?'<div><span>Zdravie</span><b class="'+(p.b?'bad':hp<35?'bad':hp<60?'warn':'')+'">'+(p.b?'✕':Math.round(hp)+' %')+'</b></div>':'')+'</div>'
    + partInfo(d)
    + '<div class="v5acts">'
    + (p.k==='mon'?'<button data-a="v5do" data-x="setmon" data-y="'+p.u+'">Pripojiť k môjmu PC</button>':'')
    + (rma?'<button class="g" data-a="v5do" data-x="rma" data-y="'+p.u+'">Reklamovať ('+eur(p.paid||0)+')</button>':'')
    + (p.b && REP[p.k]!=null?'<button data-a="v5do" data-x="repair" data-y="'+p.u+'">Opraviť spájkovačkou</button>':'')
    + (!p.b?'<button data-a="v5sp" data-x="'+p.u+'"'+(b.shop?'':' disabled')+'>'+(ch==='shop'?'Cena v predajni':'Do predajne')+(b.shop?'':' (nemáš predajňu)')+'</button>':'')
    + (!p.b && b.esh?'<button data-a="v5do" data-x="list" data-y="'+p.u+'">'+(ch==='esh'?'Cena v e-shope':'Do e-shopu')+'</button>':'')
    + (ch!=='ad'?'<button data-a="v5adfrom" data-x="'+p.u+'">Inzerát na Bazár</button>':'')
    + (ch?'<button class="r" data-a="v5unl" data-x="'+p.u+'">Stiahnuť z predaja</button>':'')
    + '<button data-a="v5do" data-x="sellpart" data-y="'+p.u+'">'+(p.b?'Vyhodiť':'Predať výkupcovi za '+eur(Math.round(val*0.5)))+'</button>'
    + '</div><button data-a="close">Zavrieť</button></div>'); }
function spSheet(u){ const p = S.inv.find(x=>x.u==u); if (!p) return; const base = price(dd(p)); U.v5spp = U.v5spp && U.v5spp.u==u ? U.v5spp : {u, pr:p.sp || base};
  const pp = U.v5spp, f = pp.pr/Math.max(1,base), c = shopCh(p, pp.pr);
  sheet('<h3>Cena v predajni</h3><p><b>'+esc(dd(p).n)+'</b><br><span class="mute">Bežná cena v obchodoch '+eur(base)+(p.paid?' · kúpené za '+eur(p.paid):'')+'</span></p><div class="sppr"><button data-a="v5spp" data-x="-5">−5</button><b>'+eur(pp.pr)+'</b><button data-a="v5spp" data-x="5">+5</button></div>'
    + '<div class="spopts">'+[[0.7,'výpredaj'],[0.9,'akcia'],[1,'bežná'],[1.1,'+10 %'],[1.25,'+25 %']].map(([x,t])=>'<button class="'+(pp.pr===Math.round(base*x)?'on':'')+'" data-a="v5spp" data-x="='+Math.round(base*x)+'">'+eur(base*x)+'<small>'+t+'</small></button>').join('')+'</div>'
    + '<p class="spprof">Šanca predaja: <b>~'+Math.round(c*100)+' % denne</b>'+(p.paid?' · zisk <b class="'+(pp.pr-p.paid<0?'bad':'ok')+'">'+(pp.pr-p.paid<0?'−':'+')+eur(Math.abs(pp.pr-p.paid))+'</b>':'')+'</p>'
    + (biz().emp.predavac?'':'<p class="v5warnb dk">Predajňa nemá predavača – tovar sa nepredá, kým ho nezamestnáš.</p>')
    + '<div class="row"><button class="p" data-a="v5spok">Vystaviť v predajni</button>'+(p.sp?'<button class="r" data-a="v5unl" data-x="'+p.u+'">Stiahnuť</button>':'')+'<button data-a="close">Zrušiť</button></div>'); }
function shopCh(p, pr){ const f = pr/Math.max(1, price(dd(p))); return Math.max(0.03, Math.min(0.8, (0.5 - (f-0.9)*1.15) * (1 + Math.min(0.3, Math.max(0,S.rep)/100)) + (p.vyp?0.12:0))); }
function oldSheet(){ const b = biz(), old = S.inv.filter(isOld), v = old.reduce((a,p)=>a+price(dd(p)),0);
  sheet('<h3>Výpredaj starých dielov</h3><p class="mute">'+old.length+' dielov, ktoré sa už v obchodoch nepredávajú alebo sú staršie ako 6 rokov. Ich hodnota rokmi klesá – je lepšie ich predať.</p><div class="v5oldl">'+old.slice(0,8).map(p=>'<span>'+esc(dd(p).n)+' <b>'+eur(price(dd(p)))+'</b></span>').join('')+(old.length>8?'<span>…a ďalších '+(old.length-8)+'</span>':'')+'</div><p>Spolu hodnota <b>'+eur(v)+'</b></p>'
    + '<div class="skipg"><button data-a="v5oldgo" data-x="buy"><b>Predať výkupcovi – '+eur(v*0.4)+'</b><span>hneď, 40 % hodnoty</span></button>'
    + '<button data-a="v5oldgo" data-x="shop"'+(b.shop?'':' disabled')+'><b>Výpredaj v predajni (−30 %)</b><span>'+(b.shop?'predáva sa postupne':'nemáš predajňu')+'</span></button>'
    + '<button data-a="v5oldgo" data-x="esh"'+(b.esh?'':' disabled')+'><b>Výpredaj v e-shope (−25 %)</b><span>'+(b.esh?'predáva sa postupne':'nemáš e-shop')+'</span></button>'
    + '<button data-a="v5oldgo" data-x="bz"><b>Hromadne na Bazár</b><span>inzeráty s fotkou na stole, cena podľa trhu (15 min)</span></button></div><button data-a="close">Zrušiť</button>'); }
function oldGo(x){ const old = S.inv.filter(isOld), V = v25(); if (!old.length) return closeSheet(); let n = 0, sum = 0;
  if (x==='buy'){ for (const p of old){ unlistPart(p); sum += Math.round(price(dd(p))*0.4); S.inv = S.inv.filter(y=>y!==p); n++; } S.money += sum; S.stats.earned += sum; beep(SND.cash); toast('Výkupca kúpil '+n+' ks za '+eur(sum)+'.'); }
  if (x==='shop'){ for (const p of old){ unlistPart(p); p.sp = Math.max(1, Math.round(price(dd(p))*0.7)); p.vyp = 1; n++; } toast(n+' ks vystavených vo výpredaji v predajni.'); }
  if (x==='esh'){ for (const p of old){ unlistPart(p); p.list = Math.max(1, Math.round(price(dd(p))*0.75)); p.vyp = 1; n++; } toast(n+' ks vystavených vo výpredaji v e-shope.'); }
  if (x==='bz'){ if (!act(15)) return; for (const p of old.slice(0,10)){ unlistPart(p); const id = S.n++, d = dd(p); p.ad = id; V.my.unshift({id, u:p.u, pr:fairUsed(p), ph:'stol', st:'used', d:S.day, views:0, offers:[], t:d.n+' – používané'}); n++; } toast(n+' inzerátov pridaných na Bazár.'); }
  closeSheet(); render(); }

// --- predajňa: regál a výklad ---
function shopFrontH(){ const b = biz(), V = v25(), open = b.shop && b.emp.predavac, it = S.inv.filter(p=>p.sp && !p.b), last = V.shopLog[0], hot = last && last.d >= S.day-1 && last.n;
  const sh = a => '<div class="v5shf">'+a.map(p=>'<span class="v5prod">'+prodImg(dd(p))+'<em>'+eur(p.sp)+'</em></span>').join('')+'</div>';
  return '<div class="v5front'+(open?' open':'')+(b.shop?'':' none')+'"><div class="v5sky"></div><div class="v5aw"></div><div class="v5sign"><b>MICHAL PC</b><span>servis · predajňa</span></div><div class="v5neon">'+(open?'OTVORENÉ':b.shop?'ZATVORENÉ':'ČOSKORO')+'</div>'
    + '<div class="v5win">'+(it.length ? sh(it.slice(0,4))+sh(it.slice(4,8)) : '<div class="v5empty">'+(b.shop?'Výklad je prázdny':'Na prenájom')+'</div>')+'<i class="v5glare"></i></div><div class="v5door"><i></i></div>'
    + (open ? '<i class="v5cust a"></i><i class="v5cust b"></i><i class="v5cust c"></i>' : '')+(hot?'<div class="v5kach">+'+eur(last.sum)+'</div>':'')+'<div class="v5walk"></div></div>'; }
function shopShelfH(){ const b = biz(), V = v25(), it = S.inv.filter(p=>p.sp), sum = it.reduce((a,p)=>a+(p.sp||0),0);
  let h = '<h3 class="sec">Regál predajne</h3>';
  if (!b.shop) return h + '<div class="card v5shc"><p class="mute">Keď otvoríš kamennú predajňu (reputácia 10), môžeš sem zo skladu vystaviť diely s vlastnou cenou. Predavač ich predáva okoloidúcim.</p></div>';
  h += '<div class="card v5shc"><div class="v5kpi sm"><div><span>Vystavené</span><b>'+it.length+' ks</b></div><div><span>Hodnota regálu</span><b>'+eur(sum)+'</b></div><div><span>Predavač</span><b class="'+(b.emp.predavac?'':'warn')+'">'+(b.emp.predavac?'v práci':'chýba')+'</b></div></div>';
  const days = V.shopLog.slice(0,7).reverse(), mx = Math.max(1, ...days.map(x=>x.sum));
  if (days.length) h += '<div class="v5chart">'+days.map((x,i)=>'<div style="--i:'+i+'"><i style="height:'+Math.max(4,Math.round(x.sum/mx*100))+'%"></i><b>'+eur(x.sum)+'</b><span>'+dshort(x.d)+'</span></div>').join('')+'</div><p class="v5sm" style="text-align:center">Tržby z dielov za posledné dni</p>';
  h += it.length ? '<div class="v5shg">'+it.map((p,i)=>'<button class="v5shi'+(p.b?' bk':'')+'" style="--i:'+Math.min(i,12)+'" data-a="v5sp" data-x="'+p.u+'"><span>'+prodImg(dd(p))+'</span><b>'+esc(dd(p).n)+'</b><em class="'+(p.vyp?'vyp':'')+'">'+eur(p.sp)+'</em><small>'+(p.vyp?'výpredaj · ':'')+'šanca ~'+Math.round(shopCh(p,p.sp)*100)+' %</small></button>').join('')+'</div>' : '<p class="mute">Regál je prázdny.</p>';
  return h + '<button class="p v5wide" data-a="v5gosk">'+RI.sklad+'Pridať tovar zo skladu</button></div>'; }

// --- noc ---
function v25Night(L){ const V = v25(), b = biz();
  for (const s of V.ship.filter(x=>x.d<=S.day)){
    if (s.scam){ L.push('Balík od „'+s.s+'“ neprišiel a predajca neodpovedá. Naletel si podvodníkovi (−'+eur(s.pr)+').'); V.toRate.unshift({n:s.s, nm:s.nm, d:S.day, scam:1, pr:s.pr}); V.bzLog.unshift({d:S.day, t:'Podvod: '+s.nm, x:-s.pr});
      mail('Bazár.sk – bezpečnosť','Ako sa nedať oklamať','Dobrý deň,\n\nzaznamenali sme podozrivé správanie predajcu '+s.s+'. Ak ste mu poslali peniaze vopred, nahláste ho cez Bazár → Ohodnoť predajcov.\n\nTipy:\n• neplaťte vopred novým účtom bez hodnotení\n• podozrivo nízka cena = varovanie\n• uprednostnite osobný odber alebo Bezpečnú platbu\n\nTím Bazár.sk'); continue; }
    if (s.part.b && s.ok){ S.money += s.pr; L.push('Diel z Bazáru ('+s.nm+') prišiel pokazený. Bezpečná platba ti vrátila '+eur(s.pr)+' a balík ide späť.'); V.toRate.unshift({n:s.s, nm:s.nm, d:S.day}); continue; }
    s.part.paid = s.pr; S.inv.push(s.part); L.push('Kuriér priniesol z Bazáru: '+s.nm+'.'); V.toRate.unshift({n:s.s, nm:s.nm, d:S.day}); V.bzLog.unshift({d:S.day, t:'Kúpené poštou: '+s.nm, x:-s.pr}); }
  V.ship = V.ship.filter(x=>x.d>S.day); V.toRate = V.toRate.slice(0,6); V.bzLog = V.bzLog.slice(0,30);
  for (const r of V.rpt.filter(x=>x.d<=S.day)){ if (r.ok){ S.money += r.pr; mail('Banka24','Vrátenie platby','Dobrý deň,\n\nna základe vášho nahlásenia sa podarilo zablokovať účet podvodníka '+r.s+' a vrátiť vám '+eur(r.pr)+'.\n\nBanka24'); L.push('Banka ti vrátila '+eur(r.pr)+' od podvodníka '+r.s+'.'); }
    else mail('Banka24','Nahlásenie podvodu','Dobrý deň,\n\nprípad predajcu '+r.s+' sme preverili, peniaze sa však už nepodarilo vrátiť – účet bol vybraný. Prípad sme odovzdali polícii.\n\nBanka24'); }
  V.rpt = V.rpt.filter(x=>x.d>S.day);
  for (const c of V.cmp.filter(x=>x.d<=S.day)){ S.money -= c.pr; S.inv.push(c.part); V.me.r += 1; V.me.n++; L.push('Kupec '+c.n+' vrátil pokazený diel ('+c.t+'). Musel si vrátiť '+eur(c.pr)+' a dostal si 1 ★.'); V.bzLog.unshift({d:S.day, t:'Vrátené: '+c.t, x:-c.pr}); }
  V.cmp = V.cmp.filter(x=>x.d>S.day);
  for (const a of [...V.my]){ const p = S.inv.find(x=>x.u==a.u); if (!p || p.ad!==a.id){ V.my = V.my.filter(x=>x!==a); delete V.ph[a.id]; continue; }
    a.views += Math.round(R(4,26)*phF(a.ph)*(a.top>=S.day?2.2:1)); a.offers = (a.offers||[]).filter(o=>o.d >= S.day-1);
    if (Math.random() < adChance(a, p)) { adSell(a, a.pr, pick(BZSELL), L); continue; }
    if (Math.random() < 0.4 && a.offers.length < 3){ const n = pick(BZSELL.concat(['Stano','Igor P.','Bea','Robo'])); a.offers.push({n, x:Math.max(1, Math.round(a.pr*(0.62+Math.random()*0.28))), d:S.day}); L.push('Bazár: '+n+' ti ponúka cenu za '+a.t+'.'); } }
  for (const p of S.inv) if (p.ad && !V.my.some(a=>a.id===p.ad)) delete p.ad;
  if (b.shop && b.emp.predavac){ let n = 0, sum = 0; for (const p of [...S.inv]) if (p.sp && !p.b && Math.random() < shopCh(p, p.sp)){ S.money += p.sp; S.stats.earned += p.sp; sum += p.sp; n++; S.inv = S.inv.filter(x=>x!==p); delete p.sp; delete p.vyp; }
    V.shopLog.unshift({d:S.day, n, sum}); V.shopLog = V.shopLog.slice(0,14); if (n) L.push('V predajni sa predalo '+n+' ks dielov za '+eur(sum)+'.'); }
  if (b.emp.opravar){ const j = S.jobs.find(x=>x.type==='fault' && !x.wait); const pc = j && pcById(j.pc);
    if (pc){ if (pc.flt){ pc.flt.found = 1; pc.flt.fixed = 1; } const pay = j.fee + (j.parts||0); S.money += pay; S.stats.earned += pay; S.stats.done++; S.rep += 1; S.cust[j.cust].ok++; S.pcs = S.pcs.filter(x=>x!==pc); S.jobs = S.jobs.filter(x=>x!==j); L.push('Opravár našiel a opravil poruchu u '+j.cust+' (+'+eur(pay)+').'); } }
}

// --- efekty: opravy, prechody, počítadlá ---
const FXS = {
  solder:'<svg viewBox="0 0 160 90" class="v5fx sol"><rect x="10" y="40" width="140" height="44" rx="4" fill="#1d5e3a"/><path d="M20 60h40M70 52h50M30 72h90M110 64h30" stroke="#3fa06a" stroke-width="2"/><rect x="62" y="46" width="12" height="16" rx="2" fill="#2f3a4a"/><rect x="84" y="46" width="12" height="16" rx="2" fill="#2f3a4a"/><g class="iron"><path d="M120 6L86 44" stroke="#c9ced6" stroke-width="5" stroke-linecap="round"/><path d="M128 0l-10 14" stroke="#ff7a1a" stroke-width="9" stroke-linecap="round"/></g><g class="spk"><circle cx="86" cy="45" r="2"/><circle cx="90" cy="42" r="1.5"/><circle cx="82" cy="41" r="1.2"/></g><g class="smk"><circle cx="88" cy="34" r="5"/><circle cx="84" cy="26" r="4"/></g></svg>',
  paste:'<svg viewBox="0 0 160 90" class="v5fx pst"><rect x="30" y="16" width="100" height="64" rx="6" fill="#2a2f38"/><rect x="58" y="30" width="44" height="36" rx="3" fill="#7d8792"/><circle class="blob" cx="80" cy="48" r="13" fill="#cfd5dc"/><path class="spat" d="M108 14l-26 30" stroke="#ffb347" stroke-width="6" stroke-linecap="round"/></svg>',
  scan:'<svg viewBox="0 0 160 90" class="v5fx scn"><rect x="10" y="12" width="140" height="70" rx="4" fill="#1d5e3a"/><path d="M20 30h60M90 30h50M20 50h120M20 68h50M80 68h60" stroke="#3fa06a" stroke-width="2"/><rect x="40" y="40" width="16" height="16" fill="#2f3a4a"/><rect x="100" y="36" width="22" height="22" fill="#2f3a4a"/><rect class="line" x="10" y="12" width="4" height="70" fill="#3a8dff"/><g class="lens"><circle cx="50" cy="44" r="14" fill="#3a8dff22" stroke="#e3e8ef" stroke-width="4"/><path d="M60 54l14 14" stroke="#e3e8ef" stroke-width="6" stroke-linecap="round"/></g></svg>',
  fan:'<svg viewBox="0 0 160 90" class="v5fx fanx"><rect x="45" y="5" width="80" height="80" rx="10" fill="#22272f"/><g class="rot"><circle cx="85" cy="45" r="8" fill="#555e6b"/><path d="M85 45c0-20 14-26 20-18M85 45c18 8 16 24 6 26M85 45c-16 12-30 4-27-6M85 45c-10-16 0-30 10-26" fill="#8c96a3"/></g></svg>',
  flash:'<svg viewBox="0 0 160 90" class="v5fx fls"><rect x="10" y="30" width="56" height="30" rx="3" fill="#2f3a4a"/><text x="38" y="50" text-anchor="middle" font-size="10" fill="#fff" font-family="monospace">USB</text><rect x="94" y="22" width="52" height="46" rx="3" fill="#1b1f26"/><text x="120" y="49" text-anchor="middle" font-size="9" fill="#ffb347" font-family="monospace">BIOS</text><g class="bits"><circle cx="70" cy="45" r="3"/><circle cx="80" cy="45" r="3"/><circle cx="90" cy="45" r="3"/></g></svg>',
  pixel:'<svg viewBox="0 0 160 90" class="v5fx pix"><rect x="20" y="6" width="120" height="70" rx="4" fill="#111"/><rect class="scr" x="26" y="12" width="108" height="58"/><rect class="dot" x="78" y="39" width="4" height="4" fill="#000"/><path d="M70 82h20" stroke="#555" stroke-width="5"/></svg>',
  cable:'<svg viewBox="0 0 160 90" class="v5fx cab"><rect x="98" y="24" width="40" height="42" rx="4" fill="#1b1f26"/><rect x="104" y="32" width="28" height="26" rx="2" fill="#000"/><g class="plug"><path d="M0 45h60" stroke="#ffb347" stroke-width="8"/><rect x="58" y="32" width="36" height="26" rx="3" fill="#2a2f38"/></g></svg>',
  dust:'<svg viewBox="0 0 160 90" class="v5fx dst"><rect x="50" y="10" width="70" height="70" rx="10" fill="#22272f"/><g class="rot"><circle cx="85" cy="45" r="7" fill="#555e6b"/><path d="M85 45c0-18 12-22 18-16M85 45c16 7 14 21 5 23M85 45c-14 11-27 4-24-5M85 45c-9-14 0-27 9-23" fill="#8c96a3"/></g><path d="M0 45h44" stroke="#3a8dff" stroke-width="6"/><g class="puff"><circle cx="128" cy="36" r="6"/><circle cx="138" cy="52" r="5"/><circle cx="132" cy="64" r="4"/></g></svg>',
  stress:'<svg viewBox="0 0 160 90" class="v5fx str"><rect x="8" y="10" width="144" height="70" rx="4" fill="#10141a"/><path class="ln" d="M14 70 C40 68 50 40 70 36 S110 20 150 18" stroke="#ff7a1a" stroke-width="3" fill="none"/><text x="146" y="74" text-anchor="end" font-size="10" fill="#9aa6b8" font-family="monospace">°C</text></svg>',
  post:'<svg viewBox="0 0 160 90" class="v5fx pst2"><rect x="30" y="14" width="100" height="62" rx="4" fill="#1d5e3a"/><rect x="62" y="30" width="36" height="22" rx="2" fill="#000"/><text class="code" x="80" y="46" text-anchor="middle" font-size="14" fill="#ff3b4f" font-family="monospace">--</text><circle class="led" cx="44" cy="64" r="4"/><circle class="led b" cx="56" cy="64" r="4"/></svg>',
  volt:'<svg viewBox="0 0 160 90" class="v5fx vlt"><rect x="56" y="6" width="48" height="78" rx="6" fill="#f2c230"/><rect x="62" y="14" width="36" height="20" rx="2" fill="#c8d6c0"/><text class="num" x="80" y="29" text-anchor="middle" font-size="11" fill="#222" font-family="monospace">12.1</text><circle cx="80" cy="56" r="11" fill="#2a2f38"/><path class="nd" d="M80 56l0-9" stroke="#fff" stroke-width="2"/><path d="M68 84l-20 6M92 84l20 6" stroke="#ff3b4f" stroke-width="3"/></svg>'
};
const _rt5 = runTask;
runTask = function(o){ if (o && !o.fx){ const t = o.title||''; o.fx = /^Oprava:/.test(t) ? 'solder' : /Čistenie/.test(t) ? 'dust' : /Servis|pasta/i.test(t) ? 'paste' : null; } return _rt5(o); };
const _taskH5 = taskH;
taskH = function(){ const h = _taskH5(), t = U.task; return t && t.fx && FXS[t.fx] ? h.replace('<div class="tk">', '<div class="tk v5tk"><div class="v5fxw">'+FXS[t.fx]+'</div>') : h; };
const _roomH5 = roomH;
roomH = function(){ const h = _roomH5(), hr = S.min/60, night = hr>=20 || hr<7;
  return h.replace(/<\/div>$/, '<div class="v5amb'+(night?' n':'')+'"><i class="lamp"></i>'+Array.from({length:9},(_,i)=>'<i class="mote" style="--x:'+(8+i*10.5)+'%;--d:'+(6+i%4*2.2)+'s;--dl:-'+(i*1.3)+'s"></i>').join('')+'</div></div>'); };
const TIX = v => ['dielna','predajna','sklad','bazar','zakazky','moj'].indexOf(v==='bench'?'dielna':v==='screen'?'moj':v);
const _render5 = render;
render = function(){ const pv = U.v5pv; _render5(); if (typeof document==='undefined') return; const a = $('#app');
  if (pv !== U.v){ const d = TIX(U.v) - TIX(pv); a.classList.remove('v5l','v5r'); if (pv && d){ void a.offsetWidth; a.classList.add(d>0?'v5r':'v5l'); } U.v5pv = U.v; }
  v5count(); };
function v5count(){ U.v5cv = U.v5cv || {}; document.querySelectorAll('[data-v5cnt]').forEach(el=>{ const to = +el.dataset.v5cnt, k = U.v+'|'+(el.dataset.k||''), from = U.v5cv[k]!=null ? U.v5cv[k] : 0; U.v5cv[k] = to; if (from===to) return;
  const t0 = performance.now(), dur = 700; const step = now => { const p = Math.min(1, (now-t0)/dur), e = 1-Math.pow(1-p,3); el.textContent = eur(from + (to-from)*e); if (p<1) requestAnimationFrame(step); }; requestAnimationFrame(step); }); }
if (typeof document!=='undefined') document.addEventListener('change', e => { const t = e.target; if (!t || !t.matches || !t.matches('input[data-v5ph]')) return; const fl = t.files && t.files[0]; if (!fl) return;
  const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const W = 360, H = 270, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), s = Math.max(W/im.width, H/im.height), w = im.width*s, hh = im.height*s;
    g.drawImage(im, (W-w)/2, (H-hh)/2, w, hh); try{ if (U.v5ad){ U.v5ad.own = c.toDataURL('image/jpeg', 0.72); U.v5ad.ph = 'own'; } }catch(err){ toast('Fotku sa nepodarilo načítať.'); } render(); }; im.onerror = () => toast('Tento formát fotky sa nedá načítať.'); im.src = rd.result; }; rd.readAsDataURL(fl); });

// pôvodné pohľady rozšírené o novinky
const _bazarH5 = bazarH;
bazarH = function(){ return bzBuyH(); };
const _install5 = install;
install = function(pc, u){ if (!pc) return; const p = S.inv.find(x=>x.u==u); _install5(pc, u); if (p && !S.inv.includes(p)) unlistPart(p); };
BZCAT.push(['mon','Monitory']);
bzBuyH = function(){
  if (!S.bz || (S.bz[0] && !S.bz[0].loc)) genBz();
  const V = v25(); for (const b of S.bz) bzEnrich(b); const t = U.v5bzt || 'buy';
  const head = '<div class="bzhd"><b>Bazár<span>.sk</span></b><small>'+S.bz.length+' inzerátov · nové každé ráno</small></div><div class="v5bzt">'+[['buy','Kúpiť'],['my','Moje inzeráty'+(V.my.length?' ('+V.my.length+')':'')],['new','+ Pridať inzerát']].map(x=>'<button class="'+(t===x[0]?'on':'')+'" data-a="v5bzt" data-x="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>';
  if (t==='my') return '<div class="bzs">'+head+myAdsH()+'</div>';
  if (t==='new') return '<div class="bzs">'+head+newAdH()+'</div>';
  if (U.bzd){ const b = S.bz.find(x=>x.id==U.bzd); if (b){ const it = bzItem(b), si = sellerInfo(b.seller), F = bzFlags(b), n = b.neg;
    return '<div class="bzs"><div class="bzhd"><button class="bzback" data-a="bzd" data-x="">‹ Späť na inzeráty</button></div><div class="bzdet"><div class="bzimg v5bzimg">'+(it?prodImg(it):'')+(b.top?'<em class="v5topb">TOP</em>':'')+'</div><h3>'+esc(b.nm)+'</h3><div class="bzpr">'+(b.pr<b.pr0?'<s>'+eur(b.pr0)+'</s> ':'')+eur(b.pr)+'</div>'
      + '<button class="v5seller" data-a="v5seller" data-x="'+esc(b.seller)+'">'+ava(b.seller,'sm')+'<span><b>'+esc(b.seller)+(si.ver?' <em class="v5ver">✓</em>':'')+'</b>'+(si.cnt?stars(si.avg,'sm')+' '+si.avg.toFixed(1)+' ('+si.cnt+')':'<small>bez hodnotení</small>')+'</span><i>›</i></button>'
      + '<div class="bzmeta"><span>📍 '+esc(b.loc)+'</span><span>👁 '+b.views+'×</span><span>🕒 pred '+b.h+' h</span>'+(b.ship?'<span>📦 aj poštou</span>':'')+'</div>'
      + (F.length ? '<div class="v5flags"><b>'+(F.length>=3?'⚠ Vysoké riziko podvodu':'⚠ Na čo si dať pozor')+'</b>'+F.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>' : '<div class="v5flags ok"><b>✓ Inzerát vyzerá dôveryhodne</b></div>')
      + '<p class="bzq2">„'+esc(b.note)+'“</p><p>'+esc(b.desc||'')+'</p>'+(b.pc?'<p class="bzspec">'+allParts(b.pc).map(p=>esc(dd(p).n)).join(' · ')+'</p>':'')
      + '<div class="v5neg"><b>Zjednávanie</b>'+(n && n.log.length ? '<div class="v5nl">'+n.log.map(m=>'<div class="v5nm '+(m.me?'r':'l')+'">'+esc(m.t)+'</div>').join('')+'</div>' : '<p class="v5sm">Napíš predajcovi ponuku. Keď prepáliš, môže sa uraziť.</p>')
      + (n && n.end ? '<p class="v5sm bad">Predajca s tebou už nekomunikuje.</p>' : n && n.ok ? '<p class="v5sm okc">Dohodnutá cena '+eur(b.pr)+'.</p>' : '<div class="v5nb">'+[10,20,35].map(x=>'<button data-a="v5neg" data-x="'+b.id+'" data-y="'+x+'">'+eur(Math.round(b.pr*(1-x/100)))+'<small>−'+x+' %</small></button>').join('')+'</div>')+'</div>'
      + (b.scam ? '<button class="bzbuy v5pre" data-a="v5bzpre" data-x="'+b.id+'">Zaplatiť '+eur(b.pr)+' vopred prevodom</button><p class="mute bzwarn">Predajca chce peniaze vopred na účet. Ak je to podvodník, peniaze sú preč.</p>'
        : (n && n.end ? '' : '<button class="bzbuy" data-a="bzbuy" data-x="'+b.id+'">Kúpiť za '+eur(b.pr)+' a vyzdvihnúť (30 min)</button><button class="bzbuy v5try2" data-a="v5bztry" data-x="'+b.id+'">Ísť pozrieť a vyskúšať pred kúpou (50 min)</button>'+(b.ship?'<button class="bzbuy v5ship" data-a="v5bzship" data-x="'+b.id+'">Poslať kuriérom – Bezpečná platba ('+eur(Math.round(b.pr*1.05)+4)+', zajtra)</button>':''))
          + '<p class="mute bzwarn">Bazár je bez záruky – diel môže byť pokazený. Pri skúšaní na mieste to zistíš, Bezpečná platba ti vráti peniaze, ak diel nesedí s popisom.</p>')
      + '</div></div>'; } U.bzd = null; }
  const q = (U.bzq||'').toLowerCase(), pr = (U.bzp||'').split('-').map(Number), so = U.bzs||'new';
  let L = S.bz.filter(b=>(!U.bzc || b.k===U.bzc) && (!U.bzl || b.loc===U.bzl) && (!q || b.nm.toLowerCase().includes(q)) && (!U.bzp || (b.pr>=pr[0] && b.pr<=pr[1])));
  L.sort((a,b)=> (b.top-a.top) || (so==='pa' ? a.pr-b.pr : so==='pd' ? b.pr-a.pr : so==='rt' ? sellerInfo(b.seller).avg - sellerInfo(a.seller).avg : a.h-b.h));
  const locs = [...new Set(S.bz.map(b=>b.loc))];
  const rate = V.toRate.length ? '<div class="v5rate"><b>Ohodnoť predajcov</b>'+V.toRate.map((r,i)=>'<div class="v5rt"><span><b>'+esc(r.n)+'</b><small>'+esc(r.nm)+(r.scam?' · <em class="bad">peniaze neprišli</em>':'')+'</small></span><span class="v5rs">'+[1,2,3,4,5].map(s=>'<button data-a="v5rate" data-x="'+i+'" data-y="'+s+'">★</button>').join('')+'</span>'+(r.scam?'<button class="v5rep" data-a="v5rpt" data-x="'+i+'">Nahlásiť podvod</button>':'')+'</div>').join('')+'</div>' : '';
  return '<div class="bzs">'+head+rate
    + '<div class="bzsearch"><input type="search" data-ch="bzq" placeholder="Hľadať, napr. GeForce…" value="'+esc(U.bzq||'')+'" enterkeyhint="search"></div>'
    + '<div class="bzcats">'+BZCAT.map(c=>'<button class="'+((U.bzc||'')===c[0]?'on':'')+'" data-a="bzc" data-x="'+c[0]+'">'+c[1]+'</button>').join('')+'</div>'
    + '<div class="bzfilt"><label>Cena<select data-ch="bzp">'+BZPR.map(o=>'<option value="'+o[0]+'"'+((U.bzp||'')===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label><label>Lokalita<select data-ch="bzl"><option value="">Všade</option>'+locs.map(l=>'<option'+(U.bzl===l?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label><label>Zoradiť<select data-ch="bzs">'+[['new','Najnovšie'],['pa','Najlacnejšie'],['pd','Najdrahšie'],['rt','Najlepší predajcovia']].map(o=>'<option value="'+o[0]+'"'+(so===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label></div>'
    + (L.length ? L.map((b,i)=>{ const it = bzItem(b), si = sellerInfo(b.seller); return '<div class="bzad v5bza'+(b.top?' top':'')+'" style="--i:'+Math.min(i,12)+'" data-a="bzd" data-x="'+b.id+'"><div class="bzth">'+(it?prodImg(it):'')+'</div><div class="bzt">'+(b.top?'<em>TOP</em>':'')+'<b>'+esc(b.nm)+'</b><p>„'+esc(b.note)+'“ '+esc((b.desc||'').slice(0,60))+'…</p><span>📍 '+esc(b.loc)+' · pred '+b.h+' h</span><span class="v5sr">'+(si.cnt?stars(si.avg,'sm')+' '+si.avg.toFixed(1)+' · '+esc(b.seller):'<em class="new">nový predajca</em> · '+esc(b.seller))+(si.ver?' <em class="v5ver">✓</em>':'')+'</span></div><div class="bzp">'+(b.pr<b.pr0?'<s>'+eur(b.pr0)+'</s>':'')+eur(b.pr)+'</div></div>'; }).join('') : '<p class="bzempty">Nič sa nenašlo. Skús zmeniť filtre.</p>')+'</div>'; };
const _vPred5 = vPredajna;
vPredajna = function(){ return _vPred5().replace('<h3 class="sec">Zostavy na predaj</h3>', shopFrontH()+'<h3 class="sec">Zostavy na predaj</h3>').replace('<h3 class="sec">Firma</h3>', shopShelfH()+'<h3 class="sec">Firma</h3>'); };
const _vBazar5 = vBazar;
vBazar = function(){ const V = v25(), st = S.pcs.filter(p=>p.own==='stock' && p.sale), mi = meInfo();
  return sceneH('bazar','Bazár','Kúp lacno, zjednávaj, oprav a predaj so ziskom',['ponuky dnes '+(S.bz||[]).length, 'tvoje inzeráty '+(st.length+V.my.length), mi.cnt?'hodnotenie '+mi.avg.toFixed(1)+' ★':'bez hodnotení']) + '<div class="card list bz">'+bazarH()+'</div>'; };

const V25A = {
  v5bzt(x){ U.v5bzt = x; U.bzd = null; render(); },
  v5neg(id, pct){ bzNeg(id, +pct); },
  v5bztry(id){ bzTry(id); },
  v5bztake(id, pr){ const b = S.bz.find(x=>x.id==id); if (!b) return closeSheet(); bzTake(b, +pr); },
  v5bzship(id){ bzShip(id); },
  v5bzpre(id){ bzPre(id); },
  v5seller(n){ sellerSheet(n); },
  v5rate(i, s){ rateSeller(+i, s); },
  v5rpt(i){ reportScam(+i); },
  v5adp(u){ const p = S.inv.find(x=>x.u==u); if (!p) return; const st = p.b ? 'parts' : 'used'; U.v5ad = {u:p.u, st, ph:'stol', pr:fairUsed(p, st)}; render(); },
  v5adx(){ U.v5ad = null; render(); },
  v5adph(x){ if (!U.v5ad) return; U.v5ad.ph = x; render(); if (x==='own' && !U.v5ad.own) setTimeout(()=>{ const i = document.querySelector('input[data-v5ph]'); if (i) i.click(); }, 60); },
  v5adst(x){ const a = U.v5ad; if (!a) return; const p = S.inv.find(y=>y.u==a.u); a.st = x; if (p) a.pr = fairUsed(p, x); render(); },
  v5adpr(x){ const a = U.v5ad; if (!a) return; a.pr = Math.max(1, String(x)[0]==='=' ? +String(x).slice(1) : a.pr + (+x)); render(); },
  v5adpub(){ adPublish(); },
  v5adfrom(u){ const p = S.inv.find(x=>x.u==u); if (!p) return; closeSheet(); const st = p.b ? 'parts' : 'used'; U.v5ad = {u:p.u, st, ph:'stol', pr:fairUsed(p, st)}; U.v5bzt = 'new'; U.bzd = null; U.v = 'bazar'; render(); scrollTo(0,0); },
  v5addel(id){ const V = v25(), a = V.my.find(x=>x.id==id); if (!a) return; const p = S.inv.find(x=>x.u==a.u); if (p) delete p.ad; V.my = V.my.filter(x=>x!==a); delete V.ph[a.id]; toast('Inzerát stiahnutý, diel je späť v sklade.'); render(); },
  v5adcut(id){ const a = v25().my.find(x=>x.id==id); if (!a) return; a.pr = Math.max(1, Math.round(a.pr*0.9)); toast('Nová cena '+eur(a.pr)+'.'); render(); },
  v5adtop(id){ const a = v25().my.find(x=>x.id==id); if (!a) return; if (S.money < 3) return toast('Nemáš 3 €.'); S.money -= 3; a.top = S.day + 3; toast('Inzerát je 3 dni medzi TOP ponukami.'); render(); },
  v5adok(id, i){ const a = v25().my.find(x=>x.id==id); const o = a && a.offers[+i]; if (!o) return; adSell(a, o.x, o.n); render(); },
  v5adno(id, i){ const a = v25().my.find(x=>x.id==id); if (!a) return; a.offers.splice(+i,1); render(); },
  v5skc(k){ U.v5sc = k || ''; render(); },
  v5skreset(){ U.v5sc = ''; U.v5sf = ''; U.v5sq = ''; render(); },
  v5it(u){ itemSheet(u); },
  v5unl(u){ const p = S.inv.find(x=>x.u==u); unlistPart(p); closeSheet(); toast('Stiahnuté z predaja.'); render(); },
  v5sp(u){ U.v5spp = null; spSheet(u); },
  v5spp(x){ const pp = U.v5spp; if (!pp) return; pp.pr = Math.max(1, String(x)[0]==='=' ? +String(x).slice(1) : pp.pr + (+x)); spSheet(pp.u); },
  v5spok(){ const pp = U.v5spp, p = pp && S.inv.find(x=>x.u==pp.u); if (!p) return closeSheet(); if (!biz().shop) return toast('Najprv otvor predajňu.'); unlistPart(p); p.sp = pp.pr; closeSheet(); beep(SND.ok); toast('Vystavené v predajni za '+eur(p.sp)+'.'); render(); },
  v5old(){ oldSheet(); },
  v5oldgo(x){ oldGo(x); },
  v5scrap(){ const bad = S.inv.filter(p=>p.b); if (!bad.length) return; const sum = bad.length*2; for (const p of bad) unlistPart(p); S.inv = S.inv.filter(p=>!p.b); S.money += sum; toast('Šrotár odviezol '+bad.length+' ks za '+eur(sum)+'.'); render(); },
  v5gosk(){ U.v = 'sklad'; U.v5sf = 'free'; render(); scrollTo(0,0); },
  v5diag(){ diagSheet(); },
  v5dg(k){ diagRun(k); },
  v5fix(){ fixRun(); },
  v5do(x, u){ closeSheet(); if (['setmon','rma','repair','list','sellpart'].includes(x)) A[x](null, u); }
};
for (const k in V25A){ if (A[k]) throw new Error('Akcia už existuje: '+k); A[k] = V25A[k]; }
{ const _l2 = A.list2; A.list2 = (u, pr) => { const p = S.inv.find(x=>x.u==u); if (!p) return closeSheet(); if (+pr){ const keep = p.list; unlistPart(p); p.list = keep; } _l2(u, pr); };
  const _pw = A.power; A.power = go => { if (!pcById(U.pc)){ U.spin = 0; return; } _pw(go); };
  const _sp = A.sellpart; A.sellpart = (x, u) => { const p = S.inv.find(y=>y.u==u); if (!p) return; unlistPart(p); closeSheet(); if (!p.b) S.stats.earned += Math.round(price(dd(p))*0.5); _sp(x, u); }; }
// ---------- verzia 26: Parník 3.0 (200+ hier, profil, level, úspechy, ranky, obchody v hrách), reálne FPS so sekaním a pádmi, Spoľahlivosť systému, Filmflix, Zvukovka ----------
const GEN26 = {fps:'Akcia · strieľačka', br:'Akcia · battle royale', ow:'Akcia · otvorený svet', race:'Preteky', sport:'Šport', sim:'Simulátor', rpg:'RPG', hor:'Horor', str:'Stratégia', puz:'Logická hra', ind:'Indie', moba:'MOBA', mmo:'MMORPG', fly:'Simulátor · lietanie'};
const GIMG = {fps:'vojna', br:'vojna', ow:'mesto', race:'zavody', sport:'futbal', sim:'farma', rpg:'rytier', hor:'horor', moba:'rytier', mmo:'rytier'};
const G6K = {solit:'puz', strelec16:'fps', mafia:'ow', rally:'race', fm10:'sport', kocky:'ind', strelec:'fps', cesta:'race', farma:'sim', futbal:'sport', vojna:'fps', mesto:'ow', bloky:'puz', tank:'fps', hokej:'sport', drak:'rpg', kamion:'sim', zombi:'hor', velke:'ow', formula:'race', arena:'br', fu18:'sport', ticha:'hor', koruna:'rpg', hviezd:'rpg', kamion2:'sim'};
const G6F = {strelec:'c,s', strelec16:'c', arena:'c,b,f', futbal:'u,c', fu18:'u,c', vojna:'c,b,r', mesto:'o,r,d', kamion:'d', kamion2:'d,o', velke:'o,d,c', hviezd:'o,h,d', koruna:'o,d', drak:'o,d', farma:'d', tank:'c', hokej:'c', ticha:'h', kocky:'d', fm10:'d'};
const v6lerp = (P, y) => { if (y <= P[0][0]) return P[0][1]; for (let i=1;i<P.length;i++) if (y <= P[i][0]){ const a = P[i-1], b = P[i]; return a[1] + (b[1]-a[1])*(y-a[0])/(b[0]-a[0]); } return P[P.length-1][1]; };
const MIDG = [[2003,15],[2006,40],[2010,100],[2013,200],[2016,400],[2019,550],[2021,730],[2023,820],[2025,1000],[2026,1100]];
const MIDC = [[2003,30],[2006,60],[2010,120],[2013,170],[2016,220],[2019,300],[2021,360],[2023,420],[2025,470],[2026,490]];
{ const add = (id, n, gb, cr, gr, y, pr, k, f) => { if (GM.some(x=>x.id===id)) return; GM.push({id, n, gb:Math.round(gb), cr:Math.round(cr), gr:Math.round(gr), y, pr}); G6K[id] = k; G6F[id] = f; };
  for (const g of GAMES26) add(g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7], g[8]);
  const VPS = {2009:'Moderná vojna 2',2010:'Čierne operácie',2011:'Moderná vojna 3',2012:'Čierne operácie II',2013:'Duchovia',2014:'Pokročilá vojna',2015:'Čierne operácie III',2016:'Nekonečná vojna',2017:'Druhá svetová',2018:'Čierne operácie 4',2019:'Moderná vojna',2020:'Čierne operácie: Studená vojna',2021:'Predvoj',2023:'Moderná vojna III',2024:'Čierne operácie 6',2025:'Čierne operácie 7'};
  for (let y=2009; y<=2025; y++){ const nn = String((y+1)%100).padStart(2,'0'), G = v6lerp(MIDG, y), C = v6lerp(MIDC, y);
    if (y!==2017) add('fu'+nn, 'Futbal Ultimate '+nn, 8+(y-2009)*2.6, C*0.45, G*0.5, y, y<2014?50:60, 'sport', 'u,c');
    if (y>=2010 && y!==2016) add('f1y'+y, 'Formula Rýchlosť '+y, 8+(y-2010)*5.5, C*0.5, G*0.7, y, y<2015?50:60, 'race', y>=2021?'r':'');
    if (VPS[y]) add('vp'+y, 'Volanie povinnosti: '+VPS[y], 12+(y-2009)*9, C*0.55, G*0.8, y, y<2020?60:70, 'fps', y>=2019?'c,s,b'+(y<=2021?',r':''):'c');
    if (y>=2010) add('bk'+nn, 'Basketbal 2K'+nn, 10+(y-2010)*7, C*0.4, G*0.45, y, y<2015?50:60, 'sport', 'u,c'); } }
for (const g of GM) if (!GEN24[g.id] && G6K[g.id] && !GGEN[GCOV[g.id]]) GEN24[g.id] = GEN26[G6K[g.id]];
for (const g of GM) if (G6K[g.id] && !GEN24[g.id]) GEN24[g.id] = GEN26[G6K[g.id]];
const gk = g => G6K[g.id] || 'ind';
const gf = (g, ch) => (','+(G6F[g.id]||'')+',').includes(','+ch+',');
const GLY = {str:'<path d="M5 20V9l2-2 2 2v3h6V9l2-2 2 2v11zM10 20v-4h4v4"/>', puz:'<path d="M9 4h4v3a2 2 0 1 0 4 0V4h3v6h-3a2 2 0 1 0 0 4h3v6h-6v-3a2 2 0 1 0-4 0v3H4v-7h3a2 2 0 1 0 0-4H4V4z"/>', ind:'<path d="M12 20s-7-4.3-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.7-7 10-7 10z"/>', fly:'<path d="M2 14l20-6-6 9-3-3-4 5v-6z"/>', race:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>', def:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/>'};
gameCov = function(g, cls){ const k = gk(g), im = GCOV[g.id] || GIMG[k], h = hashS(g.id)%360;
  const bg = im ? 'linear-gradient(165deg,hsla('+h+',80%,50%,.42),#0000 60%),url(img/games/'+im+'.webp?v=1) center/cover' : 'linear-gradient(150deg,hsl('+h+',55%,40%),hsl('+((h+50)%360)+',60%,15%))';
  return '<div class="gcov img v6cov'+(cls?' '+cls:'')+'" style="background:'+bg+'">'+(im?'':'<i class="v6gl">'+SV(GLY[k]||GLY.def)+'</i>')+'<span>'+esc(g.n)+'</span></div>'; };

function v6(){ S.v26 = S.v26 || {}; const V = S.v26;
  for (const k of ['wz','gs','ses','ach','rk','inv','pts','bp','dlc','prem','ff','sig']) V[k] = V[k] || {};
  V.xp = V.xp||0; V.wal = V.wal||0; V.spent = V.spent||0; V.ev = V.ev||[]; V.si = V.si||[]; V.tx = V.tx||[]; V.zv = V.zv||{min:0, art:{}, like:{}};
  V.prof = V.prof || {name:'Michal', ava:1, bg:0, about:'Opravujem a skladám počítače v Michalovciach.', fav:null};
  if (!V.own){ V.own = {}; const pc = myPc(), d = pc && osDisk(pc); if (d) for (const id in d.games||{}) V.own[id] = 1; for (const id in S.dl) V.own[id] = 1; }
  return V; }
const v6ev = (lv, src, msg) => { const V = v6(); V.ev.unshift({d:S.day, m:S.min, lv, src, msg}); V.ev = V.ev.slice(0,80); };
function v6pay(p, what, g){ const V = v6(), w = Math.min(V.wal, p); if (S.money + w < p){ toast('Nemáš dosť peňazí.'); return false; }
  V.wal = Math.round((V.wal - w)*100)/100; S.money -= (p - w); V.spent += p; V.tx.unshift({d:S.day, t:what, g:g||null, x:-p}); V.tx = V.tx.slice(0,40); return true; }
const e2 = n => (Math.round(n*100)/100).toFixed(2).replace('.', ',')+' €';
const hrsS = h => h < 1 ? Math.round(h*60)+' min' : (Math.round(h*10)/10).toString().replace('.', ',')+' h';
const minS = m => m >= 60 ? Math.floor(m/60)+' h'+(m%60?' '+(m%60)+' min':'') : m+' min';

// --- výkon v hrách: rozlíšenie, detaily, ray tracing, upscaling, VRAM, RAM, disk, teploty, zdroj, opotrebenie ---
const RTF = d => /RTX 50/.test(d.n)?0.64 : /RTX 40/.test(d.n)?0.6 : /RTX 30/.test(d.n)?0.55 : /RTX 20/.test(d.n)?0.47 : /RX 9\d{3}/.test(d.n)?0.58 : /RX 7\d{3}/.test(d.n)?0.46 : /RX 6\d{3}/.test(d.n)?0.37 : /\bArc\b/.test(d.n)?0.5 : 0;
const hasRT = pc => !!(pc.gpu && !pc.gpu.b && RTF(dd(pc.gpu)) > 0);
const hasDLSS = pc => !!(pc.gpu && !pc.gpu.b && /RTX/.test(dd(pc.gpu).n));
const natPx = () => S.mon ? rpx(dd(S.mon).res) : 1920*1080;
const curPx = () => S.res ? rpx(S.res) : natPx();
const UPS = [['Vypnutý',1],['FSR Kvalita',1.4],['FSR Výkon',1.8],['DLSS Kvalita',1.5]];
function v6gs(g){ const V = v6(); return V.gs[g.id] = V.gs[g.id] || {px:curPx(), q:2, rt:0, up:0}; }
function v6fps(pc, g, o, mine){ o = o || v6gs(g); const W = [], C = []; let stut = 0, cant = '';
  const gd = pc.gpu && !pc.gpu.b ? dd(pc.gpu) : null, c = pc.cpu ? dd(pc.cpu) : null, d = osDisk(pc), yr = g.y;
  if (!c) return {f:0, raw:0, low:0, lim:'CPU', warn:[], C:[], crash:0, stut:0, cant:'Počítač nemá procesor.'};
  if (gf(g,'R') && !hasRT(pc)) cant = 'Hra vyžaduje grafiku s ray tracingom (GeForce RTX, Radeon RX 6000 a novšie).';
  if (gd && yr >= 2015 && gd.y < yr - 9) cant = 'Grafika '+gd.n+' nepodporuje DirectX 12 – hra sa nespustí.';
  if (!gd && g.gr > 120) W.push('Hráš na integrovanej grafike – na túto hru je veľmi slabá.');
  const rt = gf(g,'R') ? 1 : (o.rt && gf(g,'r') && hasRT(pc) ? 1 : 0), up = o.up===3 && !hasDLSS(pc) ? 1 : (o.up||0);
  const px = o.px || curPx(), rf = Math.pow(2073600/px, 0.8), q = BQ[o.q==null?2:o.q];
  let gp = gpuScore(pc)*rf*q[1]/g.gr*60;
  if (rt) gp *= gd ? (RTF(gd) || 0.3) : 0.2;
  gp *= UPS[up][1];
  let cp = cpuScore(pc)/g.cr*60*q[2]*(rt?0.92:1);
  if (c.c < 4 && yr >= 2015){ cp *= 0.55; stut += 0.3; W.push('Procesor má len '+c.c+' jadrá – hra sa zasekáva.'); }
  else if (c.c < 6 && yr >= 2020){ cp *= 0.82; stut += 0.15; W.push(c.c+'-jadrový procesor je na novú hru slabý – FPS skáču.'); }
  const vr = gd ? gd.vram : 1.5, resK = px <= 1000000 ? 0.8 : px <= 2200000 ? 1 : px <= 4000000 ? 1.25 : 1.6;
  const needV = Math.round(v6lerp([[2003,0.25],[2008,0.5],[2010,1],[2015,3],[2019,5],[2022,7],[2024,9],[2026,10]], yr)*resK*[0.65,0.82,1,1.2][o.q==null?2:o.q]*(rt?1.15:1)*(up?0.85:1)*10)/10;
  let vl = 0;
  if (vr < needV){ const k = vr/needV; gp *= Math.max(0.28, Math.pow(k,1.4)); vl = 1; stut += Math.min(0.6, (1-k)*1.4); W.push('Málo VRAM: hra chce asi '+needV+' GB, grafika má '+vr+' GB – sekanie a dotahovanie textúr. Zníž detaily alebo rozlíšenie.'); if (k < 0.55) C.push(['vram',0.12,'Grafike došla pamäť']); }
  const rg = ramGb(pc), needR = yr>=2022 ? 16 : yr>=2015 ? 8 : yr>=2008 ? 4 : 2;
  if (rg < needR){ cp *= 0.78; gp *= 0.9; stut += rg < needR/2 ? 0.45 : 0.25; W.push('Málo RAM: hra chce '+needR+' GB, máš '+rg+' GB – zásekovanie.'); if (rg < needR/2) C.push(['ram',0.3,'Systému došla pamäť']); }
  const dk = d ? dd(d) : null;
  if (dk && dk.type==='HDD' && yr >= 2018 && gf(g,'o')){ stut += 0.35; W.push('Hra je na HDD – v otvorenom svete sa dotahujú textúry a seká to. Daj ju na SSD.'); }
  if (d && dk && usedGb(d)/dk.gb > 0.95){ stut += 0.15; W.push('Disk je takmer plný – hra sa načítava pomaly.'); }
  if (gf(g,'h')){ const hr = v24().hrs[g.n]||0; stut += hr < 1 ? 0.3 : 0.12; W.push(hr < 1 ? 'Prvé spustenie: hra kompiluje shadery – prvú hodinu to bude sekať.' : 'Hra je známa krátkym sekaním pri načítavaní nových oblastí.'); }
  const T = temps(pc), gt = gpuT(pc);
  if (T && T.cpu > 92){ cp *= 0.75; stut += 0.2; W.push('Procesor sa prehrieva ('+T.cpu+' °C) a znižuje takty.'); C.push(['cput', T.cpu > 98 ? 0.5 : 0.15, 'Prehriaty procesor']); }
  else if (T && T.cpu > 85) W.push('Procesor je horúci ('+T.cpu+' °C).');
  if (gt && gt > 88){ gp *= 0.82; stut += 0.15; W.push('Grafika má '+gt+' °C – znižuje takty.'); C.push(['gput',0.18,'Prehriata grafika']); }
  if (pc.psu){ const w = dd(pc.psu).w*wearF(pc.psu), nd = need(pc)*(rt?1.05:1);
    if (nd > w*0.98) C.push(['psu',0.9,'Zdroj nestíha – PC sa vypne']); else if (nd > w*0.85) C.push(['psu',0.12,'Zdroj je na hrane výkonu']);
    if (nd > w*0.85) W.push('Zdroj '+dd(pc.psu).w+' W je na hrane (PC berie ~'+Math.round(nd)+' W) – hrozí vypnutie.'); }
  if (pc.oc && unlocked(c)){ C.push(['oc', pc.oc*pc.oc*0.03, 'Nestabilné pretaktovanie']); if (pc.oc >= 2) W.push('Pretaktovanie +'+(pc.oc*6)+' % môže byť nestabilné.'); }
  if (gd){ const h = hpOf(pc.gpu); if (h < 40){ C.push(['gpuw',0.35,'Opotrebovaná grafika – artefakty']); stut += 0.2; W.push('Grafika je opotrebovaná ('+Math.round(h)+' %) – artefakty a pády.'); } else if (h < 65) C.push(['gpuw',0.06,'Opotrebovaná grafika']); }
  if (pc.ram.some(r=>!r.b && hpOf(r) < 50)) C.push(['ramw',0.15,'Chybná RAM']);
  if (pc.psu && hpOf(pc.psu) < 40) C.push(['psuw',0.2,'Opotrebovaný zdroj']);
  if (d && hpOf(d) < 35){ stut += 0.15; C.push(['diskw',0.08,'Chybné sektory na disku']); W.push('Disk má chybné sektory – hra sa zasekáva pri načítaní.'); }
  if (d && d.vir){ stut += Math.min(0.3, d.vir*0.04); C.push(['vir', d.vir*0.03, 'Vírus v systéme']); W.push('Vírusy na pozadí berú výkon.'); }
  if (gd && d && d.drv !== pc.gpu.i){ C.push(['drv',0.15,'Chýbajúci ovládač grafiky']); W.push('Chýba ovládač grafiky – nízky výkon a pády.'); }
  C.push(['base', gf(g,'h') ? 0.03 : 0.012, 'Chyba v hre']);
  let f = Math.max(0, Math.round(Math.min(gp, cp))); const lim = vl ? 'VRAM' : cp < gp ? 'CPU' : 'GPU', raw = f; if (mine) f = Math.min(f, S.hz||60);
  const low = Math.round(Math.min(f, raw*Math.max(0.12, (lim==='CPU'?0.62:0.76) - stut*0.55)));
  return {f, raw, low, lim, warn:W, C, crash:Math.min(0.95, C.reduce((a,x)=>a+x[1],0)), stut:Math.min(1,stut), cant, rt, up, needV, needR}; }
fpsQ = function(pc, g, mine, ri, qi){ const V = v24(); ri = ri==null ? V.br : ri; qi = qi==null ? V.bq : qi; const r = v6fps(pc, g, {px:BRES[ri][1], q:qi, rt:0, up:0}, mine); return {f:r.f, raw:r.raw, lim:r.lim, low:r.low}; };
fps = function(pc, g, mine){ return v6fps(pc, g, {px:mine ? curPx() : 2073600, q:2, rt:0, up:0}, mine).f; };
const smooth = r => r.cant ? ['Nespustí sa','bad'] : r.f < 20 || r.stut > 0.6 ? ['Nehrateľné','bad'] : r.f < 30 || r.stut > 0.35 ? ['Seká sa','bad'] : r.f < 55 || r.stut > 0.2 ? ['Hrateľné','mid'] : ['Plynulé','ok'];
const crashP = (r, min) => Math.round((1 - Math.pow(1 - r.crash, min/60))*100);

// --- simulácia hrania: FPS v čase, sekanie a pády ---
const STOP = {cput:'CLOCK_WATCHDOG_TIMEOUT', oc:'WHEA_UNCORRECTABLE_ERROR', ram:'MEMORY_MANAGEMENT', ramw:'MEMORY_MANAGEMENT', gpuw:'VIDEO_TDR_FAILURE', gput:'VIDEO_TDR_FAILURE', drv:'VIDEO_TDR_FAILURE', vir:'CRITICAL_PROCESS_DIED', diskw:'KERNEL_DATA_INPAGE_ERROR', psuw:'KERNEL_POWER'};
function v6sim(pc, g, o, min){ const r = v6fps(pc, g, o, true), rn = Math.random, N = 40; let at = null, kind = null, why = null;
  if (rn() < 1 - Math.pow(1 - r.crash, min/60)){ at = Math.max(3, Math.round(min*(0.08 + rn()*0.85)));
    let x = rn()*r.C.reduce((a,c)=>a+c[1],0); for (const c of r.C){ x -= c[1]; if (x <= 0){ why = c; break; } } why = why || r.C[r.C.length-1];
    kind = why[0]==='psu' ? 'off' : STOP[why[0]] && (why[0]!=='gpuw' && why[0]!=='drv' || rn() < 0.5) ? 'bsod' : 'ctd'; }
  const real = at || min, n = at ? Math.max(4, Math.round(N*at/min)) : N, F = [];
  for (let i=0;i<n;i++){ let v = r.f*(0.9 + rn()*0.16); if (rn() < r.stut*0.4 + 0.03) v = Math.min(v, r.low*(0.35 + rn()*0.65)); F.push(Math.max(1, Math.round(Math.min(v, S.hz||60)))); }
  if (gf(g,'h') && (v24().hrs[g.n]||0) < 1) for (let i=0;i<Math.min(5,n);i++) F[i] = Math.max(1, Math.round(F[i]*0.45));
  if (at) F[F.length-1] = 0;
  const live = F.filter(x=>x>0), avg = Math.round(live.reduce((a,b)=>a+b,0)/Math.max(1,live.length)), srt = [...live].sort((a,b)=>a-b), low = srt[Math.floor(srt.length*0.03)] || 0;
  return {r, real, at, kind, why, F, avg, low:Math.min(low, r.low), mn:srt[0]||0, st:Math.round(r.stut*12*real/60)}; }

// --- úspechy, level, ranky ---
const ACH6 = [['h1','Prvé kroky','Hraj aspoň 15 minút'],['h2','Rozohriaty','2 hodiny v hre'],['h3','Skúsený','10 hodín v hre'],['h4','Oddaný','50 hodín v hre'],['h5','Legenda','200 hodín v hre'],['m1','Maratón','3 hodiny naraz bez pádu'],['f1','Ako po masle','Relácia s priemerom 60+ FPS'],['c1','Prvé víťazstvo','Vyhraj kompetitívny zápas'],['c2','Zlatá liga','Dosiahni rank Zlato'],['s1','Zberateľ','Získaj predmet v hre']];
const achFor = g => ACH6.filter(a => a[0][0]==='c' ? gf(g,'c') : a[0][0]==='s' ? (gf(g,'s')||gf(g,'u')||gf(g,'b')) : true);
const pirate = g => { const V = v6(); return V.wz[g.id] && !V.own[g.id]; };
function v6achk(g, s){ const V = v6(); if (pirate(g)) return []; const A0 = V.ach[g.id] = V.ach[g.id] || {}, h = v24().hrs[g.n]||0, rk = V.rk[g.id], out = [];
  const ok = {h1:h>=0.25, h2:h>=2, h3:h>=10, h4:h>=50, h5:h>=200, m1:s && !s.kind && s.real>=180, f1:s && !s.kind && s.avg>=60 && s.real>=30, c1:rk && rk.w>=1, c2:rk && rk.rp>=900, s1:(V.inv[g.id]||[]).length>0};
  for (const a of achFor(g)) if (!A0[a[0]] && ok[a[0]]){ A0[a[0]] = S.day; out.push(a); } return out; }
function v6xp(){ const V = v6(); let a = 0; for (const k in V.ach) a += Object.keys(V.ach[k]).length; const h = Object.keys(v24().hrs).reduce((s,k)=>s+v24().hrs[k],0); return Math.round(Object.keys(V.own).length*25 + a*15 + h*6 + V.xp + Object.keys(V.dlc).length*10); }
function v6lvl(xp){ let L = 0, need = 100, acc = 0; while (xp >= acc + need){ acc += need; L++; need = 100*(1 + Math.floor(L/10)); } return {L, cur:xp-acc, need}; }
const LVC = ['#9b9b9b','#c02942','#d95b43','#fecc23','#467a3c','#4e8ddb','#7652c9','#c252c9','#542437','#997c52'];
const lvlB = (L, big) => '<i class="v6lv'+(big?' big':'')+'" style="--lc:'+LVC[Math.floor(L/10)%10]+'">'+L+'</i>';
const RKN = ['Železo','Bronz','Striebro','Zlato','Platina','Diamant','Majster','Elita'];
const RKC = ['#6b6b6b','#b0703c','#b8c2cc','#e6b422','#3fb7a5','#6aa9ff','#c55cff','#ff4d6d'];
const rkName = rp => { const t = Math.min(7, Math.floor(rp/300)); return RKN[t] + (t<7 ? ' '+['I','II','III'][Math.min(2,Math.floor((rp%300)/100))] : ''); };
const rkBadge = rp => '<span class="v6rk" style="--rc:'+RKC[Math.min(7, Math.floor(rp/300))]+'">'+SV('<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/>')+rkName(rp)+'</span>';
const needPrime = g => gf(g,'c') && gf(g,'s') && gf(g,'f');

// --- obchody v hrách: truhlice a skiny, balíčky s bodmi, bojový pas, rozšírenia ---
const SKT = {fps:['AK-47','M4A4','AWP','Desert Eagle','Glock-18','Nôž','Rukavice'], br:['Oblek','Krompáč','Klzák','Emócia','Batoh'], moba:['Skin hrdinu','Kuriér','Totem','Efekt kúzla'], sport:['Auto','Kolesá','Gólová explózia','Stopa'], ind:['Kostým','Klobúk','Farba'], rpg:['Zbroj','Meč','Plášť'], race:['Polep','Disky','Výfuk']};
const SKN = ['Dračí oheň','Nočná mora','Karbón','Hadia koža','Tatranský les','Zlatý prach','Polárna žiara','Červený blesk','Fialový sen','Ľadová kráľovná','Zemplínsky západ','Neónová noc','Tigrí zub','Oceľový vlk','Mramor','Kryštál','Púštna búrka','Pixel'];
const RAR = [['Bežný','#b0c3d9',0.03,0.3,0.7986],['Neobvyklý','#4b69ff',0.3,2,0.16],['Vzácny','#8847ff',2,10,0.032],['Mýtický','#d32ce6',10,50,0.0068],['Legendárny','#eb4b4b',80,600,0.0026]];
const FN6 = ['Marek','Tomáš','Lukas','Diego','Joao','Kai','Mateo','Ivan','Luca','Noah','Ádám','Erik','Rafa','Oliver','Samuel','Jonas'], LN6 = ['Novák','Silva','Kovač','Moreau','Rossi','Berg','Horváth','Santos','Müller','Petrov','Lindqvist','Duarte','Kane','Bauer','Ortega','Varga'];
const POS6 = ['ÚT','ÚT','SZ','SZ','OBR','OBR','BR','KR','PZ'];
const PACK6 = [['Bronzový',100,55,70,0],['Zlatý',250,72,84,0.04],['Prémiový',750,76,91,0.14]];
const PTS6 = [[500,4.99],[1050,9.99],[2200,19.99],[5900,49.99]];
const DLCN = {sim:['Mapa: Škandinávia','Mapa: Pobaltie','Balík: Ťažké stroje'], race:['Balík áut: Legendy','Trať: Slovakia Ring','Balík áut: Elektromobily'], rpg:['Rozšírenie: Srdcia z kameňa','Rozšírenie: Krv a víno','Balík zbrojí'], ow:['Rozšírenie: Ostrov','Príbehový balík','Balík áut a zbraní'], fps:['Mapový balík 1','Mapový balík 2','Sezónna permanentka'], str:['Rozšírenie: Nové národy','Rozšírenie: Búrka','Scenáre'], mmo:['Rozšírenie: Ľadová koruna','Rozšírenie: Pandí ostrov'], sport:['Balík legiend','Kariéra navyše'], hor:['Epizóda: Tieň','Nočná mora navyše'], ind:['Soundtrack','Kozmetický balík']};
const dlcOf = g => { const L = DLCN[gk(g)] || DLCN.ind, h = hashS(g.id); return L.slice(0, 2 + h%2).map((n,i)=>({id:g.id+'#'+i, n, pr:[10,15,20,25,12][(h+i*3)%5]})); };
function rollSkin(g){ let x = Math.random(), r = 0; for (let i=0;i<RAR.length;i++){ x -= RAR[i][4]; if (x <= 0){ r = i; break; } r = i; }
  const T = SKT[gk(g)] || SKT.ind, a = RAR[r]; return {n:pick(T)+' | '+pick(SKN), r, v:Math.round((a[2] + Math.random()*Math.random()*(a[3]-a[2]))*100)/100}; }
function rollCard(g, pk){ const sp = Math.random() < pk[4], rt = Math.min(99, R(pk[2], pk[3]) + (sp ? R(3,6) : 0));
  if (gk(g)==='sport') return {n:pick(FN6)+' '+pick(LN6), pos:pick(POS6), rt, sp, r:rt>=88?4:rt>=84?3:rt>=78?2:rt>=70?1:0, v:0};
  const st = rt>=88?5:rt>=80?4:3; return {n:(gk(g)==='str'?'Karta: ':'Postava: ')+pick(SKN), st, rt, sp, r:st>=5?4:st>=4?2:0, v:0}; }
const teamRt = g => { const C = (v6().inv[g.id]||[]).filter(x=>x.rt).map(x=>x.rt).sort((a,b)=>b-a).slice(0,11); return C.length ? Math.round(C.reduce((a,b)=>a+b,0)/C.length) : 0; };
function bpOf(g){ const V = v6(), b = V.bp[g.id]; if (!b || b.m !== ym()) V.bp[g.id] = {m:ym(), lv:0, prem:0, got:{}}; return V.bp[g.id]; }
function bpAdd(g, lv){ const b = bpOf(g), V = v6(), out = []; const l0 = Math.floor(b.lv); b.lv = Math.min(100, b.lv + lv); const l1 = Math.floor(b.lv);
  for (let L = l0+1; L <= l1; L++){ if (L % 10 === 0){ const it = rollSkin(g); it.r = Math.max(it.r, L>=90?3:L>=50?2:1); it.n = 'Pas – '+it.n; it.v = 0; if (b.prem || L % 20 === 0){ (V.inv[g.id] = V.inv[g.id] || []).push(it); out.push(it.n); } }
    if (b.prem && L % 25 === 0){ V.wal = Math.round((V.wal + 2.5)*100)/100; out.push('2,50 € do peňaženky'); } } return out; }

// --- Parník 3.0 ---
const PKT = [['shop','OBCHOD'],['lib','KNIŽNICA'],['prof','PROFIL']];
function pkHead(){ const V = v6(), t = U.pkt || 'shop', lv = v6lvl(v6xp());
  return '<div class="pkh v6pkh"><b>PARNÍK</b><nav>'+PKT.map(x=>'<button class="'+(t===x[0]&&!U.v6g?'on':'')+'" data-a="v6tab" data-x="'+x[0]+'">'+x[1]+(x[0]==='lib'?' <small>'+Object.keys(V.own).length+'</small>':'')+'</button>').join('')+'</nav><button class="v6me" data-a="v6tab" data-x="prof"><img src="img/faces/f'+V.prof.ava+'.webp?v=1" alt="">'+lvlB(lv.L)+'</button></div>'
    + '<div class="pknet">'+SV('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>')+'Internet '+NET[S.net][0]+' Mbps · voľné '+gbS(Math.max(0, diskTot(myPc()) - usedGb(osDisk(myPc()))))+'<span class="v6wal" data-a="v6wal">Peňaženka <b>'+e2(V.wal)+'</b></span></div>'; }
function pkState(g){ const V = v6(), d = osDisk(myPc()), inst = !!(d.games||{})[g.id], dl = S.dl[g.id]!=null; return {inst, dl, own:!!V.own[g.id], wz:!!V.wz[g.id] && !V.own[g.id]}; }
function pkBtns(g){ const s = pkState(g), p = gPrice(g);
  if (s.inst) return '<button class="play" data-a="v6play" data-x="'+g.id+'">▶ Hrať</button>';
  if (s.dl) return '<button data-a="dlwait" data-x="'+g.id+'">Sťahuje sa '+Math.floor(S.dl[g.id]/g.gb*100)+' %</button>';
  if (s.own) return '<button class="buy" data-a="v6inst" data-x="'+g.id+'">Nainštalovať</button>';
  return (p<g.pr?'<span class="v4gd">−'+Math.round((1-p/g.pr)*100)+' %</span>':'')+'<button class="buy" data-a="buyg2" data-x="'+g.id+'">'+(p<g.pr?'<s>'+eur(g.pr)+'</s> ':'')+(g.pr===0?'Hrať zadarmo':eur(p))+'</button>'; }
function pkCard6(g, i){ const me = myPc(), r = v6fps(me, g, v6gs(g), true), s = pkState(g), h = v24().hrs[g.n], sm = smooth(r);
  return '<div class="pkg v6pg'+(s.own||s.inst?' own':'')+'" style="--i:'+Math.min(i,10)+'" data-a="v6g" data-x="'+g.id+'">'+gameCov(g)+'<div class="pki"><b>'+esc(g.n)+'</b><span class="pkg2">'+esc(gGenre(g))+' · ★ '+gStars(g)+'</span><span class="pkm">'+g.gb+' GB · '+g.y+(s.inst?' · <em>nainštalovaná</em>':s.own?' · <em>v knižnici</em>':'')+(h?' · '+hrsS(h):'')+'</span>'
    + '<span class="v4fps '+(r.cant?'bad':fcol(r.f))+'">'+(r.cant?'Nespustí sa':'~'+r.f+' FPS · '+sm[0])+'</span>'+(g.pr===0?'<span class="v6tg">Free to play</span>':'')+(gf(g,'c')?'<span class="v6tg">Ranked</span>':'')
    + '<div class="pkb">'+pkBtns(g)+'</div></div></div>'; }
const SORT6 = [['new','Najnovšie'],['top','Najlepšie hodnotené'],['pa','Cena ↑'],['pd','Cena ↓'],['fps','Najviac FPS u mňa']];
function pkShop(){ const yr = date().getFullYear(), e = saleEv(), V = v6(), q = (U.v6q||'').toLowerCase(), gz = U.v6gz || '', so = U.v6so || 'new';
  let L = GM.filter(g=>g.y<=yr); const all = L.length;
  if (q) L = L.filter(g=>g.n.toLowerCase().includes(q)); if (gz==='free') L = L.filter(g=>g.pr===0); else if (gz==='sale') L = L.filter(g=>!V.own[g.id] && g.pr>0 && gPrice(g)<g.pr); else if (gz) L = L.filter(g=>gk(g)===gz);
  const me = myPc(), fp = so==='fps' ? Object.fromEntries(L.map(g=>[g.id, v6fps(me, g, v6gs(g), true).f])) : null;
  L.sort((a,b)=> so==='top' ? gStars(b)-gStars(a) : so==='pa' ? gPrice(a)-gPrice(b) : so==='pd' ? gPrice(b)-gPrice(a) : so==='fps' ? fp[b.id]-fp[a.id] : (b.y-a.y) || (b.pr-a.pr));
  let h = e ? '<div class="v4pkev"><b>'+e.n.toUpperCase()+'</b><span>Hry až o '+Math.round((1-e.g)*100)+' % lacnejšie</span></div>' : '';
  const gm = gotm(), V4 = v24();
  h += V4.sub.pplus ? (gm ? '<div class="v4plus"><div><b>PARNÍK PLUS · hra mesiaca</b><span>'+esc(gm.n)+(V4.free[ym()]?' – už si ju získal':' – zadarmo pre teba')+'</span></div>'+(V4.free[ym()]||V.own[gm.id]?'':'<button data-a="pkfree">Získať</button>')+'</div>' : '') : '<div class="v4plus up"><div><b>PARNÍK PLUS</b><span>−20 % na hry a každý mesiac hra zadarmo · 4 €/mes.</span></div><button data-a="app" data-x="pred">Viac</button></div>';
  if (!q && !gz){ const hero = GM.filter(g=>g.y<=yr && !V.own[g.id]).sort((a,b)=>b.y-a.y || b.gr-a.gr)[0]; if (hero){ const r = v6fps(me, hero, v6gs(hero), true);
    h += '<div class="v6hero" data-a="v6g" data-x="'+hero.id+'">'+gameCov(hero, 'big')+'<div class="v6hi"><span>NOVINKA · '+hero.y+'</span><b>'+esc(hero.n)+'</b><em>'+esc(gGenre(hero))+' · ★ '+gStars(hero)+'</em><small class="'+(r.cant?'bad':fcol(r.f))+'">'+(r.cant?r.cant:'Na tvojom PC ~'+r.f+' FPS · '+smooth(r)[0])+'</small></div></div>'; } }
  h += '<div class="v6srch"><input type="search" data-ch="v6q" placeholder="Hľadať v '+all+' hrách…" value="'+esc(U.v6q||'')+'" enterkeyhint="search"><select data-ch="v6so">'+SORT6.map(s=>'<option value="'+s[0]+'"'+(so===s[0]?' selected':'')+'>'+s[1]+'</option>').join('')+'</select></div>'
    + '<div class="v6chips">'+[['','Všetko'],['sale','Zľavy'],['free','Zadarmo']].concat(Object.keys(GEN26).map(k=>[k, GEN26[k].split(' · ').pop()])).map(c=>'<button class="'+(gz===c[0]?'on':'')+'" data-a="v6gz" data-x="'+c[0]+'">'+esc(c[1].charAt(0).toUpperCase()+c[1].slice(1))+'</button>').join('')+'</div>';
  const n = U.v6n || 20;
  h += '<p class="v6cnt">'+L.length+' '+(L.length===1?'hra':L.length<5&&L.length?'hry':'hier')+' · odhad FPS s tvojimi nastaveniami grafiky pre každú hru</p>';
  return h + (L.length ? '<div class="pkl">'+L.slice(0,n).map((g,i)=>pkCard6(g,i)).join('')+'</div>'+(L.length>n?'<button class="v6more" data-a="v6more">Zobraziť ďalšie ('+(L.length-n)+')</button>':'') : '<p class="v4emp">Nič sa nenašlo.</p>'); }
function pkLib(){ const V = v6(), d = osDisk(myPc()), H = v24().hrs, LP = v24().last;
  const L = GM.filter(g=>V.own[g.id] || (d.games||{})[g.id] || S.dl[g.id]!=null).sort((a,b)=>(LP[b.n]||-1)-(LP[a.n]||-1) || (H[b.n]||0)-(H[a.n]||0));
  const tot = L.reduce((a,g)=>a+(H[g.n]||0),0), inst = L.filter(g=>(d.games||{})[g.id]).length;
  let h = '<div class="v6libh"><div><b>'+L.length+'</b><span>hier</span></div><div><b>'+inst+'</b><span>nainštalované</span></div><div><b>'+hrsS(tot)+'</b><span>odohraté</span></div><div><b>'+e2(V.spent)+'</b><span>minuté v Parníku</span></div></div>';
  if (!L.length) return h + '<p class="v4emp">Knižnica je prázdna. Kúp si hru v Obchode alebo skús niektorú zadarmo.</p>';
  return h + '<div class="v6lib">'+L.map((g,i)=>{ const s = pkState(g), hh = H[g.n]||0, a = V.ach[g.id] ? Object.keys(V.ach[g.id]).length : 0;
    return '<div class="v6lr" style="--i:'+Math.min(i,10)+'" data-a="v6g" data-x="'+g.id+'">'+gameCov(g,'sm')+'<div><b>'+esc(g.n)+(s.wz?' <em class="v6pir">warez</em>':'')+'</b><span>'+(hh?hrsS(hh)+' celkom':'ešte nehrané')+(LP[g.n]!=null?' · naposledy '+dshort(LP[g.n]):'')+'</span><span>'+(s.inst?'Nainštalovaná · '+g.gb+' GB':s.dl?'Sťahuje sa':'Nenainštalovaná')+(a?' · '+a+'/'+achFor(g).length+' úspechov':'')+'</span></div><div class="pkb">'+pkBtns(g)+'</div></div>'; }).join('')+'</div>'; }
function reqRow(lab, need, have, ok){ return '<div class="v6rq"><span>'+lab+'</span><b>'+need+'</b><em class="'+(ok?'ok':'bad')+'">'+(ok?'✓':'✗')+' '+have+'</em></div>'; }
function nearPart(k, sc){ const L = DB[k].filter(x=>x.y<=date().getFullYear()).sort((a,b)=>Math.abs(a.sc-sc)-Math.abs(b.sc-sc)); return L[0]; }
function pkGame(id){ const g = GM.find(x=>x.id==id); if (!g){ U.v6g = null; return pkShop(); } const V = v6(), me = myPc(), s = pkState(g), o = v6gs(g), r = v6fps(me, g, o, true), H = v24().hrs[g.n]||0, t = U.v6gt || 'info';
  let h = '<div class="v6gp"><button class="v6back" data-a="v6g" data-x="">‹ Späť</button><div class="v6gh">'+gameCov(g,'big')+'<div class="v6ghi"><b>'+esc(g.n)+'</b><span>'+esc(gGenre(g))+' · '+g.y+' · ★ '+gStars(g)+'</span><span>'+g.gb+' GB'+(g.pr===0?' · zadarmo':' · '+eur(g.pr))+'</span>'+(s.wz?'<em class="v6pir">Pirátska kópia – bez úspechov a online hry</em>':'')+'<div class="pkb">'+pkBtns(g)+(gf(g,'c')&&s.inst?'<button class="v6cbtn" data-a="v6play" data-x="'+g.id+'" data-y="comp">⚔ Kompetitívne</button>':'')+'</div></div></div>';
  const tabs = [['info','Prehľad'],['ach','Úspechy']].concat((gf(g,'s')||gf(g,'u')||gf(g,'b')||gf(g,'d')||needPrime(g))?[['store','Obchod v hre']]:[]).concat(gf(g,'c')?[['rank','Rank']]:[]);
  h += '<div class="v6gt">'+tabs.map(x=>'<button class="'+(t===x[0]?'on':'')+'" data-a="v6gt" data-x="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>';
  if (t==='ach'){ const A0 = V.ach[g.id]||{}, L = achFor(g); h += '<p class="v6cnt">'+Object.keys(A0).length+' z '+L.length+' úspechov · každý +15 XP do levelu</p><div class="v6ach">'+L.map(a=>'<div class="'+(A0[a[0]]!=null?'on':'')+'"><i>'+SV(A0[a[0]]!=null?'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>':'<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>')+'</i><b>'+a[1]+'</b><span>'+a[2]+(A0[a[0]]!=null?' · '+dshort(A0[a[0]]):'')+'</span></div>').join('')+'</div>'; }
  else if (t==='store') h += storeH(g);
  else if (t==='rank') h += rankH(g);
  else { const ses = V.ses[g.id]||[], sm = smooth(r);
    h += '<div class="v6kpi"><div><span>Odohraté</span><b>'+hrsS(H)+'</b></div><div><span>Odhad FPS</span><b class="'+(r.cant?'bad':fcol(r.f))+'">'+(r.cant?'–':r.f)+'</b></div><div><span>1 % low</span><b>'+(r.cant?'–':r.low)+'</b></div><div><span>Zážitok</span><b class="'+sm[1]+'">'+sm[0]+'</b></div></div>';
    if (r.cant) h += '<div class="v4warn"><b>Hra sa nespustí</b><p>'+esc(r.cant)+'</p></div>';
    else if (r.warn.length) h += '<div class="v6warn">'+r.warn.map(w=>'<p>⚠ '+esc(w)+'</p>').join('')+'</div>';
    h += '<p class="v6cnt">Nastavenie: '+(BRES.concat([['natívne',natPx()]]).find(x=>x[1]===o.px)||['vlastné'])[0]+' · '+BQ[o.q][0].toLowerCase()+(r.rt?' · ray tracing':'')+(o.up?' · '+UPS[r.up][0]:'')+' · riziko pádu '+crashP(r,60)+' % za hodinu</p>';
    if (ses.length){ h += '<h4 class="v6h4">Tvoje posledné hranie</h4><div class="v6ses">'+ses.slice(0,6).map(x=>'<div><span>'+dshort(x.d)+'</span><b>'+minS(x.min)+'</b><em class="'+fcol(x.avg)+'">'+x.avg+' FPS</em><small>'+(x.k?'<span class="bad">'+({bsod:'modrá obrazovka',off:'PC zhaslo',ctd:'hra spadla'})[x.k]+'</span>':x.c?x.c:'bez problémov')+'</small></div>').join('')+'</div>'; }
    const nG = Math.round(g.gr*0.55), rG = g.gr, mg = nearPart('gpu', nG), rgp = nearPart('gpu', rG), mc = nearPart('cpu', Math.round(g.cr*0.6)), rcp = nearPart('cpu', g.cr), gs = gpuScore(me), cs = cpuScore(me), nR = g.y>=2022?16:g.y>=2015?8:g.y>=2008?4:2;
    h += '<h4 class="v6h4">Požiadavky vs. tvoj PC</h4><div class="v6req"><div class="v6rqh"><span></span><b>Odporúčané (1080p, 60 FPS)</b><em>Tvoj PC</em></div>'
      + reqRow('Grafika', esc(rgp?rgp.n:'–'), me.gpu?esc(dd(me.gpu).n):'integrovaná', gs >= rG*0.95)
      + reqRow('Procesor', esc(rcp?rcp.n:'–'), esc(dd(me.cpu).n), cs >= g.cr*0.95)
      + reqRow('RAM', nR+' GB', ramGb(me)+' GB', ramGb(me) >= nR) + reqRow('VRAM', r.needV+' GB', (me.gpu?dd(me.gpu).vram:0)+' GB', me.gpu && dd(me.gpu).vram >= r.needV)
      + reqRow('Disk', gf(g,'o') && g.y>=2018 ? 'SSD' : 'HDD / SSD', dd(osDisk(me)).type, !(gf(g,'o') && g.y>=2018 && dd(osDisk(me)).type==='HDD'))
      + '<p class="v6sm">Minimum (30 FPS, nízke detaily): '+esc(mg?mg.n:'–')+' + '+esc(mc?mc.n:'–')+'</p></div>';
    if (s.inst || s.own) h += '<div class="row">'+(s.inst?'<button class="ghost v6del" data-a="pkdel" data-x="'+g.id+'">Odinštalovať</button>':'')+'</div>'; }
  return h + '</div>'; }
function storeH(g){ const V = v6(), inv = V.inv[g.id]||[], wz = pirate(g); let h = '';
  if (!pkState(g).own && !pkState(g).inst) return '<p class="v4emp">Obchod v hre je dostupný, keď hru vlastníš.</p>';
  if (wz) return '<div class="v4warn"><b>Pirátska kópia</b><p>Obchod a online služby fungujú len v originálnej hre. Kúp si ju v Parníku.</p></div>';
  h += '<div class="v6wb">Peňaženka Parník: <b>'+e2(V.wal)+'</b> · zvyšok sa platí z banky<button data-a="v6wal">Dobiť</button></div>';
  if (needPrime(g)) h += '<div class="v6st"><div><b>Prémiový status</b><span>Rankované zápasy, lepší matchmaking, týždenné truhlice.</span></div>'+(V.prem[g.id]?'<span class="tag ok">aktívny</span>':'<button data-a="v6buy" data-x="prime" data-y="'+g.id+'">14,00 €</button>')+'</div>';
  if (gf(g,'s')){ h += '<div class="v6st"><div><b>Truhlica + kľúč</b><span>Náhodný skin: bežný až legendárny (0,26 % šanca).</span></div><button data-a="v6buy" data-x="case" data-y="'+g.id+'">2,49 €</button></div>';
    const sh = Array.from({length:3}, (_,i)=>{ const rn = srand(hashS(g.id)+S.day*7+i); const r = rn()<0.5?1:rn()<0.8?2:3, T = SKT[gk(g)]||SKT.ind; return {n:T[Math.floor(rn()*T.length)]+' | '+SKN[Math.floor(rn()*SKN.length)], r, v:Math.round([0,1.2,6,25][r]*(0.8+rn()*0.6)*100)/100, i}; });
    h += '<h4 class="v6h4">Dnešná ponuka</h4><div class="v6skg">'+sh.map(x=>'<div class="v6sk" style="--rc:'+RAR[x.r][1]+'"><i>'+SV('<path d="M3 14l6-6h7l5-3-2 6-4 2-3 6H8z"/>')+'</i><b>'+esc(x.n)+'</b><span>'+RAR[x.r][0]+'</span><button data-a="v6buy" data-x="skin'+x.i+'" data-y="'+g.id+'">'+e2(x.v*1.15)+'</button></div>').join('')+'</div>'; }
  if (gf(g,'u')){ const p = V.pts[g.id]||0; h += '<div class="v6st"><div><b>Body: '+p+'</b><span>'+(gk(g)==='sport'?'Za body otváraš balíčky s hráčmi do tímu (rating '+teamRt(g)+').':'Za body otváraš balíčky s kartami a postavami.')+'</span></div></div><div class="v6pts">'+PTS6.map((x,i)=>'<button data-a="v6buy" data-x="pts'+i+'" data-y="'+g.id+'"><b>'+x[0]+' b.</b><span>'+e2(x[1])+'</span></button>').join('')+'</div>'
    + '<div class="v6pks">'+PACK6.map((x,i)=>'<button class="v6pk'+i+'" data-a="v6buy" data-x="pack'+i+'" data-y="'+g.id+'"'+(p<x[1]?' disabled':'')+'><b>'+x[0]+' balíček</b><span>'+x[1]+' bodov · rating '+x[2]+'–'+x[3]+'</span></button>').join('')+'</div>'; }
  if (gf(g,'b')){ const b = bpOf(g); h += '<div class="v6st v6bp"><div><b>Bojový pas · sezóna '+(date().getMonth()+1)+'/'+date().getFullYear()+'</b><span>Level '+Math.floor(b.lv)+'/100 · +2 levely za hodinu hrania, odmena každých 10 levelov'+(b.prem?'':' (bez pasu len každá 20.)')+'</span><div class="v4hpb"><i class="ok" style="width:'+b.lv+'%"></i></div></div>'+(b.prem?'<button data-a="v6buy" data-x="bp10" data-y="'+g.id+'">+10 levelov · 8,99 €</button>':'<button data-a="v6buy" data-x="bp" data-y="'+g.id+'">Kúpiť pas · 9,99 €</button>')+'</div>'; }
  if (gf(g,'d')) h += '<h4 class="v6h4">Rozšírenia (DLC)</h4>'+dlcOf(g).map(x=>'<div class="v6st"><div><b>'+esc(x.n)+'</b><span>Obsah navyše do hry · +10 XP</span></div>'+(V.dlc[x.id]?'<span class="tag ok">vlastníš</span>':'<button data-a="v6buy" data-x="dlc" data-y="'+x.id+'">'+eur(x.pr)+'</button>')+'</div>').join('');
  if (inv.length){ const val = inv.reduce((a,x)=>a+(x.v||0),0); h += '<h4 class="v6h4">Inventár ('+inv.length+')'+(val?' · hodnota '+e2(val):'')+'</h4><div class="v6inv">'+inv.slice().reverse().slice(0,40).map((x)=>{ const i = inv.indexOf(x);
    return '<div class="v6it" style="--rc:'+RAR[x.r||0][1]+'"><b>'+esc(x.n)+'</b><span>'+(x.rt?x.rt+(x.pos?' · '+x.pos:'')+(x.sp?' · špeciál':''):x.st?'★'.repeat(x.st):RAR[x.r||0][0])+'</span>'+(x.v?'<button data-a="v6sell" data-x="'+g.id+'" data-y="'+i+'">Predať '+e2(x.v*0.85)+'</button>':'')+'</div>'; }).join('')+'</div><p class="v6sm">Predaj na Trhu Parník: dostaneš 85 % ceny do peňaženky.</p>'; }
  return h; }
function rankH(g){ const V = v6(), k = V.rk[g.id] || {rp:250, w:0, l:0, hist:[]};
  return '<div class="v6rkp">'+rkBadge(k.rp)+'<div class="v6kpi"><div><span>Body</span><b>'+k.rp+'</b></div><div><span>Výhry</span><b class="up">'+k.w+'</b></div><div><span>Prehry</span><b class="dn">'+k.l+'</b></div><div><span>Úspešnosť</span><b>'+(k.w+k.l?Math.round(k.w/(k.w+k.l)*100)+' %':'–')+'</b></div></div>'
    + (k.hist.length ? '<div class="v6rh">'+k.hist.slice(0,12).map(x=>'<span class="'+(x>0?'w':'l')+'">'+(x>0?'V':'P')+'</span>').join('')+'</div>' : '')
    + '<p class="v6sm">Kompetitívny zápas trvá asi 35 minút. Šancu na výhru zvyšujú odohraté hodiny v hre, vysoké a stabilné FPS a rýchly internet. Keď ti počas zápasu spadne hra, prehráš a stratíš body navyše.'+(needPrime(g)?' Ranky sú len s Prémiovým statusom.':'')+'</p></div>'; }
function pkProf(){ const V = v6(), P = V.prof, xp = v6xp(), lv = v6lvl(xp), H = v24().hrs, own = Object.keys(V.own).length, hrs = Object.keys(H).reduce((a,k)=>a+H[k],0); let ach = 0; for (const k in V.ach) ach += Object.keys(V.ach[k]).length;
  const BG = ['linear-gradient(135deg,#1b2838,#2a475e)','linear-gradient(135deg,#3a1c71,#d76d77)','linear-gradient(135deg,#0f2027,#2c5364)','linear-gradient(135deg,#134e5e,#71b280)','linear-gradient(135deg,#200122,#6f0000)','linear-gradient(135deg,#232526,#414345)'];
  const bd = [['Zberateľ hier', own, [5,25,50,100,200]], ['Hráč', Math.floor(hrs), [10,50,100,500,1000]], ['Lovec úspechov', ach, [5,20,50,100,250]], ['Kompetitívny', Object.values(V.rk).reduce((a,r)=>a+r.w,0), [1,10,50,100,250]]].map(b=>{ const t = b[2].filter(x=>b[1]>=x).length; return [b[0], t, b[1], b[2][Math.min(4,t)]]; });
  const recent = Object.keys(v24().last).filter(n=>v24().last[n] >= S.day-14).map(n=>GM.find(g=>g.n===n)).filter(Boolean).slice(0,4);
  const fav = P.fav && GM.find(g=>g.id===P.fav);
  const fr = NAMES.slice(0,8).map((n,i)=>{ const rn = srand(S.day*13+i*7+3), on = rn() < 0.55, gg = GM.filter(g=>g.y<=date().getFullYear() && (g.pr===0 || g.y >= date().getFullYear()-3)); const pl = on && rn()<0.6 ? gg[Math.floor(rn()*gg.length)] : null; return {n, on, pl, lv:3+hashS(n)%45}; });
  return '<div class="v6pf" style="background:'+BG[P.bg||0]+'"><div class="v6pfh"><img src="img/faces/f'+P.ava+'.webp?v=1" alt=""><div><b>'+esc(P.name)+'</b><span>🇸🇰 Michalovce, Slovensko</span><p>'+esc(P.about||'')+'</p></div><div class="v6pfl">'+lvlB(lv.L, 1)+'<span>Level</span></div></div>'
    + '<div class="v6xp"><span>'+lv.cur+' / '+lv.need+' XP do levelu '+(lv.L+1)+'</span><div class="v4hpb"><i class="ok" style="width:'+(lv.cur/lv.need*100)+'%"></i></div></div><button class="v6edit" data-a="v6pedit">Upraviť profil</button></div>'
    + '<div class="v6kpi"><div><span>Hry</span><b>'+own+'</b></div><div><span>Hodiny</span><b>'+Math.round(hrs)+'</b></div><div><span>Úspechy</span><b>'+ach+'</b></div><div><span>Celkové XP</span><b>'+xp+'</b></div></div>'
    + (fav ? '<h4 class="v6h4">Obľúbená hra</h4><div class="v6lr" data-a="v6g" data-x="'+fav.id+'">'+gameCov(fav,'sm')+'<div><b>'+esc(fav.n)+'</b><span>'+hrsS(H[fav.n]||0)+' odohraných</span></div></div>' : '')
    + '<h4 class="v6h4">Odznaky</h4><div class="v6bdg">'+bd.map(b=>'<div class="t'+b[1]+'"><i>'+(b[1]||'–')+'</i><b>'+b[0]+'</b><span>'+b[2]+' / '+b[3]+'</span></div>').join('')+'</div>'
    + '<h4 class="v6h4">Nedávna aktivita</h4>'+(recent.length ? recent.map(g=>'<div class="v6lr" data-a="v6g" data-x="'+g.id+'">'+gameCov(g,'sm')+'<div><b>'+esc(g.n)+'</b><span>'+hrsS(H[g.n]||0)+' celkom · naposledy '+dshort(v24().last[g.n])+'</span></div></div>').join('') : '<p class="v6sm">Posledné dva týždne si nič nehral.</p>')
    + '<h4 class="v6h4">Priatelia ('+fr.filter(f=>f.on).length+' online)</h4><div class="v6fr">'+fr.map(f=>'<div class="'+(f.pl?'pl':f.on?'on':'')+'">'+ava(f.n,'sm')+'<span><b>'+esc(f.n)+'</b><small>'+(f.pl?'Hrá '+esc(f.pl.n):f.on?'Online':'Offline')+'</small></span>'+lvlB(f.lv)+'</div>').join('')+'</div>'
    + '<h4 class="v6h4">Nákupy</h4><div class="v6tx">'+(V.tx.length ? V.tx.slice(0,10).map(x=>'<div><span>'+dshort(x.d)+'</span><b>'+esc(x.t)+'</b><em>'+e2(-x.x)+'</em></div>').join('') : '<p class="v6sm">Zatiaľ žiadne nákupy.</p>')+'</div>'; }
function pk3H(pc){ const t = U.pkt || 'shop';
  return '<div class="pk v6dark">'+pkHead()+'<div class="v6pb">'+(U.v6g ? pkGame(U.v6g) : t==='lib' ? pkLib() : t==='prof' ? pkProf() : pkShop())+'</div></div>'; }
parnik2H = function(pc){ return pk3H(pc); };

// --- spustenie hry: nastavenia grafiky, čas hrania ---
const DUR6 = [15,30,60,120,180,240,360];
function v6playSheet(){ const g = GM.find(x=>x.id==U.v6pl); if (!g) return closeSheet(); const pc = myPc(), o = v6gs(g), r = v6fps(pc, g, o, true), sm = smooth(r), comp = U.v6mode==='comp', V = v6(), left = 23*60 - S.min;
  const np = natPx(), RES = BRES.filter(x=>x[1] < np - 1).concat([[S.mon?dd(S.mon).res.replace('×','x'):'1080p', np]]);
  if (!RES.some(x=>x[1]===o.px)) o.px = np;
  const seg = (k, L, cur, dis) => '<div class="seg v6seg">'+L.map((x,i)=>'<button class="'+(cur===x[1]?'on':'')+'" data-a="v6set" data-x="'+k+'" data-y="'+x[1]+'"'+(dis&&dis(i)?' disabled':'')+'>'+x[0]+'</button>').join('')+'</div>';
  let h = '<div class="v6ps"><div class="v6psh">'+gameCov(g)+'<div><h3>'+esc(g.n)+'</h3><span class="mute">'+(comp?'Kompetitívny režim · '+rkName((V.rk[g.id]||{rp:250}).rp):esc(gGenre(g)))+'</span></div></div>';
  if (r.cant) return sheet(h+'<div class="v4warn"><b>Hra sa nespustí</b><p>'+esc(r.cant)+'</p></div><button data-a="close">Zavrieť</button></div>');
  h += '<div class="v6est"><div><span>Priemer</span><b class="'+fcol(r.f)+'">'+r.f+'</b><small>FPS</small></div><div><span>1 % low</span><b class="'+fcol(r.low)+'">'+r.low+'</b><small>FPS</small></div><div><span>Brzdí</span><b>'+r.lim+'</b></div><div><span>Zážitok</span><b class="'+sm[1]+'">'+sm[0]+'</b></div></div>'
    + (r.raw > (S.hz||60) ? '<p class="v6sm">Hra by išla na '+r.raw+' FPS, monitor ukáže max '+(S.hz||60)+' Hz.</p>' : '')
    + '<h4 class="v6h4">Grafika</h4><label class="v6l">Rozlíšenie</label>'+seg('px', RES.map(x=>[x[1]===np?x[0]+' ★':x[0], x[1]]), o.px)
    + '<label class="v6l">Detaily</label>'+seg('q', BQ.map((x,i)=>[x[0], i]), o.q);
  if (gf(g,'r') || gf(g,'R')) h += '<label class="v6l">Ray tracing'+(hasRT(pc)?'':' – tvoja grafika ho nepodporuje')+'</label>'+seg('rt', [['Vypnutý',0],['Zapnutý',1]], gf(g,'R')?1:o.rt, i=>gf(g,'R') ? i===0 : i===1 && !hasRT(pc));
  if (g.y >= 2019) h += '<label class="v6l">Upscaling (vyššie FPS, trochu horší obraz)</label>'+seg('up', UPS.map((x,i)=>[x[0], i]), o.up, i=>i===3 && !hasDLSS(pc));
  h += r.warn.length ? '<div class="v6warn">'+r.warn.map(w=>'<p>⚠ '+esc(w)+'</p>').join('')+'</div>' : '<p class="v6ok">✓ Počítač by mal hru zvládnuť bez problémov.</p>';
  const dur = U.v6dur || (comp ? 60 : 60);
  h += '<h4 class="v6h4">Ako dlho chceš hrať?</h4><div class="seg v6seg">'+DUR6.map(m=>'<button class="'+(dur===m?'on':'')+'" data-a="v6dur" data-x="'+m+'"'+(m>left?' disabled':'')+'>'+minS(m)+'</button>').join('')+'</div>'
    + '<p class="v6sm">Riziko pádu počas '+minS(dur)+': <b class="'+(crashP(r,dur)>25?'bad':crashP(r,dur)>8?'mid':'ok')+'">'+crashP(r,dur)+' %</b>'+(comp?' · asi '+Math.max(1,Math.round(dur/35))+' zápas(y)':'')+' · opotrebenie dielov ako pri plnej záťaži</p>';
  if (comp){ const why = pirate(g) ? 'Pirátska kópia nemá online hru.' : needPrime(g) && !V.prem[g.id] ? 'Ranky potrebujú Prémiový status (Obchod v hre).' : '';
    h += why ? '<div class="v4warn"><b>Kompetitívne nejde</b><p>'+why+'</p></div><button data-a="close">Zavrieť</button>' : '<button class="p v6go" data-a="v6go" data-x="comp"'+(dur>left?' disabled':'')+'>⚔ Hľadať zápas</button>'; }
  else h += '<button class="p v6go" data-a="v6go" data-x="play"'+(dur>left?' disabled':'')+'>▶ Hrať '+minS(dur)+'</button>';
  if (left < 15) h += '<p class="v6sm bad">Je neskoro – choď spať a hraj zajtra.</p>';
  sheet(h + '<button class="ghost" data-a="close">Zrušiť</button></div>'); }
function v6go(mode){ const g = GM.find(x=>x.id==U.v6pl), pc = myPc(); if (!g || !pc) return closeSheet(); const o = v6gs(g), dur = U.v6dur || 60;
  if (S.min + dur > 23*60) return toast('Do 23:00 to nestihneš. Vyber kratší čas.');
  if (mode==='comp' && (pirate(g) || (needPrime(g) && !v6().prem[g.id]))) return toast('Kompetitívne zápasy tu nejdú – pozri Obchod v hre.');
  const sim = v6sim(pc, g, o, dur); if (sim.r.cant) return toast(sim.r.cant); closeSheet();
  const ttl = 'Hráš: '+g.n;
  runTask({title:ttl, min:sim.real, line:p=>{ const i = Math.min(sim.F.length-1, Math.floor(p*sim.F.length)), v = sim.F[i]; return (mode==='comp'?'⚔ Zápas '+(1+Math.floor(p*sim.real/35))+' · ':'')+(v ? 'FPS '+v+(v < sim.r.f*0.55 ? ' ⚠ sekanie' : '') : 'HRA NEODPOVEDÁ…')+' · '+minS(Math.floor(p*sim.real)); }, done:()=>v6after(g, sim, mode)}); }
function v6after(g, sim, mode){ const V = v6(), out = {g:g.id, sim, mode, xp:0, ach:[], m:[], bp:[]}, h = sim.real/60;
  (V.ses[g.id] = V.ses[g.id]||[]).unshift({d:S.day, min:sim.real, avg:sim.avg, k:sim.kind, c:sim.st>3?'časté sekanie':sim.st?'občas sekanie':''}); V.ses[g.id] = V.ses[g.id].slice(0,10);
  out.xp = Math.round(h*6);
  if (mode==='comp'){ const k = V.rk[g.id] = V.rk[g.id] || {rp:250, w:0, l:0, hist:[]}, n = Math.max(1, Math.round(sim.real/35)), hr = v24().hrs[g.n]||0;
    for (let i=0;i<n;i++){ const last = i===n-1, crashed = last && sim.kind;
      const p = 0.5 + Math.min(0.12, hr/150) + (sim.avg<30?-0.22:sim.avg<60?-0.08:sim.avg>=120?0.04:0) - sim.r.stut*0.15 + (S.net===0?-0.05:0) - k.rp/2400*0.12;
      const win = !crashed && Math.random() < p, d = crashed ? -R(28,36) : win ? R(22,30) : -R(17,24), a = R(5,12);
      k.rp = Math.max(0, k.rp + d); win ? k.w++ : k.l++; k.hist.unshift(d); if (win) V.xp += 5;
      const sc = gk(g)==='fps' ? (win ? '13 : '+Math.max(0,a-1) : a-2+' : 13') : gk(g)==='sport' ? (win ? R(1,4)+' : '+R(0,1) : R(0,1)+' : '+R(2,4)) : win ? 'Víťazstvo' : 'Prehra';
      out.m.push({win, d, sc:crashed ? 'Opustil si zápas (pád hry)' : sc}); }
    k.hist = k.hist.slice(0,20); out.rp = k.rp; }
  if (gf(g,'b') && !pirate(g)) out.bp = bpAdd(g, h*2 + out.m.filter(x=>x.win).length*0.5);
  out.ach = v6achk(g, sim);
  if (sim.kind){ const w = sim.why; v6ev(sim.kind==='ctd'?'err':'crit', sim.kind==='ctd'?g.n:'Kernel-Power', sim.kind==='bsod' ? 'Systém sa reštartoval po kritickej chybe '+STOP[w[0]]+' ('+w[2]+').' : sim.kind==='off' ? 'Systém sa vypol bez riadneho vypnutia – výpadok napájania počas hry '+g.n+'.' : 'Aplikácia '+g.n.replace(/\s+/g,'')+'.exe prestala pracovať ('+w[2]+').');
    if (sim.kind==='off' && myPc().psu) myPc().psu.hp = Math.max(0, hpOf(myPc().psu) - 2); }
  else if (sim.st > 4) v6ev('warn', g.n, 'Výkyvy snímkovej frekvencie: '+sim.st+'× sekanie, 1 % low '+sim.low+' FPS.');
  U.v6res = out; if (sim.kind) v6crashSheet(); else v6resSheet(); }
function v6crashSheet(){ const o = U.v6res, s = o.sim, g = GM.find(x=>x.id==o.g);
  if (s.kind==='bsod') return sheet('<div class="v6bsod"><b>:(</b><p>Tvoj počítač narazil na problém a musí sa reštartovať. Zbierame informácie o chybe a potom sa reštartuje.</p><p>100 % dokončené</p><div class="v6bq"><i class="v6qr"></i><small>Ďalšie informácie o probléme nájdeš v Spoľahlivosti systému.<br><br>Kód zastavenia: '+STOP[s.why[0]]+'</small></div></div><button data-a="v6res">Reštartovať</button>');
  if (s.kind==='off') return sheet('<div class="v6off"><i></i><b>Obrazovka zčernela</b><p>Uprostred hry počítač zhasol, ventilátory stíchli. Zdroj nevydržal odber pri plnej záťaži.</p></div><button data-a="v6res">Zapnúť PC znova</button>');
  sheet('<div class="v6ctd"><div class="v6ctt">'+esc(g.n)+'</div><p><b>'+esc(g.n.replace(/\s+/g,''))+'.exe prestal pracovať</b></p><p class="mute">Problém spôsobil, že program prestal správne pracovať. Program bude zatvorený.</p><p class="v6sm">Príčina: '+esc(s.why[2])+'</p></div><button data-a="v6res">Zavrieť program</button>'); }
function v6resSheet(){ const o = U.v6res; if (!o) return closeSheet(); const s = o.sim, g = GM.find(x=>x.id==o.g), sm = s.kind ? ['Spadlo','bad'] : smooth({f:s.avg, stut:s.r.stut, cant:''}), lv = v6lvl(v6xp());
  let h = '<div class="v6rs"><div class="v6psh">'+gameCov(g)+'<div><h3>'+esc(g.n)+'</h3><span class="mute">'+minS(s.real)+(s.kind?' · hra skončila pádom':'')+'</span></div><span class="v6bdg1 '+sm[1]+'">'+sm[0]+'</span></div>'
    + '<div class="v6est"><div><span>Priemer</span><b class="'+fcol(s.avg)+'">'+s.avg+'</b><small>FPS</small></div><div><span>1 % low</span><b class="'+fcol(s.low)+'">'+s.low+'</b><small>FPS</small></div><div><span>Minimum</span><b>'+s.mn+'</b><small>FPS</small></div><div><span>Sekanie</span><b>'+s.st+'×</b></div></div>'
    + '<div class="v6fg">'+lineSvg([s.F], ['#66c0f4'], 110, Math.max(...s.F))+'<span>FPS počas hrania</span></div>';
  if (s.r.warn.length) h += '<div class="v6warn">'+s.r.warn.map(w=>'<p>⚠ '+esc(w)+'</p>').join('')+'</div>';
  if (o.m.length) h += '<h4 class="v6h4">Zápasy</h4>'+o.m.map(m=>'<div class="v6mt '+(m.win?'w':'l')+'"><b>'+(m.win?'VÝHRA':'PREHRA')+'</b><span>'+esc(m.sc)+'</span><em>'+(m.d>0?'+':'')+m.d+' b.</em></div>').join('')+'<div class="v6rr">'+rkBadge(o.rp)+'</div>';
  if (o.bp.length) h += '<p class="v6sm">Bojový pas: '+o.bp.map(esc).join(', ')+'</p>';
  if (o.ach.length) h += '<h4 class="v6h4">Nové úspechy</h4>'+o.ach.map(a=>'<div class="v6an"><b>🏆 '+a[1]+'</b><span>'+a[2]+' · +15 XP</span></div>').join('');
  h += '<p class="v6sm">+'+(o.xp + o.ach.length*15)+' XP · Parník level '+lv.L+'</p><button data-a="v6resok">OK</button></div>';
  sheet(h); }

// --- Spoľahlivosť systému: index stability, udalosti, senzory ---
const RELT = [['ov','Prehľad'],['ev','Udalosti'],['sen','Senzory'],['sys','Systém']];
function relH(pc, mine){ const V = v6(), t = U.relt || 'ov', d = osDisk(pc);
  let h = '<div class="v6rel"><div class="v4tabs">'+RELT.map(x=>'<button class="'+(t===x[0]?'on':'')+'" data-a="relt" data-x="'+x[0]+'">'+x[1]+'</button>').join('')+'</div><div class="v4bd">';
  const ev = mine ? V.ev : [];
  if (t==='ov'){ const si = mine ? V.si.slice(-14) : [], cur = si.length ? si[si.length-1].v : 10;
    h += '<div class="v6si"><b class="'+(cur>=8?'ok':cur>=5?'mid':'bad')+'">'+cur.toFixed(1)+'</b><span>Index stability (1 – 10)</span></div>';
    if (si.length > 1) h += '<div class="v6fg">'+lineSvg([si.map(x=>x.v)], ['#3a8dff'], 110, 10)+'<span>Posledné dni</span></div>';
    const c = ev.filter(e=>e.d >= S.day-7);
    h += '<div class="v6kpi"><div><span>Kritické</span><b class="dn">'+c.filter(e=>e.lv==='crit').length+'</b></div><div><span>Chyby</span><b class="dn">'+c.filter(e=>e.lv==='err').length+'</b></div><div><span>Varovania</span><b>'+c.filter(e=>e.lv==='warn').length+'</b></div><div><span>Za 7 dní</span><b>'+c.length+'</b></div></div>';
    const risks = []; if (pc.psu && need(pc) > dd(pc.psu).w*wearF(pc.psu)*0.85) risks.push('Zdroj je pri hraní na hrane výkonu.'); const T = temps(pc); if (T && T.cpu > 85) risks.push('Procesor sa pod záťažou prehrieva ('+T.cpu+' °C).'); const gt = gpuT(pc); if (gt && gt > 85) risks.push('Grafika je horúca ('+gt+' °C).');
    for (const [k,p] of wParts(pc)) if (!p.b && hpOf(p) < 50) risks.push(WKN[k]+' je opotrebovaná ('+Math.round(hpOf(p))+' %).');
    if (d && d.vir) risks.push('V systéme sú vírusy.'); if (pc.oc >= 2) risks.push('Vysoké pretaktovanie procesora.'); if (pc.gpu && d && d.drv !== pc.gpu.i) risks.push('Chýba ovládač grafiky.');
    if ((pc.dust||0) > 50) risks.push('V PC je veľa prachu ('+Math.round(pc.dust)+' %).');
    h += '<h4 class="v6h4">Čo ohrozuje stabilitu</h4>'+(risks.length ? '<div class="v6warn">'+risks.map(x=>'<p>⚠ '+esc(x)+'</p>').join('')+'</div>' : '<p class="v6ok">✓ Nenašli sa žiadne riziká.</p>'); }
  else if (t==='ev'){ const ic = {crit:['Kritická','#d63031'], err:['Chyba','#e17055'], warn:['Varovanie','#f39c12'], info:['Informácia','#0984e3']};
    h += ev.length ? '<div class="v6evl">'+ev.slice(0,40).map(e=>'<div><i style="background:'+ic[e.lv][1]+'"></i><span><b>'+ic[e.lv][0]+' · '+esc(e.src)+'</b><small>'+dshort(e.d)+' '+String(Math.floor(e.m/60)).padStart(2,'0')+':'+String(e.m%60).padStart(2,'0')+'</small><em>'+esc(e.msg)+'</em></span></div>').join('')+'</div>' : '<p class="v4emp">Žiadne udalosti. Systém beží bez problémov.</p>'; }
  else if (t==='sen'){ const T = temps(pc), gt = gpuT(pc), psu = pc.psu, v12 = psu ? (12.1 - (100-hpOf(psu))*0.012 - (need(pc) > dd(psu).w*0.85 ? 0.25 : 0)).toFixed(2) : '–', c = pc.cpu && dd(pc.cpu);
    const row = (n, v, x, mx, cl) => hbar(n, x, mx, v, cl);
    h += '<h4 class="v6h4">Teploty pod záťažou</h4>'+(T?row('CPU', T.cpu+' °C', T.cpu, 105, T.cpu>90?'bad':T.cpu>80?'mid':'ok'):'')+(gt?row('GPU', gt+' °C', gt, 105, gt>88?'bad':gt>78?'mid':'ok'):'')
      + '<h4 class="v6h4">Ventilátory a napätie</h4>'+(T?row('CPU ventilátor', Math.round(600+T.fan*17)+' ot./min', T.fan, 100, T.fan>85?'mid':'ok'):'')+(gt?row('GPU ventilátor', Math.round(gt*22)+' ot./min', gt, 100, 'ok'):'')+(psu?row('Zdroj +12 V', v12+' V', +v12-11, 1.3, +v12<11.6?'bad':+v12<11.85?'mid':'ok'):'')
      + (c?row('Takt CPU', (c.ghz*(1+(pc.oc&&unlocked(c)?pc.oc*0.06:0))*(T&&T.cpu>92?0.8:1)).toFixed(2)+' GHz', 1, 1, T&&T.cpu>92?'bad':'ok'):'')
      + '<h4 class="v6h4">Zdravie dielov (SMART a opotrebenie)</h4>'+wParts(pc).map(([k,p])=>row(esc(dd(p).n), p.b?'pokazený':Math.round(hpOf(p))+' %', p.b?0:hpOf(p), 100, p.b||hpOf(p)<40?'bad':hpOf(p)<70?'mid':'ok')).join(''); }
  else { const c = pc.cpu && dd(pc.cpu), mb = pc.mobo && dd(pc.mobo);
    const R2 = [['Systém', d?esc(d.os):'–'],['Výrobca dosky', mb?esc(mb.n):'–'],['BIOS', 'verzia '+(1+hashS(pc.id+'b')%9)+'.'+(hashS(pc.id)%40)+(pc.flt&&pc.flt.k==='bios'?' (poškodený)':'')],['Procesor', c?esc(c.n)+', '+c.c+' jadier, '+c.ghz+' GHz':'–'],['Pamäť', ramGb(pc)+' GB '+(pc.ram[0]?dd(pc.ram[0]).type+' '+dd(pc.ram[0]).mhz+' MHz'+(pc.xmp?' (XMP)':''):'')],['Grafika', pc.gpu?esc(dd(pc.gpu).n)+', '+dd(pc.gpu).vram+' GB':'integrovaná'],['Ovládač grafiky', pc.gpu&&d&&d.drv===pc.gpu.i?'nainštalovaný · '+(20+date().getFullYear()%100)+'.'+(date().getMonth()+1)+'.1':'chýba'],['Zdroj', pc.psu?esc(dd(pc.psu).n)+' ('+dd(pc.psu).w+' W)':'–'],['Spotreba v hre', '~'+need(pc)+' W'],['Systémový disk', d?esc(dd(d).n)+' · '+dd(d).type:'–'],['Monitor', mine&&S.mon?esc(dd(S.mon).n)+' · '+(S.res||dd(S.mon).res)+' · '+(S.hz||60)+' Hz':'–']];
    h += '<div class="v6sys">'+R2.map(x=>'<div><span>'+x[0]+'</span><b>'+x[1]+'</b></div>').join('')+'</div>'; }
  return h + '</div></div>'; }

// --- Filmflix (filmy a seriály) ---
const FFC = [['ff1','Tatranské tajomstvá','s','Krimi',2,8,48,2016,0],['ff2','Čudné veci','s','Sci-fi',4,8,52,2016,260],['ff3','Papierová banka','s','Akčný',3,9,45,2017,20],['ff4','Čierny displej','s','Sci-fi',5,5,58,2016,200],['ff5','Koruna','s','Dráma',4,10,55,2016,45],['ff6','Ťah dámou','s','Dráma',1,7,56,2020,30],['ff7','Zaklínač','s','Fantasy',3,8,60,2019,15],['ff8','Hra na prežitie','s','Thriller',2,9,55,2021,340],['ff9','Kancelária pod Vihorlatom','s','Komédia',3,12,24,2018,110],['ff10','Planéta Zem: Karpaty','s','Dokument',1,6,50,2017,140],['ff11','Oceľový samuraj','s','Anime',2,12,24,2019,300],['ff12','Posledný let','m','Akčný',1,1,118,2017,10],['ff13','Ticho nad mestom','m','Thriller',1,1,104,2019,230],['ff14','Leto v Zemplíne','m','Komédia',1,1,96,2021,90],['ff15','Hviezdna stanica','m','Sci-fi',1,1,132,2023,190],['ff16','Vlk z hôr','m','Dráma',1,1,121,2024,25],['ff17','Kód nula','s','Thriller',2,8,47,2023,210],['ff18','Rýchly pruh','m','Akčný',1,1,109,2025,0],['ff19','Dračí jazdci','s','Fantasy',2,10,52,2025,280],['ff20','Pekár z Košíc','m','Komédia',1,1,94,2026,40]];
const FFT = [['ffz','Základný','720p'],['ffs','Štandard','1080p'],['ffp','Prémium','4K']];
const ffTier = () => { const s = v24().sub; return s.ffp!=null ? 2 : s.ffs!=null ? 1 : s.ffz!=null ? 0 : -1; };
function ffQual(){ const t = ffTier(), net = NET[S.net][0], np = natPx(); let q = t; if (net < 25 && q > 1) q = 1; if (net < 8 && q > 0) q = 0; if (np < 3000000 && q > 1) q = 1; return ['720p','1080p','4K'][Math.max(0,q)]; }
const ffPost = (c, big) => '<div class="v6ffp'+(big?' big':'')+'" style="background:linear-gradient(160deg,hsl('+c[8]+',70%,42%),hsl('+((c[8]+40)%360)+',60%,12%))"><em>'+(c[2]==='s'?'SERIÁL':'FILM')+'</em><b>'+esc(c[1])+'</b></div>';
function ffH(){ const y = date().getFullYear(), V = v6(), t = ffTier();
  let h = '<div class="v6ff v6dark"><div class="v6ffh"><b>FILMFLIX</b>'+(t>=0?'<span>'+FFT[t][1]+' · '+ffQual()+'</span>':'')+'</div>';
  if (y < 2016) return h + '<div class="v6ffw"><b>Filmflix na Slovensku zatiaľ nie je</b><p>Služba sa spustí v januári 2016. Dovtedy sú filmy len na DVD a v televízii.</p></div></div>';
  if (t < 0) return h + '<div class="v6ffw"><b>Neobmedzené filmy a seriály</b><p>Vyber si plán. Zrušiť môžeš kedykoľvek.</p>'+FFT.map((x,i)=>{ const s = SUBS.find(z=>z[0]===x[0]); return '<button class="v6ffb" data-a="subon" data-x="'+x[0]+'"><b>'+x[1]+'</b><span>'+x[2]+(i===2?' · priestorový zvuk':'')+'</span><em>'+eur(s[2])+'/mes.</em></button>'; }).join('')+'<p class="v6sm">4K potrebuje plán Prémium, internet aspoň 25 Mbps a 4K monitor.</p></div></div>';
  const L = FFC.filter(c=>c[7]<=y), cont = L.filter(c=>V.ff[c[0]] && V.ff[c[0]] < c[4]*c[5]), hero = L[L.length-1];
  if (U.ffo){ const c = FFC.find(x=>x[0]===U.ffo); if (c){ const w = V.ff[c[0]]||0, tot = c[4]*c[5];
    return h + '<div class="v6ffd"><button class="v6back" data-a="ffo" data-x="">‹ Späť</button>'+ffPost(c, 1)+'<p class="v6sm">'+c[3]+' · '+c[7]+' · '+(c[2]==='s'?c[4]+' séri'+(c[4]>1?'e':'a')+' · '+c[6]+' min na epizódu':c[6]+' min')+'</p>'
      + (c[2]==='s' ? '<div class="v4hpb"><i class="ok" style="width:'+(w/tot*100)+'%"></i></div><p class="v6sm">Pozreté '+w+' z '+tot+' epizód</p>'+(w<tot?'<button class="p" data-a="ffw" data-x="'+c[0]+'">▶ '+(w?'Pokračovať':'Pozerať')+': S'+(Math.floor(w/c[5])+1)+':E'+(w%c[5]+1)+'</button>':'<p class="v6ok">✓ Celý seriál pozretý</p><button data-a="ffw" data-x="'+c[0]+'" data-y="re">Pozrieť znova od začiatku</button>') : '<button class="p" data-a="ffw" data-x="'+c[0]+'">▶ '+(w?'Pozrieť znova':'Prehrať film')+'</button>')+'</div></div>'; } U.ffo = null; }
  h += '<div class="v6ffhero" data-a="ffo" data-x="'+hero[0]+'">'+ffPost(hero, 1)+'<span>Novinka</span></div>';
  if (cont.length) h += '<h4 class="v6h4">Pokračovať v pozeraní</h4><div class="v6ffr">'+cont.map(c=>'<button data-a="ffo" data-x="'+c[0]+'">'+ffPost(c)+'<i style="width:'+(V.ff[c[0]]/(c[4]*c[5])*100)+'%"></i></button>').join('')+'</div>';
  for (const gn of ['Seriály','Filmy']) h += '<h4 class="v6h4">'+gn+'</h4><div class="v6ffr">'+L.filter(c=>(c[2]==='s')===(gn==='Seriály')).reverse().map(c=>'<button data-a="ffo" data-x="'+c[0]+'">'+ffPost(c)+'</button>').join('')+'</div>';
  return h + '</div>'; }

// --- Zvukovka (hudba) ---
const ZART = ['Zemplínski chlapci','Nočné svetlá','DJ Laborec','Kamila V.','Hmla','Severný vietor','Kovový Jano','Lúka','MC Šariš','Polárne mesto','Sestry Holubové','Tichý prístav'];
const ZSNG = ['Polnočný vlak','Ešte raz','Dážď na skle','Leto v meste','Neónové srdce','Cesta domov','Do rána','Zlaté hodiny','Bez signálu','Ostrov','Rýchly pruh','Malé svetlá','Posledný level','Kód lásky','Vihorlat','Šírava v noci','Biely šum','Papierové lietadlá','Kroky v snehu','Studená káva','Na hrane','Ozvena','Dym a svetlo','Sto kilometrov','Pixelové nebo','Diaľnica D1','Horúci asfalt','Sekunda ticha','Iskra','Modrá hodina'];
const ZPL = [['mix','Denný mix','Tvoja hudba namiešaná na dnes',150],['top','Top 50 Slovensko','Najpočúvanejšie skladby týždňa',350],['foc','Na sústredenie','Lo-fi a pokojné beaty pri práci',200],['gym','Do posilňovne','Energia na tréning',10],['game','Hranie hier','Epická hudba k hrám',270],['chill','Večerný chill','Na pomalé večery',230]];
function zvList(pl){ if (pl==='like'){ const L = Object.keys(v6().zv.like).map(Number); return L.length ? L : [0]; } const rn = srand(hashS(pl) + (pl==='mix'||pl==='top' ? Math.floor(S.day/7) : 0)); return Array.from({length:14}, ()=>Math.floor(rn()*ZSNG.length*ZART.length)); }
const zvSong = n => ({t:ZSNG[n%ZSNG.length], a:ZART[Math.floor(n/ZSNG.length)%ZART.length], d:150 + hashS('s'+n)%110});
const zvPrem = () => v24().sub.zvp!=null;
const mmss = s => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function zp(){ return U.zp = U.zp || {pl:'mix', i:0, on:0, t0:0, el:0, n:0, ad:0, sk:[]}; }
const zvPos = () => { const p = zp(); return p.on ? p.el + (Date.now()-p.t0)/1000 : p.el; };
function zvCur(){ const p = zp(); if (p.ad) return {t:'Reklama', a:'Zvukovka Premium – hudba bez reklám', d:15, ad:1}; const L = zvList(p.pl); return zvSong(L[p.i % L.length]); }
function zvNext(skip){ const p = zp(), V = v6(), c = zvCur();
  if (skip && !zvPrem()){ const hr = S.day*24 + Math.floor(S.min/60); p.sk = p.sk.filter(x=>x===hr); if (p.sk.length >= 6) return toast('Bez Premium môžeš preskočiť len 6 skladieb za hodinu.'); p.sk.push(hr); }
  if (!c.ad){ const sec = skip ? zvPos() : c.d; V.zv.min += sec/60; V.zv.art[c.a] = (V.zv.art[c.a]||0) + sec/60; p.n++; }
  if (c.ad) p.ad = 0; else if (!zvPrem() && p.n % 3 === 0) p.ad = 1; else p.i++;
  p.el = 0; p.t0 = Date.now(); }
function zvH(){ const y = date().getFullYear(), V = v6(), p = zp(), c = zvCur(), prem = zvPrem();
  let h = '<div class="v6zv v6dark"><div class="v6zvh"><b>♫ Zvukovka</b><span>'+(prem?'Premium':'Free · s reklamami')+'</span></div>';
  if (y < 2013) return h + '<div class="v6ffw"><b>Zvukovka na Slovensku zatiaľ nie je</b><p>Služba príde v marci 2013. Zatiaľ ti ostáva rádio a MP3 z USB kľúča.</p></div></div>';
  if (!prem) h += '<div class="v6zvup"><span>Hudba bez reklám a neobmedzené preskakovanie</span><button data-a="subon" data-x="zvp">Premium '+eur(SUBS.find(s=>s[0]==='zvp')[2])+'/mes.</button></div>';
  const op = U.zvo; if (op){ const pl = ZPL.find(x=>x[0]===op) || ['like','Obľúbené skladby','Skladby, ktoré sa ti páčia',330], L = zvList(op);
    return h + '<div class="v6zvd"><button class="v6back" data-a="zvo" data-x="">‹ Späť</button><div class="v6zvc big" style="--h:'+pl[3]+'"><b>'+pl[1]+'</b></div><p class="v6sm">'+pl[2]+' · '+L.length+' skladieb</p><button class="p" data-a="zvpl" data-x="'+op+'" data-y="0">▶ Prehrať</button><div class="v6zvl">'+L.map((n,i)=>{ const s = zvSong(n), on = p.pl===op && p.i%L.length===i && !p.ad;
      return '<div class="'+(on?'on':'')+'" data-a="zvpl" data-x="'+op+'" data-y="'+i+'"><i>'+(on&&p.on?'♫':i+1)+'</i><span><b>'+esc(s.t)+'</b><small>'+esc(s.a)+'</small></span><button class="v6lk'+(V.zv.like[n]?' on':'')+'" data-a="zvlk" data-x="'+n+'">♥</button><em>'+mmss(s.d)+'</em></div>'; }).join('')+'</div></div>'+zvBar()+'</div>'; }
  const top = Object.keys(V.zv.art).sort((a,b)=>V.zv.art[b]-V.zv.art[a]).slice(0,3);
  h += '<h4 class="v6h4">Pre teba</h4><div class="v6zvg">'+ZPL.concat(Object.keys(V.zv.like).length?[['like','Obľúbené skladby','',330]]:[]).map(x=>'<button data-a="zvo" data-x="'+x[0]+'"><div class="v6zvc" style="--h:'+x[3]+'"><b>'+x[1]+'</b></div><span>'+esc(x[2]||Object.keys(V.zv.like).length+' skladieb')+'</span></button>').join('')+'</div>';
  if (V.zv.min > 5) h += '<h4 class="v6h4">Tvoje štatistiky</h4><div class="v6kpi"><div><span>Vypočuté</span><b>'+Math.round(V.zv.min)+' min</b></div><div><span>Top interpret</span><b class="v6sm2">'+esc(top[0]||'–')+'</b></div></div>';
  return h + zvBar() + '</div>'; }
function zvBar(){ const p = zp(), c = zvCur(), pos = Math.min(c.d, zvPos());
  return '<div class="v6zb'+(c.ad?' ad':'')+'"><div class="v6zbi"><b id="zvt">'+esc(c.t)+'</b><small>'+esc(c.a)+'</small></div><div class="v6zbb"><button data-a="zvprev" aria-label="Predošlá">⏮</button><button class="pp" data-a="zvpp" aria-label="Prehrať">'+(p.on?'⏸':'▶')+'</button><button data-a="zvnx" aria-label="Ďalšia"'+(c.ad?' disabled':'')+'>⏭</button></div><div class="v6zbp"><span id="zvpos">'+mmss(pos)+'</span><div><i id="zvbar" style="width:'+(pos/c.d*100)+'%"></i></div><span>'+mmss(c.d)+'</span></div></div>'; }
if (typeof window !== 'undefined') setInterval(()=>{ const p = U.zp; if (!p || !p.on) return; const c = zvCur(), pos = zvPos();
  if (pos >= c.d){ zvNext(0); render(); return; }
  const a = document.getElementById('zvpos'), b = document.getElementById('zvbar'); if (a) a.textContent = mmss(pos); if (b) b.style.width = (pos/c.d*100)+'%'; }, 1000);

// --- predplatné: Filmflix a Zvukovka ---
SUBS.push(['ffz','Filmflix Základný',8,'Filmy a seriály v 720p.','#e50914',2016],['ffs','Filmflix Štandard',11,'Filmy a seriály vo Full HD (1080p).','#e50914',2016],['ffp','Filmflix Prémium',16,'4K Ultra HD a priestorový zvuk (potrebuješ 4K monitor a 25+ Mbps).','#e50914',2016],['zvp','Zvukovka Premium',7,'Hudba bez reklám, neobmedzené preskakovanie skladieb.','#1db954',2013]);

// --- WinOS: nové aplikácie, panel úloh, notifikácie ---
Object.assign(ICO, {ff:'<path d="M7 3v18M17 3v18M7 3l10 18"/>', zv:'<circle cx="12" cy="12" r="9"/><path d="M7.5 9.5c3-1 6.5-.7 9 .8M8 12.6c2.5-.7 5.3-.4 7.4.7M8.6 15.4c2-.5 4-.3 5.7.5"/>', rel:'<path d="M3 12h4l2-6 4 12 2-6h6"/>'});
DA.push(['ff','Filmflix','#e50914'],['zv','Zvukovka','#1db954'],['rel','Spoľahlivosť','#c0392b']);
Object.assign(TITLE, {ff:'Filmflix', zv:'Zvukovka – hudba', rel:'Spoľahlivosť systému', parnik:'Parník'});
const _appH0_6 = appH0;
appH0 = function(app, pc, mine){ if (app==='ff') return mine ? ffH() : '<p class="mute">Filmflix je len na tvojom PC.</p>'; if (app==='zv') return mine ? zvH() : '<p class="mute">Zvukovka je len na tvojom PC.</p>'; if (app==='rel') return relH(pc, mine); return _appH0_6(app, pc, mine); };
const _deskH6 = deskH;
deskH = function(pc, mine){ let h = _deskH6(pc, mine); if (!mine) return h; const p = U.zp, T = temps(pc);
  const mini = (p && (p.on || p.el) ? '<button class="v6tmini" data-a="app" data-x="zv">'+(p.on?'♫ ':'❚❚ ')+esc(zvCur().t)+'</button>' : '') + (T ? '<span class="v6tt '+(T.cpu>88?'bad':'')+'">'+T.cpu+'°</span>' : '') + '<button class="v6bell" data-a="v6nc" aria-label="Oznámenia">'+SV('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>')+'</button>';
  return h.replace('<span class="tray">', mini+'<span class="tray">'); };
function ncSheet(){ const u = uiS();
  sheet('<div class="v6nc"><h3>Oznámenia</h3>'+(S.log.length ? S.log.slice(0,12).map(l=>{ const i = l.indexOf(' – '); return '<div><small>'+esc(l.slice(0,i))+'</small><span>'+esc(l.slice(i+3))+'</span></div>'; }).join('') : '<p class="mute">Žiadne nové oznámenia.</p>')
    + '<h4 class="v6h4">Rýchle nastavenia</h4><div class="v6qs"><button class="'+(S.mute?'':'on')+'" data-a="v6qs" data-x="snd">🔊<span>Zvuk</span></button><button class="'+(u.dark?'on':'')+'" data-a="v6qs" data-x="dark">🌙<span>Tmavý režim</span></button>'
    + [['usp','🍃','Úsporný'],['vyv','⚖','Vyvážený'],['vyk','⚡','Maximálny']].map(x=>'<button class="'+((S.pw||'vyv')===x[0]?'on':'')+'" data-a="v6qs" data-x="'+x[0]+'">'+x[1]+'<span>'+x[2]+'</span></button>').join('')
    + '<button class="on">📶<span>'+NET[S.net][0]+' Mbps</span></button></div><button class="ghost" data-a="close">Zavrieť</button></div>'); }

// --- noc ---
const _v25N6 = v25Night;
v25Night = function(L){ _v25N6(L); v26Night(L); };
function v26Night(L){ const V = v6(), pc = myPc(); if (!pc) return; const d = osDisk(pc);
  const day = S.day - 1, ev = V.ev.filter(e=>e.d===day), pen = ev.reduce((a,e)=>a+({crit:2.2, err:1.1, warn:0.3, info:0})[e.lv],0), prev = V.si.length ? V.si[V.si.length-1].v : 10;
  V.si.push({d:day, v:Math.max(1, Math.round(Math.min(10, prev + 0.6 - pen)*10)/10)}); V.si = V.si.slice(-30);
  if (d && hpOf(d) < 40 && Math.random() < 0.5) v6ev('warn', 'Disk', 'SMART: disk '+dd(d).n+' hlási realokované sektory ('+Math.round(hpOf(d))+' %). Zálohuj dáta.');
  if (pc.gpu && !pc.gpu.b && hpOf(pc.gpu) < 55 && Math.random() < 0.35) v6ev('err', 'Display', 'Ovládač grafiky prestal reagovať a bol obnovený.');
  if (d && d.vir && Math.random() < 0.4) v6ev('warn', 'Obranca WinOS', 'Neznámy proces sa pokúsil zmeniť systémové súbory.');
  if (pc.psu && need(pc) > dd(pc.psu).w*0.95 && Math.random() < 0.3) v6ev('warn', 'Napájanie', 'Napätie +12 V kleslo pod 11,5 V pri záťaži.');
  for (const p of allParts(pc)) if (p.b && !p.v6dead){ p.v6dead = 1; v6ev('crit', 'Hardvér', dd(p).n+' prestal fungovať.'); }
  if (date(S.day).getDate() === 1){ const n = GM.filter(g=>g.y===date().getFullYear()).length; if (date().getMonth()===0 && n) mail('Parník', 'Nové hry roku '+date().getFullYear(), 'Ahoj '+V.prof.name+',\n\nv Parníku pribudlo '+n+' nových hier roku '+date().getFullYear()+'. Pozri, ako pôjdu na tvojom PC – pri každej hre vidíš odhad FPS.\n\nTím Parník'); } }

const V26A = {
  v6tab(x){ U.pkt = x; U.v6g = null; render(); },
  v6g(id){ U.v6g = id || null; U.v6gt = 'info'; render(); const b = document.querySelector('.win[data-w="parnik"] .bd'); if (b) b.scrollTop = 0; },
  v6gt(x){ U.v6gt = x; render(); },
  v6gz(x){ U.v6gz = x; U.v6n = 20; render(); },
  v6more(){ U.v6n = (U.v6n||20) + 20; render(); },
  v6inst(id){ const g = GM.find(x=>x.id==id); if (!g) return; if (!spaceOk(g)) return toast('Na disku nie je miesto.'); S.dl[id] = 0; toast(g.n+' sa sťahuje.'); render(); },
  v6play(id, m){ U.v6pl = id; U.v6mode = m==='comp' ? 'comp' : 'play'; if (!U.v6dur || U.v6dur > 23*60 - S.min) U.v6dur = DUR6.filter(x=>x <= 23*60 - S.min).pop() >= 60 ? 60 : (DUR6.filter(x=>x <= 23*60 - S.min).pop() || 15); v6playSheet(); },
  v6set(k, v){ const g = GM.find(x=>x.id==U.v6pl); if (!g) return; v6gs(g)[k] = +v; v6playSheet(); },
  v6dur(m){ U.v6dur = +m; v6playSheet(); },
  v6go(m){ v6go(m); },
  v6res(){ v6resSheet(); },
  v6resok(){ U.v6res = null; closeSheet(); render(); },
  v6buy(x, y){ const V = v6(); let g = GM.find(z=>z.id==y);
    if (x==='dlc'){ const gid = y.split('#')[0]; g = GM.find(z=>z.id==gid); const it = dlcOf(g).find(z=>z.id===y); if (!it || V.dlc[y]) return; if (!v6pay(it.pr, g.n+': '+it.n, g.id)) return; V.dlc[y] = S.day; toast(it.n+' – stiahnuté do hry.'); return render(); }
    if (!g) return;
    if (x==='prime'){ if (!v6pay(14, g.n+': Prémiový status', g.id)) return; V.prem[g.id] = S.day; toast('Prémiový status aktivovaný – ranky odomknuté.'); return render(); }
    if (x==='case'){ if (!v6pay(2.49, g.n+': truhlica', g.id)) return; const it = rollSkin(g); (V.inv[g.id] = V.inv[g.id]||[]).push(it); beep(it.r>=3?SND.cash:SND.ok);
      sheet('<div class="v6case"><div class="v6reel">'+Array.from({length:7},(_,i)=>{ const r = i===3 ? it.r : Math.random()<0.75?0:Math.random()<0.8?1:2; return '<i style="--rc:'+RAR[r][1]+';--d:'+i+'"></i>'; }).join('')+'</div><div class="v6sk big" style="--rc:'+RAR[it.r][1]+'"><b>'+esc(it.n)+'</b><span>'+RAR[it.r][0]+' · hodnota '+e2(it.v)+'</span></div><button data-a="close">Super</button></div>'); v6achk(g); return render(); }
    if (/^skin\d/.test(x)){ const i = +x.slice(4), rn = srand(hashS(g.id)+S.day*7+i); const r = rn()<0.5?1:rn()<0.8?2:3, T = SKT[gk(g)]||SKT.ind, it = {n:T[Math.floor(rn()*T.length)]+' | '+SKN[Math.floor(rn()*SKN.length)], r, v:Math.round([0,1.2,6,25][r]*(0.8+rn()*0.6)*100)/100};
      if ((V.inv[g.id]||[]).some(z=>z.n===it.n && z.d===S.day)) return toast('Tento skin už máš.'); if (!v6pay(Math.round(it.v*115)/100, g.n+': '+it.n, g.id)) return; it.d = S.day; (V.inv[g.id] = V.inv[g.id]||[]).push(it); v6achk(g); toast('Kúpené: '+it.n); return render(); }
    if (/^pts\d/.test(x)){ const p = PTS6[+x.slice(3)]; if (!v6pay(p[1], g.n+': '+p[0]+' bodov', g.id)) return; V.pts[g.id] = (V.pts[g.id]||0) + p[0]; toast('+'+p[0]+' bodov'); return render(); }
    if (/^pack\d/.test(x)){ const pk = PACK6[+x.slice(4)]; if ((V.pts[g.id]||0) < pk[1]) return toast('Málo bodov.'); V.pts[g.id] -= pk[1]; const C = [rollCard(g, pk), rollCard(g, pk), rollCard(g, pk)].sort((a,b)=>b.rt-a.rt); (V.inv[g.id] = V.inv[g.id]||[]).push(...C); v6achk(g);
      sheet('<div class="v6case"><h3>'+pk[0]+' balíček</h3><div class="v6cards">'+C.map((c,i)=>'<div class="v6card'+(c.sp?' sp':'')+'" style="--d:'+i+';--rc:'+RAR[c.r][1]+'"><b>'+(c.st?'★'.repeat(c.st):c.rt)+'</b><span>'+esc(c.n)+'</span><small>'+(c.pos||'')+(c.sp?' · ŠPECIÁL':'')+'</small></div>').join('')+'</div>'+(gk(g)==='sport'?'<p class="v6sm">Rating tímu: '+teamRt(g)+'</p>':'')+'<button data-a="close">OK</button></div>'); return render(); }
    if (x==='bp'){ if (!v6pay(9.99, g.n+': bojový pas', g.id)) return; bpOf(g).prem = 1; toast('Bojový pas aktivovaný.'); return render(); }
    if (x==='bp10'){ if (!v6pay(8.99, g.n+': +10 levelov pasu', g.id)) return; const r = bpAdd(g, 10); toast(r.length ? 'Odmeny: '+r.join(', ') : '+10 levelov'); return render(); } },
  v6sell(gid, i){ const V = v6(), L = V.inv[gid], it = L && L[+i]; if (!it || !it.v) return; const x = Math.round(it.v*0.85*100)/100; L.splice(+i,1); V.wal = Math.round((V.wal + x)*100)/100; V.tx.unshift({d:S.day, t:'Predaj na Trhu: '+it.n, x:x}); toast('Predané za '+e2(x)+' do peňaženky.'); render(); },
  v6wal(){ const V = v6(); sheet('<h3>Peňaženka Parník</h3><p>Zostatok: <b>'+e2(V.wal)+'</b></p><p class="mute">Peniaze z peňaženky idú prednostne na hry a nákupy v hrách. Sem prichádzajú aj peniaze za predané skiny.</p><div class="row">'+[5,10,20,50].map(x=>'<button data-a="v6top" data-x="'+x+'">+'+x+' €</button>').join('')+'</div><button class="ghost" data-a="close">Zavrieť</button>'); },
  v6top(x){ const V = v6(); x = +x; if (S.money < x) return toast('Nemáš dosť peňazí v banke.'); S.money -= x; V.wal = Math.round((V.wal + x)*100)/100; V.tx.unshift({d:S.day, t:'Dobitie peňaženky', x:0}); toast('Peňaženka dobitá o '+x+' €.'); A.v6wal(); render(); },
  v6pedit(){ const V = v6(), P = V.prof, own = GM.filter(g=>V.own[g.id]);
    sheet('<div class="v6pe"><h3>Upraviť profil</h3><label>Meno<input id="v6pn" maxlength="24" value="'+esc(P.name)+'"></label><label>O mne<input id="v6pa" maxlength="80" value="'+esc(P.about||'')+'"></label>'
      + '<label>Avatar</label><div class="v6avs">'+[1,2,3,4,5,6,7,8].map(i=>'<button class="'+(P.ava===i?'on':'')+'" data-a="v6pav" data-x="'+i+'"><img src="img/faces/f'+i+'.webp?v=1" alt=""></button>').join('')+'</div>'
      + '<label>Pozadie</label><div class="v6bgs">'+[0,1,2,3,4,5].map(i=>'<button class="b'+i+(P.bg===i?' on':'')+'" data-a="v6pbg" data-x="'+i+'" aria-label="Pozadie '+(i+1)+'"></button>').join('')+'</div>'
      + '<label>Obľúbená hra<select id="v6pf"><option value="">žiadna</option>'+own.map(g=>'<option value="'+g.id+'"'+(P.fav===g.id?' selected':'')+'>'+esc(g.n)+'</option>').join('')+'</select></label><button class="p" data-a="v6psave">Uložiť</button><button class="ghost" data-a="close">Zrušiť</button></div>'); },
  v6pav(i){ v6().prof.ava = +i; document.querySelectorAll('.v6avs button').forEach(b=>b.classList.toggle('on', b.dataset.x==i)); },
  v6pbg(i){ v6().prof.bg = +i; document.querySelectorAll('.v6bgs button').forEach(b=>b.classList.toggle('on', b.dataset.x==i)); },
  v6psave(){ const P = v6().prof, n = document.getElementById('v6pn'), a = document.getElementById('v6pa'), f = document.getElementById('v6pf'); if (n && n.value.trim()) P.name = n.value.trim().slice(0,24); if (a) P.about = a.value.trim().slice(0,80); if (f) P.fav = f.value || null; closeSheet(); toast('Profil uložený.'); render(); },
  relt(x){ U.relt = x; render(); },
  ffo(x){ U.ffo = x || null; render(); },
  ffw(id, re){ const c = FFC.find(x=>x[0]===id), V = v6(); if (!c || ffTier() < 0) return; if (re) V.ff[id] = 0; const w = V.ff[id]||0, tot = c[4]*c[5];
    const ep = c[2]==='s' ? 'S'+(Math.floor((w%tot)/c[5])+1)+':E'+((w%tot)%c[5]+1) : '', q = ffQual();
    runTask({title:'Pozeráš: '+c[1]+(ep?' '+ep:''), min:c[6], line:p=>'▶ '+q+' · '+mmss(p*c[6]*60)+' / '+mmss(c[6]*60), done:()=>{ V.ff[id] = c[2]==='s' ? Math.min(tot, (w%tot)+1) : 1; if (c[2]==='s' && V.ff[id]===tot) toast('Dopozeral si celý seriál '+c[1]+'.'); }}); },
  zvo(x){ U.zvo = x || null; render(); },
  zvpl(pl, i){ const p = zp(); if (p.pl!==pl || p.i % zvList(pl).length !== +i || p.ad){ if (p.on || p.el > 5) zvNext(0); p.pl = pl; p.i = +i; p.ad = 0; p.el = 0; } p.on = 1; p.t0 = Date.now(); render(); },
  zvpp(){ const p = zp(); if (p.on){ p.el = zvPos(); p.on = 0; } else { p.on = 1; p.t0 = Date.now(); } render(); },
  zvnx(){ const p = zp(); if (zvCur().ad) return; const n0 = p.sk.length; zvNext(1); if (zvPrem() || p.sk.length > n0) { p.on = 1; p.t0 = Date.now(); } render(); },
  zvprev(){ const p = zp(); if (zvPos() > 5 || p.ad){ p.el = 0; p.t0 = Date.now(); } else if (p.i > 0){ p.i--; p.el = 0; p.t0 = Date.now(); } render(); },
  zvlk(n){ const L = v6().zv.like; if (L[n]) delete L[n]; else L[n] = 1; render(); },
  v6nc(){ ncSheet(); },
  v6qs(x){ const u = uiS(); if (x==='snd') S.mute = !S.mute; else if (x==='dark') u.dark = u.dark ? 0 : 1; else S.pw = x; ncSheet(); render(); }
};
for (const k in V26A){ if (A[k]) throw new Error('Akcia už existuje: '+k); A[k] = V26A[k]; }
{ const _b = A.buyg2; A.buyg2 = id => { const V = v6(), w = V.wal, m0 = S.money, had = S.dl[id]!=null; S.money = m0 + w; _b(id); const spent = m0 + w - S.money, used = Math.min(w, spent); V.wal = Math.round((w - used)*100)/100; S.money -= V.wal;
    if (S.dl[id]!=null && !had){ V.own[id] = 1; delete V.wz[id]; const g = GM.find(x=>x.id==id); if (spent > 0){ V.spent += spent; V.tx.unshift({d:S.day, t:g.n, g:id, x:-spent}); } } };
  const _f = A.pkfree; A.pkfree = () => { const g = gotm(); _f(); if (g && S.dl[g.id]!=null) v6().own[g.id] = 1; };
  const _w = A.warez; A.warez = id => { _w(id); if (S.dl[id]!=null && !v6().own[id]) v6().wz[id] = 1; };
  const _so = A.subon; A.subon = id => { const V = v24(); if (/^ff/.test(id)) for (const k of ['ffz','ffs','ffp']) if (k!==id) delete V.sub[k]; _so(id); };
  const _pd = A.pkdel; A.pkdel = id => { _pd(id); if (U.v6g===id) render(); }; }
function curPc(){ return U.v==='moj' ? myPc() : pcById(U.pc); }
function spaceOk(g){ const pc = myPc(), d = osDisk(pc); const used = usedGb(d) + Object.keys(S.dl).reduce((a,id)=>a+GM.find(x=>x.id==id).gb,0); return used + g.gb <= pc.disk.filter(x=>!x.b).reduce((a,x)=>a+dd(x).gb,0); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (b.id==='sheet') return;
  U.el = b; const f = A[b.dataset.a]; if (f) f(b.dataset.x, b.dataset.y);
});
document.addEventListener('change', e => { const t = e.target.closest('[data-ch]'); if (!t) return; const k = t.dataset.ch; U[k] = k==='maxp' ? +t.value : t.value; render(); });
$('#sheet').addEventListener('click', e => { if (e.target.id==='sheet') closeSheet(); });
// okná: ťuknutie = do popredia, ťahanie za lištu (na veľkej obrazovke)
let wDrag = null;
document.addEventListener('pointerdown', e => {
  const we = e.target.closest('.win[data-w]'); if (!we) return; const a = we.dataset.w, W = wins(), w = W.find(x=>x.a===a); if (!w) return;
  if (wTop()!==w){ W.splice(W.indexOf(w),1); W.push(w); syncApp(); document.querySelectorAll('.win[data-w]').forEach(el=>{ const i = W.findIndex(x=>x.a===el.dataset.w); el.style.zIndex = 10+i; el.classList.toggle('act', el===we); }); document.querySelectorAll('.tapp').forEach(b=>b.classList.toggle('on', b.dataset.x===a)); }
  if (e.target.closest('.tb') && !e.target.closest('button') && !w.max && !smallScr()){ const p = we.parentNode.getBoundingClientRect(), r = we.getBoundingClientRect(); wDrag = {w, el:we, dx:e.clientX-r.left, dy:e.clientY-r.top, p}; we.classList.add('drag'); e.preventDefault(); }
});
document.addEventListener('pointermove', e => { if (!wDrag) return; const d = wDrag, r = d.el.getBoundingClientRect();
  d.w.x = Math.round(Math.max(-r.width+90, Math.min(d.p.width-90, e.clientX - d.p.left - d.dx))); d.w.y = Math.round(Math.max(0, Math.min(d.p.height-90, e.clientY - d.p.top - d.dy)));
  d.el.style.left = d.w.x+'px'; d.el.style.top = d.w.y+'px'; });
document.addEventListener('pointerup', () => { if (wDrag){ wDrag.el.classList.remove('drag'); wDrag = null; } });
document.addEventListener('dblclick', e => { const t = e.target.closest('.win[data-w] .tb'); if (t && !e.target.closest('button') && !smallScr()) A.wmax(t.parentNode.dataset.w); });

load(); render();
}
