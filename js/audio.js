export class AudioSystem {
  constructor(){
    this.ctx=null;this.master=null;this.engineBuffer=null;this.engineLoopBuffer=null;this.engineSource=null;this.engineGain=null;this.engineBodyFilter=null;
    this.muted=false;this.volume=.42;this.lastIndicator=0;this.lastShiftEvent=0;this.loopStarted=false;
    this.loopStart=4.5;this.loopEnd=10.04;this.loopReferenceRpm=1300;
  }
  async unlock(){
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      this.ctx=new AC();this.master=this.ctx.createGain();this.master.gain.value=this.volume;
      this.compressor=this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value=-18;
      this.compressor.knee.value=16;
      this.compressor.ratio.value=5;
      this.compressor.attack.value=.008;
      this.compressor.release.value=.18;
      this.master.connect(this.compressor);this.compressor.connect(this.ctx.destination);
    }
    if(this.ctx.state==='suspended') await this.ctx.resume();
    if(!this.engineBuffer){
      try{const response=await fetch('./assets/audio/bmw-m4-stock-exhaust.mp3');if(!response.ok)throw new Error('Audio file not found');const data=await response.arrayBuffer();this.engineBuffer=await this.ctx.decodeAudioData(data);}
      catch(err){console.warn('BMW engine recording could not load:',err);}
    }
  }
  setVolume(v){this.volume=v;if(this.master)this.master.gain.setTargetAtTime(this.muted?0:v,this.ctx.currentTime,.04)}
  toggleMute(){this.muted=!this.muted;if(this.master)this.master.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.04);return this.muted}
  tone(freq=440,duration=.12,type='sine',gain=.08){
    if(!this.ctx||this.muted)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain(),t=this.ctx.currentTime;
    o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+duration);
  }
  createEngineLoopBuffer(){
    if(this.engineLoopBuffer)return this.engineLoopBuffer;
    const source=this.engineBuffer,sampleRate=source.sampleRate;
    const startFrame=Math.round(this.loopStart*sampleRate),endFrame=Math.round(this.loopEnd*sampleRate);
    const fadeFrames=Math.round(.08*sampleRate),bodyFrames=endFrame-startFrame-2*fadeFrames;
    this.engineLoopBuffer=this.ctx.createBuffer(source.numberOfChannels,bodyFrames+fadeFrames,sampleRate);
    for(let channel=0;channel<source.numberOfChannels;channel++){
      const input=source.getChannelData(channel),output=this.engineLoopBuffer.getChannelData(channel);
      output.set(input.subarray(startFrame+fadeFrames,endFrame-fadeFrames));
      for(let i=0;i<fadeFrames;i++){
        const progress=(i+1)/fadeFrames,blend=progress*progress*(3-2*progress);
        output[bodyFrames+i]=input[endFrame-fadeFrames+i]*(1-blend)+input[startFrame+i+1]*blend;
      }
    }
    return this.engineLoopBuffer;
  }
  playClip(offset=0,duration=1.2,rate=1,gain=.5){
    if(!this.ctx||!this.engineBuffer||this.muted)return;
    const t=this.ctx.currentTime,src=this.ctx.createBufferSource(),g=this.ctx.createGain(),filter=this.ctx.createBiquadFilter();
    src.buffer=this.engineBuffer;src.playbackRate.setValueAtTime(rate,t);filter.type='lowpass';filter.frequency.value=7200;
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(gain,t+.035);g.gain.setTargetAtTime(.001,t+Math.max(.08,duration-.12),.045);
    src.connect(filter);filter.connect(g);g.connect(this.master);src.start(t,Math.max(0,offset),Math.min(duration,this.engineBuffer.duration-offset));src.stop(t+duration+.05);
  }
  startup(on){
    if(!this.ctx)return;
    if(on){this.playClip(this.loopStart,1.65,.72,.55);this.startLoop(.95)}
    else{this.stopLoop();this.playClip(this.loopStart,.65,.68,.35)}
  }
  startLoop(delay=0){
    if(!this.ctx||!this.engineBuffer||this.engineSource)return;
    const t=this.ctx.currentTime+delay,src=this.ctx.createBufferSource(),gain=this.ctx.createGain(),filter=this.ctx.createBiquadFilter(),body=this.ctx.createBiquadFilter();
    src.buffer=this.createEngineLoopBuffer();src.loop=true;src.loopStart=0;src.loopEnd=src.buffer.duration;
    src.playbackRate.value=900/this.loopReferenceRpm;body.type='lowshelf';body.frequency.value=150*src.playbackRate.value;body.gain.value=0;
    filter.type='lowpass';filter.frequency.value=4200;gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.32,t+.55);
    src.connect(body);body.connect(filter);filter.connect(gain);gain.connect(this.master);src.start(t);this.engineSource=src;this.engineGain=gain;this.engineBodyFilter=body;this.engineFilter=filter;this.loopStarted=true;
  }
  stopLoop(){if(!this.engineSource)return;const t=this.ctx.currentTime;this.engineGain.gain.cancelScheduledValues(t);this.engineGain.gain.setTargetAtTime(.001,t,.055);const old=this.engineSource;setTimeout(()=>{try{old.stop()}catch{}},260);this.engineSource=null;this.engineGain=null;this.loopStarted=false}
  gearShift(direction='up',rpm=3500){
    if(!this.ctx||!this.engineBuffer||this.muted)return;
    const t=this.ctx.currentTime;
    if(this.engineSource&&this.engineGain){
      const base=Math.max(.65,Math.min(7,rpm/this.loopReferenceRpm));
      this.engineSource.playbackRate.cancelScheduledValues(t);this.engineSource.playbackRate.setValueAtTime(base,t);
      this.engineSource.playbackRate.linearRampToValueAtTime(direction==='up'?base*.76:base*1.12,t+.09);
      this.engineSource.playbackRate.linearRampToValueAtTime(base,t+.34);
      this.engineGain.gain.cancelScheduledValues(t);this.engineGain.gain.setValueAtTime(.52,t);this.engineGain.gain.linearRampToValueAtTime(.20,t+.075);this.engineGain.gain.linearRampToValueAtTime(.52,t+.28);
    }
    // A short, filtered slice of the user's own engine recording forms the shift transient.
    const clipRate=Math.max(.65,Math.min(7,rpm/this.loopReferenceRpm));
    this.playClip(this.loopStart,.24,clipRate*(direction==='up'?.9:1.1),direction==='up'?.28:.36);
  }
  indicator(active){if(active)this.tone(820,.065,'square',.025)}
  update(s){
    if(!this.ctx)return;
    if(s.shiftEvent!==this.lastShiftEvent){this.lastShiftEvent=s.shiftEvent;this.gearShift(s.shiftDirection||'up',s.rpm||3500)}
    if(!s.engineOn){if(this.engineSource)this.stopLoop();return}
    if(this.muted)return;
    if(!this.engineSource&&this.engineBuffer)this.startLoop();
    if(this.engineSource){
      const t=this.ctx.currentTime;const rpm=Math.max(850,Math.min(9000,s.rpm||900));
      const throttle=s.throttle||0;
      const neutral=s.numericGear===0;
      const rate=Math.max(.65,Math.min(7,rpm/this.loopReferenceRpm));
      this.engineSource.playbackRate.setTargetAtTime(rate,t,.12);
      this.engineBodyFilter.frequency.setTargetAtTime(150*rate,t,.14);
      this.engineBodyFilter.gain.setTargetAtTime(Math.max(0,Math.min(4,(rpm-900)/8100*4)),t,.18);
      const load=neutral?.30+throttle*.26:.30+throttle*.34+(rpm/9000)*.10;
      this.engineGain.gain.setTargetAtTime(Math.min(neutral?.56:.78,load),t,neutral?.10:.12);
      const filterFrequency=neutral?2300+throttle*2200+(rpm/9000)*500:1800+(rpm/9000)*6200;
      this.engineFilter.frequency.setTargetAtTime(filterFrequency,t,.14);
    }
    const indicatorOn=(s.hazards||s.left||s.right)&&Math.floor(performance.now()/500)%2===0;
    if(indicatorOn&&performance.now()-this.lastIndicator>480){this.tone(760,.06,'square',.025);this.lastIndicator=performance.now()}
  }
  dispose(){try{this.engineSource?.stop();this.ctx?.close()}catch{}}
}
