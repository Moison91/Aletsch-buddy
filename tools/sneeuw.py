"""Rustige ondergrond voor de platte kaart: docs/data/sneeuw.jpg, getekend uit relief.png."""
import sys, numpy as np
from PIL import Image
d=sys.argv[1]; a=np.asarray(Image.open(d+'/relief.png').convert('RGB')).astype('f4'); z=a[...,0]*256+a[...,1]+a[...,2]/256-32768
z=np.asarray(Image.fromarray(z).resize((z.shape[1]*2,z.shape[0]*2),Image.BICUBIC)); gy,gx=np.gradient(z,13.2)
n=np.sqrt(1+gx**2+gy**2); az,alt=np.radians(315),np.radians(42)
sh=(np.sin(alt)+np.cos(alt)*(-gx*np.sin(az)+gy*np.cos(az)))/n; t=np.clip((np.sin(alt)-sh)*1.05,-.25,.75)[...,None]
stops=[700,1300,1750,2050,4300]; col=np.array([[176,200,172],[196,215,196],[224,235,229],[245,249,252],[252,254,255]],'f4')
base=np.stack([np.interp(z,stops,col[:,i]) for i in range(3)],-1); shade=np.array([112,146,186],'f4')
out=np.where(t>0,base*(1-t)+shade*t,base+(255-base)*(-t*2)); Image.fromarray(np.clip(out,0,255).astype('u1')).save(d+'/sneeuw.jpg',quality=82,optimize=True,progressive=True)
