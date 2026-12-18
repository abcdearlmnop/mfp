// ---------- Built-in foods (per 100 g, approximate) ----------
const DB = [
  ['White rice, cooked',130,2.7,28.2,0.3], ['Brown rice, cooked',112,2.3,23.5,0.8],
  ['Chicken breast, cooked, skinless',165,31,0,3.6], ['Chicken thigh, cooked, skinless',209,26,0,10.9],
  ['Egg, whole, boiled',155,12.6,1.1,10.6], ['Egg white, raw',52,10.9,0.7,0.2],
  ['Pork belly, raw',518,9.3,0,53], ['Tilapia, cooked',128,26.2,0,2.7],
  ['Tuna, canned in water, drained',116,25.5,0,0.8], ['Banana',89,1.1,22.8,0.3],
  ['Apple',52,0.3,13.8,0.2], ['Mango, ripe',60,0.8,15,0.4],
  ['Sweet potato, boiled',76,1.4,17.7,0.1], ['Oats, dry',389,16.9,66.3,6.9],
  ['White bread',265,9,49,3.2], ['Whole milk',61,3.2,4.8,3.3],
  ['Greek yogurt, plain, nonfat',59,10.2,3.6,0.4], ['Peanut butter',588,25,20,50],
  ['Olive oil',884,0,0,100], ['Broccoli, raw',34,2.8,6.6,0.4]
].map(([name,kcal,p,c,f]) => ({name,kcal,p,c,f}));

// ---------- Storage ----------
const KEY = 'macrotrack-v1';
const MEALS = ['Breakfast','Lunch','Dinner','Snacks'];
const blank = () => ({
  settings:{goal:1800,protein:130,carbs:180,fat:60,apiKey:'DEMO_KEY',maintenance:null},
  profile:{sex:'male',age:25,height:170,weight:70,activity:1.375,deficit:500,pkg:1.8},
  logs:{}, exercise:{}, custom:[], weights:{}
});
function load(){
  const b = blank();
  try{
    const s = JSON.parse(localStorage.getItem(KEY));
    if(!s) return b;
    return {...b, ...s, settings:{...b.settings,...s.settings}, profile:{...b.profile,...s.profile}};
  }catch{ return b; }
}
let S = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const r1 = n => Math.round(n*10)/10;
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const iso = d => d.toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
let cur = new Date(), selected = null, timer = null, lastList = [];
const dkey = () => iso(cur);
const totals = k => (S.logs[k]||[]).reduce((t,i)=>({kcal:t.kcal+i.kcal,p:t.p+i.p,c:t.c+i.c,f:t.f+i.f}),{kcal:0,p:0,c:0,f:0});
const burned = k => (S.exercise[k]||[]).reduce((s,e)=>s+e.kcal,0);

// ---------- Render ----------
function render(){
  const k = dkey(), t = totals(k), ex = burned(k), g = S.settings.goal, rem = g - t.kcal + ex;
  $('dateLabel').textContent = k===iso(new Date()) ? 'Today'
    : cur.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
  $('remaining').textContent = Math.abs(Math.round(rem));
  $('remLabel').textContent = rem<0 ? 'kcal over' : 'kcal left';
  $('remWrap').classList.toggle('over', rem<0);
  $('goalVal').textContent = g;
  $('eatenVal').textContent = Math.round(t.kcal);
  $('exVal').textContent = Math.round(ex);
  $('calBar').style.width = Math.min(100, t.kcal/((g+ex)||1)*100)+'%';

  $('macroBars').innerHTML = [['Protein','p',S.settings.protein,'var(--p)'],['Carbs','c',S.settings.carbs,'var(--c)'],['Fat','f',S.settings.fat,'var(--f)']]
    .map(([l,key,tg,col]) => `<div class="macro"><div class="top"><span>${l}</span><span>${Math.round(t[key])} / ${tg} g</span></div>
      <div class="bar"><div style="width:${Math.min(100,t[key]/(tg||1)*100)}%;background:${col}"></div></div></div>`).join('');

  const items = S.logs[k]||[];
  $('mealsList').innerHTML = MEALS.map(m => {
    const its = items.filter(i=>i.meal===m); if(!its.length) return '';
    const sum = its.reduce((s,i)=>s+i.kcal,0);
    return `<div class="card"><h2>${m} <span class="muted">${Math.round(sum)} kcal</span></h2>${its.map(i=>`
      <div class="item"><div>${esc(i.name)}<small>${i.grams} g · ${Math.round(i.kcal)} kcal · P${r1(i.p)} C${r1(i.c)} F${r1(i.f)}</small></div>
      <button data-del="${i.id}" aria-label="Delete">✕</button></div>`).join('')}</div>`;
  }).join('') || '<p class="muted" style="text-align:center">Nothing logged yet.</p>';

  $('exList').innerHTML = (S.exercise[k]||[]).map(e=>`<div class="item"><div>${esc(e.name)}<small>${e.kcal} kcal</small></div>
    <button data-delex="${e.id}">✕</button></div>`).join('');
  renderHistory();
}

