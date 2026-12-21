(async()=>{
const W=1920,H=1080,make=()=>{let el=document.createElement('canvas');el.width=W;el.height=H;return el},canvas=make(),g=canvas.getContext('2d',{alpha:false}),bg=make(),gl=bg.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true}),program=gl.createProgram();
function shader(kind,src){let s=gl.createShader(kind);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
shader(gl.VERTEX_SHADER,'out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}');
shader(gl.FRAGMENT_SHADER,`precision highp float;
uniform sampler2D pic; uniform float t;in vec2 uv;out vec4 color;
float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 vec2 d=uv-.5;float x=uv.x,y=uv.y;float vignette=smoothstep(.22,.733,length(d*vec2(.88,1.08)));
 vec3 c;
 if(t<20.){
 float shake=t<16.45?0.:.007*exp(-7.*(t-16.45))+.0015;
 vec2 m=d*(.996-3.*shake)+vec2(.5)+vec2(sin(t*81.),sin(t*57.))*shake;
 float blur=smoothstep(.13,.455,abs(d.y+.045*d.x));
 float z=blur*2.35 + .055;
 vec3 a=texture(pic,m).rgb;
 vec3 b=textureLod(pic,m,3.8).rgb;
 c=mix(a,textureLod(pic,m,z).rgb,.93);
 c+=vec3(.11,.081,.05)*smoothstep(.42,.88,b.r);
 float lum=dot(c,vec3(.26,.65,.09));
 c=mix(vec3(lum),c,1.17);
 c=(c-.345)*1.23+.355;
 c+=vec3(-.004,.035,.060)*(1.-smoothstep(.09,.49,lum));
 c*=vec3(1.05,1.013,.968);
 float glow=pow(max(0.,1.-length(vec2(x-.12,y+.03)*vec2(.94,1.04))),2.1);
 c+=vec3(.29,.194,.084)*glow*(.8+.25*sin(t*1.65));
 c*=1.-.49*vignette;
 c+=.008;
 }else{
 float a=t-20.,rib=x+.022*sin(7.*y+2.*x+a*.85)+.03*sin(y*3.-a*.7);
 float wave=.4*cos(32.*rib+a*.65)+.17*sin(62.*rib+.79*a)+.09*cos(105.*rib);
 float h=pow(max(0.,1.-length(vec2(d.x*1.25,y-.14))),1.7);
 float fine=.004*cos(y*2200.+sin(40.*x))+.003*sin(x*4300.+y*4.);
 c=vec3(.023,.037,.051)+vec3(.04,.077,.103)*(.45+wave)+h*vec3(.043,.115,.156);
 c+=vec3(.076,.024,.004)*pow(y,4.);
 c=(c+fine)*(1.-.82*vignette);
 }
 c+=(noise(gl_FragCoord.xy+fract(t*10.31)*273.)-.5)*.021;
 color=vec4(c,1.);
}`);
gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);const uni=gl.getUniformLocation(program,'t'),tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
const get=async f=>{let b=await fetch('/__cinema/'+f);if(!b.ok)throw Error('Missing frame '+f);return createImageBitmap(await b.blob())},crest=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#781f1b';x.fillRect(0,0,256,256);x.fillStyle='#e7b65f';x.beginPath();x.moveTo(48,88);x.lineTo(85,123);x.lineTo(128,65);x.lineTo(171,123);x.lineTo(208,88);x.lineTo(190,174);x.lineTo(66,174);x.closePath();x.fill();x.fillRect(66,187,124,11);return c})() ;
const sat=v=>Math.min(1,Math.max(0,v)),ease=v=>{v=sat(v);return v*v*(3-2*v)},fade=(t,a,b,d=.28)=>ease((t-a)/d)*ease((b-t)/d);
function line(x,y,r,z,c,l=2){g.beginPath();g.moveTo(x,y);g.lineTo(r,z);g.lineWidth=l;g.strokeStyle=c;g.stroke()}
function rhomb(x,y,r,c){g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle=c;g.fillRect(-r/2,-r/2,r,r);g.restore()}
function flanks(w,y,l,op){g.save();g.globalAlpha*=op;for(let s of [-1,1]){g.save();g.scale(s,1);let k=g.createLinearGradient(w,y,w+l,y);k.addColorStop(0,'#ffdea2');k.addColorStop(1,'#a76d3300');line(w+12,y,w+l,y,k,2);rhomb(w,y,8,'#e1b063');g.restore()}g.restore()}
function tag(t,a,b,c){
 let q=fade(t,a,b,.29);if(!q)return;
 g.save();g.globalAlpha=q;
 const grad=g.createLinearGradient(0,546,0,1015);grad.addColorStop(0,'#05101700');grad.addColorStop(1,'#030912ee');g.fillStyle=grad;g.fillRect(0,546,W,534);
 g.translate(960,893+18*(1-ease((t-a)*2.5)));g.font='bold 73px "Perpetua Titling MT",Georgia';g.textAlign='center';g.letterSpacing=(6+4*sat((t-a)/(b-a)))+'px';
 g.shadowColor='#080a0c';g.shadowBlur=14;g.shadowOffsetY=3;g.fillStyle='#ffedcb';g.fillText(c,0,0);g.shadowBlur=0;g.shadowOffsetY=0;flanks(g.measureText(c).width/2+27,-26,183,1);g.restore()
}
function emblem(t){
 const k=1+.13*Math.exp(-t*5)+.011*t;g.save();g.translate(960,542);g.scale(k,k);
 const gold=g.createLinearGradient(0,-323,0,-64);
 for(let [v,c] of [[0,'#b67a36'],[.11,'#ffecb8'],[.41,'#cd8c46'],[.7,'#91612b'],[.98,'#ffdea2']])gold.addColorStop(v,c);
 g.save();g.translate(0,-188);
 let sh=new Path2D('M-100 -97 Q-46 -86 0 -107 Q46 -86 100 -97 L95 -6 C92 49 62 91 0 122 C-62 91 -92 49 -95 -6Z');
 g.lineJoin='round';g.shadowColor='#03070e';g.shadowBlur=23;g.shadowOffsetY=12;g.lineWidth=19;g.strokeStyle='#321e0c';g.stroke(sh);g.shadowColor='transparent';g.lineWidth=13;g.strokeStyle=gold;g.stroke(sh);g.fillStyle='#422a0e';g.fill(sh);
 g.save();g.scale(.94,.94);g.clip(sh);g.drawImage(crest,-120,-130,240,246);
 let d=g.createLinearGradient(-90,-80,80,40);d.addColorStop(0,'#ffdf9550');d.addColorStop(.4,'#e4aa3911');d.addColorStop(.97,'#160d094e');g.fillStyle=d;g.fill(sh);g.restore();
 for(let side of [-1,1]){g.save();g.scale(side,1);for(let j=0;j<3;j++){g.fillStyle=gold;let v=-50+j*28,w=167-j*22;
 let path=new Path2D();path.moveTo(132,v);path.lineTo(132+w,v-12);path.lineTo(153,v+6);path.lineTo(131,v+13);path.closePath();g.fill(path)}g.restore()}
 g.restore();
 let w=g.createLinearGradient(0,-4,13,170);
 for(let [v,c] of [[0,'#b47833'],[.12,'#fce5a9'],[.27,'#fff5ce'],[.53,'#efca84'],[.61,'#bf853e'],[.88,'#f6d69d'],[1,'#c38d4d']])w.addColorStop(v,c);
 g.font='bold 213px "Perpetua Titling MT",Georgia';g.textAlign='center';g.letterSpacing=(14+3*ease(t*.47))+'px';g.lineWidth=6;
 const word='CONQUER';
 g.shadowColor='#020206';g.shadowBlur=19;g.shadowOffsetY=16;g.strokeStyle='#302018';g.strokeText(word,0,159);g.shadowColor='transparent';g.fillStyle='#6c421e';g.fillText(word,0,158);g.fillStyle=w;g.fillText(word,0,153);
 const pos=-1170+t*1050,shine=g.createLinearGradient(pos-230,150,pos+230,10);shine.addColorStop(0,'#ffe9a800');shine.addColorStop(.4,'#ffe9a821');shine.addColorStop(.51,'#fffcd6ba');shine.addColorStop(.73,'#ffe9a80a');shine.addColorStop(1,'#ffe9a800');g.fillStyle=shine;g.fillText(word,0,153);
 g.translate(0,254);flanks(48,0,548*ease(.24+t*1.14),.85);rhomb(0,0,20,'#ffc980');rhomb(0,0,12,'#7c2419');g.restore()
}
const frac=x=>x-Math.floor(x),rnd=n=>frac(Math.sin(n*17.248+2.42)*22856.191);
function dust(t,em){
 let n=em?126:44;g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<n;i++){
 let v=rnd(i+188),k=rnd(i+712),r=1+2.15*k**3,x=(rnd(i)*2016+Math.sin(.85*t+i)*33+13*t)%2016-48,y=H*(1-frac(v+t*(.016+.058*k)));
 let q=em?.76:.41;g.globalAlpha=q*(.45+.4*Math.sin(i+3*t))*(.48+.52*v);
 if(em&&y>195&&y<849&&x>214&&x<1706)g.globalAlpha*=.25;
 g.fillStyle=em?'#fa903b':'#ffdba2';g.beginPath();g.ellipse(x,y,r*.76,r*1.2,.3,0,2*Math.PI);g.fill();
 if(k>.76){g.globalAlpha*=.13;g.beginPath();g.arc(x,y,r*3.1,0,2*Math.PI);g.fill()}
 }g.restore()
}
window.post=async f=>{
 const t=f/24;
 if(f<474){const b=await get(f);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);b.close()}
 gl.uniform1f(uni,t);gl.drawArrays(gl.TRIANGLES,0,3);g.fillStyle='#030509';g.fillRect(0,0,W,H);
 if(f<474||f>=480){
 g.drawImage(bg,0,0);
 if(f<474){dust(t,false);tag(t,2.05,5.25,'UNA CITTÀ');tag(t,10.0,13.2,'SOTTO ASSEDIO');tag(t,17.09,19.74,'UNA SOLA CORONA')}
 else{emblem(t-20);dust(t,true)}
 let flash=[0,5,7,10.5,13.5,15,16.75,18.5,20].reduce((a,p)=>t>=p?a+(p===20?.49:.114)*Math.exp(-(t-p)*13):a,0);
 if(flash>0){g.fillStyle='rgba(255,230,179,'+flash+')';g.fillRect(0,0,W,H)}
 let b=f<480?1-ease((f+3)/10):ease((f-560)/15);
 if(b>0){g.fillStyle='rgba(3,5,9,'+b+')';g.fillRect(0,0,W,H)}
 }
 g.fillStyle='#040609';g.fillRect(0,0,W,60);g.fillRect(0,1020,W,60);
 return canvas.toDataURL('image/jpeg',.951).split(',')[1]
};
return [gl.getParameter(gl.VERSION),crest.width]
})()