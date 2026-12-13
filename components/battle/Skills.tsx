import {useGame} from "@/lib/game/store"
import {useEffect,useState,useRef} from "react"
import type {Question} from "@/lib/game/session"
import {speak,stopSpeech,playWord} from "@/lib/audio/speech"
import {canListen,listenOnce} from "@/lib/audio/listen"
import {matchWord,matchSentence} from "@/lib/audio/match"
import {sfx} from "@/lib/audio/sfx"

type Props={question:Question;little:boolean;hint:number;answer:(ok:boolean)=>void}
export function say(text:string,lang:"en"|"zh"="en"){return speak([{text,lang}])}
export function promptFor(q:Question){
 if(q.kind==="listen")return playWord(q.word)
 return say(q.kind==="bubble"?q.say:q.kind==="talk"?q.dialog.q:q.sentence??q.word.say??q.word.en)
}
export function SpeakSkill({q,answer,little}:Pick<Props,"answer"|"little">&{q:Extract<Question,{kind:"speak"}>}){
 const {save}=useGame()
 const [mode,set]=useState("ready"),[tries,retry]=useState(0)
 const alive=useRef(false)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 async function record(){
  stopSpeech();set("listening")
  if(!save.profile.speechConsent||!canListen()||tries>=2){await new Promise(r=>setTimeout(r,3000));if(alive.current)set("parent");return}
  const result=await listenOnce()
  if(!alive.current)return
  if(result.ok&&(q.sentence?matchSentence(result.alts,q.sentence):matchWord(result.alts,q.word))){set("done");answer(true);return}
  if(!canListen()||tries>=1||(!result.ok&&['network','not-allowed','service-not-allowed','audio-capture'].includes(result.error))){set("parent");return}
  retry(tries+1);set("ready");say("再大声一点点","zh")
 }
 return <><strong>{q.word.big||q.word.emoji} {q.sentence||(!little&&q.word.en)}</strong>
 {mode==="parent"?<><p>请爸爸妈妈听孩子说完再点（家长确认模式）</p><button onClick={()=>answer(true)}>👍 说对啦</button><button onClick={()=>{promptFor(q);set("ready")}}>🔁 再听一遍</button></>:<button aria-label="跟我说" disabled={mode!=="ready"} onClick={record}>{mode==="listening"?<span className="wave">〽️ 正在听…</span>:"🎤 跟我说"}</button>}</>
}
export function Skills({question:q,little,hint,answer}:Props){
 const [picked,pick]=useState(-1)
 useEffect(()=>{if(q.kind!=="speak"||little)promptFor(q)},[q,little])
 function choice(i:number,label:string,ok:boolean,text?:string){
  return <button key={i} className={(hint===2&&ok?"shine ":"")+(q.kind==="bubble"?"orb":"")} aria-pressed={picked===i}
    disabled={hint===2&&!ok} style={{opacity:hint&&!ok?.45:1}}
    onClick={()=>{if(text&&little&&picked!==i){pick(i);say(text);return}if(q.kind==="bubble")sfx.pop();answer(ok)}}>{label}</button>
 }
 return <><button aria-label="再听" onClick={()=>promptFor(q)}>🔊</button>
 {q.kind==="speak"?<SpeakSkill q={q} answer={answer} little={little}/>:
 q.kind==="listen"?q.options.map((o,i)=>choice(i,(o.big||o.emoji)+(little?"":" "+o.en),o.id===q.word.id)):
 q.kind==="bubble"?q.options.map((o,i)=>choice(i,o,o===q.target)):
 <><p>{q.dialog.show} {little?"点两次选答案":q.dialog.q}</p>{q.options.map((o,i)=>choice(i,o.emoji+(little?"":" "+o.text),o.text===q.dialog.answer.text,o.text))}</>}</>
}