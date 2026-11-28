// grava o trailer quadro a quadro: tempo controlado, cameras de cinema, personagem no piloto automatico
const { chromium } = require('playwright'); const fs=require('fs');
const FPS=24, DUR=+(process.argv[2]||27.55), FROM=+(process.argv[3]||0), TO=+(process.argv[4]||Math.ceil(DUR*FPS)), ONLY=process.argv[5]?new Set(process.argv[5].split(',').map(Number)):null, OUT=process.env.OUT||'frames';
(async()=>{
  const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=1080,height=1920"><style>#hud,#start,#end{display:none!important}</style></head><body><script>window.__CAPTURE=true;window.__HQ=true;<\/script>'+fs.readFileSync('/home/user/code-lab/jogo-ilha-de-cinzas/index.html','utf8')+'</body></html>';
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const pg=await b.newPage({viewport:{width:1080,height:1920}});
  pg.on('pageerror',e=>console.log('PAGEERROR',e.message));
  await pg.route('**/three@0.158.0/build/three.min.js',r=>r.fulfill({body:fs.readFileSync('/home/user/code-lab/tiktok/tools/lib/three-0.158.0.min.js'),contentType:'application/javascript'}));
  await pg.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'})); await pg.route('http://local/g',r=>r.fulfill({body:html,contentType:'text/html'}));
  await pg.goto('http://local/g'); await pg.waitForFunction(()=>window.__game);
  await pg.evaluate(fs.readFileSync(__dirname+'/director.js','utf8'));
  // aquece a simulacao (fumaca e particulas ja em regime) sem gravar
  await pg.evaluate(()=>window.__dirWarm());
  for(let f=0; f<TO; f++){
    const want=ONLY?ONLY.has(f):f>=FROM;
    const data=await pg.evaluate(([T,want])=>window.__dir(T,want),[f/FPS,want]);
    if(want){ fs.mkdirSync(OUT,{recursive:true}); fs.writeFileSync(`${OUT}/f${String(f).padStart(4,'0')}.jpg`, Buffer.from(data.split(',')[1],'base64')); if(f%24===0) console.log('frame',f,new Date().toISOString().slice(11,19)); }
  }
  await b.close();
})();
