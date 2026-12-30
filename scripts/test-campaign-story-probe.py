"""Isolated mobile browser regression; every request intercepted, no live credentials or Firebase."""
import base64,json,mimetypes,shutil,time
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
root=Path('site').resolve();origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site'; endpoint='https://lotr-bc-campaign-story-test.ghillini-marco.workers.dev/v1/story'
uid='synthetic-mobile-user';email='test@example.invalid'; now=int(time.time())
enc=lambda obj:base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip('=')
token=enc({'alg':'none'})+'.'+enc({'sub':uid,'aud':'lotr-bc-campaign-test','iat':now,'exp':now+3600,'auth_time':now,'email':email,'email_verified':True,'firebase':{'sign_in_provider':'password'}})+'.fake'
headers={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization,content-type,x-client-version,x-firebase-gmpid,x-firebase-client,x-firebase-appcheck','access-control-allow-methods':'POST,OPTIONS'}
requests=[];unexpected=[]
def handler(route,broken=False):
 u=route.request.url;requests.append(u);parsed=urlparse(u)
 if u.startswith(origin+'/') or u.startswith('https://wrong.example.invalid/'):
  name=parsed.path.lstrip('/');p=root/name
  if broken and name=='story-probe-mobile.js':return route.abort()
  if p.is_file():return route.fulfill(status=200,body=p.read_bytes(),content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream')
  return route.fulfill(status=404,body='not found')
 if parsed.netloc=='identitytoolkit.googleapis.com':
  if route.request.method=='OPTIONS':return route.fulfill(status=204,headers=headers,body='')
  if parsed.path.endswith('accounts:signInWithPassword'):
   return route.fulfill(status=200,headers=headers,json={'localId':uid,'email':email,'idToken':token,'refreshToken':'fictional-only','expiresIn':'3600','registered':True})
  if parsed.path.endswith('accounts:lookup'):
   return route.fulfill(status=200,headers=headers,json={'users':[{'localId':uid,'email':email,'emailVerified':True,'providerUserInfo':[{'providerId':'password','email':email,'rawId':email}]}]})
 if u==endpoint:
  if route.request.method=='OPTIONS':return route.fulfill(status=204,headers=headers,body='')
  assert route.request.headers.get('authorization')=='Bearer '+token
  return route.fulfill(status=201,headers=headers,json={'id':'a'*32,'revision':1,'role':'admin','status':'preparation','joined':False,'view':{'visibility':'full','project':{'title':'Progetto sintetico','nodes':[{'title':'Inizio'}]}}})
 unexpected.append(u);return route.abort()
chrome=shutil.which('google-chrome') or shutil.which('chromium');assert chrome
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox','--no-proxy-server'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block');ctx.route('**/*',lambda route:handler(route));page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.goto(origin+'/story-probe.html');page.locator('#loginForm').wait_for(timeout=15000);assert 'Accedi' in page.locator('#status').inner_text();assert page.locator('#actions').is_hidden();assert page.locator('#startupHelp').is_visible()
 page.locator('#email').fill(email);page.locator('#password').fill('synthetic-password');page.locator('#loginButton').click();page.locator('#actions').wait_for(timeout=20000);assert page.locator('#password').input_value()=='';assert 'Account di test' in page.locator('#status').inner_text()
 page.once('dialog',lambda dialog:dialog.accept());page.locator('#create').click();page.locator('#result').get_by_text('Progetto sintetico').wait_for();assert not errors,errors
 page.locator('#changeAccount').click();page.locator('#loginForm').wait_for(timeout=15000);assert page.locator('#actions').is_hidden();ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block');ctx.route('**/*',lambda route:handler(route,True));page=ctx.new_page();page.goto(origin+'/story-probe.html');page.get_by_text('Avvio non riuscito.',exact=False).wait_for(timeout=20000);assert page.locator('#actions').is_hidden();assert page.locator('#startupHelp').is_visible();ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block');ctx.route('**/*',lambda route:handler(route));page=ctx.new_page();page.goto('https://wrong.example.invalid/story-probe.html');page.get_by_text('Ambiente di test non valido.',exact=True).wait_for();assert page.locator('#actions').is_hidden();ctx.close();browser.close()
assert not unexpected,unexpected
assert not any('firebasedatabase.app' in u for u in requests)
print('NARRATIVE MOBILE PROBE: login, password clear, authenticated operation, logout, startup failure, wrong origin, no RTDB traffic — passed')
