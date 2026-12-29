// Distances in metres, time in seconds. Replay measurements and map scale:
// https://github.com/tjpatel04/landed/blob/main/src/lib/model-data.json
const mapWidth=2048/0.68129;
// Effective map speeds calibrated against the eastbound NovaCalc line.
// This adjusts the pixel-to-time relationship, not landscape elevations.
const busSpeed=72.5;
const diveForward=17.35;
// Steady glide speed measured from replay positions and elapsed time.
const forward=18;
const busHeight=796.3;
const gravity=28;
const glideSink=5;
const deployHeight=100;
// Effective flare height and initial cut speed from the observed
// roughly 0.6 s flare and 2 s descent from ~80 m.
const reopenHeight=12;
const cutSink=11;

// After an opening, integrate the speed-dependent braking until steady glide.
function braking(speed){
  const duration=Math.log((speed+7.2/2.39)/(glideSink+7.2/2.39))/2.39;
  const drop=(speed-glideSink-7.2*duration)/2.39;
  return {duration,drop,extra:drop-duration*glideSink};
}
function descent(height,start,limit){
  const peak=Math.min(limit,Math.sqrt(start*start+2*gravity*height));
  const ramp=(peak-start)/gravity;
  const remaining=Math.max(0,height-ramp*(peak+start)/2);
  return {time:ramp+remaining/peak,peak};
}
function finalGlide(height,speed){
  const slow=braking(speed);
  if(height>=slow.drop) return (height-slow.extra)/glideSink;
  let low=0, high=slow.duration;
  for(let i=0;i<10;i++){
    const t=(low+high)/2;
    const drop=(speed+7.2/2.39)*(1-Math.exp(-2.39*t))/2.39-7.2*t/2.39;
    if(drop<height) low=t;
    else high=t;
  }
  return high;
}

// Find the dive pitch that covers the desired distance. Long approaches
// spend the excess flight time gliding before the final dive.
function approach(distance,height){
  const fullTime=height/43.8+43.8/(2*gravity);
  const diveReach=diveForward*(fullTime-diveForward/(2*gravity));
  if(distance>=diveReach){
    const early=(distance-diveReach)/(forward-diveForward*glideSink/43.8);
    const diveTime=fullTime-early*glideSink/43.8;
    if(diveTime<43.8/gravity) return null;
    return {time:early+diveTime,early,sink:43.8,speed:diveForward};
  }
  let low=0, high=diveForward;
  for(let i=0;i<10;i++){
    const speed=(low+high)/2;
    const fraction=(speed/diveForward)**2;
    const sink=Math.sqrt(3600-(3600-43.8**2)*fraction*(0.959+0.041*fraction));
    const time=height/sink+sink/(2*gravity);
    if(speed*(time-speed/(2*gravity))<distance) low=speed;
    else high=speed;
  }
  const fraction=(high/diveForward)**2;
  const sink=Math.sqrt(3600-(3600-43.8**2)*fraction*(0.959+0.041*fraction));
  return {time:height/sink+sink/(2*gravity),sink,early:0,speed:high};
}

