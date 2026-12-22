const test=require('node:test'),assert=require('node:assert/strict');
const QRCode=require('qrcode'),jsQR=require('jsqr'),{PNG}=require('pngjs');
test('campaign invite QR round-trip without external service',async()=>{
  const link='https://example.test/campaign-preview.html?campaign-preview=1#campaign-invite=CP-0123456789ABCDEF0123456789ABCDEF';
  const png=PNG.sync.read(await QRCode.toBuffer(link,{width:256,margin:4,errorCorrectionLevel:'M'}));
  const decoded=jsQR(new Uint8ClampedArray(png.data),png.width,png.height);
  assert.equal(decoded?.data,link);
});
