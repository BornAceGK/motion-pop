import '@fontsource/outfit/latin-400.css'
import '@fontsource/outfit/latin-600.css'
import '@fontsource/outfit/latin-800.css'
import '@fontsource/outfit/latin-900.css'
import {createIcons,CircleHelp,Maximize,Play,Trophy,Volume2,VolumeX,X,ShieldCheck,Pause,Clock} from 'lucide'
import {poster} from './art.js'
import {batCamera} from './bat.js'
import {createGame} from './games.js'
import {controls,shoulders,loadTracker} from './motion.js'

const $=s=>document.querySelector(s)
const dialog=$('dialog'), video=$('video'), arena=$('#arena'), status=$('dialog p')
const mirror=$('#mirror'), preview=mirror.getContext('2d')
const icons=()=>createIcons({icons:{CircleHelp,Maximize,Play,Trophy,Volume2,VolumeX,X,ShieldCheck,Pause,Clock}})
const catalog=[
  ['cricket','Cricket Sixes','#ffa86a','Sweep the marked tip of your plastic bat across the red ball after it bounces.','Swipe the pointer through the red ball after the bounce.'],
  ['pop1','Target Rush','#db98ff','Catch falling targets with either hand before they reach the bottom.','Move the pointer or touch each target.'],
  ['halo','Halo Hold','#ffdb62','Lean sideways to keep your crown inside the moving halo. Hold steady to score.','Move the pointer sideways to keep the crown in the halo.'],
  ['switch','Action Shuffle','#6affba','Lean left or right, duck, or make a small jump. You can raise both hands instead of jumping.','Move the pointer left, right, down to duck, or up to jump.'],
  ['pulse','Pulse Pop','#ff8abf','Clap when the two rings meet. Spread your hands between beats.','Tap or press Space when the rings meet.'],
  ['pins','Pin Rally','#6cdfff','Lower one hand between the blue rails. Line up the ball on your palm, then swing straight up to roll.','Aim with the pointer, then click or tap to roll.']
]
let scoreKey,practiceTip,title
const scores=new Map()
let game,muted=false,audio,score,elapsed,last,frame,token=0,tracker,base,input,lastVideo,lastPose
let running=false, feedback='',until=0
function tone(frequency){
  if(muted || !globalThis.AudioContext)return
  audio??=new AudioContext()
  const osc=audio.createOscillator(), gain=audio.createGain()
  osc.frequency.value=frequency
  gain.gain.value=.1
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.22)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(audio.currentTime+.23)
}
for(const [key,name,color,instructions,practiceText] of catalog){
  try{scores.set(key,Number(localStorage.getItem(key))||0)}
  catch(error){console.warn('Scores unavailable',error);scores.set(key,0)}
  const button=document.createElement('button')
  button.textContent=name
  button.style.setProperty('--accent',color)
  button.onclick=()=>{
    scoreKey=key
    title=name
    practiceTip=practiceText
    for(const tab of $('nav').children)tab.setAttribute('aria-pressed',String(tab===button))
    $('.card').style.setProperty('--accent',color)
    $('#poster').innerHTML=poster(key,color)
    $('h1').textContent=name
    $('h1').style.color=color
    $('#instructions').textContent=instructions
    $('#best').textContent=scores.get(key)
  }
  $('nav').append(button)
}
$('nav button').click()
$('#camera').onclick=camera
$('#practice').onclick=practice
icons()
function show(title,text,actions){
  $('h2').textContent=title
  $('#info').textContent=text
  status.textContent=''
  $('#actions').replaceChildren(...actions.map(([label,fn])=>{
    const btn=document.createElement('button')
    btn.textContent=label
    btn.onclick=fn
    return btn
  }))
  if(!dialog.open)dialog.showModal()
}
function stopCamera(){
  token++
  mirror.hidden=true
  preview.clearRect(0,0,preview.canvas.width,preview.canvas.height)
  video.srcObject?.getTracks().forEach(t=>t.stop())
  video.srcObject=null
  video.onclick=null
  video.style.cursor=''
  video.hidden=true
  tracker=null
}
function stop(){
  running=false
  $('main').inert=false
  $('header').inert=false
  cancelAnimationFrame(frame)
  stopCamera()
  game?.dispose()
  game=null
  arena.hidden=true
  document.body.style.overflow=''
}
function home(){stop();dialog.close()}
$('#close').onclick=home
dialog.oncancel=home
$('#help').onclick=()=>show(title,`Clear some space and face the camera in good light. ${$('#instructions').textContent} Each round lasts 60 seconds. Practice: ${practiceTip}`,[['Got it',home]])
$('#sound').onclick=()=>{
  muted=!muted
  $('#sound').innerHTML=`<i data-lucide="${muted?'volume-x':'volume-2'}"></i>`
  $('#sound').ariaLabel=muted?'Enable sound':'Mute sound'
  icons()
  tone(660)
}
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=async()=>{
  try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}
  catch(error){show('Fullscreen unavailable',error.message,[['OK',home]])}
}
function cameraError(error){
  console.error(error)
  stop()
  show('Camera unavailable',error.name==='NotAllowedError'?'Allow camera access in your browser settings, then try again.':error.message,[['Try again',camera],['Practice without camera',practice]])
}
function readPose(now){
  if(video.readyState<2 || video.currentTime===lastVideo)return undefined
  lastVideo=video.currentTime
  lastPose=now
  if(scoreKey==='cricket')return tracker()
  return tracker.detectForVideo(video,now).landmarks[0]??null
}
function updateCamera(points){
  preview.drawImage(video,0,0,mirror.width,mirror.height)
  input=scoreKey==='cricket'?{bat:points}:controls(points,base,mirror.width/mirror.height)
}
async function camera(){
  stop()
  const id=token
  tone(440)
  show('Camera setup','Clear some space. Stand centered with your shoulders and hands in view.',[['Practice without camera',practice]])
  status.textContent='Waiting for camera permission...'
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw Error('Open the game on localhost or HTTPS in a camera-enabled browser.')
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:1280,height:720},audio:false})
    if(id!==token){stream.getTracks().forEach(t=>t.stop());return}
    video.srcObject=stream
    stream.getVideoTracks()[0].onended=()=>{
      if(id===token)cameraError(Error('The camera disconnected. Reconnect it to play.'))
    }
    video.hidden=false
    if(scoreKey==='cricket'){
      await video.play()
      if(id!==token)return
      show('Bat setup','Clear the swing area. Use a plastic bat only, no real ball. Tap the bright tape near the bat tip in the preview below.',[['Practice without camera',practice]])
      status.textContent='Choose a color unlike your clothes or room. Use short, gentle movements.'
      const calibrateBat=batCamera(video)
      video.style.cursor='crosshair'
      video.onclick=event=>{
        try{tracker=calibrateBat(event)}
        catch(error){status.textContent=error.message;return}
        video.onclick=null
        mirror.width=video.videoWidth
        mirror.height=video.videoHeight
        mirror.hidden=false
        lastPose=performance.now()
        lastVideo=-1
        updateCamera(tracker())
        start()
      }
      return
    }
    status.textContent='Starting motion tracking...'
    const [model]=await Promise.all([loadTracker(),video.play()])
    if(id!==token)return
    tracker=model
    lastVideo=-1
    let since=0
    function calibrate(now){
      if(id!==token)return
      try{
        const points=readPose(now)
        if(points!==undefined){
          const body=shoulders(points)
          if(!body || Math.abs(body.x-.5)>.12 || body.width>.32){
            since=0
            status.textContent=body?.width>.32?'Step back a little':'Center your shoulders in the frame'
          }else{
            if(!since || Math.hypot(body.x-base.x,body.y-base.y)>.035){base=body;since=now}
            status.textContent='Hold still to start...'
            if(now-since>1500){
              mirror.width=video.videoWidth
              mirror.height=video.videoHeight
              updateCamera(points)
              mirror.hidden=false
              start()
              return
            }
          }
        }
        frame=requestAnimationFrame(calibrate)
      }catch(error){cameraError(error)}
    }
    frame=requestAnimationFrame(calibrate)
  }catch(error){if(id===token)cameraError(error)}
}
function practice(){
  stop()
  input={hands:[{x:0,y:0}]}
  start()
}
function start(){
  video.hidden=true
  $('main').inert=true
  $('header').inert=true
  arena.hidden=false
  document.body.style.overflow='hidden'
  score=until=0
  elapsed=-3
  const unit=scoreKey==='cricket'?' runs':' pts'
  $('#score').textContent='0'+unit
  $('#cue').textContent=''
  $('#tip').textContent=tracker?$('#instructions').textContent:practiceTip
  try{
    game=createGame(arena,(hit,points=10)=>{
      if(hit)score+=points
      $('#score').textContent=score+unit
      feedback=hit?'+'+points:'Miss'
      until=elapsed+.38
      tone(hit?830:140)
    },tracker ? {base,aspect:mirror.width/mirror.height} : null,scoreKey,tone)
  }catch(error){
    console.error(error)
    stop()
    show('3D unavailable','Enable WebGL 2 and hardware acceleration in your browser. '+error.message,[['Back to arcade',home]])
    return
  }
  resume()
}
function resume(){
  dialog.close()
  tone(550)
  last=performance.now()
  running=true
  frame=requestAnimationFrame(tick)
}
function tick(now){
  const dt=Math.max(0,(now-last)/1000)
  last=now
  if(tracker){
    try{
      const points=readPose(now)
      if(points!==undefined)updateCamera(points)
    }catch(error){cameraError(error);return}
    const needsHand=scoreKey==='pop1'||scoreKey==='pins'
    if(!input || (needsHand && !input.hands.length) || now-lastPose>1000){
      $('output').textContent=now-lastPose>1000?'Camera stalled':input?'Show hands':'Show shoulders'
      frame=requestAnimationFrame(tick)
      return
    }
  }
  elapsed+=dt
  $('output').textContent=elapsed<0?Math.ceil(-elapsed):elapsed<until?feedback:''
  $('#clock').textContent=Math.min(60,Math.ceil(60-elapsed))+'s'
  $('#cue').textContent=game.update(elapsed<0?0:dt,Math.max(elapsed,0),input)??''
  input.tap=false
  if(elapsed<60){frame=requestAnimationFrame(tick);return}
  const replay=tracker?camera:practice
  stop()
  const best=score>scores.get(scoreKey)
  show(best?'New best!':'Time’s up!',`${title}  ·  ${score} ${scoreKey==='cricket'?'runs':'points'}`,[['Play again',replay],['Back to arcade',home]])
  if(best){
    scores.set(scoreKey,score)
    $('#best').textContent=score
    try{localStorage.setItem(scoreKey,score)}
    catch(error){console.warn(error);status.textContent='Score saved for this session only.'}
  }
}
function pause(){
  if(!running)return
  running=false
  cancelAnimationFrame(frame)
  show('Paused',tracker?'Camera is still on. Exit to turn it off.':practiceTip,[['Resume',resume],['Back to arcade',home]])
}
$('#pause').onclick=pause
document.onvisibilitychange=()=>{if(document.hidden)pause()}
window.addEventListener('pagehide',home)
window.onkeydown=e=>{
  if(running && e.code==='Escape'){e.preventDefault();pause()}
  if(running && !tracker && e.code==='Space' && !e.repeat){e.preventDefault();input.tap=true}
}
arena.onpointermove=arena.onpointerdown=e=>{
  if(!running || tracker || e.target.closest('button'))return
  const hand=game.pointer(e.clientX,e.clientY)
  input.hands=[hand]
  if(e.type==='pointerdown')input.tap=true
}
