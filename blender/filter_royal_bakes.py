"""Light spatial filter to suppress Monte Carlo speckle in runtime light atlases.
Input remains linear; no grading or synthetic glows."""
from pathlib import Path
from PIL import Image,ImageFilter
out=Path(__file__).resolve().parents[1]/'assets/royal-lighting'
for name in ['floor-lamp-irradiance','floor-indirect','floor-contact-ao']:
    p=out/(name+'.png')
    im=Image.open(p).convert('RGB')
    im.filter(ImageFilter.GaussianBlur(.65 if name!='floor-indirect' else .9)).save(p,optimize=True)
