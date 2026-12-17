# grill 2026-12-17: case prefix placeholder + signature center tabs (D1-D5)
import sys, zipfile, shutil, re
from lxml import etree
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
def q(t): return '{%s}%s'%(W,t)
ns={'w':W}

def load(path):
    z=zipfile.ZipFile(path); return z, etree.fromstring(z.read('word/document.xml'))
def save(src, dst, root):
    zin=zipfile.ZipFile(src); tmp=dst+'.tmp'
    with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED) as zout:
        for it in zin.infolist():
            data=zin.read(it.filename)
            if it.filename=='word/document.xml':
                data=etree.tostring(root,xml_declaration=True,encoding='UTF-8',standalone=True)
            zout.writestr(it,data)
    shutil.move(tmp,dst)

def top_paras(root):
    body=root.find('w:body',ns)
    return [p for p in body.iter(q('p')) if not any(a.tag in (q('txbxContent'),) or a.tag.endswith('}txbxContent') for a in p.iterancestors())]
def direct_text(p):
    s=''
    for r in p.findall('w:r',ns):
        if r.find('.//'+q('drawing')) is not None or any(c.tag.endswith('AlternateContent') for c in r): continue
        for c in r:
            if c.tag==q('t'): s+=c.text or ''
            elif c.tag==q('tab'): s+='⇥'
    return s
def find(root, needle, nth=0):
    hits=[p for p in top_paras(root) if needle in direct_text(p)]
    assert len(hits)>nth, (needle, len(hits)); return hits[nth]

def set_center_tabs(p, positions):
    ppr=p.find('w:pPr',ns)
    if ppr is None: ppr=etree.SubElement(p,q('pPr')); p.remove(ppr); p.insert(0,ppr)
    for tag in ('tabs','jc','ind'):
        for e in ppr.findall('w:'+tag,ns): ppr.remove(e)
    tabs=etree.Element(q('tabs'))
    for pos in positions:
        t=etree.SubElement(tabs,q('tab')); t.set(q('val'),'center'); t.set(q('pos'),str(pos))
    # tabs must come early in pPr (after pStyle/keepNext etc.) — put it first after pStyle
    idx=1 if ppr.find('w:pStyle',ns) is not None else 0
    ppr.insert(idx,tabs)

def normalise_runs(p):
    """Strip every direct tab and leading/trailing spaces from direct text runs; return the text runs in order."""
    runs=[]
    for r in p.findall('w:r',ns):
        if r.find('.//'+q('drawing')) is not None or any(c.tag.endswith('AlternateContent') for c in r): continue
        for c in list(r):
            if c.tag==q('tab'): r.remove(c)
        if r.find('w:t',ns) is not None: runs.append(r)
    return runs

def tab_before(r):
    t=r.find('w:t',ns); i=list(r).index(t); r.insert(i,etree.Element(q('tab')))

def one_slot(p, pos):
    """'   ({{x}})' or '⇥ {{x}}' → '⇥({{x}})' on a center tab."""
    set_center_tabs(p,[pos])
    runs=normalise_runs(p)
    texts=[r.find('w:t',ns) for r in runs]
    full=''.join(t.text or '' for t in texts).strip()
    # keep the run that held the placeholder (its formatting is the real one; spacing runs may be bold)
    k=next(i for i,t in enumerate(texts) if t.text and '{{' in t.text)
    for t in texts: t.text=''
    texts[k].text=full
    tab_before(runs[k])
    for i,r in enumerate(runs):
        if i!=k: r.getparent().remove(r)

def fix_text(root, old, new):
    n=0
    for t in root.iter(q('t')):
        if t.text and old in t.text:
            t.text=t.text.replace(old,new); n+=1
    return n

src, dst, kind = sys.argv[1], sys.argv[2], sys.argv[3]
z, root = load(src)
PROP=5330
if kind in ('PTK','MY'):
    # case prefix: "คดีที่ ดปบ.ร.{{case_number}}" → "คดีที่ {{case_prefix}}{{case_number}}" (header box + fallback)
    n=0
    for p in root.iter(q('p')):
        ts=p.findall('w:r/w:t',ns)  # direct runs only — the outer paragraph that anchors the box must not match
        s=''.join(t.text or '' for t in ts)
        if '{{case_number}}' in s and 'ดปบ.ร.' in s:
            new=s.replace('ดปบ.ร.{{case_number}}','{{case_prefix}}{{case_number}}')
            for t in ts: t.text=''
            ts[0].text=new
            ts[0].set('{http://www.w3.org/XML/1998/namespace}space','preserve')
            n+=1
    assert n==2,n
    # proposer name / position on the D5 axis
    one_slot(find(root,'{{proposer_name}}'),PROP)
    one_slot(find(root,'{{proposer_position}}'),PROP)
elif kind=='VIS':
    one_slot(find(root,'{{proposer_name}}'),PROP)
    one_slot(find(root,'{{proposer_position}}'),PROP)
    APPR=6300
    one_slot(find(root,'({{approver_name}})'),APPR)
    one_slot(find(root,'{{approver_position}}'),APPR)
    HS=1350
    one_slot(find(root,'({{vis_head_service_name}})'),HS)
    one_slot(find(root,'{{vis_head_service_position}}',0) if direct_text(find(root,'{{vis_head_service_position}}',0)).strip().startswith('{{') else find(root,'{{vis_head_service_position}}',1),HS)
    # D2 director flush right: center 6650 → 7650
    DIR=7650
    one_slot(find(root,'({{vis_director_name}})'),DIR)
    one_slot(find(root,'{{vis_director_position}}'),DIR)
    # D4 typos
    assert fix_text(root,'ฝ่าบบริการ','ฝ่ายบริการ')==1
    p=find(root,'งานพรมแดนฯ ดำเนินการ')
    hit=0
    for t in p.findall('w:r/w:t',ns):
        if t.text and t.text.startswith('ส่ง ') : t.text='ส่ง'+t.text[4:]; hit+=1
        elif t.text=='ส่ง' : pass
    if not hit:
        ts=p.findall('w:r/w:t',ns); s=''.join(t.text or '' for t in ts)
        assert s.startswith('ส่ง '), repr(s)
        for t in ts: t.text=''
        ts[0].text=s.replace('ส่ง ','ส่ง',1)
save(src,dst,root)
print('ok',kind)
