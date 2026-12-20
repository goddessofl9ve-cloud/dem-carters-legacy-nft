const test = require("node:test");
const assert = require("node:assert/strict");
const { buildMetadata } = require("../scripts/generate-metadata");
const record = {tokenId:0,name:"Built Different",description:"Royal Legacy design",image:"ipfs://test-cid/000.png"};
test("token ID maps to exact metadata and image",()=>{const result=buildMetadata([record])[0];assert.equal(result.tokenId,0);assert.equal(result.metadata.image,record.image);assert.equal(result.metadata.properties.tokenId,0);});
test("rejects missing names, invalid IDs, duplicate IDs and placeholder images",()=>{for(const bad of [{...record,name:""},{...record,tokenId:-1},{...record,tokenId:500},{...record,image:"https://your-metadata-url.com/0.png"}])assert.throws(()=>buildMetadata([bad]));assert.throws(()=>buildMetadata([record,record]));});
test("accepts the final token ID",()=>assert.equal(buildMetadata([{...record,tokenId:499}])[0].tokenId,499));

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { validateURI, validatePreparedMetadata } = require("../scripts/validate-metadata");

test("rejects malformed or unsafe metadata URIs", () => {
  for (const uri of ["https://", "https:///","https:///assets.site/0.png","https://user:pass@assets.site/0.png",
    "https://assets.site/a b.png", "https://example.com/0.png", "https://assets.site/0.png#fragment",
    "javascript:alert(1)", "ipfs://", "ipfs://cid/?secret=abc"]) {
    assert.throws(() => validateURI(uri), uri);
  }
  assert.equal(validateURI("https://assets.site/metadata/", {directory:true}), "https://assets.site/metadata/");
  assert.throws(() => validateURI("https://assets.site/metadata/?next=/", {directory:true}));
  assert.throws(() => validateURI("https://assets.site/metadata", {directory:true}));
});

test("preflight checks every prepared metadata file and rejects sequence gaps or ID mismatches", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "royal-metadata-"));
  const write = (name, data) => fs.writeFileSync(path.join(temp, name), JSON.stringify(data));
  const metadata = id => buildMetadata([{...record, tokenId:id}])[0].metadata;
  try {
    assert.throws(() => validatePreparedMetadata(temp));
    write("0.json", metadata(0));
    assert.equal(validatePreparedMetadata(temp), 1);
    write("2.json", metadata(2));
    assert.throws(() => validatePreparedMetadata(temp), /missing 1.json/);
    write("1.json", metadata(0));
    assert.throws(() => validatePreparedMetadata(temp), /does not match/);
    write("1.json", metadata(1));
    assert.equal(validatePreparedMetadata(temp), 3);
    write("2.json", {...metadata(2), image:"https://"});
    assert.throws(() => validatePreparedMetadata(temp));
    write("2.json", metadata(2));
    write("500.json", metadata(2));
    assert.throws(() => validatePreparedMetadata(temp));
    fs.rmSync(path.join(temp, "500.json"));
    write("03.json", metadata(3));
    assert.throws(() => validatePreparedMetadata(temp));
  } finally {
    fs.rmSync(temp, {recursive:true, force:true});
  }
});

test("public image URIs cannot carry query strings or credentials", () => {
  for (const uri of ["https://assets.site/0.png?token=mock", "https://assets.site/0.png?", "https://user:secret@assets.site/0.png"]) {
    assert.throws(() => buildMetadata([{ ...record, image: uri }]));
  }
});

test("metadata generation fails before writing gaps or overwriting original files", () => {
  const { writePreparedMetadata } = require("../scripts/generate-metadata");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "royal-generation-"));
  const dir = path.join(temp, "metadata");
  try {
    assert.throws(() => writePreparedMetadata([{ ...record, tokenId: 1 }], dir), /consecutive/);
    assert.equal(fs.existsSync(dir), false);
    assert.equal(writePreparedMetadata([{ ...record, tokenId: 1 }, record], dir), 2);
    assert.equal(validatePreparedMetadata(dir), 2);
    const before = fs.readFileSync(path.join(dir, "0.json"), "utf8");
    assert.throws(() => writePreparedMetadata([{ ...record, name: "Replacement" }], dir), /not empty/);
    assert.equal(fs.readFileSync(path.join(dir, "0.json"), "utf8"), before);
    assert.deepEqual(fs.readdirSync(temp), ["metadata"]);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("rejects even empty URI userinfo without rejecting an at-sign in an asset path", () => {
  for (const uri of ["https://@assets.site/0.png", "https://:@assets.site/0.png", "ipfs://@cid/0.png"]) {
    assert.throws(() => validateURI(uri), /Invalid or placeholder URI/);
  }
  assert.equal(validateURI("https://assets.site/@art/0.png"), "https://assets.site/@art/0.png");
});

test("malformed manifests and metadata do not echo raw input", () => {
  const { spawnSync } = require("node:child_process");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "royal-redact-"));
  const marker = "MOCK_SENSITIVE_MARKER";
  try {
    const manifest = path.join(temp, "0.json");
    fs.writeFileSync(manifest, marker);
    assert.throws(() => validatePreparedMetadata(temp), error => {
      assert.doesNotMatch(error.message, new RegExp(marker));
      return /Cannot read or parse metadata file/.test(error.message);
    });
    const result = spawnSync(process.execPath, [path.resolve(__dirname, "../scripts/generate-metadata.js"), manifest], {encoding: "utf8"});
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Cannot read or parse approved artwork manifest/);
    assert.doesNotMatch(result.stdout + result.stderr, new RegExp(marker));
  } finally { fs.rmSync(temp, {recursive: true, force: true}); }
});
