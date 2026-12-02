const {defineConfig}=require("@playwright/test");
module.exports=defineConfig({testDir:"../../e2e",testMatch:"ui-layout.spec.ts",workers:1,use:{baseURL:"http://localhost:3000"},reporter:"list"});
