"""Register a package-targeted invitation link in the generated Android manifest."""
import sys
import xml.etree.ElementTree as ET
ns = 'http://schemas.android.com/apk/res/android'
ET.register_namespace('android', ns)
attr = lambda name: '{' + ns + '}' + name
path = sys.argv[1]
tree = ET.parse(path)
# Camera is optional hardware: manual code and link remain available.
manifest = tree.getroot()
if not any(p.get(attr('name')) == 'android.permission.CAMERA' for p in manifest.findall('uses-permission')):
    ET.SubElement(manifest, 'uses-permission', {attr('name'): 'android.permission.CAMERA'})
if not any(p.get(attr('name')) == 'android.hardware.camera' for p in manifest.findall('uses-feature')):
    ET.SubElement(manifest, 'uses-feature', {attr('name'): 'android.hardware.camera', attr('required'): 'false'})
if not any(p.get(attr('name')) == 'android.hardware.camera.autofocus' for p in manifest.findall('uses-feature')):
    ET.SubElement(manifest, 'uses-feature', {attr('name'): 'android.hardware.camera.autofocus', attr('required'): 'false'})
activity = next(a for a in tree.findall('./application/activity') if a.get(attr('name'), '').endswith('MainActivity'))
activity.set(attr('launchMode'), 'singleTask')
if not any(d.get(attr('scheme')) == 'bcmanageronline' for d in activity.findall('./intent-filter/data')):
    filt = ET.SubElement(activity, 'intent-filter')
    ET.SubElement(filt, 'action', {attr('name'): 'android.intent.action.VIEW'})
    for cat in ('DEFAULT', 'BROWSABLE'):
        ET.SubElement(filt, 'category', {attr('name'): 'android.intent.category.' + cat})
    ET.SubElement(filt, 'data', {attr('scheme'): 'bcmanageronline', attr('host'): 'join'})
tree.write(path, encoding='utf-8', xml_declaration=True)

