(async()=>{
const R=48000,T=24,N=R*T,b=buffers,ctx=new OfflineAudioContext(2,N,R);
let seed=31041;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),noise=()=>random()*2-1;
let sum=ctx.createGain(),comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=7;comp.ratio.value=3.4;comp.attack.value=.003;comp.release.value=.195;sum.connect(comp);comp.connect(ctx.destination);
const mix=(s,t,d,amp,offset=0,rate=1,fadeIn=.02,fadeOut=.1,pan=0)=>{
let source=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();
source.buffer=typeof s==='string'?b[s]:s;source.playbackRate.value=rate;p.pan.value=pan;
source.connect(p).connect(g).connect(sum);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+fadeIn);g.gain.setValueAtTime(amp,t+d-fadeOut);g.gain.linearRampToValueAtTime(0,t+d);
source.start(t,offset);source.stop(t+d+.001)
};
mix('winter1',0,19.758,.78,5.344,.97561,.3,.22);
mix('market',1.8,2.5,.28,2,1,.25,.5);
mix('wind',4,3.05,.17,0,1,.4,.7);
mix('bells',8.4,2.1,.22,0,1,.04,.45);
mix('marching',12,4,.28,0,1,.25,.5);
mix('training',15.3,4.1,.23,0,1,.08,.5);
mix('wind',20,3.95,.23,0,1,.07,1.2);
function drum(t,vol,weight=1){
 const len=2.3,buf=ctx.createBuffer(1,Math.floor(R*len),R),a=buf.getChannelData(0);let lo=0,sl=0,ph=0;
 for(let j=0;j<a.length;j++){let v=j/R,w=v/weight;
  ph+=Math.PI*2*(48+82*Math.exp(-w*57)+17*Math.exp(-w*6))/(R*weight);
  lo+=.052*(noise()-lo);sl+=.011*(noise()-sl);
  a[j]=(.82*Math.sin(ph)*Math.exp(-w*4.85)+.34*Math.sin(1.476*ph)*Math.exp(-w*7.7)+.21*Math.sin(2.64*ph)*Math.exp(-w*11.6)+1.88*lo*Math.exp(-w*10)+3.6*sl*Math.exp(-w*3.1)+.19*noise()*Math.exp(-w*60))*Math.min(1,w*700)
 }
 mix(buf,t,len,vol,0,1,.001,.1,noise()*.05);mix(buf,t+.109,len,vol*.155,0,.965,.002,.15,-.62);mix(buf,t+.184,len,vol*.12,0,.996,.003,.16,.68)
}
for(let t of [0,2,3.5,5,7,8.5,10.5,12,13.5,15,16,16.75,17.75,18.5,19])drum(t,t<3?.38:t<7?.26:.48,.93+random()*.2);
for(let t of [6.5,8,9.5,10.25,11.25,11.75,12.5,13,14.25,14.75,15.5,16.5,17.25,18.25,18.75,19.25,19.5])drum(t,.21,.65+random()*.11);
drum(20,.84,1.17);drum(20.013,.42,.71);
function rush(center,duration,vol){
 const buf=ctx.createBuffer(2,Math.floor(R*duration),R);
 for(let c=0;c<2;c++){
 const a=buf.getChannelData(c);let z=0,y=0;
 for(let j=0;j<a.length;j++){
  const u=j/a.length,q=Math.exp(-Math.abs(u-.69)*(u<.69?7:15));
  z+=(.016+q*.17)*(noise()-z);y+=.008*(z-y);a[j]=q*(z-y)*.94;
 }}
 mix(buf,center-duration*.69,duration,vol,0,1,.04,.05);
}
for(let t of [2,3.5,5,7,8.5,10.5,12,13.5,15,16.75,18.5,19,20])rush(t,t===20?1.86:t===7?1.27:.66,t===20?.55:.25);
for(let j=0;j<4;j++)for(let dt of [0,.083,.162])drum(13.5+.362*j+dt,.155,.31+random()*.15);
const audio=await ctx.startRendering(),stereo=[audio.getChannelData(0),audio.getChannelData(1)];
let peak=0,loud=[],v=0;let ar=new Int16Array(2*N);
for(let i=0;i<N;i++){
 const w=Math.min(1,(N-i)/36500,i/1150);
 for(let c=0;c<2;c++){
 let n=stereo[c][i]*1.64*w;
 n=Math.tanh(n)*.91;ar[i*2+c]=n*32767;v+=n*n;peak=Math.max(peak,Math.abs(n));
 }
 if((i+1)%R===0){loud.push(Math.round(10*Math.log10(v/(2*R))));v=0}
}
window.wavData=new Uint8Array(ar.buffer);
return [peak,loud,ar.length]
})()