/** A* on a 0.25m walkable grid, with 0.30m clearance around equipment.
 * Diagonal corner cutting is forbidden; simplification preserves clearance. */
export type Point = [number, number];
export const obstacles = [
  [-3.4,1.35,-1.8,1.95], // Prototype motor and development board
  [-9.95,-4.65,-6.8,-3.62], // Knowledge shelves, desk and stool
  [4.68,9.35,-6.75,-3.65], // CAD console and tool wall
  [4.52,9.12,2.20,4.48], // Winding bench and winding jig
  [-1.52,2.12,-6.72,-3.40], // Data display wall, console, server rack and operator chair
  [-9.55,-5.09,2.49,6.22], // Closed safety enclosure including its front barrier
  [-3.5,1.75,8.82,12.42], // Electromagnetic bench, magnetic model and simulation console
  [-9.55,-5.09,8.92,12.25], // Textile loom, yarn creel and process terminal
  [4.24,9.16,8.95,12.20], // Direct-drive selection bench, motor samples and terminal
  [-10.3,-9.7,7.0,7.6],[-10.3,-9.7,-7.8,-7.2],
  [9.8,10.4,-7.6,-7.0],[9.7,10.3,5.6,6.2],[.9,1.5,7.3,7.9],
  [-10.3,-9.7,14.0,14.6],[9.7,10.3,14.0,14.6],
] as const;
const CLEARANCE=.30, STEP=.25, MINX=-10.25, MAXX=10.25, MINZ=-7.65, MAXZ=14.65;
export const entrance:Point=[3,13.6];
export function walkable([x,z]:Point) {
  return x>=MINX && x<=MAXX && z>=MINZ && z<=MAXZ &&
    !obstacles.some(([x0,x1,z0,z1])=>x>x0-CLEARANCE && x<x1+CLEARANCE && z>z0-CLEARANCE && z<z1+CLEARANCE);
}
export function clearSegment(a:Point,b:Point) {
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08);
  for(let i=0;i<=n;i++){const t=n?i/n:0;if(!walkable([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))return false;}
  return true;
}
export function findPath(start:Point,end:Point):Point[] {
  if(!walkable(start)||!walkable(end))return [];
  if(clearSegment(start,end))return [end];
  const key=(p:Point)=>p.join(',');
  const snap=(p:Point):Point=>[Math.round(p[0]/STEP)*STEP,Math.round(p[1]/STEP)*STEP];
  const nearest=(p:Point):Point|undefined=>{
    const c=snap(p);if(walkable(c)&&clearSegment(p,c))return c;
    for(let r=1;r<6;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
      const q:Point=[c[0]+a*STEP,c[1]+b*STEP];if(walkable(q)&&clearSegment(p,q))return q;
    }
  };
  const from=nearest(start),to=nearest(end);if(!from||!to)return [];
  const nodes=new Map<string,{p:Point,g:number,f:number,parent?:string}>();
  const heuristic=(p:Point)=>Math.hypot(p[0]-to[0],p[1]-to[1]);
  const fk=key(from),tk=key(to);nodes.set(fk,{p:from,g:0,f:heuristic(from)});
  const open=new Set([fk]),closed=new Set<string>();
  const dirs=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
  while(open.size){
    let current='';let min=Infinity;for(const k of open){if(nodes.get(k)!.f<min){min=nodes.get(k)!.f;current=k;}}
    if(current===tk){
      const raw:Point[]=[end];let cursor:string|undefined=current;
      while(cursor){const n: {p:Point,g:number,f:number,parent?:string}=nodes.get(cursor)!;raw.unshift(n.p);cursor=n.parent;}raw.unshift(start);
      const smooth:Point[]=[];let i=0;while(i<raw.length-1){let j=raw.length-1;while(j>i+1&&!clearSegment(raw[i],raw[j]))j--;smooth.push(raw[j]);i=j;}
      return smooth;
    }
    open.delete(current);closed.add(current);const node=nodes.get(current)!;
    for(const [dx,dz] of dirs){
      const p:Point=[node.p[0]+dx*STEP,node.p[1]+dz*STEP],k=key(p);
      if(closed.has(k)||!walkable(p)||!clearSegment(node.p,p))continue;
      const g=node.g+Math.hypot(dx,dz)*STEP;
      if(!nodes.has(k)||g<nodes.get(k)!.g){nodes.set(k,{p,g,f:g+heuristic(p),parent:current});open.add(k);}
    }
  }
  return [];
}
