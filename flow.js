const pid=new URLSearchParams(location.search).get('project')
const current=projects.find(p=>p.id===pid)
if(pid!==null){
 if(!current||!role(current)){ location.replace('platform.html'); throw Error('项目不可访问') }
 document.querySelector('h1').textContent=current.name
 document.querySelector('header span').textContent=orgs[org]+' / '+current.name
 document.querySelector('header a').href='platform.html#'+pid
 document.querySelector('#hero div').textContent='LODE / '+role(current)
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
}
const key=current?flowKey(current):'lode-flow-v1', s=JSON.parse(localStorage.getItem(key)||'{"step":0}'), steps=['数据接入','数据生产','模型训练','模型评测','资产发布']
const $id=id=>document.getElementById(id)
function h(v){return String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")}
function save(){localStorage.setItem(key,JSON.stringify(s))}
let timer
function toast(msg){const el=document.querySelector('aside');el.hidden=false;el.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3200)}
function download(name,str){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([str],{type:'text/plain'}));a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function go(i){
 if(s.running)return toast('请等待训练完成')
 const available=[true,s.source,s.dataset,s.model,s.report]
 if(!available[i])return toast('请先完成'+steps[i-1])
 s.step=i;render();window.scrollTo(0,0)
}
function render(){
 save()
 $id('meta').textContent=s.dataset||s.source||'新建流程　·　从原始文档到模型与数据集发布'
 document.querySelector('nav').innerHTML=steps.map((n,i)=>`<button class="${s.step===i?'active':''}" onclick="go(${i})"><b>${i+1}</b>${n}</button>`).join('')
 document.querySelector('article').innerHTML=[sourcePanel,produce,training,assess,publish][s.step]()
}
function sourcePanel(){return `<h2>选择数据来源</h2><div class="grid"><div class="card"><h3>连接外部目录</h3>
<label>数据源类型<select id="kind" onchange="document.getElementById('path').value=['/mnt/nas/电力运维','s3://lode/manuals','/data/manuals'][this.selectedIndex]"><option>NAS</option><option>S3</option><option>LocalDir</option></select></label>
<label>目录地址<input id="path" value="/mnt/nas/电力运维"></label>
<p>按引用读取，生产前模拟固定输入快照。</p>
<button onclick="connectSource()">接入目录 →</button></div>
<div class="card"><h3>上传文档</h3>
<label>PDF、Word、TXT 或 Markdown<input id="file" type="file" accept=".pdf,.doc,.docx,.txt,.md"></label>
<p>模拟存储至 SeaweedFS。仅在本地读取 TXT / MD 前 8,000 字，其他文件使用示例解析结果。</p>
<button onclick="uploadFile()">导入文件 →</button></div></div>
<div class="card row"><span class="tag">示例项目</span><strong>变压器运行维护手册.pdf</strong><i></i><button class="primary" onclick="startSource('变压器运行维护手册.pdf')">使用示例开始 →</button></div>
${s.source?'<p>当前来源　'+h(s.source)+'　<button onclick="go(1)">继续生产 →</button></p>':''}`}
function connectSource(){
 const path=$id('path').value.trim(),kind=$id('kind').value
 if(!(kind==='S3'?/^s3:\/\/[^/]+/:/^\//).test(path))return toast('请填写有效的目录地址')
 startSource(kind+' · '+path)
}
async function uploadFile(){
 const f=$id('file').files[0]
 if(!f?.size)return toast('请选择非空文件')
 startSource('SeaweedFS · '+f.name,/\.(txt|md)$/i.test(f.name)?(await f.slice(0,32000).text()).slice(0,8000):'')
}
function startSource(source,text=''){
 if(s.source&&!confirm('重新接入将重置当前流程，已发布记录会保留。继续吗？'))return
 for(const k of Object.keys(s))if(k!=='market'&&k!=='run')delete s[k]
 Object.assign(s,{source,text});go(1)
}
function training(){
 return `<h2>模型训练</h2><div class="grid"><form class="card" onsubmit="train(this);return false">
<h3>ms-swift　<span class="tag">模拟 Worker</span></h3>
<label>训练数据<select><option>${h(s.dataset)} · ${h(s.format)}</option></select></label>
<label>基础模型<select name="base"><option>Qwen2.5-7B</option><option>Qwen2.5-3B</option></select></label>
<label>训练方式<select name="mode"><option>LoRA</option><option>Full</option><option>QLoRA</option></select></label>
<div class="grid"><label>Epoch<input type="number" name="epochs" value="3" required min="1" max="100"></label><label>学习率<input name="lr" type="number" step="any" min="0.000000001" required value="0.0001"></label></div>
<button class="primary" ${s.running?'disabled':''}>启动模拟训练 →</button></form>
<div class="card"><h3>训练监控</h3>${s.running||s.model?`<span class="tag">${s.running?'训练中':'已完成'} · ${s.progress}%</span>
<p>${h(s.model||s.params.base)} · ${h(s.params.mode)} · LR ${h(s.params.lr)}</p>
<svg viewBox="0 0 400 160" width="100%">${[20,60,100,140].map(y=>'<path d="M0 '+y+'H400" stroke="#30334c"/>').join('')}<polyline points="${[15,42,64,75,99,96,113,119,125,129,138].slice(0,1+s.progress/10).map((y,i)=>i*39+','+y).join(' ')}" fill="none" stroke="#9891ff" stroke-width="3"/></svg>
<p>Loss　2.84 → ${[2.84,2.3,1.86,1.64,1.16,1.22,.88,.76,.64,.56,.38][s.progress/10]}</p>
${s.running?'正在模拟回收训练指标…':'<p>Eval Loss　0.52 · checkpoint-final</p><button class="primary" onclick="go(3)">评测模型 →</button>'}`:'<p>启动后显示 Loss 曲线、验证损失和模型版本。</p>'}</div></div>`
}
function train(form){
 s.params=Object.fromEntries(new FormData(form));s.progress=0;s.running=true;s.model=s.report=null
 render();tick()
}
function tick(){
 setTimeout(()=>{
 if(!s.running)return
 s.progress+=10
 if(s.progress>=100){s.running=false;s.model=s.params.base+'-'+s.format+'-v'+(s.run=(s.run||0)+1)}
 if(s.step===2)render();else save()
 if(s.running)tick()
 },300)
}
function publish(){
 return `<h2>资产发布</h2><div class="card"><h3>${h(s.dataset)}</h3><p>${h(s.model)}　·　${h(s.report)}</p>
<p>演示规范 v1　·　封装来源、样本、训练参数与评测摘要。实际发布前需核验授权及独立测试结果。</p>
<label><input type="checkbox" id="approved"> 已审核数据质量、授权与训练效果（模拟）</label>
<div class="row"><button onclick="releaseAsset('模型')">发布模型</button><button class="primary" onclick="releaseAsset('数据集')">上架高质量数据集</button></div></div>
<h2>数据集市与已发布模型</h2>${(s.market||[]).map((m,i)=>`<div class="card"><span class="tag">${m.type}</span>　<strong>${h(m.name)}</strong><p>${h(m.report)}</p><button onclick="download('lode-${i}.json',JSON.stringify(s.market[${i}],null,2))">下载${m.type==='模型'?'模型卡':'数据集包'} JSON</button></div>`).join('')||'<p>暂无发布记录</p>'}`
}
function releaseAsset(type){
 if(!$id('approved').checked)return toast('请先确认审核结果')
 const {dataset,model,source,format,params,report,sample}=s
 const name=type==='模型'?model:dataset
 s.market??=[]
 if(s.market.some(m=>m.type===type&&m.name===name&&m.model===model&&m.source===source))return toast('此版本已发布')
 s.market.unshift({type,name,demo:true,dataset,model,source,format,params,report,data:type==='数据集'?[sample]:undefined})
 if(current) localStorage.setItem('lode-market-'+org,JSON.stringify([{...s.market[0],project:current.name},...catalog()]))
 render();toast('已发布到本地演示库')
}
render()
if(s.running)tick()

// A dotted surface with a fading edge keeps the project title readable.
function drawTerrain(){
 const lines=[]
 for(let j=0;j<38;j++){
   const points=[]
   for(let x=0;x<=600;x+=4){
     const y=86+j*2.4+Math.sin(x/66+j*.091)*38+Math.cos(x/41-j*.06)*17-50*Math.exp(-(((x-375)/105)**2))
     points.push(x+','+y.toFixed(1))
   }
   lines.push(`<polyline points="${points.join(' ')}" stroke="url(#hue)" opacity="${.88-j*.015}"/>`)
 }
 $id('wave').innerHTML=`<defs><linearGradient id="hue"><stop stop-color="#9276ff" stop-opacity="0"/><stop offset=".44" stop-color="#b091ff"/><stop offset=".8" stop-color="#698bff"/><stop offset="1" stop-color="#62deff"/></linearGradient></defs><g fill="none" stroke-dasharray=".2 5" stroke-linecap="round" stroke-width="1.45">${lines.join('')}</g>`
}
drawTerrain()
