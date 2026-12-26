const main=document.querySelector('main'), modal=document.querySelector('dialog')
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const options=(items,n)=>items.map((x,i)=>`<option value="${i}" ${i===n?'selected':''}>${x}</option>`).join('')
const admin=actor===2, platform=actor===3
function switchSpace(field,value){
 sessionStorage[field]=value
 location.replace(location.pathname+location.search)
}
document.querySelector('header').innerHTML=`<strong>◈　Lode</strong>
${platform?'平台管理':`<select aria-label="租户" onchange="switchSpace('org',this.value)">${options(orgs,org)}</select>`}
<i></i><small>●　演示身份</small><select aria-label="演示身份" onchange="switchSpace('actor',this.value)">${options(identities,actor)}</select>`
function storeProjects(){
 localStorage.setItem(dbKey,JSON.stringify(projects))
 modal.close()
}
function editProject(id){
 const p=projects.find(x=>x.id===id)
 if(platform||p&&actor!==p.owner)return
 modal.innerHTML=`<form><h2>${p?'项目设置':'创建项目'}</h2>
 <label>项目名称<input required maxlength="48" name="title"></label>
 <label>可见范围<select name="scope"><option>私有</option><option>组织内可见</option></select></label>
 <label>项目编辑者<select name="editor"><option value="">仅 Owner</option>${identities.slice(0,3).map((x,i)=>i===actor?'':`<option value="${i}">${x.split(' ')[0]}</option>`).join('')}</select></label>
 <p>可见仅开放项目介绍。编辑者可运行五步向导。</p>
 <div class="row"><button type="button" onclick="modal.close()">取消</button><button class="primary">保存项目</button></div></form>`
 const form=modal.querySelector('form'),f=form.elements
 f.title.value=p?.name||''
 f.scope.selectedIndex=p?.public?1:0
 f.editor.value=p?.editor??''
 form.onsubmit=e=>{
  e.preventDefault()
  const name=f.title.value.trim()
  if(!name||projects.some(x=>x!==p&&x.name===name))return alert('请填写未使用的项目名称')
  const entry=p||{id:crypto.randomUUID(),owner:actor}
  Object.assign(entry,{name,public:!!f.scope.selectedIndex,editor:f.editor.value===''?null:Number(f.editor.value)})
  if(!p)projects.unshift(entry)
  storeProjects()
  location.hash=entry.id
  render()
 }
 modal.showModal()
}
function removeProject(id){
 const i=projects.findIndex(x=>x.id===id)
 if(i<0||(!admin&&projects[i].owner!==actor))return
 if(!confirm('移除「'+projects[i].name+'」？本次演示无法恢复，集市记录保留。'))return
 projects.splice(i,1)
 storeProjects()
 location.hash='projects'
 render()
}
function tile(p){
 return `<section class="card"><span class="tag">${role(p)||'仅介绍'}</span>　<small>${p.public?'组织内可见':'私有'}</small>
 <div class="row"><h3>${esc(p.name)}</h3></div>负责人　${identities[p.owner].split(' ')[0]}
 <div class="row"><button onclick="location.hash='${p.id}'">查看项目 →</button></div></section>`
}
function detail(p){
 const access=role(p), data=access?run(p):{}
 const progress=[data.source,data.dataset,data.model,data.report,data.market?.length?data.market.length+' 条发布':null]
 return `<section class="card"><h2>${esc(p.name)}</h2>
 <span class="tag">${access||'仅介绍'}</span>　${p.public?'组织内可见':'私有'}　·　Owner　${identities[p.owner].split(' ')[0]}
 <p>编辑者　${identities[p.editor]?.split(' ')[0]||'未分配'}</p>
 <div class="row">${access?`<button class="primary" onclick="location.href='flow.html?project=${p.id}'">${data.source?'继续':'启动'}五步向导 →</button>`:'未授权访问项目数据'}
 ${p.owner===actor?`<button onclick="editProject('${p.id}')">项目设置</button>`:''}
 ${p.owner===actor||admin?`<button class="danger" onclick="removeProject('${p.id}')">移除项目</button>`:''}</div></section>
 ${access?`<h3>项目进度</h3>${['数据接入','数据生产','模型训练','模型评测','资产发布'].map((x,i)=>`<div class="card row"><span class="tag">0${i+1}</span><strong>${x}</strong><i></i>${esc(progress[i]||'待完成')}</div>`).join('')}` :''}`
}
function render(){
 main.dataset.route=location.hash
 const hash=location.hash.slice(1), list=projects.filter(visible),mine=list.filter(role)
 const p=list.find(x=>x.id===hash)
 const menu=platform?{tenants:'租户管理'}:{home:'工作台',projects:admin?'项目管理':'全部项目',market:'数据集市',members:'组织成员'}
 const page=Object.hasOwn(menu,hash)?hash:Object.keys(menu)[0]
 document.querySelector('#rail').innerHTML='<small>'+ (platform?'平台管理':'组织空间')+'</small>'+Object.entries(menu).map(([k,v],i)=>`<button class="${(p?'projects':page)===k?'on':''}" onclick="location.hash='${k}'">${['◫','◇','▤','◎'][i]}　${v}</button>`).join('')
 let body=''
 if(platform)body=orgs.map((x,i)=>`<div class="card row"><strong>${x}</strong><span class="tag">正常</span><i></i>组织管理员　徐宁<button onclick="sessionStorage.org=${i};switchSpace('actor',2)">模拟组织管理员 →</button></div>`).join('')
 else if(p)body=detail(p)
 else if(page==='members')body=identities.slice(0,3).map((x,i)=>`<div class="card row">${x.split(' ')[0]}<i></i>${i===2?'组织管理员':'组织成员'}<span class="tag">已启用</span></div>`).join('')
 else if(page==='market')body=catalog().filter(x=>x.type==='数据集').map(x=>`<section class="card"><span class="tag">已上架</span><h3>${esc(x.name)}</h3>来源项目　${esc(x.project)}<p>${esc(x.report)}</p></section>`).join('')||'<p>暂无上架数据集。在项目向导中发布后可在此查看。</p>'
 else {
  const first=mine[0]
  if(page==='home')body=`<section id="hero"><svg class="banner" viewBox="0 0 460 210" aria-hidden="true">${Array.from({length:38},(_,i)=>`<path d="M0 220 Q140 ${210-i*8} 260 ${104+i*3} T490 ${i*5}" fill="none" stroke="hsl(${258-i} 95% 73%)" stroke-width="2" stroke-dasharray="1 5"/>`).join('')}</svg>
  <div>LODE　 /　 WORKSPACE</div><h1>${orgs[org]}</h1><div>${first?'快速开始 · '+esc(first.name):'创建你的首个项目'}</div>
  ${first?`<button class="primary" onclick="location.href='flow.html?project=${first.id}'">进入五步向导 →</button>`:''}</section>
  <div class="stats">${[['参与项目',mine.length],['可见项目',list.length],['集市数据集',catalog().filter(x=>x.type==='数据集').length]].map(([k,v])=>`<div class="card"><small>${k}</small><strong>${v}</strong></div>`).join('')}</div><h3>我的项目</h3>`
  body+='<div class="grid">'+(page==='home'?mine:list).map(tile).join('')+'</div>'
 }
 main.innerHTML=`<div class="row"><a href="#home">${platform?'平台':orgs[org]}</a> / ${p?'<a href="#projects">项目</a> / 项目概览':menu[page]}<i></i>${!p&&['home','projects'].includes(page)?'<button onclick="editProject()">＋ 创建项目</button>':''}</div><br>${body}<p>本地模拟 · 仅使用虚构数据，身份切换不提供真实鉴权。</p>`
}
window.onhashchange=render
window.onpageshow=e=>{if(e.persisted)location.reload()}
render()