function calculateRoute(a,b,target,allowCuts){
  const ground=elevation(target.lng,target.lat);
  if(ground===null) return {};
  const dx=b.lng-a.lng, dy=b.lat-a.lat;
  const length=Math.hypot(dx,dy);
  let normal,cut;
  function evaluate(along,withCut){
    const wait=along/busSpeed;
    const jump={lng:a.lng+dx*along/length,lat:a.lat+dy*along/length};
    const distance=Math.hypot(jump.lng-target.lng,jump.lat-target.lat);
    const ux=(jump.lng-target.lng)/(distance||1);
    const uy=(jump.lat-target.lat)/(distance||1);
    const at=d=>({lng:target.lng+ux*d,lat:target.lat+uy*d});
    const terrain=d=>elevation(target.lng+ux*d,target.lat+uy*d);
    const current=withCut?cut:normal;
    if(current && wait+distance/forward>=current.total) return;
    // Search from the target back toward the bus for an opening that
    // leaves enough time to reach the target at full forward speed.
    let best;
    const limit=Math.min(distance,withCut?240:1100);
    for(let d=Math.min(limit,withCut?42:8);d<=limit;){
      const z=terrain(d);
      if(z===null) break;
      const open=z+deployHeight;
      const dive=approach(distance-d,busHeight-open);
      if(!dive) break;
      const brake=braking(dive.sink);
      const steeringLoss=(forward-dive.speed)**2/(2*18.54);
      let hold=(open-ground-brake.extra)/glideSink;
      let fall=0,last=0;
      if(withCut){
        hold=2.01;
        let cutZ=open-brake.extra-glideSink*hold;
        // Use landing elevation for the short automatic flare. Iterate
        // the hold duration because cutting lower shortens the fall.
        const reopenZ=ground+reopenHeight;
        for(let i=0;i<5;i++){
          const drop=cutZ-reopenZ;
          if(drop<=0) break;
          const free=descent(drop,cutSink,40);
          fall=free.time;
          last=finalGlide(Math.max(0,reopenZ-ground),free.peak);
          if(i<4){
            hold=Math.max(2.01,(d+steeringLoss)/forward-fall-last);
            cutZ=open-brake.extra-glideSink*hold;
          }
        }
        if(cutZ<=reopenZ || !last || !fall) hold=-1;
        const below=terrain(Math.min(d,(last+fall)*forward));
        const cutHeight=cutZ-below;
        if(cutHeight<=reopenHeight || cutHeight>100) hold=-1;
      }
      const finish=hold+fall+last;
      const spare=finish*forward-steeringLoss-d;
      const total=wait+dive.time+finish;
      // At full forward speed many opening locations have the same
      // arrival time. Choose the least time spent holding the glider.
      const score=total+(withCut?0.025*hold:0);
      if(hold>0 && spare>=-0.05 && (!current || total<current.total+0.15) && (!best || score<best.score)){
        const speed=Math.min((d+steeringLoss)/finish,d/(last+fall||finish));
        let clear=true;
        // Reject early auto-deployments over ridges and intersecting glides.
        for(let s=d+4;s<Math.min(distance,d+190);s+=4){
          const ridge=terrain(s);
          if(ridge!==null && ridge>z+(s-d)*dive.sink/Math.max(1,dive.speed)+1){clear=false;break;}
        }
        for(let s=4;clear && s<d;s+=4){
          const h=terrain(s);
          const t=s/speed;
          let altitude=ground+t*glideSink;
          if(withCut && t<last) altitude=ground+(reopenHeight*t/last);
          else if(withCut && t<last+fall){
            const elapsed=last+fall-t;
            const ramp=Math.min(elapsed,(40-cutSink)/gravity);
            altitude=open-brake.extra-hold*glideSink-ramp*(cutSink+14*ramp)-40*(elapsed-ramp);
            if(h!==null && s>last*speed+8 && altitude<h+reopenHeight-2) clear=false;
          }else altitude=open-brake.extra-(finish-t)*glideSink;
          if(h===null || altitude<h-0.5) clear=false;
        }
        if(clear && speed>0){
          best={jump,wait,score,total,distance,ground,open:at(d),openTime:wait+dive.time,
            early:dive.early,resume:at(Math.max(d,distance-forward*dive.early)),
            cut:withCut?at(speed*(fall+last)):null,cutTime:total-fall-last,
            cutHeight:open-brake.extra-hold*glideSink-terrain(speed*(fall+last)),reopen:at(speed*last),reopenTime:total-last};
        }
      }
      if(d===limit) break;
      d=Math.min(limit,d+(withCut?2:6));
    }
    if(best && (!current || best.total<current.total)){
      if(withCut) cut=best;
      else normal=best;
    }
  }
  // Coarse bus samples followed by a local metre-scale search.
  for(const withCut of allowCuts?[false,true]:[false]){
    const count=Math.ceil(length/25);
    for(let i=0;i<=count;i++) evaluate(i*length/count,withCut);
    const winner=withCut?cut:normal;
    if(!winner) continue;
    const centre=winner.wait*busSpeed;
    for(let s=Math.max(0,centre-25);s<=Math.min(length,centre+25);s+=2) evaluate(s,withCut);
  }

  return {normal,cut};
}
