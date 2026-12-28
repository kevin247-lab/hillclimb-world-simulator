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
  const failures=[];
  page.on("pageerror",error=>failures.push(String(error)));
  page.on("console",msg=>{if(msg.type()==="error")failures.push(msg.text().slice(0,320));});
  page.on("response",response=>{if(response.status()>=400)failures.push(response.status()+" "+response.url());});
  const capture=suffix=>page.screenshot({path:"browser-test-results/"+name+suffix+".png",timeout:90000});
  try{
   await page.goto(url+mode,{waitUntil:"domcontentloaded",timeout:60000});
   await page.waitForFunction(()=>document.querySelector("#diag")?.textContent||!document.querySelector("#error").hidden,{},{timeout:120000});
   const frame=await capture("");
   assert.equal(await page.locator("#error").isVisible(),false,await page.locator("#error").textContent());
   assert.equal(await page.locator("#diag").textContent(),"IMAGE 3D RENDUE");
   // A non-black frame can still be obstructed by a misplaced tree or rock.
   // Inspect only the play field, away from the top and bottom interface.
   const pixels=await page.evaluate(async png=>{
    const img=new Image();img.src="data:image/png;base64,"+png;await img.decode();
    const canvas=document.createElement("canvas");canvas.width=800;canvas.height=450;
    const c=canvas.getContext("2d");c.drawImage(img,0,0);
    const data=c.getImageData(0,100,800,230).data;
    let blue=0,green=0,orange=0;
    for(let i=0;i<data.length;i+=4){
     const x=(i/4)%800,r=data[i],g=data[i+1],b=data[i+2];
     if(x>150&&x<445&&b>65&&b>1.5*r&&b>1.18*g)blue++;
     if(g>42&&g>r*1.04&&g>b*1.22)green++;
     if(r>126&&r>g*1.63&&g>b*1.42)orange++;
    }
    return {blue,green,orange};
   },frame.toString("base64"));
   console.log(name,"bike, forest, tape",pixels);
   assert.ok(pixels.blue>130&&pixels.green>600&&pixels.orange>150,"starting view is obstructed");
   const backend=await page.locator("#renderer").textContent();
   assert.match(backend,mode==="?safe=3"?/WebGL 1/:/WebGL 2/);
   if(!mode){
    await page.keyboard.press("c");
    assert.equal(await page.locator("#camera span").textContent(),"Pilote");
    await capture("-pilot");
    await page.keyboard.press("c");
    await page.keyboard.press("m");
    assert.match(await page.locator("#audio").textContent(),/coupé/);
    await page.keyboard.press("m");
   }
   await page.keyboard.down("KeyW");
   try{
    await page.waitForFunction(()=>Number(document.querySelector("#distance")?.textContent)>.1,{},{timeout:90000});
    await page.keyboard.press("Escape");
   }finally{await page.keyboard.up("KeyW");}
   assert.equal(await page.locator("#pause").isVisible(),true);
   assert.ok(parseFloat(await page.locator("#time").textContent())>0);
   const frozen=await page.locator("#time").textContent();
   await page.waitForTimeout(250);
   assert.equal(await page.locator("#time").textContent(),frozen);
   await page.keyboard.press("Escape");
   await page.keyboard.press("r");
   await page.waitForFunction(()=>!document.querySelector("#start").hidden&&Number(document.querySelector("#distance").textContent)===0,{},{timeout:60000});
   assert.equal(await page.locator("#pause").isVisible(),false);
   assert.deepEqual(failures,[]);
   console.log(name,backend,"image rendered, throttle, timing, pause and restart OK");
  }finally{await page.close();}
 }
}finally{await browser.close();}
