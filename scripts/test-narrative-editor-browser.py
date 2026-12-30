# Invoked by the existing isolated campaign browser test (same loopback server).
def check_editor(browser):
    context=browser.new_context(viewport={'width':1200,'height':900})
    page=context.new_page(); errors=[]; requests=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: requests.append(r.url))
    page.goto('http://127.0.0.1:8076/narrative-editor.html')
    page.locator('#mapNodes button').first.wait_for()
    assert page.locator('#mapNodes button').count()==1
    page.locator('#validate').click(); assert 'non valido' in page.locator('#message').inner_text()
    page.locator('#sampleDraft').click(); assert page.locator('#mapNodes button').count()==6
    page.locator('#validate').click(); assert 'Grafo valido' in page.locator('#message').inner_text()
    assert page.locator('#edges path').count()>3
    page.locator('#duplicateNode').click(); assert page.locator('#mapNodes button').count()==7
    page.locator('#deleteNode').click(); page.locator('#cancelDelete').click(); assert page.locator('#mapNodes button').count()==7
    page.locator('#deleteNode').click(); page.locator('#confirmDelete').click(); assert page.locator('#mapNodes button').count()==6
    page.locator('#validate').click(); assert 'Grafo valido' in page.locator('#message').inner_text()
    page.locator('#tabLinks').click(); assert page.get_by_label('Vittoria Bene',exact=True).input_value()=='n2'
    page.locator('#deleteNode').click(); assert page.locator('#rootChoice').is_visible(); page.locator('#newRoot').select_option('n2'); page.locator('#confirmDelete').click(); assert page.locator('#mapNodes button').count()==5
    assert page.locator('#mapNodes [data-node=n2] .marker').inner_text()=='INIZIO'
    page.reload(); page.locator('#mapNodes button').first.wait_for(); assert page.locator('#mapNodes button').count()==5
    assert page.locator('#mapNodes [data-node=n2] .marker').inner_text()=='INIZIO'
    page.set_viewport_size({'width':390,'height':844}); page.locator('#listMode').click(); assert page.locator('#list button').count()==5
    assert page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+1')
    context.set_offline(True)
    page.locator('#addFinal').click(); assert page.locator('#list button').count()==6
    page.locator('#draftSelect').select_option('d1'); assert page.locator('#list button').count()==1
    assert page.evaluate("Object.keys(localStorage).every(k=>k==='bc.narrative.drafts.v1')")
    assert not errors,errors
    assert all(r.startswith('http://127.0.0.1:8076/') for r in requests),requests
    context.close()
    print('NARRATIVE DRAFT EDITOR PASSED: graph, duplicate/delete/cancel/root, reload, separate drafts, mobile reflow and offline isolation',flush=True)
    # N2B: actual canvas-sanitized upload, immutable local digest, JSON transfer,
    # independent duplication, malformed import refusal and unavailable image fallback.
    import json, struct, zlib, re
    from playwright.sync_api import expect
    def chunk(tag, data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data)&0xffffffff)
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',4,3,8,2,0,0,0))+chunk(b'IDAT',zlib.compress((b'\x00'+b'\x30\x66\x99'*4)*3))+chunk(b'IEND',b'')
    ctx=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True)
    p=ctx.new_page(); req=[]; err=[]
    p.on('request',lambda r:req.append(r.url)); p.on('pageerror',lambda e:err.append(str(e)))
    p.goto('http://127.0.0.1:8076/narrative-editor.html')
    p.locator('#list button').first.wait_for();p.locator('#tabImage').click()
    ctx.set_offline(True)
    p.locator('#node-image-file').set_input_files({'name':'test.png','mimeType':'image/png','buffer':png})
    expect(p.locator('#message')).to_contain_text('Immagine personale salvata',timeout=15000)
    expect(p.locator('#list img[data-image-digest]')).to_have_js_property('naturalWidth',4,timeout=15000)
    stored=p.evaluate("JSON.parse(localStorage.getItem('bc.narrative.drafts.v1'))")
    digest=stored['drafts'][0]['project']['nodes'][0]['image']['digest'];assert len(digest)==64
    assert 'base64' not in json.dumps(stored) and 'blob:' not in json.dumps(stored)
    p.locator('#duplicateDraft').click();assert p.locator('#draftSelect option').count()==2
    p.locator('#tabImage').click();p.get_by_role('button',name='Nessuna immagine',exact=True).click()
    p.locator('#draftSelect').select_option('d1')
    expect(p.locator('#list img[data-image-digest]')).to_have_js_property('naturalWidth',4,timeout=15000)
    with p.expect_download() as downloaded:
        p.locator('#exportDraft').click()
    download=downloaded.value; payload=download.path().read_bytes(); model=json.loads(payload)
    assert model['format']=='bc-campaign-narrative-template' and len(model['images'])==1 and model['images'][0]['digest']==digest
    ctx.set_offline(False);p.reload();expect(p.locator('#list img[data-image-digest]')).to_have_js_property('naturalWidth',4,timeout=15000)
    p.locator('#tabImage').click();p.locator('#node-image-file').set_input_files({'name':'bad.png','mimeType':'image/png','buffer':b'<svg onload="alert(1)"></svg>'})
    expect(p.locator('#message')).to_have_class(re.compile(r'\bbad\b'),timeout=15000)
    assert p.locator('#list img[data-image-digest]').count()==1
    assert not err,err; assert all(r.startswith(('http://127.0.0.1:8076/','blob:http://127.0.0.1:8076/')) for r in req),req
    ctx.close()
    # New browser context has a different storage partition: transfer must include actual image bytes.
    other=browser.new_context(viewport={'width':390,'height':844});q=other.new_page();q.goto('http://127.0.0.1:8076/narrative-editor.html');q.locator('#list button').first.wait_for();other.set_offline(True)
    q.locator('#importDraftFile').set_input_files({'name':'model.json','mimeType':'application/json','buffer':payload})
    expect(q.locator('#message')).to_contain_text('Modello importato',timeout=15000)
    assert q.locator('#draftSelect option').count()==2
    expect(q.locator('#list img[data-image-digest]')).to_have_js_property('naturalWidth',4,timeout=15000)
    bad=json.loads(payload);bad['images'][0]['digest']='0'*64
    q.locator('#importDraftFile').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':json.dumps(bad).encode()})
    expect(q.locator('#message')).to_contain_text('Importazione rifiutata',timeout=15000)
    assert q.locator('#draftSelect option').count()==2
    missing=json.loads(payload)['project'];missing['nodes'][0]['image']['digest']='1'*64
    q.locator('#importDraftFile').set_input_files({'name':'missing.json','mimeType':'application/json','buffer':json.dumps(missing).encode()})
    expect(q.locator('#message')).to_contain_text('immagini personali non disponibili',timeout=15000)
    expect(q.locator('#list .missing-image')).to_contain_text('non disponibile',timeout=15000)
    assert q.locator('#draftSelect option').count()==3
    assert q.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+1')
    other.close();print('NARRATIVE TEMPLATE ASSETS PASSED: offline upload, digest, reopen, independent duplicate, portable transfer to fresh context, bad imports and fallback',flush=True)
