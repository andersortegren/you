import yaml, json
k = yaml.safe_load(open('/mnt/project-files/you-kurs/kurs.yaml'))
FIG = {'who.we','who.passion','who.me','what.target','what.portfolio','how.relation','projekt.project'}
FORM = {'who.we':'kryss','what.target':'kryss','projekt.project':'kryss','who.me':'diamant','who.passion':'tabell','what.portfolio':'portfolio','how.relation':'relation'}
INSTR = {
 'who.we':'Forma kulturen i gruppen som gör resan tillsammans. Varje ruta leder in mot löftena i mitten. 1–4 samlar, 5 väljer.',
 'who.passion':'Ett projekt per rad: lägg projektet till vänster, skatta det över raden, och skriv vad du ser till höger.',
 'who.me':'Fyra spår mot din rotpassion: yttre hörnet är vad, den inre triangeln är varför.',
 'what.target':'Fyll 1–4, rangordna arbetsplatserna i 3 och välj Topp 3. Nummer ett blir målet i kommande canvasar.',
 'what.portfolio':'Från mål till nycklar, poängsätt projekten och se vad som saknas.',
 'how.relation':'Hur beskriver du dig själv? Övre raden formar berättelsen, nedre raden tar den ut i kanaler.',
 'projekt.project':'Kravställ projektet. 1–3 hämtas från What, 4 från Who, och allt landar i projektet i mitten.'}
PLATS = {
 'who.we':{'medlemmar':'v','behov':'u','forvantningar':'h','kultur':'n','loften':'m'},
 'what.target':{'kompetenser':'v','kunder':'u','arbetsplatser':'h','forvantningar':'n','topp3':'m'},
 'projekt.project':{'mal':'v','forvantningar':'u','portfolio':'h','egenskaper':'n','projekt':'m'},
 'who.passion':{'projekt':'rader','sjalvskattning':'celler','insikter':'hoger'},
 'what.portfolio':{'mal':'t1','forsta-femman':'t2','saknas':'t3','nycklar':'rader','lyfta':'kolumner','poang':'matris'},
 'how.relation':{'mal':'r1a','nycklar':'r1b','pitch':'r1c','nyckelord':'r1d','kanaler':'bred','prioriterade':'r3a','aktion':'r3b','frekvens':'r3c'},
}
ME = [('kunskaper','1','Mina kunskaper','Saker du lärt dig och är bra på.','c3'),
 ('styrkor','1b','Mina styrkor och förmågor','Saker du har talang för.','i3'),
 ('passioner','2','Mina passioner och intressen','Saker du gillar.','c1'),
 ('drivkrafter','2b','Drivkrafter','Saker du drivs av och som ger dig mening.','i1'),
 ('personlighet','3','Personlighet','Big Five (0–120): neuroticism, extraversion, öppenhet, vänlighet, samvetsgrannhet. RIASEC (0–100): praktisk, analytisk, skapande, social, driftig, noggrann.','c2'),
 ('golden-circle','3b','Golden Circle','Ditt why, how och what.','i2'),
 ('mera-mindre','4','Mera av / mindre av','Saker du vill göra mer eller mindre av.','c4'),
 ('bucketlist','4b','Bucketlist','Saker du vill hinna göra i livet.','i4'),
 ('rotpassion','5','Min rotpassion','Den röda tråd som alla spår pekar på.','m')]