function renderHistory(){
  const days = [...Array(7)].map((_,i)=>{const d=new Date(); d.setDate(d.getDate()-6+i); return d;});
  const vals = days.map(d=>totals(iso(d)).kcal), g = S.settings.goal;
  const max = Math.max(g,...vals)||1;
  $('weekChart').innerHTML = days.map((d,i)=>`<div class="col"><span>${Math.round(vals[i])||''}</span>
    <div class="b ${vals[i]>g+burned(iso(d))?'over':''}" style="height:${vals[i]/max*80}%"></div>
    <span>${d.toLocaleDateString(undefined,{weekday:'short'})}</span></div>`).join('');

  let n=0, sum=0, vsGoal=0, vsMaint=0;
  days.forEach((d,i)=>{const k=iso(d); if((S.logs[k]||[]).length){
    n++; sum+=vals[i]; vsGoal+=g+burned(k)-vals[i];
    if(S.settings.maintenance) vsMaint+=S.settings.maintenance+burned(k)-vals[i];
  }});
  $('weekStats').textContent = !n ? 'No entries this week yet.'
    : `Avg ${Math.round(sum/n)} kcal over ${n} logged day(s). ${vsGoal>=0?'Under':'Over'} goal by ${Math.abs(Math.round(vsGoal))} kcal.`
      + (S.settings.maintenance ? ` Est. deficit vs maintenance: ${Math.round(vsMaint)} kcal (≈${r1(vsMaint/7700)} kg).` : '');

  const w = Object.entries(S.weights).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,14);
  $('weightList').innerHTML = w.map(([d,v],i)=>{const prev=w[i+1]; const diff=prev?r1(v-prev[1]):null;
    return `<div class="item"><div>${v} kg<small>${d}</small></div><span class="muted">${diff===null?'':(diff>0?'+':'')+diff}</span></div>`;}).join('');
}

