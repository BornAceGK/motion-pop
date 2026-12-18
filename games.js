import * as T from 'three'
import {clamp,cameraPlane} from './motion.js'
import {challenge} from './challenges.js'

let renderer
export function createGame(arena,award,live,key,tone){
  renderer??=new T.WebGLRenderer({antialias:true,alpha:true})
  arena.append(renderer.domElement)
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.1,100)
  scene.add(new T.HemisphereLight(0xffffff,0xb3a0ff,1.9))
  const sun=new T.DirectionalLight(0xfff8ec,2.3)
  sun.position.set(-4,8,5)
  scene.add(sun)
  let plane,halfWidth,halfHeight
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
    renderer.setSize(innerWidth,innerHeight)
    camera.aspect=innerWidth/innerHeight
    camera.position.z=Math.max(10,14/camera.aspect)
    camera.updateProjectionMatrix()
    halfHeight=camera.position.z*Math.tan(24*Math.PI/180)
    halfWidth=halfHeight*camera.aspect
    if(live)plane=cameraPlane(2*halfWidth,2*halfHeight,live.aspect)
  }
  resize()
  addEventListener('resize',resize)
  function pointer(x,y){
    return {x:clamp((2*x/innerWidth-1)*halfWidth/5),y:clamp((1-2*y/innerHeight)*halfHeight/3)}
  }
  function mesh(geometry,color,x,y,z,parent=scene,lit=true){
    const Material=lit?T.MeshStandardMaterial:T.MeshBasicMaterial
    const obj=new T.Mesh(geometry,new Material({color}))
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }
  const ring=(r,t,...args)=>mesh(new T.TorusGeometry(r,t,10,64),...args)
  if(key!=='pop1'){
    if(!live)scene.background=new T.Color(0x18143a)
    const play=challenge(key,{mesh,ring,award,live,tone,project:point=>plane.project(point)})
    return {dispose,pointer,update(dt,time,input){
      const cue=play(dt,time,input)
      renderer.render(scene,camera)
      return cue
    }}
  }
  const item=new T.Group(), moving=[]
  scene.add(item)
  for(let i=0;i<5;i++) mesh(new T.CylinderGeometry(1-i*.21,1-i*.21,.16,56),
    i%2?0xffffff:0xff317d,0,0,i*.1,item).rotation.x=Math.PI/2
  let glove,marker
  if(!live){
    scene.background=new T.Color(0x200f49)
    scene.fog=new T.Fog(scene.background,13,55)
    glove=new T.Group()
    scene.add(glove)
    ring(.42,.075,0x36ffff,0,0,0,glove,false)
    mesh(new T.SphereGeometry(.17,24,16),0x36ffff,0,0,0,glove,false)
    for(let i=0;i<15;i++) moving.push(ring(10,.11,i%2?0xae52ff:0x5752ff,0,0,-i*4,scene,false))
    marker=ring(1,.05,0x36ffff,0,0,0,scene,false)
  }
  const sparks=Array.from({length:18},()=>mesh(new T.BoxGeometry(.14,.14,.14),0xffdf44,0,0,0))
  let sequence=0,age=0,duration,burst=1,offsetX
  function spawn(time){
    age=0
    duration=2-time*.016
    if(live){
      const side=sequence%2===0?1:-1
      offsetX=side*(.25+Math.random()*.95)
    }else{
      marker.position.set((Math.random()*2-1)*4.7,(Math.random()*2-1)*2.5,0)
    }
    sequence++
  }
  spawn(0)
  function cameraHit(t,input){
    const center=plane.project(live.base)
    const span=live.base.width*plane.width
    const size=T.MathUtils.clamp(span*.32,.58,1)
    const x=T.MathUtils.clamp(center.x+offsetX*span,size-halfWidth,halfWidth-size)
    const y=(halfHeight+size*1.1)*(1-2*t)
    item.scale.setScalar(size)
    item.position.set(x,y,0)
    item.rotation.z=age*1.4
    return t>0 && t<1 && input.hands.some(hand=>{
      const palm=plane.project(hand)
      return Math.abs(palm.y)<=halfHeight && Math.abs(palm.x)<=halfWidth &&
        Math.hypot(palm.x-x,palm.y-y)<size+span*.1
    })
  }
  function update(dt,time,input){
    age+=dt
    burst+=dt
    sparks.forEach((p,i)=>{
      p.visible=burst<.45
      p.position.x+=dt*6*Math.sin(i*2.4)
      p.position.y+=dt*(6*Math.cos(i*2.4)-burst*8)
      p.rotation.z+=dt*6
    })
    for(const obj of moving){
      obj.position.z+=dt*4
      if(obj.position.z>5)obj.position.z-=60
    }
    const t=Math.min(1,age/duration)
    let hit
    if(live){
      hit=cameraHit(t,input)
    }else{
      const hand=input.hands[0]
      glove.position.set(hand.x*5,hand.y*3,.95)
      const {x,y}=marker.position
      marker.scale.setScalar(1.08+(1-t)*.65)
      item.position.set(x,y,0)
      item.rotation.y=.3*Math.sin(time*4)
      item.scale.setScalar(.88+.08*Math.sin(age*8))
      hit=age>.2 && Math.hypot(glove.position.x-x,glove.position.y-y)<1.32
    }
    if(hit||t===1){
      if(hit){
        burst=0
        sparks.forEach(p=>p.position.copy(item.position))
      }
      award(hit)
    }
    renderer.render(scene,camera)
    if(hit||t===1)spawn(time)
  }
  function dispose(){
    removeEventListener('resize',resize)
    scene.traverse(obj=>{if(obj.isMesh){obj.geometry.dispose();obj.material.dispose()}})
    renderer.domElement.remove()
  }
  return {update,pointer,dispose}
}
