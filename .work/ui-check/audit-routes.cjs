const {chromium}=require("@playwright/test");
const fs=require("fs");
(async()=>{
 const log=".next/dev/logs/next-development.log"; const offset=fs.statSync(log).size;
 const b=await chromium.launch();const p=await b.newPage();
 const errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
 await p.goto("http://localhost:3000/");
 await p.locator('a[href="/vstep"]').click();await p.waitForURL("**/vstep");
 for(const course of ["vstep","hsk4"]){
  await p.goto("http://localhost:3000/"+course);
  const routes=await p.locator("aside nav a").evaluateAll(links=>links.map(a=>a.getAttribute("href")));
  for(const href of routes){await p.locator('aside nav a[href="'+href+'"]').click();await p.waitForURL("**"+href);await p.waitForTimeout(200);console.log("OK",href);}
  await p.locator('aside nav a[href="/'+course+'/learn"]').click();await p.waitForURL("**/"+course+"/learn");
  const lesson=await p.locator('main a[href*="/learn/"]').first().getAttribute("href");
  await p.locator('main a[href="'+lesson+'"]').first().click();await p.waitForURL("**"+lesson);await p.waitForTimeout(300);console.log("OK",lesson,"title",await p.title());
 }
 const tail=fs.readFileSync(log).subarray(offset).toString();
 const diagnostics=tail.split("\n").filter(l=>/instant-shell|blocking-prerender|Error:/.test(l));
 console.log("DIAGNOSTICS",diagnostics);console.log("BROWSER ERRORS",errors);
 await b.close(); if(diagnostics.length||errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
