import {shape} from './ronin.js';


// Birth AI portraits. Shared enamel, metal and luminous cores unify the set.
export function heirloom(c,{id,color},t){
  const ink='#080e25',steel='#455879',gold='#ffcf72',white='#fff9dc',glow='#6affff';
  const rect=(fill,x,y,w,h)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
  const poly=(...v)=>shape(c,...v);
  function disc(fill,x,y,r){
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,7);c.fill();
  }
  function rim(fill,x,y,r,l=5,ry=r){
    c.strokeStyle=fill;c.lineWidth=l;c.beginPath();c.ellipse(x,y,r,ry,0,0,7);c.stroke();
  }
  function jewel(x=0,y=0,r=23){
    disc(ink,x,y,r+6);rim(gold,x,y,r+3,3);
    poly(color,x,y-r,x+r,y,x,y+r,x-r,y);
    poly(white,x,y-r,x+3,y,x-r,y);
    poly(steel,x,y+r,x+3,y,x+r,y);
    disc(glow,x,y,r*(.29+.09*Math.sin(t*.11)));
  }
  function chain(x,y,n,dx,dy){
    for(let i=0;i<n;i++){
      const a=x+dx*i,b=y+dy*i;
      rim(i%2?gold:white,a,b,i%2?14:7,5,19);
    }
  }
  c.save();c.translate(0,Math.sin(t*.055)*5);c.rotate(-.19+.045*Math.sin(t*.03));
  switch(id){
    case 0:
      c.rotate(.19);
      poly(ink,-80,110,-70,75,-41,49,-26,-27,26,-27,41,49,70,75,80,110);
      poly(white,-66,88,-33,46,-20,-30,20,-30,33,46,66,88);
      poly(steel,13,-27,27,47,59,84,8,84);
      rect(gold,-75,84,150,18);rect(ink,-81,102,162,12);
      disc(ink,0,-75,53);disc(white,0,-75,45);disc(gold,9,-66,32);
      disc(white,-10,-83,33);rect(ink,-48,-40,96,22);rect(gold,-44,-36,88,12);
      jewel(0,24,22);break;
    case 1:
      rect(ink,-146,-36,292,20);rect(gold,-145,-33,290,6);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        poly(ink,8,-26,133,-33,123,31,105,54,33,50,15,29);
        poly(color,17,-21,125,-25,115,24,100,46,38,42,22,23);
        poly('#153650',23,-16,119,-20,110,20,98,39,42,37,28,20);
        poly('#72e9f5',34,-13,65,-15,35,19);
        poly('#e5feff',75,-15,93,-16,51,34,39,28);
        c.restore();
      }
      jewel(0,-15,9);break;
    case 2:
      c.rotate(.63);
      poly(ink,-13,-68,13,-68,7,97,0,145,-8,99);
      poly(white,-7,-68,6,-68,0,131);
      poly(steel,0,-67,7,-67,0,131);
      for(let i=0;i<3;i++){
        c.beginPath();c.moveTo(-8,-71);c.bezierCurveTo(-220,8,122,42,71,114+i*11);
        c.lineWidth=4;c.strokeStyle=i===1?white:color;c.stroke();
      }
      jewel(0,-78,45);break;
    case 21:
      c.rotate(.9);
      for(const y of [-26,26]){
        rim(ink,0,y,98,25,52);rim(y<0?gold:color,0,y,98,14,52);rim(white,0,y-4,98,3,52);

      }
      jewel(62,68,18);jewel(-68,-60,17);break;
    case 3:
      rect(ink,-44,-133,88,120);rect(steel,-33,-133,66,95);
      for(let i=0;i<5;i++)rect(gold,-38,-126+i*17,76,7);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);c.rotate(.08*Math.sin(t*.08));
        poly(ink,0,-56,82,-67,127,8,99,86,24,121,71,44,57,1,0,7);
        poly(color,19,-46,78,-55,114,6,89,73,48,98,85,47,68,-6,14,-5);
        poly(white,112,12,87,69,48,98,74,60);
        disc(steel,70,-25,18);disc(gold,70,-25,10);c.restore();
      }
      jewel(0,-18,39);break;
    case 4:chain(-82,-100,6,16,25);chain(82,-100,6,-16,25);rim(gold,0,57,50,16);jewel(0,57);break;
    case 5:case 31:
      poly(ink,-67,-60,62,-60,96,7,56,72,61,120,-61,120,-50,63,-79,17);
      rect(steel,-49,58,100,55);rect(gold,-61,91,122,14);
      for(let j=0;j<4;j++){
        const x=-72+j*35,y=-98+6*Math.abs(j-1);
        rect(ink,x,y,34,74);rect(id===5?gold:'#cb4739',x+3,y+4,28,61);
        rect(white,x+4,y+5,23,7);rect(steel,x+3,y+29,28,7);
      }
      poly(color,-69,-24,55,-24,77,8,39,60,-38,60);jewel(0,14,35);
      if(id===31)for(let i=-1;i<=1;i++)poly(gold,i*39-17,-85,i*39,-141,i*39+9,-94);break;
    case 6:case 14:case 28:case 30:
      if(id===30){
        for(let i=0;i<19;i++){disc(ink,0,-94,17);disc(i%3?color:gold,0,-94,13);disc(white,-3,-98,4);c.rotate(Math.PI*2/19);}
        jewel(0,95);break;
      }
      rim(gold,0,-82,39,6,53);rect(white,-6,-48,12,54);
      if(id===6){
        rect(color,-32,0,64,84);
        for(let j=1;j<7;j++)rect(ink,-32,j*11,64,4);
        for(const y of [-9,84])rect(gold,-47,y,94,13);
      }else{
        disc(ink,0,37,78);rim(gold,0,37,72,7);
        if(id===14)for(const x of [-1,1])poly(glow,0,38,50*x,-4,38*x,36,0,70);
        else for(let i=0;i<6;i++)rim(color,0,25+i*8,60-i*4,5,25);
      }
      jewel(0,37);break;
    case 7:case 26:case 27:
      if(id===26)rect(gold,-3,-131,6,78);
      poly(white,0,-89,82,-23,0,122,-82,-23);
      poly(color,0,-80,75,-20,0,112,-74,-19);
      poly(steel,0,112,10,-17,75,-20);
      poly(glow,-74,-19,10,-17,0,-80);
      if(id===27)poly(gold,-81,-24,-52,-109,0,-61,60,-112,82,-23,27,-4,0,122,-4,-8);
      if(id===26)rect(gold,-78,-41,156,25);
      if(id===7)for(const x of [-1,1])poly(color,x*86,0,x*121,-40,x*98,37);
      jewel(0,-11,20);break;
    case 8:case 13:
      disc(ink,0,0,100);rim(gold,0,0,96,7);rim(steel,0,0,74,8);
      for(let i=0;i<24;i++){rect(white,-2,-92,4,i%6?10:26);c.rotate(Math.PI/12);}
      if(id===8){c.rotate(t*.016);poly(color,0,-94,20,0,0,91,-19,0);poly(white,0,-94,0,0,-19,0);}
      else poly(gold,-58,30,-8,-103,28,39,82,54);
      jewel();break;
    case 9:case 16:case 19:case 29:
      if(id===29){poly(color,-72,-127,72,-127,31,-30,-31,-30);rect(white,-8,-127,16,96);c.translate(0,32);}
      if(id===16){rect(steel,-125,-47,250,94);rect(gold,-95,-63,190,126);rect(ink,-84,-49,168,98);}
      if(id===19){rect(gold,-31,-97,62,89);disc(color,0,-98,36);c.translate(0,36);}
      if(id===9)for(const side of [-1,1])for(let j=0;j<4;j++)poly(j%2?white:gold,0,26,side*(133-16*j),-77+31*j,side*79,27+j*12);
      disc(ink,0,0,73);rim(gold,0,0,67,8);
      for(let i=0;i<8;i++){poly(color,-9,-32,0,-58,9,-32);c.rotate(Math.PI/4);}
      jewel(0,0,28);break;
    case 10:rim(gold,0,19,85,23);rim(white,0,21,77,5);
      poly(steel,-91,-44,-59,-103,56,-103,88,-44,54,0,-52,0);jewel(0,-48,42);break;
    case 11:
      rect(steel,-130,-23,260,46);
      for(const x of [-65,65]){disc(ink,x,0,61);rim(gold,x,0,56,8);disc(color,x,0,43);rim(white,x,0,34,3);jewel(x,0,19);}break;
    case 12:
      for(let i=0;i<2;i++){poly(i?color:'#723463',-80,22,-120,112,-36,82,42,114,117,61,21,76,-22,30);c.rotate(.32);}
      rim(color,0,-19,83,43,50);rim(white,0,-10,87,4,49);jewel(42,21);break;
    case 15:case 17:case 18:case 22:case 25:
      c.rotate(.8);
      rect(gold,-13,-101,26,212);rect(white,-10,-95,6,195);
      if(id===15){rect(ink,-18,-119,36,137);for(const x of [-44,30])rect(glow,x,-124,15,157);rect(gold,-44,19,89,17);}
      if(id===17){rect(steel,-35,-117,70,234);for(let i=-10;i<=10;i++)rect(white,-31,i*11,i%5?15:31,3);}
      if(id===18){rim(gold,0,-77,45,13);for(let i=0;i<3;i++)rect(gold,0,51+21*i,i%2?33:54,13);}
      if(id===22){rect(steel,-23,-119,46,180);poly(gold,-23,52,0,131,23,52);rect(ink,-2,74,4,56);rect(color,16,-95,14,90);}
      if(id===25){rect(white,-19,-126,38,252);for(let i=-4;i<=4;i++)disc(ink,0,24*i,7);}
      jewel(0,id===18?-77:id===15?29:-30,15);break;
    case 20:rect(gold,-23,-35,151,54);disc(color,-43,0,69);rim(white,-43,0,61,6);rect(ink,65,-35,23,26);jewel(-43,0,33);break;
    case 23:case 24:
      rim(gold,0,-84,40,8);disc(steel,0,-25,63);
      poly(gold,-62,-32,62,-32,86,61,102,78,-102,78,-86,61);
      if(id===24){rect(ink,-64,-36,128,105);disc(white,0,11,48);}
      else disc(color,0,85,22);
      rect(steel,-99,61,198,13);jewel(0,9,31);break;
    case 32:
      for(const x of [-101,7]){rect(gold,x,-79,94,158);rect(steel,x+5,-74,84,148);for(const y of [-54,54])disc(ink,x+48,y,10);}
      for(let i=-2;i<=2;i++)rect(white,-16,i*37-16,32,32);jewel();break;
    case 33:
      rect(gold,-102,-103,204,107);rect(ink,-94,-95,188,91);
      for(let i=-2;i<=2;i++){rect(color,i*28,-76,4,47);disc(white,i*28-8,-31,10);}
      poly(steel,-102,4,102,4,129,49,-129,49);rect(gold,-129,47,258,59);rect(ink,-120,56,240,41);
      for(let i=0;i<12;i++)rect(i%3?white:gold,-91+i*16,14,8,27);
      jewel(0,76,18);break;
  }
  c.restore();
}
