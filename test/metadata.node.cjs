const test = require("node:test");
const assert = require("node:assert/strict");
const { buildMetadata } = require("../scripts/generate-metadata");
const record = {tokenId:0,name:"Built Different",description:"Royal Legacy design",image:"ipfs://test-cid/000.png"};
test("token ID maps to exact metadata and image",()=>{const result=buildMetadata([record])[0];assert.equal(result.tokenId,0);assert.equal(result.metadata.image,record.image);assert.equal(result.metadata.properties.tokenId,0);});
test("rejects missing names, invalid IDs, duplicate IDs and placeholder images",()=>{for(const bad of [{...record,name:""},{...record,tokenId:-1},{...record,tokenId:500},{...record,image:"https://your-metadata-url.com/0.png"}])assert.throws(()=>buildMetadata([bad]));assert.throws(()=>buildMetadata([record,record]));});
test("accepts the final token ID",()=>assert.equal(buildMetadata([{...record,tokenId:499}])[0].tokenId,499));
