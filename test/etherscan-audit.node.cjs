const test = require("node:test");
const assert = require("node:assert/strict");
const {makeQuery,run} = require("../scripts/etherscan-audit.cjs");
const wallet = "0x" + "11".repeat(20), contract = "0x" + "22".repeat(20);
const key = "mock-key";
const word = n => BigInt(n).toString(16).padStart(64,"0");
const addressWord = a=>a.slice(2).padStart(64,"0");
const mock = body=>async (url,opts)=>{
  assert.equal(url.origin,"https://api.etherscan.io");
  assert.equal(url.searchParams.get("chainid"),"137");
  assert.equal(opts.method,"GET");assert.equal(opts.redirect,"error");
  return {ok:true,json:async()=>body};
};
test("both transfer modes force V2 Polygon and fixed paginated range",async()=>{
  for(const [mode,action] of [["transfers721","tokennfttx"],["transfers1155","token1155tx"]]){
    const args=[mode,wallet,contract,"2","99999999"];
    const {url}=makeQuery(args,key);
    assert.equal(url.pathname,"/v2/api");assert.equal(url.searchParams.get("chainid"),"137");
    assert.equal(url.searchParams.get("module"),"account");assert.equal(url.searchParams.get("action"),action);
    assert.equal(url.searchParams.get("address"),wallet);assert.equal(url.searchParams.get("contractaddress"),contract);
    assert.equal(url.searchParams.get("endblock"),"99999999");assert.equal(url.searchParams.get("page"),"2");
    assert.equal((await run(args,key,mock({status:"1",result:Array(100).fill({})}))).result.hasMore,true);
  }
});
test("owner, balances, and royalty encode/decode exact ABI words",async()=>{
  for(const [args,data,result,expected] of [
    [["owner721",contract,"7"],"0x6352211e"+word(7),"0x"+addressWord(wallet),{owner:wallet}],
    [["balance721",contract,wallet],"0x70a08231"+addressWord(wallet),"0x"+word(2),{balance:"2"}],
    [["balance1155",contract,wallet,"7"],"0x00fdd58e"+addressWord(wallet)+word(7),"0x"+word(5),{balance:"5"}],
    [["royalty",contract,"7","10000"],"0x2a55205a"+word(7)+word(10000),"0x"+addressWord(wallet)+word(800),{recipient:wallet,amount:"800",sampleSaleAmount:"10000",note:"Royalty signal only; not proof of payment, wallet control, or title"}]
  ]){
    const {url}=makeQuery(args,key);
    assert.equal(url.searchParams.get("action"),"eth_call");assert.equal(url.searchParams.get("tag"),"latest");assert.equal(url.searchParams.get("data"),data);
    assert.deepEqual((await run(args,key,mock({result}))).result,expected);
  }
});
test("missing key, invalid values, and unauthorized operations fail locally",()=>{
  assert.throws(()=>makeQuery(["owner721",contract,"7"],""));
  assert.throws(()=>makeQuery(["owner721",contract,"-1"],key));
  assert.throws(()=>makeQuery(["owner721",contract,(2n**256n).toString()],key));
  assert.throws(()=>makeQuery(["owner721","not-an-address","7"],key));
  assert.throws(()=>makeQuery(["eth_sendRawTransaction"],key));
});
test("errors do not look like holdings or disclose credentials",async()=>{
  await assert.rejects(run(["owner721",contract,"7"],key,mock({status:"0",result:"Missing chainid "+key})),e=>!e.message.includes(key));
  await assert.rejects(run(["royalty",contract,"7","10000"],key,mock({result:"0x"})),/unexpected ABI/);
  await assert.rejects(run(["owner721",contract,"7"],key,async()=>{throw Error(key)}),e=>!e.message.includes(key));
  const args=["transfers721",wallet,"-","1","99999999"];
  assert.deepEqual((await run(args,key,mock({status:"0",message:"No transactions found",result:[]}))).result,{page:1,records:[],hasMore:false});
  await assert.rejects(run(args,key,mock({status:"0",message:"NOTOK",result:"Rate limit"})),/rejected/);
});
