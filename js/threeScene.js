import * as THREE from "three";
import { gsap } from "gsap";

export class ThreeScene {
  constructor(host){
    this.host=host;this.scene=new THREE.Scene();this.scene.background=new THREE.Color("#080d16");
    this.camera=new THREE.PerspectiveCamera(34,1,.1,100);this.camera.position.set(5,2.7,7);
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.shadowMap.enabled=true;this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    this.scene.add(new THREE.HemisphereLight(0x9ecbff,0x10121a,2));
    const key=new THREE.DirectionalLight(0xffffff,3);key.position.set(4,7,5);key.castShadow=true;this.scene.add(key);
    const rim=new THREE.PointLight(0x168fe8,22,12);rim.position.set(-4,2,1);this.scene.add(rim);
    const floor=new THREE.Mesh(new THREE.CircleGeometry(7,64),new THREE.MeshStandardMaterial({color:0x0b111b,roughness:.82}));floor.rotation.x=-Math.PI/2;floor.position.y=-.72;this.scene.add(floor);
    this.car=new THREE.Group();this.scene.add(this.car);this.buildCar();
    this.drag=false;this.lastX=0;this.lastY=0;this.targetRot=0;this.targetY=0;this.targetZoom=7;
    this.bind();this.resize();window.addEventListener("resize",()=>this.resize());
  }
  mat(color,metalness=.5,roughness=.3){return new THREE.MeshStandardMaterial({color,metalness,roughness})}
  box(parent,w,h,d,material,x,y,z, bevel=false){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  buildCar(){
    const body=this.mat("#d71925",.78,.2),dark=this.mat("#080b10",.38,.3),carbon=this.mat("#151a21",.72,.28);
    const glass=new THREE.MeshStandardMaterial({color:"#09131c",metalness:.55,roughness:.14,transparent:true,opacity:.88,side:THREE.DoubleSide});
    const silver=this.mat("#c2c8ce",.82,.22),white=this.mat("#f0f0ec",.38,.24),alloy=this.mat("#737c86",.88,.23),wheelMetal=this.mat("#343a42",.9,.25),red=this.mat("#f12b38",.35,.2);
    white.side=THREE.DoubleSide;
    const light=new THREE.MeshStandardMaterial({color:"#c8f4ff",emissive:"#60cfff",emissiveIntensity:.65,metalness:.25,roughness:.16});
    const addQuad=(points,material)=>{
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute("position",new THREE.Float32BufferAttribute(points.flat(),3));
      geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
      const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;this.car.add(mesh);return mesh;
    };
    const addRod=(a,b,radius,material)=>{
      const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),direction=end.clone().sub(start);
      const rod=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,direction.length(),8),material);
      rod.position.copy(start.add(end).multiplyScalar(.5));rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
      rod.castShadow=true;this.car.add(rod);return rod;
    };

    const sections=[
      {z:-2.2,w:.82,shoulder:.04,top:.16,topW:.65},
      {z:-1.85,w:1.04,shoulder:.2,top:.3,topW:.74},
      {z:-1.35,w:1.08,shoulder:.25,top:.34,topW:.78},
      {z:-.55,w:1.01,shoulder:.24,top:.32,topW:.75},
      {z:.35,w:1.01,shoulder:.24,top:.32,topW:.75},
      {z:1.15,w:1.08,shoulder:.26,top:.34,topW:.8},
      {z:1.8,w:1.02,shoulder:.19,top:.27,topW:.76},
      {z:2.2,w:.82,shoulder:.04,top:.14,topW:.6}
    ];
    const profileCount=7,vertices=[],indices=[];
    for(const section of sections){
      vertices.push(
        -section.w,-.42,section.z,
        -section.w,section.shoulder,section.z,
        -section.topW,section.top,section.z,
        0,section.top+.035,section.z,
        section.topW,section.top,section.z,
        section.w,section.shoulder,section.z,
        section.w,-.42,section.z
      );
    }
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<profileCount;j++){
      const a=i*profileCount+j,b=(i+1)*profileCount+j;
      const c=(i+1)*profileCount+(j+1)%profileCount,d=i*profileCount+(j+1)%profileCount;
      indices.push(a,b,d,b,c,d);
    }
    const shellGeometry=new THREE.BufferGeometry();
    shellGeometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    shellGeometry.setIndex(indices);shellGeometry.computeVertexNormals();
    body.side=THREE.DoubleSide;
    const shell=new THREE.Mesh(shellGeometry,body);shell.castShadow=true;shell.receiveShadow=true;this.car.add(shell);

    this.box(this.car,1.82,.12,2.9,carbon,0,-.39,0);
    this.box(this.car,.1,.025,1.25,carbon,-.19,.33,1.39);
    this.box(this.car,.1,.025,1.25,carbon,.19,.33,1.39);
    this.box(this.car,.025,.018,1.25,silver,-.26,.345,1.39);
    this.box(this.car,.025,.018,1.25,silver,.26,.345,1.39);
    this.box(this.car,.22,.055,.32,carbon,0,.31,.98);

    addQuad([[-.87,.39,1.04],[.87,.39,1.04],[.63,1.04,.43],[-.63,1.04,.43]],glass);
    addQuad([[-.86,.39,-1.34],[.86,.39,-1.34],[.63,1.04,-.68],[-.63,1.04,-.68]],glass);
    for(const side of [-1,1]){
      addQuad([[side*.87,.4,.98],[side*.64,1.02,.42],[side*.64,1.02,-.64],[side*.88,.4,-1.28]],glass);
      addRod([side*.87,.39,1.04],[side*.63,1.07,.42],.045,body);
      addRod([side*.88,.39,-1.34],[side*.63,1.07,-.68],.04,body);
      addRod([side*.88,.4,-.08],[side*.66,1.06,-.08],.035,carbon);
    }
    const roof=new THREE.Mesh(new THREE.BoxGeometry(1.3,.11,1.12),white);
    roof.position.set(0,1.08,-.12);roof.castShadow=true;this.car.add(roof);
    this.box(this.car,1.48,.055,.2,body,0,1.02,.45);
    for(const side of [-1,1]){
      addQuad([
        [side*.20,.352,1.05],[side*.31,.352,1.05],
        [side*.29,.296,1.83],[side*.18,.296,1.83]
      ],white);
      addQuad([
        [side*1.04,.04,.68],[side*1.04,.13,.48],
        [side*1.04,.10,-.82],[side*1.04,.015,-.99]
      ],white);
    }
    for(const side of [-1,1]){
      this.box(this.car,.035,.025,.58,carbon,side*.66,1.14,-.08);
      this.box(this.car,.16,.11,.26,body,side*.99,.47,.72);
      this.box(this.car,.2,.08,.2,carbon,side*1.03,.51,.73);
      this.box(this.car,.025,.02,1.16,carbon,side*1.075,.035,-.08);
      this.box(this.car,.06,.045,.16,silver,side*1.09,.12,-.16);
      this.box(this.car,.05,.22,.3,carbon,side*1.085,.06,.79);
      for(let i=0;i<3;i++)this.box(this.car,.018,.12,.035,alloy,side*1.105,.06,.7+i*.07);
      for(const z of [-1.38,1.38]){
        const arch=new THREE.Mesh(new THREE.TorusGeometry(.52,.045,8,36,Math.PI),carbon);
        arch.position.set(side*1.065,-.31,z);arch.rotation.y=-side*Math.PI/2;arch.castShadow=true;this.car.add(arch);
      }
    }

    const kidney=new THREE.Shape();
    kidney.moveTo(-.16,-.32);kidney.quadraticCurveTo(-.22,-.32,-.22,-.24);
    kidney.lineTo(-.19,.22);kidney.quadraticCurveTo(-.18,.32,-.1,.32);
    kidney.lineTo(.1,.32);kidney.quadraticCurveTo(.18,.32,.19,.22);
    kidney.lineTo(.22,-.24);kidney.quadraticCurveTo(.22,-.32,.16,-.32);kidney.closePath();
    for(const x of [-.24,.24]){
      const grille=new THREE.Mesh(new THREE.ShapeGeometry(kidney,12),dark);
      grille.position.set(x,-.025,2.185);this.car.add(grille);
      const outline=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(kidney.getPoints(28).map(p=>new THREE.Vector3(p.x,p.y,2.19))),new THREE.LineBasicMaterial({color:"#8c111a"}));
      outline.position.set(x,-.025,0);this.car.add(outline);
      for(let i=-2;i<=2;i++)this.box(this.car,.026,.49,.025,carbon,x+i*.065,-.025,2.205);
    }
    this.box(this.car,1.92,.17,.08,dark,0,-.035,2.13);
    const intakeShape=new THREE.Shape();
    intakeShape.moveTo(-.84,-.43);intakeShape.lineTo(.84,-.43);intakeShape.lineTo(.72,-.18);
    intakeShape.quadraticCurveTo(0,-.1,-.72,-.18);intakeShape.closePath();
    const intake=new THREE.Mesh(new THREE.ShapeGeometry(intakeShape),carbon);
    intake.position.set(0,-.11,2.19);this.car.add(intake);
    for(const side of [-1,1]){
      const vent=this.box(this.car,.34,.19,.035,dark,side*.72,-.27,2.205);
      vent.rotation.y=side*.08;
      for(let i=0;i<3;i++)this.box(this.car,.22,.018,.045,alloy,side*.72,-.3+i*.045,2.23);
      const lampShape=new THREE.Shape();
      lampShape.moveTo(-.24,-.055);lampShape.lineTo(.16,-.065);
      lampShape.quadraticCurveTo(.25,.005,.14,.065);lampShape.lineTo(-.2,.055);lampShape.closePath();
      const bezel=new THREE.Mesh(new THREE.ShapeGeometry(lampShape),dark);
      bezel.position.set(side*.74,.105,2.17);bezel.scale.x=side;this.car.add(bezel);
      const lamp=new THREE.Mesh(new THREE.ShapeGeometry(lampShape),light);
      lamp.position.set(side*.74,.105,2.18);lamp.scale.set(side*.9,.72,1);this.car.add(lamp);
      this.box(this.car,.4,.055,.035,red,side*.74,.005,2.19);
      this.box(this.car,.42,.085,.035,red,side*.73,.15,-2.17);
    }
    this.box(this.car,2.24,.065,.48,carbon,0,-.50,2.03);
    this.box(this.car,2.08,.12,.3,carbon,0,-.43,-2.06);
    for(const x of [-.69,-.47,.47,.69]){
      const exhaust=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.16,20),alloy);
      exhaust.rotation.x=Math.PI/2;exhaust.position.set(x,-.31,-2.2);this.car.add(exhaust);
    }
    for(const side of [-1,1]){
      const supportX=side*.68;
      addRod([supportX,.28,-1.95],[supportX,.83,-2.08],.045,carbon);
      addRod([supportX,.28,-1.75],[supportX,.83,-2.08],.04,carbon);
    }
    const wing=this.box(this.car,2.32,.085,.34,carbon,0,.84,-2.08);
    wing.rotation.x=-.045;
    this.box(this.car,2.12,.045,.11,red,0,.89,-2.08);

    this.wheels=[];
    for(const side of [-1,1])for(const z of [-1.38,1.38]){
      const wheel=new THREE.Group();wheel.position.set(side*1.065,-.31,z);this.car.add(wheel);this.wheels.push(wheel);
      const tyre=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.27,40),dark);
      tyre.rotation.z=Math.PI/2;tyre.castShadow=true;wheel.add(tyre);
      const rotor=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.045,32),alloy);
      rotor.rotation.z=Math.PI/2;rotor.position.x=side*.13;wheel.add(rotor);
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(.255,.255,.055,16),carbon);
      rim.rotation.z=Math.PI/2;rim.position.x=side*.16;wheel.add(rim);
      const lip=new THREE.Mesh(new THREE.TorusGeometry(.34,.022,8,32),alloy);
      lip.rotation.y=Math.PI/2;lip.position.x=side*.19;wheel.add(lip);
      for(let i=0;i<12;i++){
        const spoke=this.box(wheel,.035,.34,.05,wheelMetal,side*.19,0,0);
        spoke.rotation.x=i*Math.PI/6;
      }
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.07,20),silver);
      hub.rotation.z=Math.PI/2;hub.position.x=side*.21;wheel.add(hub);
      const caliper=this.box(wheel,.09,.2,.13,red,side*.12,.2,.17);
      caliper.castShadow=true;
    }
    this.car.scale.setScalar(1.25);this.car.position.y=.19;this.car.rotation.y=-.25;
  }
  bind(){
    const c=this.renderer.domElement;
    c.addEventListener("pointerdown",e=>{this.drag=true;this.lastX=e.clientX;this.lastY=e.clientY;c.setPointerCapture(e.pointerId)});
    c.addEventListener("pointermove",e=>{if(!this.drag)return;this.targetRot+=(e.clientX-this.lastX)*.009;this.targetY=Math.max(-.12,Math.min(.35,this.targetY+(e.clientY-this.lastY)*.003));this.lastX=e.clientX;this.lastY=e.clientY});
    c.addEventListener("pointerup",()=>this.drag=false);c.addEventListener("pointercancel",()=>this.drag=false);
    c.addEventListener("wheel",e=>{e.preventDefault();this.targetZoom=Math.max(4.6,Math.min(10,this.targetZoom+e.deltaY*.006))},{passive:false});
  }
  setView(v){
    const poses={front:[0,1.8,7],side:[7,1.5,0],rear:[0,1.8,-7],reset:[5,2.7,7]};
    const p=poses[v]||poses.reset;gsap.to(this.camera.position,{x:p[0],y:p[1],z:p[2],duration:.8,ease:"power2.out"});
    this.targetRot=v==="front"?0:v==="rear"?Math.PI:v==="side"?Math.PI/2:-.25;
  }
  resize(){const w=this.host.clientWidth||500,h=this.host.clientHeight||250;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false)}
  update(s,dt){
    this.car.rotation.y+=(this.targetRot-this.car.rotation.y)*Math.min(1,dt*4);
    this.car.rotation.x+=(this.targetY-this.car.rotation.x)*Math.min(1,dt*4);
    this.camera.position.z+=(Math.sign(this.camera.position.z||1)*this.targetZoom-Math.abs(this.camera.position.z))*Math.min(1,dt*3);
    this.camera.lookAt(0,0,0);
    this.wheels.forEach(w=>w.rotation.x-=s.speed*dt*.04);
    this.renderer.render(this.scene,this.camera);
  }
  dispose(){this.renderer.dispose()}
}
