const {chromium}=require("@playwright/test");
(async()=>{const b=await chromium.launch();const p=await b.newPage();
for(const [width,height] of [[1440,900],[1366,650],[1024,600],[390,844],[375,667],[360,640]]){
await p.setViewportSize({width,height});await p.goto("http://localhost:3000");await p.locator(".home-course-stats").first().waitFor({timeout:30000});await p.evaluate(()=>document.fonts.ready);
const result=await p.evaluate(()=>({scroll:document.documentElement.scrollHeight-innerHeight,horizontal:document.documentElement.scrollWidth-innerWidth,footer:Math.round(document.querySelector("footer").getBoundingClientRect().bottom)}));console.log(width,height,result);if(result.scroll>1||result.horizontal>1)throw Error("Home needs scrolling");
await p.screenshot({path:".work/ui-check/fit-home-"+width+".png",fullPage:true});
}await b.close()})().catch(e=>{console.error(e);process.exit(1)});
