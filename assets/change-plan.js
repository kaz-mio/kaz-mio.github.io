/* Exact, bounded payment search. All amounts use integer yen. */
(function (root, build) {
  'use strict';
  const api = build();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ChangePlan = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';
  const values = Object.freeze([10000,5000,2000,1000,500,100,50,10,5,1]);
  const maxCount = 20;
  const pieces = list => list.reduce((s,n) => s+n,0);
  const total = list => list.reduce((s,n,i) => s+n*values[i],0);
  function counted(list) {
    return Array.isArray(list) && list.length === values.length && values.every((_,i) => Number.isInteger(list[i]) && list[i]>=0 && list[i]<=maxCount);
  }
  function change(amount) {
    if (!Number.isInteger(amount) || amount<0 || amount>99999) throw new RangeError('invalid change');
    // The 2,000 note is accepted for payment, not assumed as change.
    return values.map(v => {
      if (v === 2000) return 0;
      const n = Math.floor(amount/v);
      amount -= n*v;
      return n;
    });
  }
  function better(a,b) {
    return !b || a.missing<b.missing ||
      (a.missing===b.missing && (a.paidCount<b.paidCount ||
      (a.paidCount===b.paidCount && (a.paid<b.paid || (a.paid===b.paid && a.takeCount<b.takeCount)))));
  }
  function solve(bill,wallet,unit,need) {
    if(!Number.isInteger(bill) || bill<1 || bill>99999 || !counted(wallet) ||
       !values.slice(4).includes(unit) || !Number.isInteger(need) || need<1 || need>20) {
      throw new RangeError('invalid amounts');
    }
    const balance=total(wallet);
    if (balance<bill) return {short:bill-balance};
    const ti=values.indexOf(unit);
    // An optimal payment can always leave change smaller than the highest note:
    // if change includes a 10,000 note, remove the equivalent sub-payment.
    // The model limits excess cash at the register to 9,999.
    const cap=Math.min(balance,bill+9999);
    // Keep the fewest pieces to reach each subtotal, excluding the target denomination.
    // For ties, a single representative suffices: left-over target units are identical.
    let prev=new Int16Array(cap+1).fill(-1);
    prev[0]=0;
    const steps=[];
    for (let i=0; i<values.length; i++){
      if (i===ti || wallet[i]===0) continue;
      const v=values[i], max=wallet[i], next=new Int16Array(cap+1).fill(-1), used=new Uint8Array(cap+1);
      // Sliding minimum over each residue class of this denomination.
      const q=new Int32Array(Math.floor(cap/v)+2);
      for(let r=0;r<v && r<=cap;r++){
        let head=0, tail=0;
        for(let a=r,j=0; a<=cap; a+=v,j++){
          while(head<tail && q[head]<j-max)head++;
          if(prev[a]>=0) {
            while(head<tail && prev[r+q[tail-1]*v]-q[tail-1] >= prev[a]-j)tail--;
            q[tail++]=j;
          }
          if(head<tail){
            const index=q[head], take=j-index;
            next[a]=prev[r+index*v]+take;
            used[a]=take;
          }
        }
      }
      prev=next;
      steps.push({i,v,used});
    }
    let best=null, simple=null;
    for(let paid=bill;paid<=cap;paid++){
      const take=change(paid-bill), takeCount=pieces(take);
      for(let n=0;n<=wallet[ti] && n*unit<=paid;n++){
        const base=paid-n*unit;
        if(prev[base]<0)continue;
        const remain=wallet[ti]-n+take[ti],missing=Math.max(0,need-remain),paidCount=prev[base]+n;
        const candidate={paid,n,base,take,remain,missing,paidCount,takeCount};
        if(better(candidate,best))best=candidate;
        if(!simple || paidCount<simple.paidCount || (paidCount===simple.paidCount && paid<simple.paid))simple=candidate;
        if(!missing && paidCount===1)break;
      }
      if(best && !best.missing && best.paidCount===1)break;
    }
    function restore(solution) {
      const give=Array(values.length).fill(0);
      let at=solution.base;
      give[ti]=solution.n;
      for(let k=steps.length-1;k>=0;k--){
        const {i,v,used}=steps[k];
        give[i]=used[at];at-=give[i]*v;
      }
      return {...solution,give,left:wallet.map((n,i)=>n-give[i]+solution.take[i])};
    }
    if (!best) throw new Error('unreachable payment');
    return {short:0,best:restore(best),simple:restore(simple)};
  }
  return {solve,total,change,values,maxCount};
});
