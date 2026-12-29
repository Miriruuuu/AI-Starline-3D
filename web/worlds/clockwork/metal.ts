import * as T from 'three'
export const tau = Math.PI * 2,
  steel = 0x273042,
  iron = 0x151826,
  brass = 0xdb8b38,
  gold = 0xffcb70,
  copper = 0xa04e2b,
  jade = 0x277778,
  lamp = 0xffda83,
  aqua = 0x67ffef

// Daylight and reflected furnace light stay local to the scenery.
export function metal() {
  return new T.ShaderMaterial({
    vertexColors: true,
    uniforms: { ground: { value: new T.Vector2(0, 1) } },
    vertexShader: `
 varying vec3 tint,n,p,local; varying float altitude; uniform vec2 ground;
 void main(){
 vec4 v=vec4(position,1.);
 tint=color;
 vec3 norm=normal;
 #ifdef USE_INSTANCING
 v=instanceMatrix*v;
 tint*=instanceColor;
 mat3 m=mat3(instanceMatrix);
 norm=m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
 #endif
 local=v.xyz;
 altitude=((modelMatrix*v).y-ground.x)/ground.y;
 n=normalize(normalMatrix*norm);
 p=(modelViewMatrix*v).xyz;
 gl_Position=projectionMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 tint,n,p,local; varying float altitude; uniform vec2 ground;
 void main(){
 vec3 N=normalize(n), V=normalize(-p);
 vec3 L=mat3(viewMatrix)*normalize(vec3(-.55,.72,.43));
 vec3 R=reflect(-V,N);
 float shine=pow(max(0.,dot(R,L)),20.);
 float sky=dot(R,viewMatrix[1].xyz);
 vec3 albedo=min(tint,vec3(1.));
 vec3 c=albedo*(vec3(.37,.34,.41)+max(dot(N,L),0.)*vec3(1.13,.92,.66)+.44*smoothstep(.12,.24,sky))
 +(.13+albedo)*(shine+.24*pow(1.-abs(dot(V,N)),3.));
 float wear=sin(local.x*2.1+local.z*3.7+sin(local.y*5.))*sin(local.y*3.3+local.x*.6);
 c*=.95+.072*wear;
 c+=vec3(.28,.13,.035)*pow(max(0.,dot(N,mat3(viewMatrix)*normalize(vec3(-.8,.31,-.5)))),4.);
 if(max(tint.r,tint.g)>1.05)c=tint;
 float d=length(p)/max(1.,ground.y);
 vec3 haze=mix(vec3(.52,.24,.23),vec3(1.,.53,.29),smoothstep(160.,360.,d));
 c=mix(c,haze,.94*smoothstep(85.,370.,d));
 gl_FragColor=vec4(mix(vec3(.17,.068,.093),c,smoothstep(-59.,14.,altitude)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
}

// One indexed mesh per moving assembly, also suitable for glTF export.
export class Parts {
  private xyz: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private matrix = new T.Matrix4()
  private axis = new T.Vector3()
  private normal = new T.Matrix3()
  private color = new T.Color()
  private cube = new T.BoxGeometry()
  add(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
    light = 1,
  ) {
    const m = this.matrix
      .makeRotationFromEuler(new T.Euler(rx, ry, rz, 'ZYX'))
      .scale(this.axis.set(sx, sy, sz))
      .setPosition(x, y, z)
    this.normal.getNormalMatrix(m)
    const safeLight = light <= 1.0 ? light : 1.0 + Math.min(0.15, (light - 1.0) * 0.12)
    const color = this.color.setHex(c).multiplyScalar(safeLight)
    const offset = this.xyz.length / 3
    const { position, normal } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const v = this.axis.fromBufferAttribute(position, i).applyMatrix4(m)
      this.xyz.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal, i).applyNormalMatrix(this.normal)
      this.normals.push(v.x, v.y, v.z)
      this.colors.push(color.r, color.g, color.b)
    }
    for (let i = 0; i < (g.index?.count ?? position.count); i++)
      this.indices.push(offset + (g.index ? g.index.getX(i) : i))
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0, light = 1) {
    this.add(this.cube, c, x, y, z, 0, 0, a, w, h, d, light)
  }
  disc(c: number, x: number, y: number, z: number, r: number, h: number, count = 40, light = 1) {
    this.add(new T.CylinderGeometry(r, r, h, count), c, x, y, z, Math.PI / 2, 0, 0, 1, 1, 1, light)
  }
  ring(c: number, x: number, y: number, z: number, r: number, w: number, light = 1, count = 96) {
    this.add(new T.TorusGeometry(r, w, 8, count), c, x, y, z, 0, 0, 0, 1, 1, 1, light)
  }
  mesh(mat: T.Material, name: string) {
    const g = new T.BufferGeometry()
    for (const [key, data] of Object.entries({
      position: this.xyz,
      normal: this.normals,
      color: this.colors,
    }))
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3))
    g.setIndex(this.indices)
    const mesh = new T.Mesh(g, mat)
    mesh.name = name
    return mesh
  }
}
