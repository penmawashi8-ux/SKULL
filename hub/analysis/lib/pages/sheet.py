import sys
from PIL import Image
G=sys.argv[1:]
o=Image.new('RGB',(6*300,((len(G)+5)//6)*650))
for i,g in enumerate(G): o.paste(Image.open(g+'.png').convert('RGB').resize((300,650)),(300*(i%6),650*(i//6)))
o.save('all.png')