PASSCOLS = 'Resultatet blev; Resultatet känns; Jag hade rollen som; Jag bidrog med; Främsta förmågor; Största utmaning; Mest stolt över; ?'
LIGHT = {'start':'#F5F5F5','who':'#FFE08A','what':'#F9C9D2','how':'#A8E6D8','projekt':'#C9DEFA'}
FILL = {'start':'#E6E6E6','who':'#F2C14E','what':'#F2A3B3','how':'#6FD3BE','projekt':'#97BFF2'}
kurs=[['Nyckel','Värde'],['Namn',k['kurs']['namn']],['Skola',k['kurs']['skola']],['Löfte',k['kurs']['löfte']]]
for i,p in enumerate(k['kurs']['principer']): kurs.append([f'Princip {i+1}',p])
mods=[['modul_id','Namn','Färg','Ljus färg','Syfte']]
cans=[['canvas_id','modul_id','Namn','Form','Visas','Instruktion','Utförande','Status']]
falt=[['fält_id','canvas_id','Nr','Namn','Fråga','Plats','Kolumner']]
for m in k['moduler']:
  mods.append([m['id'],m['namn'],FILL[m['id']],LIGHT[m['id']],m['syfte']])
  for c in m['canvasar']:
    cid=f"{m['id']}.{c['id']}"
    cans.append([cid,m['id'],c['namn'],FORM.get(cid,'lista'),'ja' if cid in FIG else 'nej',INSTR.get(cid,c['instruktion']),c['utförande'],c['status']])
    if cid=='who.me':
      for f in ME: falt.append([f'{cid}.{f[0]}',cid,"'"+f[1],f[2],f[3],f[4],''])
      continue
    for f in c['fält']:
      fq=f['fråga']
      if cid=='who.passion' and f['id']=='sjalvskattning': fq='Skatta varje projekt i kolumnerna.'
      if cid=='who.passion' and f['id']=='projekt': fq='Vilka projekt inventerar du? Ett projekt per rad.'
      falt.append([f"{cid}.{f['id']}",cid,"'"+str(f.get('nr','')) if f.get('nr') else '',f['namn'],fq,PLATS.get(cid,{}).get(f['id'],''),PASSCOLS if (cid=='who.passion' and f['id']=='sjalvskattning') else ''])
# students & answers
now='2026-12-10'
stud=[['student_id','Namn','Inriktning','Grupp','Skapad']]
stud.append(['alex-exempel','Alex Exempel','Art director','Exempel',now])
a=yaml.safe_load(open('/mnt/project-files/you-kurs/studenter/exempel-alex.yaml'))
svar=[['svar_id','student_id','fält_id','Text','Rad','Kolumn','Källa','Skapad','Ändrad']]
n=[0]
def add(fid,text,rad='',kol='',src='claude'):
  n[0]+=1; sid=f'S{n[0]:04d}'; svar.append([sid,'alex-exempel',fid,text,rad,kol,src,now,now]); return sid
for fid,lst in a['svar'].items():
  if fid in('who.me.bigfive','who.me.riasec'): fid='who.me.personlighet'
  for x in lst: add(fid,x['text'],src=x.get('källa','claude'))
# example table data (fictional)
p1=add('who.passion.projekt','Skivomslag för lokalt band',src='exempel')
p2=add('who.passion.projekt','Kampanj för biblioteket',src='exempel')
cols=[c.strip() for c in PASSCOLS.split(';')]
for p,vals in [(p1,['Bra','Stolt','AD','Koncept och typo']),(p2,['Okej','Blandat','Designer','Layout'])]:
  for c,v in zip(cols,vals): add('who.passion.sjalvskattning',v,p,c,'exempel')
add('who.passion.insikter','Jag blir gladast när musik och bild möts',src='exempel')
add('what.portfolio.mal','Designstudio',src='exempel')
k1=add('what.portfolio.nycklar','Typografi',src='exempel'); k2=add('what.portfolio.nycklar','Konceptuellt tänk',src='exempel')
l1=add('what.portfolio.lyfta','Skivomslag',src='exempel'); l2=add('what.portfolio.lyfta','Bibliotekskampanj',src='exempel')
for r,c,v in [(k1,l1,8),(k1,l2,6),(k2,l1,7),(k2,l2,9)]: add('what.portfolio.poang',v,r,c,'exempel')
for name,d in [('kurs',kurs),('mods',mods),('cans',cans),('falt',falt),('stud',stud),('svar',svar)]:
  json.dump(d,open(name+'.json','w'),ensure_ascii=False)
  print(name,len(d))
