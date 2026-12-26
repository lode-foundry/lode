const orgs=['电力研究院','能源实验室'], identities=['林澈 · 项目负责人','陈晓 · 组织成员','徐宁 · 组织管理员','平台管理员']
const org=Number(sessionStorage.org||0), actor=Number(sessionStorage.actor||0)
const dbKey='lode-projects-'+org
const projects=JSON.parse(localStorage.getItem(dbKey)||'null')||[
 {id:'a',name:org?'风电场巡检':'电力设备运维',owner:0,editor:1,public:true},
 {id:'b',name:org?'储能调度':'电网故障诊断',owner:1,public:true},
 {id:'c',name:org?'光伏测试':'变电站安全规程',owner:0,public:false}
]
const role=p=>actor===3?'':actor===p.owner?'Owner':actor===p.editor?'Editor':''
const visible=p=>actor!==3&&(role(p)||p.public||actor===2)
const flowKey=p=>'lode-run-'+org+'-'+p.id
const run=p=>JSON.parse(localStorage.getItem(flowKey(p))||'{}')
const catalog=()=>JSON.parse(localStorage.getItem('lode-market-'+org)||'[]')
