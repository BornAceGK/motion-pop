// Compare hue independently of brightness so the tape can move into shadow.
function hue(data,i){
  const r=data[i],g=data[i+1],b=data[i+2]
  const peak=Math.max(r,g,b),range=peak-Math.min(r,g,b)
  if(range<42 || range<peak*.36)return -1
  const sector=peak===r?(g-b)/range:peak===g?2+(b-r)/range:4+(r-g)/range
  return (sector+6)%6
}

export function markerTracker(frame,x,y){
  const {width:w,height:h}=frame
  const target=hue(frame.data,4*(y*w+x))
  if(target<0)throw Error('Choose a brighter, more saturated patch of tape.')
  const mask=new Uint8Array(w*h),queue=new Int32Array(w*h)
  let previous={x:(x+.5)/w,y:(y+.5)/h}
  return ({data})=>{
    for(let i=0;i<mask.length;i++){
      const value=hue(data,4*i),delta=Math.abs(value-target)
      mask[i]=value>=0 && (delta<.27 || delta>5.73)
    }
    // Keep separate patches separate, even when the room contains similar colors.
    let best=null,bestScore=0
    for(let i=0;i<mask.length;i++){
      if(!mask[i])continue
      let count=0,sx=0,sy=0
      function add(index){
        if(mask[index]){mask[index]=0;queue[count++]=index}
      }
      add(i)
      for(let j=0;j<count;j++){
        const p=queue[j],col=p%w
        sx+=col+.5
        sy+=Math.floor(p/w)+.5
        if(col>0)add(p-1)
        if(col<w-1)add(p+1)
        add(p-w)
        add(p+w)
      }
      if(count<8 || count>w*h*.15)continue
      const point={x:sx/count/w,y:sy/count/h}
      const distance=Math.hypot(point.x-previous.x,point.y-previous.y)
      const score=Math.sqrt(count)/(.04+distance)
      if(score>bestScore){bestScore=score;best=point}
    }
    if(best)previous=best
    return best
  }
}

export function batCamera(video){
  const canvas=document.createElement('canvas')
  canvas.width=320
  canvas.height=Math.round(320*video.videoHeight/video.videoWidth)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  function frame(){
    ctx.drawImage(video,0,0,canvas.width,canvas.height)
    return ctx.getImageData(0,0,canvas.width,canvas.height)
  }
  return event=>{
    const rect=video.getBoundingClientRect()
    const scale=Math.min(rect.width/canvas.width,rect.height/canvas.height)
    const x=Math.floor(canvas.width/2-(event.clientX-rect.left-rect.width/2)/scale)
    const y=Math.floor(canvas.height/2+(event.clientY-rect.top-rect.height/2)/scale)
    if(x<0 || y<0 || x>=canvas.width || y>=canvas.height)throw Error('Tap the tape inside the picture.')
    const sample=frame(),find=markerTracker(sample,x,y)
    const point=find(sample)
    if(!point || Math.hypot(point.x-x/canvas.width,point.y-y/canvas.height)>.15)
      throw Error('Use a wider strip of bright tape in a color not found in the background.')
    return ()=>find(frame())
  }
}
