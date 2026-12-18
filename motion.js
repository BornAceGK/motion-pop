export const clamp = n => Math.max(-1, Math.min(1,n))

export function shoulders(points) {
  if (!points || [11,12].some(i => points[i].visibility < .6)) return null
  const a=points[11], b=points[12], width=Math.abs(a.x-b.x)
  if(width<.07) return null
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,width}
}

export function controls(points,base,aspect) {
  const body=shoulders(points)
  if(!body) return null
  const height=base.width*aspect
  const hands=[15,16].filter(i=>points[i].visibility>.45).map(i=>{
    const wrist=points[i],finger=points[i+4]
    const palm=finger?.visibility>.45
      ? {x:(wrist.x+finger.x)/2,y:(wrist.y+finger.y)/2}
      : wrist
    return {...palm,side:i}
  })
  return {body,duck:body.y-base.y>height*.24,hands}
}

// Match the centered object-fit:cover crop in the mirrored camera layer.
export function cameraPlane(width,height,aspect){
  const w=Math.max(width,height*aspect), h=w/aspect
  return {
    width:w,
    project:point=>({x:(.5-point.x)*w,y:(.5-point.y)*h})
  }
}

let tracker
export async function loadTracker() {
  if(!tracker){
    const {FilesetResolver,PoseLandmarker}=await import('@mediapipe/tasks-vision')
    const base=import.meta.env.BASE_URL
    const files=await FilesetResolver.forVisionTasks(`${base}wasm`)
    tracker=await PoseLandmarker.createFromOptions(files,{
      baseOptions:{modelAssetPath:`${base}pose.task`},runningMode:'VIDEO',numPoses:1
    })
  }
  return tracker
}
