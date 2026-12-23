// Telegram Gateway: the code arrives in the user's "Verification Codes" chat.
// https://core.telegram.org/gateway/api
import {check} from './core.js'
export async function sendCode(token,phone,code){
 let out
 try{
  const base=process.env.TELEGRAM_GATEWAY_URL||'https://gatewayapi.telegram.org'
  const r=await fetch(base+'/sendVerificationMessage',{method:'POST',signal:AbortSignal.timeout(8000),
   headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({phone_number:phone,code,ttl:300})})
  out=await r.json()
 }catch{check(false,'Telegram javob bermadi. Birozdan keyin urinib ko‘ring',503)}
 if(out.ok)return
 console.error('telegram-gateway',out.error)
 check(!/PHONE/.test(out.error),'Bu raqam Telegram’da topilmadi. Telegram ulangan raqamni kiriting',422)
 check(false,'Kod yuborilmadi. Birozdan keyin urinib ko‘ring',503)
}
