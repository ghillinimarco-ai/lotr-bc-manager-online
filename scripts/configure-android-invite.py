"""Register a package-targeted invitation link in the generated Android manifest."""
import sys
import xml.etree.ElementTree as ET
ns = 'http://schemas.android.com/apk/res/android'
ET.register_namespace('android', ns)
attr = lambda name: '{' + ns + '}' + name
path = sys.argv[1]
tree = ET.parse(path)
activity = next(a for a in tree.findall('./application/activity') if a.get(attr('name'), '').endswith('MainActivity'))
activity.set(attr('launchMode'), 'singleTask')
if not any(d.get(attr('scheme')) == 'bcmanageronline' for d in activity.findall('./intent-filter/data')):
    filt = ET.SubElement(activity, 'intent-filter')
    ET.SubElement(filt, 'action', {attr('name'): 'android.intent.action.VIEW'})
    for cat in ('DEFAULT', 'BROWSABLE'):
        ET.SubElement(filt, 'category', {attr('name'): 'android.intent.category.' + cat})
    ET.SubElement(filt, 'data', {attr('scheme'): 'bcmanageronline', attr('host'): 'join'})
tree.write(path, encoding='utf-8', xml_declaration=True)
