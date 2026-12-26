// Local fixtures for a reproducible comparison without a connected inference service.
const assessmentSets = {
  business: [
    ['原理', '变压器利用什么原理工作？', '电磁感应', '电磁感应', '静电感应'],
    ['计算', '理想变压器原副线圈匝数比为 2∶1，原边电压 220 V，副边电压是多少？', '110 V', '110 V', '110 V'],
    ['事实', '变压器是否改变交流电频率？', '不改变', '改变', '改变']
  ],
  gsm: [
    ['算术', '仓库有 8 箱零件，每箱 12 件，领走 18 件，还剩几件？', '78', '78', '76'],
    ['算术', '小林每天读 15 页，4 天后还剩 20 页。全书有多少页？', '80', '80', '80'],
    ['算术', '5 辆车平均运输 135 吨货物，每辆运多少吨？', '27', '27', '27']
  ]
}
function assessmentKey() {
  return JSON.stringify([s.model,s.dataset,s.sample])
}
function assessmentRun(kind) {
  s.assessment = {key:assessmentKey(),kind,marks:{}}
  s.report = ''
  save()
  render()
}
function assessmentMark(i,mark) {
  const run = s.assessment
  if (mark) run.marks[i]=mark
  else delete run.marks[i]
  s.report=''
  save()
  render()
}
function assessmentReturn(i) {
  const [,question,answer] = assessmentSets[s.assessment.kind][i]
  s.feedback = {question,answer}
  save()
  go(1)
}
function assessmentExport() {
  const rows = assessmentSets[s.assessment.kind]
  download('review.json',JSON.stringify(rows.map(([category,question,reference,response],i)=>({
    data:{sample_id:s.assessment.kind+'-'+i,model:s.model,category,question,reference,response}
  })),null,2))
}
function assessmentSummary() {
  const {kind,marks}=s.assessment
  const rows=assessmentSets[kind]
  const pct=n=>Math.round(100*n/rows.length)+'%'
  const before=pct(rows.filter(r=>r[2]===r[4]).length)
  const after=pct(rows.filter(r=>r[2]===r[3]).length)
  const name=kind==='gsm'?'GSM8K 风格算术':'变压器业务题'
  const human=Object.keys(marks).length===rows.length?' · 人工准确率 '+pct(Object.values(marks).filter(x=>x==='正确').length):''
  return name+'（模拟 '+rows.length+' 题） · 精确匹配 '+before+' → '+after+human
}
function assessmentFinish() {
  s.report=assessmentSummary()
  save()
  go(4)
}
function assess() {
  if (!s.model || !s.dataset) return '<section class="card"><h3>还没有待评测模型</h3><button class="primary" onclick="go(2)">前往模型训练</button></section>'
  const run=s.assessment?.key===assessmentKey()?s.assessment:null
  const rows=run && assessmentSets[run.kind]
  const checks=[
    ['数据集版本',!!s.dataset],['样本内容',!!Object.keys(s.sample||{}).length],
    ['来源记录',!!s.source]
  ]
  return `<div class="grid">
    <section class="card">
      <span class="tag">ms-swift · 模拟推理</span>
      <h3>${h(s.model)}</h3>
      <p>选择独立测试集，对比基础模型和训练后模型。切换测试集会替换本次结果。</p>
      <div class="row">
        <select id="assessment-set" aria-label="测试集">
          <option value="business">业务测试集 · 变压器留出题</option>
          <option value="gsm" ${run?.kind==='gsm'?'selected':''}>通用基准 · GSM8K 风格示例</option>
        </select>
        <button class="primary" onclick="assessmentRun(document.getElementById('assessment-set').value)">开始评测</button>
      </div>
    </section>
    <section class="card">
      <span class="tag">高质量数据集规范 · 预检</span>
      <h3>${h(s.dataset)}</h3>
      <div class="row">${checks.map(([label,ok])=>`<span>${ok?'✓':'缺失'} ${label}</span>`).join('')}</div>
      <p>仅检查记录是否存在。发布前还需复核授权、隐私及训练集与测试集重叠情况。</p>
    </section>
  </div>
  ${!run?'':`<section class="card" style="margin-top:18px">
    <h3>${assessmentSummary()}</h3>
    <div class="row">
      <button onclick="assessmentExport()">导出 Label Studio 任务</button>
      <span>模拟标注回流 · 已审核 ${Object.keys(run.marks).length} / ${rows.length}</span>
    </div>
    ${rows.map(([category,q,ref,out,base],i)=>`
      <article style="padding:18px 0;border-bottom:1px solid #30334c">
        <strong><span class="tag">${category}</span> ${q}</strong>
        <p>参考答案　${ref}　 /　基础模型　${base}　 /　训练后　<b>${out}</b></p>
        <div class="row">
          <span style="color:${ref===out?'#62e0cb':'#ffad81'}">${ref===out?'匹配':'不匹配'}</span>
          <select style="width:auto" aria-label="第 ${i+1} 题人工审核" onchange="assessmentMark(${i},this.value)">
            <option value="">待审核</option>
            ${['正确','错误'].map(x=>`<option ${run.marks[i]===x?'selected':''}>${x}</option>`).join('')}
          </select>
          ${(run.marks[i]?run.marks[i]==='错误':ref!==out)?`<button onclick="assessmentReturn(${i})">回流参考答案至数据生产</button>`:''}
        </div>
      </article>`).join('')}
    <p>全部审核后计算人工准确率。回流训练的题目应从后续独立测试集中移除。</p>
    <button class="primary" onclick="assessmentFinish()">生成报告并前往发布</button>
  </section>`}
  `
}
