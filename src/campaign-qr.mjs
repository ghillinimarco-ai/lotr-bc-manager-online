// Bundle separately: demo QR never loads Firebase or sends invitation data externally.
import QRCode from 'qrcode';
globalThis.BCCampaignQR={draw:(canvas,link)=>QRCode.toCanvas(canvas,link,{width:256,margin:4,errorCorrectionLevel:'M'})};
