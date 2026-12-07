from PIL import Image, ImageDraw, ImageFilter
S='/home/user/2026-Design-New-Grad/scentro/collection4/assets/source/'
def mask(box=(473,284,711,706),cap=(544,150,637,292),r=24):
    m=Image.new('L',(828*4,828*4),0);d=ImageDraw.Draw(m)
    k=4
    x0,y0,x1,y1=[v*k for v in box];mid=(y0+y1)//2
    d.rounded_rectangle([x0,y0,x1,mid+40],radius=24*k,fill=255,corners=(True,True,False,False))
    d.rounded_rectangle([x0,mid-40,x1,y1],radius=11*k,fill=255,corners=(False,False,True,True))
    d.rectangle([v*k for v in cap],fill=255)
    return m.resize((828,828),Image.LANCZOS)
def cut(n,out,**kw):
    im=Image.open(S+n+'_scentrojo_packshot.webp').convert('RGBA');m=mask(**kw);im.putalpha(m)
    im=im.crop((460,140,734,724));im.save(out)
    return im
if __name__=='__main__':
    for n in ['a115','w129','j101']:
        im=cut(n,f'c_{n}.png');bg=Image.new('RGBA',im.size,(200,60,60,255));bg.alpha_composite(im);bg.save(f'chk_{n}.png')
    row=Image.new('RGB',(274*3,584))
    for i,n in enumerate(['a115','w129','j101']):row.paste(Image.open(f'chk_{n}.png').convert('RGB'),(i*274,0))
    row.save('chk_row.png')
