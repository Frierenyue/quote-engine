(()=>{
 const box=document.getElementById('draft'),esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const prompts=['数量改成500件，材料上涨10%','只把单件加工时间改为30分钟','数量改为100件，其他不变']
 let record={}
 try{record=JSON.parse(sessionStorage.getItem('rfq-public-v3'))||{}}catch{}
 const drafts=new Map()
 const req=new URLSearchParams(location.search).get('rfq')||record.id;let id=orders.some(x=>x.id===req)?req:'C00'
 function render(msg=''){
 const a=orders.find(o=>o.id===id),s=drafts.get(id)||Flow.start(a),p=s.input
 drafts.set(id,s)
 const money=QuoteDemo.compute(p).amounts,price=k=>QuoteDemo.formatCents(money[k])
 const note=a.issues.filter(x=>!s.closed[x.id])
 box.innerHTML=`<div class="wrap"><div class="bar"><h2>询价单 · 多轮试算</h2><select aria-label="选择询价单">${orders.map(x=>`<option ${x.id===id?'selected':''}>${x.id}</option>`).join('')}</select></div>
 <p class="note">${a.fields.pn}　图纸 ${a.fields.rev} 版　·　内部草稿 V${s.rev}　·　${s.review?'模拟复核完成':note.length?'仍有 '+note.length+' 项待核实':'待复核'}　<a href="../drawing-review-assistant/#${id}">返回来图 ↗</a></p>
 <div class="flowgrid"><div><p>试算起点来自模拟报价表，工时和机费等为示范值。改价会清除该单的复核结论。</p>
 <form><input name="q" maxlength="150" placeholder="如，数量改为 500 件" required aria-label="改价指令"><button>更新试算</button></form>
 <div class="bar">${prompts.map((q,i)=>`<button data-i="${i}">${i+1} · ${q}</button>`).join('')}</div>
 <div class="bar"><button data-op="undo" ${s.log.length?'':'disabled'}>撤回改价</button><button data-op="reset">重置本单</button><button data-op="load">复制到下方计算链</button></div>
 <p role="status">${esc(msg)}</p>
 <ol>${s.log.map(r=>`<li>${esc(r.q)} → ¥${r.price}（变化 ${r.change} 元）<br><small>reprice_draft · ${esc(JSON.stringify(r.delta))}</small></li>`).join('')}</ol></div>
 <div class="bill"><small>未税单价 · ${p.quantity} 件</small><h2>¥${price('unitPrice')}</h2><p>毛坯 ${p.weight} kg × ${p.materialRate} 元/kg　材料 ${price('material')} 元<br>加工 ${p.machiningMinutes} 分钟　机费 ${price('machining')} 元<br>调机分摊 ${price('setup')} 元　表处 ${price('finish')} 元<br>单件成本 ${price('subtotal')} 元 ＋ 加成 ${price('markup')} 元</p><b>整单 ¥${price('orderTotal')}</b></div></div>
 <details ${id==='C01'?'open':''}><summary>核对与内部复核 · ${note.length} 项未解决</summary><p>审图判定只说明发现是否成立。请逐项补充模拟核实依据。本页不会外发或写入 ERP。</p>${a.issues.map(x=>`<p><b>${x.id}　${esc(x.topic)}</b>　${esc(record.id===id?record.notes?.[x.id]||'未判定':'未判定')}<br>${esc(x.msg)}</p>${s.closed[x.id]?`<p>处理依据 · ${esc(s.closed[x.id])}</p>`:`<form data-key="${x.id}"><input aria-label="${x.id} 依据" name="reason" placeholder="填写核实依据，不输入真实客户信息" required maxlength="180"><button>记录解决</button></form>`}`).join('')}<button data-op="check" ${note.length||s.review?'disabled':''}>完成内部复核</button></details>
 <details><summary>模型改价记录 · 仅 C00 历史实验</summary><p>本页按本地规则提取增量，由计算引擎逐项舍入。此前同一段三轮对话中，DeepSeek 依次试算 105.85、122.65、131.25 元。千问首轮 105.85 元，后两轮请求澄清，没有更新金额。下方 D01 至 D08 是另一套测试起点。</p></details></div>`
 const act=cmd=>{try{drafts.set(id,Flow.step(a,s,{...cmd,rev:s.rev}));render('操作已记录。')}catch(e){box.querySelector('[role=status]').textContent=e.message+' 本轮未更新。'}}
 box.querySelector('select').onchange=e=>{id=e.target.value;render()}
 box.querySelectorAll('form').forEach(f=>f.onsubmit=e=>{e.preventDefault();act(f.dataset.key?{op:'resolve',key:f.dataset.key,reason:f.reason.value}:{op:'edit',q:f.q.value})})
 box.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>act({op:'edit',q:prompts[b.dataset.i]}))
 box.querySelectorAll('[data-op]').forEach(b=>b.onclick=()=>{const op=b.dataset.op;if(op==='load')return window.copyDraft(id,s.input);if(op==='reset'){drafts.delete(id);render();return}act({op})})
 }
 render()
})()
