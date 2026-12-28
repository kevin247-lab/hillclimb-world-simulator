import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const url=process.env.GAME_URL||"http://127.0.0.1:4173/";
await mkdir("browser-test-results",{recursive:true});
const browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader","--disable-dev-shm-usage"]});
try{
 for(const mode of ["","?safe=2","?safe=3"]){
  const name=mode?mode.replace(/[^a-z0-9]/g,""):"ultra";
  const page=await browser.newPage({viewport:{width:800,height:450}});
  const failures=[];page.on("pageerror",error=>failures.push(String(error)));
  page.on("response",response=>{if(response.status()>=400)failures.push(response.status()+" "+response.url());});
  try{
   await page.goto(url+mode,{waitUntil:"domcontentloaded",timeout:60000});
   await page.waitForFunction(()=>["IMAGE 3D RENDUE","IMAGE NOIRE DÉTECTÉE","TEST IMAGE INDISPONIBLE"].includes(document.querySelector("#diag")?.textContent),{},{timeout:120000});
   await page.screenshot({path:"browser-test-results/"+name+".png",timeout:60000});
   assert.equal(await page.locator("#diag").textContent(),"IMAGE 3D RENDUE");
   await page.keyboard.down("KeyW");
   try{await page.waitForFunction(()=>Number(document.querySelector("#distance")?.textContent)>0.1,{},{timeout:30000});}
   finally{await page.keyboard.up("KeyW");}
   assert.deepEqual(failures,[]);
   console.log(name,await page.locator("#renderer").textContent(),"image rendered, throttle responds");
  }finally{await page.close();}
 }
}finally{await browser.close();}
