import json, subprocess, os
D = json.load(open('/tmp/claude-0/s/154510954249/scratchpad/hex-bench.json'))
HEX = '/home/user/SKULL/hub/analysis/hex'
cache = []
for pos in D['posList']:
    out = subprocess.run([HEX+'/hex','best','5',','.join(map(str,pos['moves']))],
                         capture_output=True, text=True, cwd=HEX,
                         env={'HEX_TT':'24','PATH':'/usr/bin'}).stdout
    win = []
    for line in out.splitlines():
        if line.startswith('WIN'): win = [int(x) for x in line.split()[1:]]
    cache.append({'moves': pos['moves'], 'win': win})
json.dump(cache, open('/tmp/claude-0/s/154510954249/scratchpad/hex-positions.json','w'))
print('positions', len(cache), 'with-win', sum(1 for c in cache if c['win']))
