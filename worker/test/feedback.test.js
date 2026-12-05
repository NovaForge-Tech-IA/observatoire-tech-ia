import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ORIGIN="https://novaforge-tech-ia.github.io";
const LEGACY_ORIGIN="https://ahmedgeu1277-tech.github.io";
const LOCAL="http://127.0.0.1:4173";
function envWithDatabase(){
 return {DB:{prepare(query){return {bind(){return {async all(){return {results:[]}},async first(){return {count:0,average:null}},async run(){return {success:true}}}},async first(){return {ok:1}}}}}};
}

test("health accepts the renamed Pages origin and keeps security headers",async()=>{
 const response=await worker.fetch(new Request("https://api.example.test/health",{headers:{Origin:ORIGIN}}),envWithDatabase());
 assert.equal(response.status,200);
 assert.equal(response.headers.get("Access-Control-Allow-Origin"),ORIGIN);
 assert.equal(response.headers.get("X-Content-Type-Options"),"nosniff");
 assert.equal((await response.json()).version,"0.3.0");
});
test("legacy origin is no longer allowed",async()=>{
 const response=await worker.fetch(new Request("https://api.example.test/health",{headers:{Origin:LEGACY_ORIGIN}}),envWithDatabase());
 assert.equal(response.status,200);
 assert.equal(response.headers.get("Access-Control-Allow-Origin"),null);
});
test("preflight rejects unrelated origins",async()=>{
 const response=await worker.fetch(new Request("https://api.example.test/v1/feedback",{method:"OPTIONS",headers:{Origin:"https://attacker.example"}}),envWithDatabase());
 assert.equal(response.status,403);
});
test("feedback GET returns only approved comments and aggregate rating",async()=>{
 const env={DB:{prepare(sql){return {async all(){return {results:[]}},async first(){return {count:0,average:null}}}}}};
 const response=await worker.fetch(new Request("https://api.example.test/v1/feedback"),env);
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{ok:true,comments:[],rating:{count:0,average:null}});
});
test("feedback rejects malformed and oversized input",async()=>{
 const bad=await worker.fetch(new Request("https://api.example.test/v1/feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:"not-json"}),{});
 assert.equal(bad.status,400);
 const big=await worker.fetch(new Request("https://api.example.test/v1/feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"x".repeat(6000)})}),{});
 assert.equal(big.status,413);
});
test("feedback validates ratings and requires HMAC configuration",async()=>{
 const invalid=await worker.fetch(new Request("https://api.example.test/v1/feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({rating:9})}),{});
 assert.equal(invalid.status,400);
 const unconfigured=await worker.fetch(new Request("https://api.example.test/v1/feedback",{method:"POST",headers:{"Content-Type":"application/json","CF-Connecting-IP":"192.0.2.1"},body:JSON.stringify({rating:5})}),{});
 assert.equal(unconfigured.status,503);
});
