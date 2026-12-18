import test from 'node:test'
import assert from 'node:assert/strict'
import {controls,shoulders,cameraPlane} from './motion.js'
import {challenge} from './challenges.js'
import {markerTracker} from './bat.js'

test('bat tracker follows colored tape through lighting changes and reports loss',()=>{
  function frame(x,brightness){
    const data=new Uint8ClampedArray(40*20*4)
    for(let row=8;row<12;row++)for(let col=x;col<x+4;col++)data[4*(row*40+col)+1]=brightness
    return {width:40,height:20,data}
  }
  const find=markerTracker(frame(4,255),5,9)
  assert.deepEqual(find(frame(18,140)),{x:.5,y:.5})
  assert.equal(find(frame(18,0)),null)
  assert.throws(()=>markerTracker(frame(4,255),20,9),/brighter/)
})

test('cricket scores a swing across the bounced ball once, not stationary contact',()=>{
  const results=[]
  const mesh=()=>({position:{set(){}},rotation:{}})
  const play=challenge('cricket',{live:{},mesh,ring:mesh,project:p=>p,award:(_,runs)=>results.push(runs)})
  const swing=x=>({bat:{x,y:0}})
  play(1.8,1.8,swing(.8))
  play(.02,1.82,swing(.8))
  assert.deepEqual(results,[])
  play(.02,1.84,swing(-.4))
  play(.02,1.86,swing(2))
  play(.02,1.88,swing(-.4))
  assert.deepEqual(results,[6])
})

function pose(x=.5,y=.4){
  const points=[]
  points[11]={x:x-.1,y,visibility:1}
  points[12]={x:x+.1,y,visibility:1}
  points[15]={x:.2,y:.1,visibility:1}
  points[16]={x:.8,y:.8,visibility:1}
  return points
}
const base=shoulders(pose())
test('Pin Rally follows the selected palm through a crop change and locks aim at release',()=>{
  let plane=cameraPlane(16,9,4/3)
  const objects=[]
  const mesh=(_,color,x,y,z)=>{
    const obj={visible:true,rotation:{},position:{x,y,z,set(x,y,z){Object.assign(this,{x,y,z})}}}
    objects.push(obj)
    return obj
  }
  const play=challenge('pins',{mesh,live:{base,aspect:4/3},project:p=>plane.project(p)})
  const ball=objects[0]
  const hand={x:.375,y:.625,side:15}
  const input={body:base,hands:[hand]}
  play(.03,0,input)
  assert.deepEqual([ball.position.x,ball.position.y],[2,-1.5])
  plane=cameraPlane(6,12,4/3)
  input.hands.unshift({x:.625,y:.48,side:16})
  Object.assign(hand,{x:.4375,y:.75})
  play(.03,.03,input)
  assert.deepEqual([ball.position.x,ball.position.y],[1,-3])
  input.body={...base,y:.5}
  hand.y=.45
  play(.03,.06,input)
  hand.x=.625
  play(.1,.16,input)
  assert.equal(ball.position.x,1)
  assert.ok(ball.position.y>.6 && ball.position.y<1.34)
})
test('Action Shuffle follows a jump, landing and crouch without wrist tracking',()=>{
  const aspect=4/3
  let y
  const play=challenge('switch',{
    live:{base,aspect},
    mesh:()=>({position:{set(_,height){y=height}}}),
    ring:()=>({position:{set(){}},material:{color:{setHex(){}}}})
  })
  function heightAt(height){
    const points=pose(.5,height)
    points[15].visibility=points[16].visibility=0
    play(.03,0,controls(points,base,aspect))
    return y
  }
  const rising=heightAt(.38)
  assert.ok(rising>0 && rising<heightAt(.33))
  assert.equal(heightAt(.4),0)
  const lowering=heightAt(.43)
  assert.ok(lowering<0 && lowering>heightAt(.5))
})
test('mirrored contacts match the visible image after horizontal and vertical cropping',()=>{
  const portrait=cameraPlane(6,12,4/3)
  const wide=cameraPlane(16,9,4/3)
  assert.deepEqual(portrait.project({x:.375,y:.25}),{x:2,y:3})
  assert.deepEqual(wide.project({x:.625,y:.75}),{x:-2,y:-3})
})
test('contact follows the palm when the index finger is tracked',()=>{
  const points=pose()
  points[19]={x:.3,y:.2,visibility:1}
  const {hands}=controls(points,base,4/3)
  assert.equal(hands[0].x,.25)
  assert.deepEqual(hands[1],{...points[16],side:16})
})
test('lean and duck are independent relative to calibration',()=>{
  const lean=controls(pose(.66),base,4/3)
  assert.ok(lean.body.x>base.x)
  assert.equal(lean.duck,false)
  const duck=controls(pose(.5,.5),base,4/3)
  assert.equal(duck.body.x,base.x)
  assert.equal(duck.duck,true)
})
test('ignores occluded hands and stops tracking on shoulder loss',()=>{
  const points=pose()
  points[15].visibility=.1
  assert.equal(controls(points,base,4/3).hands.length,1)
  points[12].visibility=.1
  assert.equal(controls(points,base,4/3),null)
  assert.equal(controls(null,base,4/3),null)
})
