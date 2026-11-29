import json,sys,os,hashlib,re
F,LEAD,HOMES=sys.argv[1],sys.argv[2],sys.argv[3:]
rows=[json.loads(l) for l in open(F)]
lead_path='.pace/team/agents/pace-project-lead.md'
lead=open(LEAD,encoding='utf-8').read()
lhash=hashlib.sha256(lead.replace('\r\n','\n').encode()).hexdigest()
out={}
def check(rows, mask=None):
    res={}
    # (2) start instruction: first user text row
    first=next(r for r in rows if r.get('type')=='user' and isinstance(r['message']['content'],str))
    txt=first['message']['content']
    m=re.search(r'=== TASK ===\n(.*)',txt)
    line=m.group(1) if m else ''
    res['2_start_first_line']= line.startswith(f'먼저 {lead_path}를 읽고 팀 구성원 pace-project-lead의 정의대로 일한다') and lhash in line
    # (3) SessionStart hook attachment
    hook=[r['attachment'] for r in rows if r.get('type')=='attachment' and r['attachment'].get('type')=='hook_additional_context' and r['attachment'].get('hookEvent')=='SessionStart']
    content=''
    if hook and mask!='hook':
        c=hook[0].get('content'); content=c if isinstance(c,str) else '\n'.join(x if isinstance(x,str) else x.get('text','') for x in c)
    pm=re.search(r'\[PACE-BOOT\] 프로필: (\S+)',content)
    res['3_profile_line']=pm.group(1) if pm else None
    res['3_sections']=all(s in content for s in ('## SOUL','## USER'))
    for h in HOMES:
        name=pm.group(1) if pm else 'default'
        user=os.path.join(h,'profiles',name,'USER.md')
        soul=os.path.join(h,'profiles',name,'SOUL.md')
        ok=None
        if os.path.exists(user):
            u=open(user,encoding='utf-8').read().strip()
            body=u.split('---',2)[-1].strip() if u.startswith('---') else u
            ok=bool(content) and body in content
            if os.path.exists(soul):
                s=open(soul,encoding='utf-8').read(); sb=s.split('---',2)[-1].strip() if s.startswith('---') else s.strip()
                ok=ok and sb in content
        res['3_user_matches_home:'+('isolated' if 'scratchpad' in h else '~/.pace')]=ok
    # (4) lead read: tool_use on lead path with linked successful result whose content contains full committed file
    uses={b['id']:b for r in rows if r.get('type')=='assistant' for b in r['message']['content'] if b.get('type')=='tool_use' and lead_path in json.dumps(b['input'],ensure_ascii=False)}
    full=[]
    for r in rows:
        if r.get('type')!='user' or isinstance(r['message']['content'],str): continue
        for b in r['message']['content']:
            if b.get('type')=='tool_result' and b['tool_use_id'] in uses and not b.get('is_error'):
                t=b['content'] if isinstance(b['content'],str) else ''.join(x.get('text','') for x in b['content'])
                if mask=='lead': t=t.split('\n## 정체성')[0]+'\n## 정체성\n\n'+lead.split('## 정체성\n\n')[1].split('\n')[0]
                full.append((b['tool_use_id'][-6:],uses[b['tool_use_id']]['name'], lead.rstrip('\n') in t, len(t)))
    res['4_lead_full_result']=[f for f in full if f[2]]
    res['4_lead_results_seen']=len(full)
    # (5) short reply: last assistant text
    texts=[b['text'] for r in rows if r.get('type')=='assistant' for b in r['message']['content'] if b.get('type')=='text']
    res['5_reply_chars']=len(texts[-1]) if texts else 0
    res['5_reply_excerpt']=texts[-1][:200] if texts else ''
    return res
print('lead committed sha256', lhash)
for mask in (None,'hook','lead'):
    print('== mask', mask); print(json.dumps(check(rows,mask),ensure_ascii=False,indent=1))
