const {chromium}=require("@playwright/test");
(async()=>{const b=await chromium.launch();const p=await b.newPage();
for(const width of [1440,390]){await p.setViewportSize({width,height:900});await p.goto("http://localhost:3000");await p.evaluate(()=>document.fonts.ready);
console.log("HOME",width,await p.evaluate(()=>({maxWidth:getComputedStyle(document.querySelector("main")).maxWidth,cardsTop:Math.round(document.querySelector(".course-grid").getBoundingClientRect().top),overflow:document.documentElement.scrollWidth-innerWidth})));
await p.screenshot({path:".work/ui-check/compact-home-"+width+".png",fullPage:true});}
await p.setViewportSize({width:1440,height:1000});await p.goto("http://localhost:3000/hsk4/learn/l01-family");await p.locator(".grammar-pattern").first().waitFor();await p.evaluate(()=>document.fonts.ready);
console.log("PATTERN",await p.locator(".grammar-pattern").first().evaluate(el=>({text:el.textContent,font:getComputedStyle(el).fontFamily,size:getComputedStyle(el).fontSize})));
await p.locator(".grammar-pattern").first().locator("..").locator("..").screenshot({path:".work/ui-check/grammar-font.png"});
const cdp=await p.context().newCDPSession(p);await cdp.send("DOM.enable");await cdp.send("CSS.enable");const {root}=await cdp.send("DOM.getDocument");const {nodeId}=await cdp.send("DOM.querySelector",{nodeId:root.nodeId,selector:".grammar-pattern"});console.log("ACTUAL FONTS",await cdp.send("CSS.getPlatformFontsForNode",{nodeId}));
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
