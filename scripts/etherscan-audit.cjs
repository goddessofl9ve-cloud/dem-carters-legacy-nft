// Read-only Polygon audit. No signer, RPC wallet, or transaction API.
const BASE = "https://api.etherscan.io/v2/api";
const CHAIN_ID = "137";
const addr = (value) => {
  if (!/^0x[0-9a-fA-F]{40}$/.test(value || "") || /^0x0{40}$/.test(value)) throw new Error("A nonzero public address is required");
  return value.toLowerCase();
};
function word(value) {
  if (!/^(0|[1-9][0-9]*)$/.test(value || "")) throw new Error("Expected an unsigned decimal integer");
  const n = BigInt(value);
  if (n >= 2n ** 256n) throw new Error("Integer exceeds uint256");
  return n.toString(16).padStart(64, "0");
}
const addressWord = value => addr(value).slice(2).padStart(64, "0");
function makeQuery(args, key) {
  if (typeof key !== "string" || !key.trim() || /\s/.test(key)) throw new Error("Set ETHERSCAN_API_KEY privately");
  const [mode, a, b, c, d] = args;
  const url = new URL(BASE);
  const params = { chainid: CHAIN_ID, apikey: key };
  let decode;
  if (mode === "transfers721" || mode === "transfers1155") {
    if (args.length !== 5 || !/^[1-9][0-9]*$/.test(c || "") || !/^(0|[1-9][0-9]*)$/.test(d || "")) throw new Error("Usage: transfers721|transfers1155 WALLET CONTRACT|- PAGE END_BLOCK");
    const page = Number(c);
    if (!Number.isSafeInteger(page)) throw new Error("Invalid page");
    Object.assign(params, {module:"account", action: mode === "transfers721" ? "tokennfttx" : "token1155tx", address: addr(a), page: c, offset:"100", startblock:"0", endblock:d, sort:"asc"});
    if (b !== "-") params.contractaddress = addr(b);
    decode = response => {
      if (response.status === "0" && response.message === "No transactions found" && Array.isArray(response.result) && response.result.length === 0) return {page, records:[], hasMore:false};
      if (response.status !== "1" || !Array.isArray(response.result)) throw new Error("Transfer query rejected; check API access, rate limits and inputs");
      return {page, records:response.result, hasMore:response.result.length === 100};
    };
  } else {
    let data, words;
    if (mode === "owner721" && args.length === 3) {data = "0x6352211e" + word(b); words = 1;}
    else if (mode === "balance721" && args.length === 3) {data = "0x70a08231" + addressWord(b); words = 1;}
    else if (mode === "balance1155" && args.length === 4) {data = "0x00fdd58e" + addressWord(b) + word(c); words = 1;}
    else if (mode === "royalty" && args.length === 4) {data = "0x2a55205a" + word(b) + word(c); words = 2;}
    else throw new Error("Usage: owner721 CONTRACT TOKEN_ID | balance721 CONTRACT WALLET | balance1155 CONTRACT WALLET TOKEN_ID | royalty CONTRACT TOKEN_ID SAMPLE_SALE_AMOUNT");
    Object.assign(params, {module:"proxy", action:"eth_call", to:addr(a), data, tag:"latest"});
    decode = response => {
      if (response.error || response.status === "0" || typeof response.result !== "string" || !new RegExp("^0x[0-9a-fA-F]{" + words * 64 + "}$").test(response.result)) throw new Error("Contract read failed or returned unexpected ABI data; verify deployment and interface");
      const result = response.result.slice(2);
      const address = () => {
        if (!/^0{24}/.test(result)) throw new Error("Invalid ABI address");
        return "0x" + result.slice(24,64).toLowerCase();
      };
      if (mode === "owner721") return { owner:addr(address()) };
      if (mode === "royalty") return { recipient:address(), amount:BigInt("0x" + result.slice(64)).toString(), sampleSaleAmount:c, note:"Royalty signal only; not proof of payment, wallet control, or title" };
      return { balance:BigInt("0x" + result).toString() };
    };
  }
  Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));
  return {url, decode};
}
async function run(args, key, fetcher = fetch) {
  const {url, decode} = makeQuery(args,key);
  let response, body;
  try {
    response = await fetcher(url, {method:"GET", redirect:"error", signal:AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error("HTTP failure");
    body = await response.json();
  } catch {
    // Do not expose the request URL, key, or server-supplied error text.
    throw new Error("Etherscan HTTP/JSON request failed; check connectivity and API access");
  }
  if (!body || typeof body !== "object") throw new Error("Malformed API response");
  return {chainId:Number(CHAIN_ID), query:args[0], result:decode(body)};
}
if (require.main === module) {
  run(process.argv.slice(2), process.env.ETHERSCAN_API_KEY).then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error(e.message);process.exitCode=1;});
}
module.exports = { makeQuery, run };