// ---------- Food search ----------
async function usda(q){
  const types = encodeURIComponent('Foundation,SR Legacy,Survey (FNDDS)');
  const url = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(S.settings.apiKey||'DEMO_KEY')}&query=${encodeURIComponent(q)}&pageSize=10&dataType=${types}`;
  const res = await fetch(url);
  if(!res.ok) throw new Error(res.status);
  const j = await res.json();
  return (j.foods||[]).map(f=>{
    const n = id => f.foodNutrients.find(x=>x.nutrientId===id)?.value;
    const energy = [1008,2047,2048].map(id=>f.foodNutrients.find(x=>x.nutrientId===id && /kcal/i.test(x.unitName||''))).find(Boolean);
    const p=n(1003)||0, c=n(1005)||0, fat=n(1004)||0;
    const kcal = energy ? energy.value : (p||c||fat ? p*4+c*4+fat*9 : null);
    return kcal==null ? null : {name:f.description, kcal, p, c, f:fat, src:'USDA'};
  }).filter(Boolean);
}

function showResults(list, extra=''){
  lastList = list;
  $('results').innerHTML = list.map((x,i)=>`<li data-i="${i}"><b>${esc(x.name)}</b>
    <small>${x.src} · ${Math.round(x.kcal)} kcal/100g · P${r1(x.p)} C${r1(x.c)} F${r1(x.f)}</small></li>`).join('')
    + (extra ? `<li class="muted">${extra}</li>` : '');
}

$('foodSearch').oninput = () => {
  selected = null; $('picker').hidden = true;
  const q = $('foodSearch').value.trim();
  clearTimeout(timer);
  if(q.length<2){ $('results').innerHTML=''; return; }
  const ql = q.toLowerCase();
  const local = [...S.custom.map(x=>({...x,src:'My food'})), ...DB.map(x=>({...x,src:'Built-in'}))]
    .filter(x=>x.name.toLowerCase().includes(ql)).slice(0,6);
  showResults(local,'Searching online…');
  timer = setTimeout(()=>{
    usda(q).then(r=>{ if($('foodSearch').value.trim()===q) showResults([...local,...r], r.length?'':'No online matches.'); })
      .catch(()=>{ if($('foodSearch').value.trim()===q) showResults(local,'Online search unavailable (check API key or limit).'); });
  },450);
};

$('results').onclick = e => {
  const li = e.target.closest('li[data-i]'); if(!li) return;
  selected = lastList[+li.dataset.i];
  $('pickedName').textContent = `${selected.name} (${selected.src})`;
  $('foodSearch').value = selected.name;
  $('results').innerHTML = '';
  $('picker').hidden = false;
  updatePreview(); $('grams').focus(); $('grams').select();
};

function updatePreview(){
  if(!selected) return;
  const m = (+$('grams').value||0)/100, k = selected.kcal*m;
  const rem = S.settings.goal + burned(dkey()) - totals(dkey()).kcal - k;
  $('preview').innerHTML = `<b>${Math.round(k)} kcal</b> · P ${r1(selected.p*m)} g · C ${r1(selected.c*m)} g · F ${r1(selected.f*m)} g
    <br><span class="muted">After logging: ${Math.abs(Math.round(rem))} kcal ${rem<0?'over':'left'}</span>`;
}
$('grams').oninput = updatePreview;

$('logBtn').onclick = () => {
  const g = +$('grams').value; if(!selected || !(g>0)) return;
  const m = g/100, k = dkey();
  (S.logs[k] ??= []).push({id:uid(), name:selected.name, grams:g, meal:$('meal').value,
    kcal:selected.kcal*m, p:selected.p*m, c:selected.c*m, f:selected.f*m});
  save(); selected=null; $('picker').hidden=true; $('foodSearch').value=''; render();
};

$('mealsList').onclick = e => {
  const id = e.target.dataset.del; if(!id) return;
  S.logs[dkey()] = (S.logs[dkey()]||[]).filter(i=>i.id!==id); save(); render();
};

// ---------- Custom foods ----------
$('saveCustom').onclick = () => {
  const name = $('cName').value.trim(), kcal = +$('cKcal').value;
  if(!name || !(kcal>=0) || $('cKcal').value==='') { $('customMsg').textContent='Enter at least a name and kcal.'; return; }
  S.custom.push({name, kcal, p:+$('cP').value||0, c:+$('cC').value||0, f:+$('cF').value||0});
  save(); ['cName','cKcal','cP','cC','cF'].forEach(id=>$(id).value='');
  $('customMsg').textContent = 'Saved. Search for it by name.';
};

// ---------- Exercise ----------
$('addEx').onclick = () => {
  const kcal = Math.round(+$('exKcal').value); if(!(kcal>0)) return;
  (S.exercise[dkey()] ??= []).push({id:uid(), name:$('exName').value.trim()||'Exercise', kcal});
  $('exName').value=''; $('exKcal').value=''; save(); render();
};
$('exList').onclick = e => {
  const id = e.target.dataset.delex; if(!id) return;
  S.exercise[dkey()] = (S.exercise[dkey()]||[]).filter(x=>x.id!==id); save(); render();
};

// ---------- Weight ----------
$('addWeight').onclick = () => {
  const v = +$('wVal').value; if(!(v>0)) return;
  S.weights[iso(new Date())] = v; $('wVal').value=''; save(); render();
};

// ---------- Navigation ----------
$('prevDay').onclick = () => { cur.setDate(cur.getDate()-1); render(); };
$('nextDay').onclick = () => { cur.setDate(cur.getDate()+1); render(); };
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x===b));
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.id===b.dataset.tab));
});

// ---------- Settings ----------
const PF = ['sex','age','height','weight','activity','deficit','pkg'];
function fillSettings(){
  PF.forEach(f=>$('p_'+f).value = S.profile[f]);
  ['goal','protein','carbs','fat','apiKey'].forEach(f=>$('s_'+f).value = S.settings[f] ?? '');
}
$('calcBtn').onclick = () => {
  const p = {}; PF.forEach(f=>p[f] = f==='sex' ? $('p_'+f).value : +$('p_'+f).value);
  S.profile = p;
  const bmr = 10*p.weight + 6.25*p.height - 5*p.age + (p.sex==='male'?5:-161); // Mifflin-St Jeor
  const tdee = bmr*p.activity, floor = p.sex==='male'?1500:1200;
  let goal = Math.round(tdee - p.deficit), note = '';
  if(goal < floor){ goal = floor; note = ` Raised to a ${floor} kcal minimum; go lower only with a doctor or dietitian.`; }
  const protein = Math.round(p.weight*p.pkg), fat = Math.round(goal*0.25/9);
  const carbs = Math.max(0, Math.round((goal - protein*4 - fat*9)/4));
  Object.assign(S.settings, {goal, protein, carbs, fat, maintenance:Math.round(tdee)});
  save(); fillSettings(); render();
  $('calcOut').textContent = `Maintenance ≈ ${Math.round(tdee)} kcal/day. Goal set to ${goal} kcal.${note}`;
};
$('saveGoals').onclick = () => {
  ['goal','protein','carbs','fat'].forEach(f=>S.settings[f] = Math.max(0, +$('s_'+f).value||0));
  S.settings.apiKey = $('s_apiKey').value.trim() || 'DEMO_KEY';
  save(); render(); alert('Saved.');
};

// ---------- Backup ----------
$('exportBtn').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));
  a.download = `macrotrack-backup-${iso(new Date())}.json`; a.click();
};
$('importFile').onchange = e => {
  const f = e.target.files[0]; if(!f) return;
  f.text().then(t=>{ const d = JSON.parse(t); if(!d.logs) throw 0;
    localStorage.setItem(KEY,t); S = load(); fillSettings(); render(); alert('Backup restored.'); })
   .catch(()=>alert('That file is not a valid backup.'));
  e.target.value = '';
};
$('resetBtn').onclick = () => {
  if(!confirm('Erase all your entries and settings?')) return;
  localStorage.removeItem(KEY); S = load(); fillSettings(); render();
};

// ---------- Start ----------
const h = new Date().getHours();
$('meal').value = h<10 ? 'Breakfast' : h<15 ? 'Lunch' : h<21 ? 'Dinner' : 'Snacks';
fillSettings(); render();