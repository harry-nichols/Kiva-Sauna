"""Fits the shed and veranda to the LiDAR points cut out by read-lidar.py: a gabled roof meeting a flat one.
  python3 fit-shed.py <points.npy>   prints the turn, ridge, heights and the edges of both roofs (metres from BNG 355125.4, 175333.1)."""
import numpy as np,sys
p=np.load(sys.argv[1]);x,z,H=p[:,0],p[:,1],p[:,2]-12.33
c,s=np.cos(np.pi/9),np.sin(np.pi/9);X=x*c-z*s;Z=x*s+z*c
m=(H>2.35)&(H<3.6)&(Z>-5.2)&(Z<4.4)&(X>-8)&(X<9.7);x,z,H,X,Z=x[m],z[m],H[m],X[m],Z[m]
from scipy.optimize import least_squares
# model: ridge line at v0, slope k, veranda flat hv; for v in roof
def res(q,a_out=False):
    a,v0,hr,k,hv=q;v=x*np.sin(a)+z*np.cos(a);h=np.maximum(hr-k*np.abs(v-v0),np.where(v>v0,hv,-9));return h-H
r=least_squares(res,[np.radians(18),-1.4,3.45,.27,2.67],loss='soft_l1',f_scale=.05);a,v0,hr,k,hv=r.x
u=x*np.cos(a)-z*np.sin(a);v=x*np.sin(a)+z*np.cos(a);ok=abs(res(r.x))<.12
print('angle',np.degrees(a),'ridge v',v0,'h',hr,'slope',k,'veranda h',hv,'n',ok.sum(),len(x),'rms',res(r.x)[ok].std())
b=ok&(v<v0+(hr-hv)/k-.25);g=ok&(v>v0+(hr-hv)/k+.1);w=g&(u<u[b].min()-.2)
f=lambda t:np.round([t.min(),*np.percentile(t,[1,99]),t.max()],2)
print('building u',f(u[b]),'v',f(v[b]),'join v',v0+(hr-hv)/k);print('veranda u',f(u[g]),'v',f(v[g]),'west part v',f(v[w]) if w.any() else '',w.sum())
print('west ends',np.sort(u[b])[:6].round(2),np.sort(u[g])[:8].round(2),'east',np.sort(u[b])[-6:].round(2),np.sort(u[g])[-6:].round(2))
