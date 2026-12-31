const server=require('../../server.js');
const {Readable}=require('stream');
exports.handler=async(event)=>new Promise(resolve=>{
const req=new Readable({read(){}});
let p=event.path||'/';
if(p.startsWith('/.netlify/functions/api'))p=p.slice(23)||'/health';
req.method=event.httpMethod;req.url=p+(event.rawQuery?'?'+event.rawQuery:'');
req.headers=event.headers||{};req.socket={remoteAddress:(event.headers||{})['x-forwarded-for']||''};
let status=200,headers={},chunks=[];
const res={writeHead(s,h){status=s;headers={...headers,...(h||{})};return this},setHeader(k,v){headers[k]=v},end(d){if(d)chunks.push(Buffer.from(d));resolve({statusCode:status,headers,body:Buffer.concat(chunks).toString()})}};
server.emit('request',req,res);
if(event.body)req.push(event.isBase64Encoded?Buffer.from(event.body,'base64'):event.body);
req.push(null);
});
