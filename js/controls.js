export class Controls {
  constructor(physics,audio,dashboard){
    this.p=physics;this.audio=audio;this.d=dashboard;this.keys=new Set();
    this.touch={throttle:false,brake:false,left:false,right:false};
    this.bind();
  }
  bind(){
    const prevent=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "];
    window.addEventListener("keydown",e=>{
      if(prevent.includes(e.key))e.preventDefault();
      const k=e.key.toLowerCase();if(this.keys.has(k))return;this.keys.add(k);
      if(k==="n")this.p.setGear("N");if(k==="r")this.p.setGear("R");
      if("1234567".includes(k))this.p.setGear(k);
      if(k==="e")this.shiftGear(1);if(k==="q")this.shiftGear(-1);
      if(k==="m"){const modes=["COMFORT","SPORT","SPORT PLUS","TRACK"];this.p.setMode(modes[(modes.indexOf(this.p.state.drivingMode)+1)%4])}
      if(k==="l")this.toggleIndicator("left");if(k==="k")this.toggleIndicator("right");if(k==="h")this.toggleHazard();
      if(k===" ")this.p.state.handbrake=true;
    });
    window.addEventListener("keyup",e=>{this.keys.delete(e.key.toLowerCase());if(e.key===" ")this.p.state.handbrake=false;});
    const update=()=>{
      const s=this.p.state;
      s.inputThrottle=(this.keys.has("w")||this.keys.has("arrowup")||this.touch.throttle)?1:0;
      s.inputBrake=(this.keys.has("s")||this.keys.has("arrowdown")||this.touch.brake)?1:0;
      s.inputSteering=(this.keys.has("a")||this.keys.has("arrowleft")||this.touch.left?-1:0)+(this.keys.has("d")||this.keys.has("arrowright")||this.touch.right?1:0);
      if(this.keys.has(" "))s.handbrake=true;
      requestAnimationFrame(update);
    };update();
    document.querySelectorAll("[data-touch]").forEach(button=>{
      const action=button.dataset.touch;
      const press=e=>{
        e.preventDefault();
        button.setPointerCapture?.(e.pointerId);
        button.classList.add("active");
        this.touch[action]=true;
      };
      const release=e=>{
        e.preventDefault();
        button.classList.remove("active");
        this.touch[action]=false;
      };
      button.addEventListener("pointerdown",press);
      button.addEventListener("pointerup",release);
      button.addEventListener("pointercancel",release);
      button.addEventListener("lostpointercapture",release);
    });
  }
  shiftGear(direction){this.p.shiftGear(direction);}
  toggleIndicator(which){
    const s=this.p.state;if(which==="left"){s.left=!s.left;if(s.left)s.right=false}else{s.right=!s.right;if(s.right)s.left=false}
    this.audio.indicator(s.left||s.right);
  }
  toggleHazard(){const s=this.p.state;s.hazards=!s.hazards;if(s.hazards)s.left=s.right=false;this.audio.indicator(s.hazards)}
}
