import re,sys
base=open('s8.html').read()
C4='file:///home/user/2026-Design-New-Grad/scentro/collection4/assets/cutouts/'
C3='file:///home/user/2026-Design-New-Grad/scentro/collection3/assets/cutouts/'
PK={
'warm_men':('Cozy Winter',"MEN'S PACKAGE",[('J101','j101',C4+'orig_jpg_scandal_pour_homme.png','Scandal Pour Homme',340),('W129','w129',C4+'orig_pr_1_million_elixir.png','1 Million Elixir',370),('A115','a115',C4+'orig_armani_swy_intensely.png','Stronger With You Intensely',250)]),
'honey_woods':('Honey & Woods',"MEN'S PACKAGE",[('J108','j108',C4+'orig_jpg_le_male_elixir.png','Le Male Elixir',370),('P102','p102',C4+'orig_pr_1_million_lucky.png','1 Million Lucky',390),('Y102','y102',C4+'orig_ysl_myslf.png','MYSLF',400)]),
'vanilla_coffee':('Vanilla & Coffee',"WOMEN'S PACKAGE",[('W213','w213',C3+'orig_ysl_black_opium.png','Black Opium',330),('Y104','y104',C3+'orig_ysl_black_opium_over_red.png','Black Opium Over Red',290),('B105','b105',C3+'orig_burberry_her_elixir.png','Burberry Her Elixir',235)]),
}

L='file:///tmp/claude-0/story6/'
PK['sweet_floral']=('Sweet & Floral',"WOMEN'S PACKAGE",[('B107','b107',C3+'orig_burberry_goddess.png','Burberry Goddess',300),('Y102','y102w',L+'orig_libre.png','Libre',290),('B103','b103',C3+'orig_burberry_her_edp.png','Burberry Her',235)])
PK['for_two']=('For Two','FOR HER & HIM',[('J107','j107',L+'orig_scandal_absolu_w.png','Scandal Absolu',360),('D116','d116',C3+'orig_dg_q_edp.png','Q by Dolce&Gabbana',300),('J108','j108',C4+'orig_jpg_le_male_elixir.png','Le Male Elixir',370)])
def slots(items):
    s=''
    for i,(code,m,o,name,oh) in enumerate(items):
        s+=f'''<div class="col" style="left:{30+i*340}px"><div class="sh"></div><img class="o" src="{o}" style="height:{oh}px"><img class="m" src="file:///tmp/claude-0/story6/c_{m}.png">
<div class="nm"><b>{code}</b><em>INSPIRED BY</em><u>{name}</u></div></div>'''
    return s
for k,(title,sub,items) in PK.items():
    h=re.sub(r'<div class="col".*</div></div>(?=</body>)',slots(items),base,flags=re.S)
    h=h.replace('Cozy Winter',title).replace("MEN'S PACKAGE",sub)
    open(f'pk_{k}.html','w').write(h)
