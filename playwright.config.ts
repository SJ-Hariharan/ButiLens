import {defineConfig} from '@playwright/test'
export default defineConfig({
  testDir:'./tests',testMatch:/.*\.e2e\.ts/,timeout:25000,expect:{timeout:5000},fullyParallel:false,workers:1,
  reporter:'line',use:{
    offline:true,locale:'en-IN',contextOptions:{reducedMotion:'reduce'},acceptDownloads:true,
    launchOptions:process.env.BUTI_BROWSER ? {executablePath:process.env.BUTI_BROWSER} : {}
  },
  projects:[
    {name:'mobile',use:{viewport:{width:375,height:812},isMobile:true,hasTouch:true}},
    {name:'desktop',use:{viewport:{width:1280,height:800}}}
  ]
})
