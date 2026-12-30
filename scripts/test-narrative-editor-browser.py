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
