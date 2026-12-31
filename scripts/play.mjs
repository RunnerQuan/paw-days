import {createGameServer,lanAddresses} from '../server.mjs'
import {once} from 'node:events'

const server=createGameServer()
async function start(port){
  try{
    server.listen(port,'0.0.0.0')
    await once(server,'listening')
  }catch(error){
    if(error.code!=='EADDRINUSE')throw error
    if(port===4173){
      let same=false
      try{
        const r=await fetch('http://127.0.0.1:4173/',{signal:AbortSignal.timeout(1800)})
        same=r.ok&&(await r.text()).includes('<main id="game" aria-label="线条小狗的日常">')
      }catch{}
      if(same){print(4173,true);await server.shutdown();return}
    }
    return start(0)
  }
  print(server.address().port,false)
}
function print(port,running){
  console.log('\n  线条小狗的日常   ·   小白和小鸡毛\n')
  console.log('  电脑试玩     http://localhost:'+port+'/')
  for(const ip of lanAddresses())console.log('  同网联机     http://'+ip+':'+port+'/')
  console.log('\n  双人联机时，请从同网联机地址打开游戏，再点右上角建房。')
  console.log(running?'  检测到游戏已在运行。请使用上面的地址。':'  游戏期间请保留本窗口。结束时按 Ctrl+C。')
}
await start(4173)
