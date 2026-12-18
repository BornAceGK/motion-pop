import * as T from 'three'
import {clamp} from './motion.js'

export function challenge(key,{mesh,ring,award,live,tone,project}){
  const base=live?.base
  const lean=input=>live?clamp((base.x-input.body.x)/(.65*base.width)):input.hands[0].x
  const hoop=(radius,color)=>ring(radius,.09,color,0,0,0,undefined,false)
  const orb=(radius,color,x,y)=>mesh(new T.SphereGeometry(radius,24,16),color,x,y,0)
  let held=0
  if(key==='cricket'){
    const ball=orb(.36,0xe31a40,0,3)
    ring(.356,.022,0xffffff,0,0,0,ball,false).rotation.y=1.2
    const tip=hoop(.32,0xbbff46)
    for(const x of [-.32,0,.32])mesh(new T.CylinderGeometry(.05,.05,1.25),0xffcf75,x,-2.45,0)
    mesh(new T.BoxGeometry(.8,.07,.1),0xffcf75,0,-1.8,0)
    let age=0,previous=null,shot=0,direction=1,side=1
    return (dt,time,input)=>{
      const point=live?input.bat && project(input.bat):{x:input.hands[0].x*5,y:input.hands[0].y*3}
      tip.visible=!!point
      if(!point){previous=null;return 'Show the bat marker'}
      tip.position.set(point.x,point.y,0)
      ball.rotation.z=time*5
      if(shot){
        ball.position.x+=direction*dt*8
        ball.position.y+=dt*(13-10*shot)
        shot+=dt
        if(shot>.85){shot=age=0;side*=-1}
        previous=null
        return 'Boundary!'
      }
      age+=dt
      const t=age/(1.25-time*.006)
      const bounce=t-1
      const x=side*1.6*(2-t)
      const y=t<1?3-5*t*t:-2+8*bounce*(1-bounce)
      ball.position.set(x,y,0)
      if(t>=2){
        award(false)
        age=0
        side*=-1
        previous=null
        return 'Bowled!'
      }
      if(t>=1 && previous && dt>0){
        // Sweep between samples so a moving marker can cross the ball between frames.
        const dx=point.x-previous.x,dy=point.y-previous.y
        const length2=dx*dx+dy*dy
        if(length2>.0025 && length2<16){
          const u=T.MathUtils.clamp(((x-previous.x)*dx+(y-previous.y)*dy)/length2,0,1)
          const gap=Math.hypot(previous.x+u*dx-x,previous.y+u*dy-y)
          if(gap<.68){
            const runs=gap<.36?6:4
            award(true,runs)
            direction=dx<0?-1:1
            shot=.001
            return runs===6?'Six!':'Four!'
          }
        }
      }
      previous=point
      return t<1?'Watch the bounce':'Hit now!'
    }
  }
  if(key==='halo'){
    const halo=hoop(1.08,0xffda42)
    const crown=mesh(new T.CylinderGeometry(.6,.45,.36,12),0xffba18,0,0,0)
    for(let i=-1;i<=1;i++)mesh(new T.ConeGeometry(.21,i?.46:.72,8),0xffda40,i*.37,.32,0,crown)
    return (dt,time,input)=>{
      halo.position.x=3*Math.sin(time*(.7+.006*time))
      crown.position.x=lean(input)*4
      const inside=Math.abs(crown.position.x-halo.position.x)<.84
      halo.material.color.setHex(inside?0x65ffab:0xffda42)
      held=inside?held+dt:0
      if(held>=.45){award(true);held=0}
      return inside?'Hold steady':crown.position.x<halo.position.x?'Lean right':'Lean left'
    }
  }
  if(key==='switch'){
    const names=['Lean left','Lean right','Duck','Jump or hands up']
    const pad=hoop(1.25,0x65ffab)
    const cursor=orb(.34,0xffcf42,0,0)
    let command=0,age=0
    return (dt,time,input)=>{
      const rise=live?(base.y-input.body.y)/(base.width*live.aspect):input.hands[0].y
      const handsUp=live && input.hands.length===2 && input.hands.every(h=>h.y<input.body.y-.05)
      const jump=live && rise>.18
      const duck=live?input.duck:rise<-.55
      const up=!duck && (live?jump || handsUp:rise>.55)
      const y=live?clamp(rise/(rise>0?.18:.24)):clamp(rise/.55)
      const x=lean(input)
      const match=[x<-.5,x>.5,duck,up][command]
      cursor.position.set(x*3,up?1.6:y*1.6,0)
      pad.position.set([-3,3,0,0][command],[0,0,-1.6,1.6][command],0)
      pad.material.color.setHex(match?0x65ffab:0xff947d)
      held=match?held+dt:0
      age+=dt
      const limit=3.6-time*.022
      const success=held>=.32 || (command===3 && jump && dt>0)
      if(success || age>=limit){
        award(success)
        command=(command+1+Math.floor(Math.random()*3))%4
        held=age=0
      }
      return `${names[command]} · ${Math.ceil(limit-age)}`
    }
  }
  if(key==='pulse'){
    const fixed=hoop(1,0xff68ba),pulse=hoop(1,0x69eaff)
    let beat=1.2,armed=false,scored=false,note=0
    const melody=[262,330,392,523,440,392,330,294]
    return (dt,time,input)=>{
      const [a,b]=input.hands
      let clap=input.tap
      if(live && a && b){
        const gap=Math.hypot(a.x-b.x,(a.y-b.y)/live.aspect)/base.width
        if(gap>.7)armed=true
        clap=armed && gap<.38
        if(clap)armed=false
      }
      if(time>beat+.22){
        if(!scored)award(false)
        beat+=1.2
        scored=false
      }
      if(time>=beat-.6 && note%2===0)tone(melody[note++%8])
      if(time>=beat && note%2===1)tone(melody[note++%8]*2)
      const near=Math.abs(beat-time)<=.22
      if(near && clap && !scored){award(true);scored=true}
      pulse.scale.setScalar(Math.max(.5,1+2*(beat-time)))
      fixed.material.color.setHex(scored?0x73ffac:0xff68ba)
      return near?'Clap!':live && (!a || !b)?'Show both hands':'Spread hands'
    }
  }
  if(key!=='pins')throw Error(`Unknown game: ${key}`)
  const ball=orb(.48,0x5284ff,0,-2.5)
  for(const side of [-1,1])mesh(new T.BoxGeometry(.09,5.7,.09),0x6cdfff,side*3.65,0,0)
  const pins=Array.from({length:7},(_,i)=>{
    const pin=mesh(new T.CylinderGeometry(.16,.29,.8,16),0xffffff,i-3,1.7,0)
    orbHead(pin)
    return pin
  })
  function orbHead(pin){
    mesh(new T.SphereGeometry(.2,16,12),0xffffff,0,.52,0,pin)
    mesh(new T.CylinderGeometry(.2,.2,.1,16),0xff2266,0,.3,0,pin)
  }
  let flight=0,aim=0,releaseY=-2.5,activeSide
  return (dt,time,input)=>{
    if(flight>0){
      flight+=dt
      ball.position.y=T.MathUtils.lerp(releaseY,1.34,Math.min(1,flight/.64))
      ball.rotation.x=-flight*12
      if(flight>=.64){
        const knocked=pins.filter(pin=>pin.visible && Math.abs(pin.position.x-aim)<.85)
        knocked.forEach(pin=>pin.visible=false)
        const clear=pins.every(pin=>!pin.visible)
        award(knocked.length>0,10*knocked.length+(clear?30:0))
        if(clear)pins.forEach(pin=>pin.visible=true)
        flight=0
      }
      return 'Rolling'
    }
    let roll=input.tap, y=-2.5
    if(live){
      const height=hand=>(input.body.y-hand.y)/(base.width*live.aspect)
      let hand=input.hands.find(h=>h.side===activeSide)
      if(!hand){
        hand=input.hands.filter(h=>height(h)<-.22 && Math.abs(project(h).x)<=3.4)
          .sort((a,b)=>height(b)-height(a))[0]
        activeSide=hand?.side
      }
      ball.visible=!!hand
      if(!hand)return 'Lower one hand inside the lane'
      const palm=project(hand)
      aim=palm.x
      y=palm.y
      if(Math.abs(aim)>3.4){
        activeSide=undefined
        ball.position.set(aim,y,0)
        return 'Move inside the lane'
      }
      roll=height(hand)>.06
    }else aim=input.hands[0].x*3.4
    ball.position.set(aim,y,0)
    if(roll && dt>0){
      flight=.001
      releaseY=Math.min(y,1.34)
      ball.position.y=releaseY
      activeSide=undefined
      return 'Rolling'
    }
    return live?'Swing up':'Tap to roll'
  }
}
