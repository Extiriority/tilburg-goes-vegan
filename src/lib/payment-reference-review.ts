/** Visual suggestions only. A person must explicitly select and verify the booking. */
export function referenceDistance(left:string,right:string){
  const a=left.replace(/^TGV-/,'').replaceAll('-',''),b=right.replace(/^TGV-/,'').replaceAll('-','');
  let previous=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));previous=next;
  }
  return previous[b.length];
}
export function referenceCharacters(value:string,comparison:string){
  const grid=Array.from({length:value.length+1},()=>Array<number>(comparison.length+1).fill(0));
  for(let i=value.length-1;i>=0;i--)for(let j=comparison.length-1;j>=0;j--)grid[i][j]=value[i]===comparison[j]?grid[i+1][j+1]+1:Math.max(grid[i+1][j],grid[i][j+1]);
  const matched=new Set<number>();let i=0,j=0;
  while(i<value.length && j<comparison.length){if(value[i]===comparison[j]){matched.add(i++);j++;}else if(grid[i+1][j]>=grid[i][j+1])i++;else j++;}
  return [...value].map((character,index)=>({character,matched:matched.has(index)}));
}
