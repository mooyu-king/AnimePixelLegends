'use strict'
for (const widget of document.querySelectorAll('[data-calc]')) {
  const fields = [...widget.querySelectorAll('input')]
  const output = widget.querySelector('output')
  const num = n => n.toLocaleString('en-US', {maximumFractionDigits: 2})
  const wait = seconds => {
    const t = Math.ceil(seconds - 1e-8)
    return t < 60 ? t+'s' : Math.floor(t/60)+'m '+t%60+'s'
  }
  function update(){
    if (fields.some(f => !f.checkValidity() || !Number.isFinite(f.valueAsNumber))) {
      output.textContent = widget.dataset.calc === 'pen'
        ? 'Enter four nonnegative numbers with up to two decimal places.'
        : 'Use whole numbers. Each time must be at least one second.'
      return
    }
    const [a,b,c,d] = fields.map(f=>f.valueAsNumber)
    if(widget.dataset.calc === 'pen'){
      const delta = b-a
      output.textContent = [
        'Swap · '+(delta>0?'+':'')+num(delta)+' $/s. '+(delta>0?'The new catch earns more.':delta<0?'Keep the higher earner.':'No hourly gain.'),
        'Extra slot · +'+num(b)+' $/s. '+(c===0?'Free slot.':b?'Cost recovered in '+wait(c/b)+'.':'No payback at zero income.'),
        'Buying vs selling · '+(c+d===0?'No upfront difference.':a?'Keeping both catches up after '+wait((c+d)/a)+'.':'No catch-up while the current slot earns zero.')
      ].join('\n')
    }else{
      const r1=60*b/a,r2=60*d/c
      output.textContent='A · '+num(r1)+' parts/min   /   B · '+num(r2)+' parts/min\n'+
        (b*c===a*d?'Rates tied.':(b*c>a*d?'Route A':'Route B')+' wins on useful parts per minute.')+
        ' B needs '+num(Math.floor(b*c/a)+1)+' parts in '+num(c)+'s to beat A.'
    }
  }
  widget.addEventListener('input', update)
  widget.querySelector('button').addEventListener('click', ()=>{
    fields.forEach(f=>f.value=f.defaultValue)
    update()
  })
  update()
  widget.hidden=false
}
