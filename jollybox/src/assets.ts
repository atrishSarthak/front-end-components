export type Asset={id:string;name:string;category:'baubles'|'ornaments';src:string;width:number;height:number;size:number;anchor:{x:number;y:number};rotationLimit:number};
const entries:[string,string,Asset['category'],number,number,number,number,number][]=[
 ['RedBauble','Red Bauble','baubles',1263,1245,.103,.49,.027],
 ['GoldGlitterBauble','Gold Glitter Bauble','baubles',1254,1254,.103,.49,.018],
 ['SilverBauble','Silver Bauble','baubles',1254,1254,.103,.49,.015],
 ['RedTeardropBauble','Red Teardrop Bauble','baubles',1024,1536,.078,.50,.035],
 ['GoldTeardropBauble','Gold Teardrop Bauble','baubles',887,1774,.067,.49,.012],
 ['SilverGlitterBauble','Silver Glitter Bauble','baubles',887,1774,.067,.48,.025],
 ['CandyCane','Candy Cane','ornaments',1158,1358,.099,.66,.025],
 ['TreeOrnament','Tree Ornament','ornaments',1100,1430,.104,.50,.018],
 ['SantaOrnaments','Santa Ornaments','ornaments',791,876,.115,.52,.018],
 ['ChristmasStar','Christmas Star','ornaments',791,849,.112,.50,.025],
];
export const assets:Asset[]=entries.map(([id,name,category,width,height,size,x,y])=>({id,name,category,src:`/assets/${category}/${id}.png`,width,height,size,anchor:{x,y},rotationLimit:180}));
export const byId=Object.fromEntries(assets.map(a=>[a.id,a]));
export const treeSrc='/assets/tree/ChristmasTree.png';
export const maskSrc='/assets/tree/tree-mask.svg';
export const collectionConfig={href:'#gifts',demo:true,products:[{name:'A little golden wonder',asset:'GoldGlitterBauble',description:'For the sparkle seekers'},{name:'Sweet Christmas wishes',asset:'CandyCane',description:'A little sweetness, a lot of joy'},{name:'Someone very jolly',asset:'SantaOrnaments',description:'Made for magical little moments'}]};
