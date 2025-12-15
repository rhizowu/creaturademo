import { DirectionalLight, PointLight, FogExp2, MeshPhongMaterial, PlaneGeometry, LinearFilter, TextureLoader, ShaderMaterial, Mesh} from 'three'

import { gsap, ScrollTrigger } from 'gsap/all';
gsap.registerPlugin(ScrollTrigger); 

export default class Obj_1 {
  constructor(stage) {
    this.stage = stage;
		this.geo_pos = [1.7, 1.7];
    this.textureMap = {};
  }
  
  init() {
      this._clicks();
      //this._smoke();
      this._setBg_base();
    }

  _clicks() {
    const buttonBox = document.querySelector('.effect_btn');
    if (!buttonBox) {
      return false;
    }
    let shader_art =  document.querySelector("shader-art").getElementsByTagName("canvas");
    
    buttonBox.addEventListener('click', () => {
      buttonBox.classList.toggle("effect");
      let timl = gsap.timeline();
      
      if( buttonBox.classList.contains('effect') == true ){
        gsap.to(shader_art, {
          autoAlpha: .4,
          duration: 1,
          ease: 'Power2.out',
        });
        //
        gsap.to(this.plane.material.uniforms.u_shift, {
          value: 14,
          duration: 0.1,
        });
        //
        } else {
          gsap.to(shader_art, {
            autoAlpha: 0,
            duration: .15,
            ease: 'Power2.out',
          });  
          gsap.to(this.plane.material.uniforms.u_shift, {
            value: 0.0,
            duration: 0.1,
          });
          //
  
          }
    });    

  }
  _setBg_base(){
    let self = this;
    
    
    this.textureMap = new TextureLoader().load('../images/2024_1026_1244.png',
    (tex) => { 
    let h = (window.innerWidth / window.innerHeight);
    let w =  tex.image.width / (tex.image.height / h);
    tex.magFilter = LinearFilter;
    tex.minFilter = LinearFilter;
    this.textureMap = tex;
    
    // 平面
    const geometry = new PlaneGeometry(3, 3);
    
    const shaderMaterial = new ShaderMaterial({
      uniforms: {
        uTexture: { value: this.textureMap },
        u_shift: { type: "f", value: 0.0 },
      },
      vertexShader: document.querySelector('#v-shader').textContent,
      fragmentShader: document.querySelector('#f-shader').textContent,
      transparent: true
    });
  

    self.plane = new Mesh( geometry, shaderMaterial );
    self.plane.position.set(0, 0, -3);
    self.plane.scale.set(w, h, 1);
    self.plane.renderOrder = 0;

    this.stage.scene.add( self.plane );
  
});
}
_smoke(){
  let self = this;

  const light = new PointLight(0xffffff, 1)
  light.position.set(1, 1, 1)
  this.stage.scene.add( light );

  let directionalLight = new DirectionalLight(0xff8c19);
  directionalLight.position.set(10,1,1);
  this.stage.scene.add( directionalLight );

  let orangeLight = new PointLight(0xcc6600,10,4.2,1.8);
  orangeLight.position.set(1,-1,1);
  this.stage.scene.add( orangeLight );

  let redLight = new PointLight(0xd8547e,80,3,0.1);
  redLight.position.set(1,1.75,1);
  this.stage.scene.add( redLight );

  let grennLight = new PointLight(0x78d651,60,4.8,1.8);
  grennLight.position.set(2,-1.9,2 );
  this.stage.scene.add( grennLight );

  let blueLight = new PointLight(0x3677ac,40,4,0.2);
  blueLight.position.set(1.8,3,0.8);
  this.stage.scene.add( blueLight );

  this.stage.scene.fog = new FogExp2(0x99defb, 0.16);
  this.stage.renderer.setClearColor(this.stage.scene.fog);

  let loader = new TextureLoader();
  loader.load("../images/smoke.png", function(texture){
    const cloudGeo = new PlaneGeometry(4,3.5);
    const cloudMaterial = new MeshPhongMaterial({
      map:texture,
      transparent: true,
      depthTest: false
    });

    for(let p=0; p<30; p++) {
      self.cloud = new Mesh(cloudGeo, cloudMaterial);
      self.cloud.position.set(
        Math.random()*5-2.5,
       -0.1,
        Math.random()*4-4
        );
        self.cloud.rotation.x = 16.1;
        self.cloud.rotation.y = 59.5;
        self.cloud.rotation.z = Math.random()*1*Math.PI;
        self.cloud.material.opacity = 0;
      self.cloudParticles.push(self.cloud);
      self.stage.scene.add( self.cloud );
    }
    render();

  });

  function render() {
    self.cloudParticles.forEach(p => {
      p.rotation.z +=0.017;
    });
    requestAnimationFrame(render);
  }
}
_render() {
}

  onResize() {
    const tex = this.textureMap;
    if ( tex.image ) {
      let h = (window.innerWidth / window.innerHeight);
      let w =  tex.image.width / (tex.image.height / h);
      this.plane.scale.set(w, h, 1);
    }      
  }

  onRaf() {
      this._render();
  }
}