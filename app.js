const get = id => document.getElementById(id);
const size = mapWidth;
const bounds = [[0,0],[size,size]];
const map = L.map('map', {
  crs:L.CRS.Simple, doubleClickZoom:false, minZoom:-5, maxZoom:3, zoomSnap:0,
  maxBounds:bounds, maxBoundsViscosity:1, attributionControl:false
});
L.imageOverlay('https://fortnite-api.com/images/map_en.png',bounds).addTo(map);
function fit(){
  map.invalidateSize();
  map.setMinZoom(-5);
  map.fitBounds(bounds,{animate:false});
  map.setMinZoom(map.getZoom());
}
fit();
new ResizeObserver(fit).observe(get('map'));
const blue='#63d9ff', lime='#c4ff48', orange='#ffac48', pink='#ff6299';
map.createPane("recommendations").style.zIndex=625;
const lines=L.layerGroup().addTo(map);
let start, end, target;
function marker(label,color,point){
  const icon=L.divIcon({className:'pin',iconSize:[32,32],html:label});
  const pin=L.marker(point,{icon,draggable:true,title:label}).addTo(map);
  pin.getElement().style.background=color;
  pin.on('drag',()=>{
    pin.setLatLng(clamp(pin.getLatLng()));

    draw();
  });
  return pin;
}

function clamp(p){
  const limit=n=>Math.max(0,Math.min(size,n));
  return L.latLng(limit(p.lat),limit(p.lng));
}
const gold='#ffe251', violet='#ac90ff';
function itinerary(plan,destination){
  const steps=[{point:plan.jump,label:'Jump',time:plan.wait,color:lime}];
  if(plan.early>0.1){
    steps[0].label='Jump & glide';
    steps.push({point:plan.resume,label:'Start diving',time:plan.wait+plan.early,color:blue});
  }
  steps.push({point:plan.open,label:'Glider opens',time:plan.openTime,color:orange});
  if(plan.cut){
    steps.push({point:plan.cut,label:'Cut glider',time:plan.cutTime,color:gold});
    steps.push({point:plan.reopen,label:'Auto reopen',time:plan.reopenTime,color:violet});
  }
  steps.push({point:destination,label:'Land',time:plan.total,color:pink});
  return steps;
}
function path(a,b,color,dashed=false){
  const options={interactive:false,dashArray:dashed?'10 9':null};
  L.polyline([a,b],{...options,color:'#061323',weight:7}).addTo(lines);
  L.polyline([a,b],{...options,color,weight:4}).addTo(lines);
}
function dot(point,color,label){
  L.circleMarker(point,{pane:"recommendations",interactive:false,radius:8,color:'#111827',weight:3,fillColor:color,fillOpacity:1})
    .bindTooltip(label).addTo(lines);
}
const steps=get('steps');
let terrainStatus = 'Loading terrain…';
function draw(){
  lines.clearLayers();
  get('reset').hidden=!start;
  get('zoom').hidden=!target;
  if(!start || !end){
    steps.textContent=start?'Tap the bus end':'Tap the bus start';
    return;
  }
  const a=start.getLatLng(), b=end.getLatLng();
  path(a,b,blue,true);
  if(map.distance(a,b)<=10){
    steps.textContent='Drag A and B farther apart';
    return;
  }
  if(!target){
    steps.textContent='Tap your landing spot';
    return;
  }
  if (!terrainGrid) {
    steps.textContent = terrainStatus;
    return;
  }
  const destination=target.getLatLng();
  const {normal,cut}=calculateRoute(a,b,destination,true);
  const result=cut && (!normal || cut.total<normal.total+0.15) ? cut : normal;
  if(!result){
    steps.textContent='No clear route. Move your pin.';
    return;
  }
  const points=itinerary(result,destination);
  steps.replaceChildren();
  for(const [index,step] of points.entries()){
    if(index<points.length-1){
      path(step.point,points[index+1].point,step.color);
      dot(step.point,step.color,step.label);
    }
    const item=document.createElement('span');
    item.textContent=step.label;
    const time=document.createElement('b');
    time.style.color=step.color;
    time.textContent=step.time.toFixed(1)+'s';
    item.append(time);
    steps.append(item);
  }
  const hint=document.createElement('small');
  hint.textContent='Estimates from A';
  if(result.cut) hint.textContent+=' · Cut '+Math.round(map.distance(result.cut,destination))+' m before target';
  steps.append(hint);
}
get('dismiss').onclick=()=>get('hello').hidden=true;
get('zoom').onclick=()=>{
  if(map.getZoom()>map.getMinZoom()+0.1) fit();
  else map.setView(target.getLatLng(),Math.min(3,Math.log2(Math.min(map.getSize().x,map.getSize().y)/240)),{animate:false});
};
map.on('zoomend',()=>{
  get('zoom').textContent=map.getZoom()>map.getMinZoom()+0.1?'Full map':'Zoom in';
});
map.on('click',({latlng})=>{
  if(!L.latLngBounds(bounds).contains(latlng)) return;
  get('hello').hidden=true;
  if(!start) start=marker('A',blue,latlng);
  else if(!end) end=marker('B',blue,latlng);
  else if(!target) target=marker('T',pink,latlng);
  else target.setLatLng(latlng);
  draw();
});
get('reset').onclick=()=>{
  for(const pin of [start,end,target]) pin?.remove();
  start=end=target=null;
  fit();
  draw();
};
// Comparison links use fractions of the square map, measured from top left.
const positions=new URLSearchParams(location.search).get('route')?.split(',').map(Number);
if(positions?.length===6 && positions.every(n=>Number.isFinite(n) && n>=0 && n<=1)){
  const position=i=>[(1-positions[i+1])*size,positions[i]*size];
  start=marker('A',blue,position(0));
  end=marker('B',blue,position(2));
  target=marker('T',pink,position(4));

}
draw();
loadTerrain().then(draw, () => {
  terrainStatus = 'Terrain unavailable. Reload to retry.';
  draw();
});
