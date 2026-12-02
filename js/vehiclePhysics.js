export class VehiclePhysics {
  constructor() {
    this.state = {
      speed:0, rpm:0, gear:"N", numericGear:0, throttle:0, brake:0,
      engineTemperature:22, fuel:82, battery:12.6, drivingMode:"COMFORT",
      engineOn:false, handbrake:true, distance:12845, trip:0,
      shiftEvent:0, shiftDirection:"up",
      steering:0, left:false, right:false, hazards:false,
      abs:true, traction:true, doorOpen:false, seatbelt:false
    };
    this.maxSpeed = 320;
    this.modeConfig = {
      "COMFORT":{accel:18,rpmGain:1.0,shift:4200},
      "SPORT":{accel:25,rpmGain:1.18,shift:5700},
      "SPORT PLUS":{accel:31,rpmGain:1.32,shift:6900},
      "TRACK":{accel:36,rpmGain:1.48,shift:7900}
    };
  }
  setMode(mode){ if(this.modeConfig[mode]) this.state.drivingMode=mode; }
  setGear(g){
    const s=this.state,old=s.numericGear;
    if(g==="N"){s.numericGear=0;s.gear="N"}
    else if(g==="R"){if(Math.abs(s.speed)<1.5){s.numericGear=-1;s.gear="R"}else return}
    else {const n=Number(g);if(n>=1&&n<=7&&s.speed>=0){s.numericGear=n;s.gear=String(n)}else return}
    if(old!==s.numericGear){s.shiftDirection=(s.numericGear>old)?"up":"down";s.shiftEvent++;}
  }
  shiftGear(direction){
    const s=this.state;
    if(direction>0){const next=s.numericGear<1?1:Math.min(7,s.numericGear+1);this.setGear(String(next));}
    else {const next=s.numericGear>1?s.numericGear-1:0;this.setGear(next===0?"N":String(next));}
  }
  toggleEngine(){
    const s=this.state;
    if(s.engineOn){s.engineOn=false;s.throttle=0;s.rpm=0;s.handbrake=true;return false}
    s.engineOn=true;s.handbrake=false;s.gear="N";s.numericGear=0;s.rpm=900;return true;
  }
  update(dt){
    const s=this.state, cfg=this.modeConfig[s.drivingMode];
    if(!s.engineOn){s.speed=Math.max(0,s.speed-dt*7);s.rpm=0;s.throttle=0;return}
    const targetThrottle = s.handbrake?0:(s.inputThrottle||0);
    const targetBrake=s.inputBrake||0;
    s.throttle += (targetThrottle-s.throttle)*Math.min(1,dt*8);
    s.brake += (targetBrake-s.brake)*Math.min(1,dt*12);
    const reverse=s.numericGear===-1;
    const direction=reverse?-1:1;
    const gearRatio=reverse?2.8:(s.numericGear===0?0:([0,3.25,2.15,1.55,1.18,.92,.76,.64][s.numericGear]||1));
    const gearSpeedLimits=[0,50,99,149,199,249,299,320];
    const maxByGear=reverse?28:(s.numericGear===0?45:gearSpeedLimits[s.numericGear]);
    if(s.numericGear!==0&&!s.handbrake){
      const speedProgress=s.numericGear>0?Math.min(1,Math.abs(s.speed)/maxByGear):0;
      const highSpeedProgress=Math.max(0,Math.min(1,(speedProgress-.9375)/.0625));
      const highSpeedFactor=1-highSpeedProgress*.85;
      const accel=cfg.accel*2.5*(targetThrottle>0?s.throttle:0)*highSpeedFactor/(1+Math.max(0,s.speed)/95);
      s.speed += direction*accel*dt;
    }
    if(s.brake>0)s.speed-=Math.sign(s.speed)*(s.brake*48*dt);
    if(s.handbrake)s.speed-=Math.sign(s.speed)*Math.min(Math.abs(s.speed),dt*18);
    if(s.numericGear===0&&s.throttle>0)s.speed=Math.max(0,s.speed-10*dt);
    s.speed=Math.max(reverse?-28:0,Math.min(maxByGear,s.speed));
    const wheelRpm=Math.abs(s.speed)*gearRatio*39;
    const speedProgress=Math.min(1,Math.abs(s.speed)/maxByGear);
    const targetRpm=s.numericGear===0?900+s.throttle*2800:s.numericGear>0?(speedProgress<=.45?900+(speedProgress/.45)*4100:5000+((speedProgress-.45)/.55)*4000):Math.min(9000,Math.max(850,wheelRpm+s.throttle*cfg.rpmGain*3400));
    const rpmResponse=targetRpm<s.rpm?1.2:(s.throttle>.05?4.5:7);
    if(s.numericGear>0)s.rpm=targetRpm;
    else s.rpm+=(targetRpm-s.rpm)*Math.min(1,dt*rpmResponse);
    if(targetThrottle===0&&s.brake===0&&!s.handbrake)s.speed-=Math.sign(s.speed)*Math.min(Math.abs(s.speed),dt*10.5);
    const km= Math.abs(s.speed)*dt/3600;
    s.distance+=km;s.trip+=km;
    s.fuel=Math.max(0,s.fuel-(0.00018+s.throttle*0.0018)*dt);
    s.engineTemperature=Math.min(108,Math.max(22,s.engineTemperature+(s.speed>0?dt*.12:-dt*.04)));
    s.battery= s.engineOn?14.2-(s.throttle*.08):12.4;
    s.steering+=(s.inputSteering||0-s.steering)*Math.min(1,dt*5);
    if(s.fuel<=0){s.throttle=0;s.speed=Math.max(0,s.speed-dt*10)}
  }
}
