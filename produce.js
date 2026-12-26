const knowledge = {
  事实: ['变压器的铁芯通常采用什么材料？', '通常采用硅钢片叠制。', '通常采用铜线绕制。'],
  概念: ['什么是变压器？', '变压器是利用电磁感应改变交流电压的装置。', '变压器是储存电荷的装置。'],
  原理: ['变压器如何传递电能？', '交变磁通在次级绕组中产生感应电动势。', '初级和次级绕组通过直接电连接传递电能。'],
  场景: ['发现变压器异常发热应如何处理？', '保持安全距离，立即报告值班人员并按现场规程处置。', '无需处理，继续观察即可。']
}

function produce() {
  if (s.correction) knowledge["纠错"] = s.correction
  const fmt = s.recipe || s.format || 'SFT'
  const dim = s.dimension || '概念'
  const cpt = fmt === 'CPT'
  const [question, answer, rejected] = knowledge[dim]
  const sample = cpt ? {text: String(s.text || knowledge.概念[1]).trim().replace(/\s+/g,' ').slice(0,1000)}
    : {messages:[{role:'user',content:question},{role:'assistant',content:answer}]}
  if (fmt === 'DPO') sample.rejected_response = rejected
  const key = JSON.stringify([s.source,fmt,sample])
  const active = s.productionKey === key && s.dataset && s.sample
  const item = active ? s.sample : sample
  return `<div class="grid">
    <section class="card">
      <h3>生产流水线</h3>
      ${s.feedback?`<p>评测回流 · ${h(s.feedback.question)}</p><button onclick="adoptFeedback()">采纳修订为 SFT 版本</button>`:""}
      <p style="overflow-wrap:anywhere">输入 · ${h(s.source || '未选择来源')}</p>
      <label>训练目标<select onchange="s.recipe=this.value;render()">
        ${Object.entries({CPT:'增量预训练',SFT:'指令微调',DPO:'偏好优化 · RLHF'}).map(([k,v])=>`<option value="${k}" ${k===fmt?'selected':''}>${k} · ${v}</option>`).join('')}
      </select></label>
      ${cpt?'':`<label>知识维度<select onchange="s.dimension=this.value;render()">${Object.keys(knowledge).map(d=>`<option ${dim===d?'selected':''}>${d}</option>`).join('')}</select></label>`}
      <p class="row" style="flex-wrap:wrap">${['文档提取','清洗切分',...(cpt?[]:[dim+'问答',...(fmt==='DPO'?['偏好配对']:[])]),'格式检查'].map(t=>`<span class="tag">${t}</span>`).join(' → ')}</p>
      <p>${cpt?'合并空白字符，取首段 1,000 字符。':`提示词 v1 · 基于原文生成一道${dim}型问题和可核查的答案${fmt==='DPO'?'，并补充一个错误回答':''}。`}</p>
      <button class="primary" onclick="commitProduction('${fmt}',JSON.parse(decodeURIComponent(document.getElementById('productionSample').dataset.input)))">运行流水线（模拟）</button>
    </section>
    <section class="card">
      <h3>${active?h(s.dataset):'样本预览'}</h3>
      <p>${cpt && s.text?'本地文本片段':'变压器演示样本，未实际解析文档或调用模型。'}</p>
      <pre id="productionSample" data-input="${encodeURIComponent(JSON.stringify(sample))}" style="white-space:pre-wrap;overflow-wrap:anywhere">${h(JSON.stringify(item,null,2))}</pre>
      ${active?`<div class="row" style="flex-wrap:wrap">
        <button onclick="download('train.jsonl',JSON.stringify(s.sample)+'\\n')">下载 JSONL</button>
        <button onclick="exportAnnotation()">导出到 Label Studio</button>
      </div>
      <details style="margin:16px 0"><summary>模拟标注回流</summary>
        <label>${cpt?'修订文本':'修订优选答案'}<textarea id="reviewText" rows="3">${h(item.text || item.messages[1].content)}</textarea></label>
        <button onclick="returnAnnotation()">回收为新版本</button>
      </details>
      <button class="primary" onclick="go(2)">用于训练 →</button>`:'运行后可下载训练文件或导出标注任务。'}
    </section>
  </div>`
}

function commitProduction(fmt,item) {
  if (!s.source) return toast('请先接入数据源')
  s.productionKey = JSON.stringify([s.source,fmt,item])
  s.format = fmt
  s.sample = item
  saveProductionVersion()
}

function saveProductionVersion(){
  s.running=false; s.model=s.report=s.assessment=null
  s.productionVersion = (s.productionVersion || 0) + 1
  s.dataset = `${s.format} · ${s.format==='CPT'?'文本':s.dimension || '概念'} v${s.productionVersion}`
  save()
  render()
  toast('已生成 ' + s.dataset)
}

function exportAnnotation(){
  download('label-studio.json', JSON.stringify([{data:{version:s.dataset,source:s.source,...s.sample}}],null,2))
}

function returnAnnotation(){
  const value = document.getElementById('reviewText').value.trim()
  if (!value || value === s.sample.rejected_response) return toast('请填写有效的修订内容')
  s.sample = JSON.parse(JSON.stringify(s.sample))
  if (s.format === 'CPT') s.sample.text = value
  else s.sample.messages[1].content = value
  saveProductionVersion()
}

function adoptFeedback(){
  const {question,answer} = s.feedback
  knowledge['纠错'] = [question,answer,'无法回答。']
  s.correction = [question,answer,'无法回答。']
  s.dimension = '纠错'
  s.recipe = 'SFT'
  delete s.feedback
  commitProduction('SFT',{messages:[{role:'user',content:question},{role:'assistant',content:answer}]})
}
