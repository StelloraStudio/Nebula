// Package the same entry for a file-only playtest.
const fs=require("node:fs");
const path=require("node:path");
const source=name=>fs.readFileSync(path.resolve(__dirname,"..",name),"utf8");
const page=source("index.html").replace("<body>",'<body data-lobby="offline">')
  .replace(/<link rel="stylesheet" href="(.+?\.css)">/g,(_,name)=>"<style>"+source(name)+"</style>")
  .replace(/<script src="(.+?\.js)"><\/script>/g,(_,name)=>"<script>\n"+source(name)+"\n</script>");
if(page.includes(" src="))throw Error("External dependency");
const output=path.resolve(__dirname,"../dist");
fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(output,"小兔接星星.html"),page);
console.log("离线文件写入",output);
