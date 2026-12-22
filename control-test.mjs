import {initial,run} from './dist/api/control.js'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
const db=initial(),time=Date.now(),password=randomBytes(24).toString('hex')
process.env.STIPENDIYA_SETUP=randomBytes(22).toString('hex')
function call(action,d={},t=''){return run(db,{action,rev:db.rev,...d},t,'local',time)}
const register=(login,invite)=>call('register',{login,invite,password}).cookie
assert(!call('status').body.me)
assert.throws(()=>call('settings'))
const login=(login,password)=>call('login',{login,password})
const temp=process.env.STIPENDIYA_SETUP
assert.equal(login('superadmin',temp).body.change,true)
assert(!login('other',temp).cookie)
assert.throws(()=>call('register',{login:'superadmin',invite:temp,password:temp}))
const first=register('superadmin',temp)
assert(first)
assert.equal(login('superadmin',temp).status,401)
call('logout',{},first)
const root=login('superadmin',password).cookie
assert(root)
const invitation=call('invite',{login:'admin',role:'admin',rights:['applications','messages','news']},root).body.invite
assert(login('admin',invitation).body.change)
const init=register('admin',invitation)
assert(init)
assert.equal(login('admin',invitation).status,401)
const admin=login('admin',password).cookie
assert(!call('status',{},init).body.me)
assert(admin)
assert(!call('status',{},admin).body.users)
assert.throws(()=>call('invite',{},admin))
assert.throws(()=>call('settings',{},admin))
const owner=randomBytes(32).toString('hex')
call('apply',{track:'BA',course:'3',region:2,version:0,owner})
assert.throws(()=>call('apply',{track:'MA',course:'2',region:2,version:0,owner}))
call('moderate',{id:db.apps[0].id,reason:'',status:'Tasdiqlandi'},admin)
assert.equal(call('mine',{owner}).body.app.status,'Tasdiqlandi')
call('support',{owner,type:'Ariza'})
call('reply',{id:db.tickets[0].id,reply:'Namuna'},admin)
assert.equal(call('mine',{owner}).body.tickets[0].reply,'Namuna')
call('post',{title:'Namuna',body:'Sinov e’loni'},admin)
assert.equal(call('public').body.posts.length,0)
assert.throws(()=>call('publish',{id:db.posts[0].id},admin))
call('publish',{id:db.posts[0].id},root)
assert.equal(call('public').body.posts.length,1)
call('toggle',{id:db.users[1].id},root)
assert(!call('status',{},admin).body.me)
assert.throws(()=>call('revoke',{id:db.sessions[0].id},admin))
assert(!JSON.stringify(call('status',{},root)).includes(password))
assert(!login('admin',password).cookie)
console.log('Control integration passed')

const firstNumber=call('mine',{owner}).body.app.number
assert.match(firstNumber,/^[1-9]\d\d-\d{3}$/)
assert.deepEqual(call('counts').body,{BA:1,MA:0,total:1})
const ma={owner:randomBytes(32).toString('hex'),track:'MA',course:'1',region:5,version:0}
const secondNumber=call('apply',ma).body.number
assert.notEqual(firstNumber,secondNumber)
assert.equal(call('apply',{...ma,version:1}).body.number,secondNumber)
assert.deepEqual(call('counts').body,{BA:1,MA:1,total:2})
assert(!JSON.stringify(call('public').body).includes(firstNumber))
const legacy=initial()
legacy.apps=Array.from({length:2000},(_,i)=>({id:'legacy-'+i,track:'BA'}))
run(legacy,{action:'status'})
assert.equal(new Set(legacy.apps.map(x=>x.number)).size,2000)
assert(legacy.apps.every(x=>/^[1-9]\d\d-\d{3}$/.test(x.number)))
console.log('Application numbers and counts passed')
