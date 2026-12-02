export class Dashboard {
  constructor(){
    this.tach=document.querySelector("#tachometer").getContext("2d");
    this.speed=document.querySelector("#speedometer").getContext("2d");
    this.prevGear="N";this.blink=false;this.lastBlink=0;
    this.$=id=>document.getElementById(id);
  }
  drawGauge(ctx,value,max,label,color="#38bdf8",redline=Infinity){
    const c=ctx.canvas,w=c.width,h=c.height,cx=w/2,cy=h/2,r=w*.405;
    ctx.clearRect(0,0,w,h);
    const start=Math.PI*.76,end=Math.PI*2.24,span=end-start;
    ctx.lineCap="round";ctx.lineWidth=15;ctx.strokeStyle="#182538";ctx.beginPath();ctx.arc(cx,cy,r,start,end);ctx.stroke();
    for(let i=0;i<=10;i++){
      const a=start+span*i/10;ctx.beginPath();ctx.lineWidth=i%2===0?4:2;ctx.strokeStyle=i>=redline/max*10?"#ef4655":"#52647d";
      ctx.moveTo(cx+Math.cos(a)*(r-16),cy+Math.sin(a)*(r-16));ctx.lineTo(cx+Math.cos(a)*(r-29),cy+Math.sin(a)*(r-29));ctx.stroke();
      if(i%2===0){ctx.fillStyle="#899bb2";ctx.font="600 19px Rajdhani";ctx.textAlign="center";ctx.fillText(String(Math.round(max*i/10)),cx+Math.cos(a)*(r-54),cy+Math.sin(a)*(r-54)+6)}
    }
    const ratio=Math.max(0,Math.min(1,value/max)),a=start+span*ratio;
    ctx.beginPath();ctx.lineWidth=16;ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=18;ctx.arc(cx,cy,r,start,a);ctx.stroke();ctx.shadowBlur=0;
    ctx.save();ctx.translate(cx,cy);ctx.rotate(a);ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(r-36,0);ctx.lineWidth=5;ctx.strokeStyle="#e8f5ff";ctx.shadowColor="#69d9ff";ctx.shadowBlur=8;ctx.stroke();ctx.restore();
    ctx.beginPath();ctx.arc(cx,cy,13,0,Math.PI*2);ctx.fillStyle="#d8e8f7";ctx.fill();ctx.beginPath();ctx.arc(cx,cy,6,0,Math.PI*2);ctx.fillStyle="#15283a";ctx.fill();
  }
  update(s){
    this.drawGauge(this.tach,s.rpm/1000,9,"RPM","#36baff",7);
    this.drawGauge(this.speed,s.speed,320,"KM/H","#36baff");
    this.$("speed-value").textContent=Math.round(Math.abs(s.speed));
    this.$("speed-small").textContent=Math.round(Math.abs(s.speed));
    this.$("rpm-value").textContent=(s.rpm/1000).toFixed(1);
    this.$("gear-value").textContent=s.gear;
    this.$("temp").textContent=`${Math.round(s.engineTemperature)}°C`;
    this.$("fuel").textContent=`${Math.round(s.fuel)}%`;
    this.$("fuel-bar").style.width=`${s.fuel}%`;
    this.$("voltage").textContent=`${s.battery.toFixed(1)} V`;
    this.$("odo").textContent=String(Math.floor(s.distance)).padStart(6,"0");
    this.$("trip").textContent=s.trip.toFixed(1).padStart(5,"0");
    this.$("mode-label").textContent=s.drivingMode;
    this.$("engine-label").textContent=s.engineOn?"ENGINE RUNNING":"ENGINE OFF";
    document.querySelector(".live-dot").classList.toggle("on",s.engineOn);
    this.$("drive-state").textContent=s.handbrake?"PARKED":(Math.abs(s.speed)<1?"IDLE":"DRIVING");
    this.$("throttle-readout").textContent=`THROTTLE ${Math.round(s.throttle*100)}%`;
    this.$("throttle-bar").style.width=`${s.throttle*100}%`;this.$("brake-bar").style.width=`${s.brake*100}%`;
    this.$("throttle-number").textContent=`${Math.round(s.throttle*100)}%`;this.$("brake-number").textContent=`${Math.round(s.brake*100)}%`;
    this.$("left-indicator").classList.toggle("active",(s.left||s.hazards)&&Math.floor(performance.now()/500)%2===0);
    this.$("right-indicator").classList.toggle("active",(s.right||s.hazards)&&Math.floor(performance.now()/500)%2===0);
    this.$("abs-light").classList.toggle("warn",s.brake>.8);
    this.$("tc-light").classList.toggle("warn",s.throttle>.85&&s.speed<20);
    this.$("seat-light").classList.toggle("warn",!s.seatbelt);
    this.$("door-light").classList.toggle("warn",s.doorOpen);
    this.$("brake-light").classList.toggle("warn",s.handbrake);
    document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===s.drivingMode));
    document.querySelector("#left-btn").classList.toggle("active",s.left);
    document.querySelector("#right-btn").classList.toggle("active",s.right);
    document.querySelector("#hazard-btn").classList.toggle("active",s.hazards);
    document.querySelector("#handbrake-btn").classList.toggle("active",s.handbrake);
    document.querySelector("#start-engine").classList.toggle("running",s.engineOn);
    document.querySelector("#start-engine").innerHTML=`<span class="start-led"></span> ${s.engineOn?"ENGINE STOP":"ENGINE START"}`;
  }
  startup(on){
    this.message(on?"ENGINE START SEQUENCE":"ENGINE SHUTDOWN");
    document.querySelector("#boot").classList.remove("hidden");
    document.querySelector("#boot .boot-mark b").textContent=on?"M":"M";
    document.querySelector("#boot p").textContent=on?"ENGINE INITIALIZING · SYSTEM CHECK":"POWERING DOWN";
    setTimeout(()=>document.querySelector("#boot").classList.add("hidden"),on?1150:650);
  }
  message(text){this.$("message").textContent=text}
}
