(function(root,make){if(typeof module!=='undefined')module.exports=make;else root.Flow=make(QuoteDemo)})(this,calc=>{
function guard(q){
 if(/审批|批准|发给客户|提交|撤回|撤销|取消|直接发|直接报|修改总价|总价设|写入/.test(q)) return '请求涉及非试算操作，请单独操作或核对。'
 if(/(?:加工时间|工时|数量|订单量|材料价|材料单价)[^，。；,;0-9]{0,10}[-−－负]\s*[0-9]/.test(q)&&!/涨幅/.test(q))return '请核对负数输入。'
 if(/\d\s*(?:小时|秒钟|秒)/.test(q))return '请将单件加工时间换算成分钟并确认。'
 if(/材料.{0,10}元/.test(q)&&/材料.{0,10}[%％]/.test(q))return '请只给材料单价或涨幅之一。'
 return ''
}
function parse(q){
 const skip=guard(q)
 if(skip)return {clarify:skip}
 const out={}
 for(const [k,re] of [['quantity',/(?:订单量|数量|订单|改成|改为|改到|调整为|调整到|增加到|变成|降到)[^\d\-]{0,6}(-?\d+(?:\.\d+)?)\s*(?:件|个|套|$|，|,)/],['materialRate',/材料(?:价|单价|价格)?(?:调至|改为|为|改成|设为|调整到)\s*(-?\d+(?:\.\d+)?)\s*元/],['machiningMinutes',/(?:单件加工时间|工时|加工时间)[^\d\-−－负]{0,4}(\d+(?:\.\d+)?)\s*分钟/]]){
  const m=q.match(re);if(m)out[k]=+m[1]
 }
 const m=q.match(/材料(?:价格|价|单价)?(涨价|涨|上涨|下降|下调|降低|降|减少|提高|增加|上调)\s*(\d+(\.\d+)?)\s*[%％]/)
 if(m)out.materialChangePercent=+m[2]*(/降|下调|减/.test(m[1])?-1:1)
 if(!Object.keys(out).length)out.clarify='请说明数量、材料单价或单件加工分钟数。'
 return out
}

const start=a=>({id:a.id,input:a.input,rev:0,log:[],closed:{},review:false})
function step(a,s,cmd){
 if(!s||s.id!==a.id)s=start(a)
 if(s.rev!==cmd.rev)throw Error('已是旧版，请重新确认。')
 const patch=p=>({...s,rev:s.rev+1,review:false,...p})
 if(cmd.op==='resolve'){
 if(!a.issues.some(i=>i.id===cmd.key)||!cmd.reason?.trim())throw Error('补充核实依据后再处理。')
 return patch({closed:{...s.closed,[cmd.key]:cmd.reason.trim()}})}
 if(cmd.op==='check'){
 if(a.issues.some(x=>!s.closed[x.id]))throw Error('尚有未解决的核对项，仅供内部试算。')
 return patch({review:true})}
 if(cmd.op==='undo'){
 if(!s.log.length)throw Error('没有历史改价')
 return patch({input:s.log.at(-1).before,log:s.log.slice(0,-1),closed:{}})}
 if(cmd.op!=='edit')throw Error('未知操作')
 const q=cmd.q.normalize('NFKC').trim()
 const delta=parse(q.replace(/调至|调到|改到/g,'改为').replace(/材料价涨/g,'材料上涨'))
 if(delta.clarify)throw Error(delta.clarify)
 if((q.match(/\d+(?:\.\d+)?/g)||[]).length!==Object.keys(delta).length||/不改|不要|直接|外发|发送|利润|税率|折扣|运费|先别|无需|不调整|撤回|取消/.test(q))throw Error('请拆分指令。支持件数、材料单价、百分比或单件分钟数。')
 if(delta.materialChangePercent!=null&&delta.materialRate!=null)throw Error('材料价与涨幅只能选一项')
 const input={...s.input}
 for(let k of ['quantity','materialRate','machiningMinutes'])if(k in delta)input[k]=String(delta[k])
 if('materialChangePercent' in delta){
 const v=delta.materialChangePercent
 if(v< -100||v>1000||Math.abs(v*100-Math.round(v*100))>1e-6)throw Error('涨幅超出范围')
 const cents=BigInt(Math.round(+input.materialRate*100))
 input.materialRate=calc.formatCents((cents*BigInt(10000+Math.round(v*100))+5000n)/10000n,false)}
 const r=calc.compute(input)
 if(!r.amounts||+input.quantity>9999999)throw Error('数量应为正整数，请核对费用和单位。')
 const was=calc.compute(s.input).amounts
 return patch({input,closed:{},log:[...s.log,{q,delta,before:s.input,price:calc.formatCents(r.amounts.unitPrice),change:(r.amounts.unitPrice<was.unitPrice?'-':'+')+calc.formatCents(r.amounts.unitPrice<was.unitPrice?was.unitPrice-r.amounts.unitPrice:r.amounts.unitPrice-was.unitPrice)}]})
}
return {start,step}
})
