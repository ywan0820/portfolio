/* A camera moves between two banks of density. Each sample absorbs light
   along the view ray; a second density sample approximates sun occlusion. */
(function () {
  const canvas = document.querySelector('.sky');
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false});
  if (!gl) return;
  const vertex = 'attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}';
  const fragment = `
precision highp float;
uniform vec2 resolution;
uniform float progress;
uniform sampler2D grain;
float noise(vec3 p){
 vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 vec2 uv=i.xy+vec2(37.,17.)*i.z+f.xy;
 return mix(texture2D(grain,(uv+.5)/256.).r,texture2D(grain,(uv+vec2(37.5,17.5))/256.).r,f.z);
}
float density(vec3 p){
 float n=noise(p*.86)*.55+noise(p*1.83)*.27+noise(p*3.79)*.13+noise(p*7.8)*.05;
 float channel=abs(p.x+.5*sin(p.z*.63))*.25;
 float top=-1.6+min(channel,1.65)+n*2.8-.22*cos(p.z*1.4);
 return clamp((top-p.y)*1.35,0.,1.);
}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*resolution)/resolution.y;
 float t=smoothstep(0.,1.,progress);
 vec3 origin=vec3(.18*sin(t*3.),1.18+t*.95,-3.+t*8.);
 vec3 ray=normalize(vec3(uv.x,uv.y-.10+.13*t,1.1));
 vec3 sky=mix(vec3(.82,.89,.94),vec3(.18,.43,.69),smoothstep(-.12,.64,ray.y));
 vec3 sun=normalize(vec3(-.64,.61,.4));
 sky+=vec3(.24,.16,.08)*pow(max(dot(ray,sun),0.),9.);
 float trans=1.; vec3 light=vec3(0.);
 float distance=.12+.14*texture2D(grain,gl_FragCoord.xy/256.).r;
 for(int i=0;i<54;i++){
  vec3 p=origin+ray*distance;
  p.x+=sign(p.x)*(-t*1.4);
  p.y+=t*.9;
  float d=density(p);
  if(d>.015){
   float lit=clamp(.45+(d-density(p+sun*.68))*.98,0.,1.);
   vec3 color=mix(vec3(.49,.61,.73),vec3(1.,.975,.91),lit);
   color=mix(color,sky,1.-exp(-distance*.052));
   float alpha=1.-exp(-d*.61);
   light+=trans*alpha*color; trans*=1.-alpha;
  }
  if(trans<.012)break;
  distance+=.15+distance*.038;
 }
 gl_FragColor=vec4(light+sky*trans,1.);
}`;
  function shader(type,source){
    const s=gl.createShader(type); gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,'pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  const bytes=new Uint8Array(65536);crypto.getRandomValues(bytes);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const res=gl.getUniformLocation(program,'resolution'),prog=gl.getUniformLocation(program,'progress');
  let frame=0;
  function render(){
    frame=0;
    const scale=Math.min(.72,880/canvas.clientWidth);
    const w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
    gl.uniform2f(res,w,h);gl.uniform1f(prog,Number(document.querySelector('.stage').style.getPropertyValue('--p')));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function queue(){if(!frame)frame=requestAnimationFrame(render);}
  render();document.documentElement.classList.add('volume');
  addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);
  canvas.addEventListener('webglcontextlost',()=>document.documentElement.classList.remove('volume'));
})();
