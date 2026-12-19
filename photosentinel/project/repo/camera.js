// Original illustrations. All captures share a fixed viewpoint and floor spacing.
(function () {
  'use strict';
  const heights = [[0,0],[1,1],[1,1],[2,2],[2,2],[3,2],[3,2],[4,2],[4,2],[5,3],[5,4],[6,5],[6,6]];
  const left = [116, 703], floor = 61, base = 550;
  function draw(canvas, week, levels = heights[week]) {
    const c = canvas.getContext('2d', {willReadFrequently:true});
    let seed = 83;
    const rand = () => (seed = seed*16807 % 2147483647) / 2147483647;
    function rect(x,y,w,h,colour) { c.fillStyle=colour; c.fillRect(x,y,w,h); }
    function path(points,colour,weight) {
      c.beginPath();
      for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
      if (weight) { c.strokeStyle=colour; c.lineWidth=weight; c.stroke(); }
      else { c.closePath(); c.fillStyle=colour; c.fill(); }
    }
    function circle(x,y,r,colour) {
      c.fillStyle=colour; c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill();
    }
    function gradient(y,h,a,b) {
      const g=c.createLinearGradient(0,y,0,y+h);
      g.addColorStop(0,a); g.addColorStop(1,b); return g;
    }
    function block(x,y,w,h,d,front,side,top) {
      rect(x,y,w,h,front);
      path([x+w,y,x+w+d,y-d*.46,x+w+d,y+h-d*.46,x+w,y+h],side);
      path([x,y,x+d,y-d*.46,x+w+d,y-d*.46,x+w,y],top);
    }
    const dark='#233842', orange='#e97727', gold='#ffb039', steel='#49575b';
    // A hazy skyline beyond the tree line.
    rect(0,0,1280,400,gradient(0,355,['#77b6cc','#86bccb','#6ba8c2'][week%3],'#ffedcf'));
    for(let i=0;i<12;i++){
      const x=(rand()*1500+week*26)%1500-200, y=rand()*165+44;
      c.save(); c.translate(x,y); c.scale(.6+rand(),.35); c.globalAlpha=.52;
      c.beginPath();
      for(let j=0;j<9;j++){
        const r=rand()*40+17;
        c.moveTo(j*17+r,0); c.arc(j*17,0,r,Math.PI,2*Math.PI); c.closePath();
      }
      c.fillStyle='#fff9e7';c.fill();c.restore();
    }
    for(let i=0;i<2;i++){
      const hills=[0,390];
      for(let x=0;x<=1300;x+=26) hills.push(x,274+i*37+Math.sin(x*.009+i)*25+rand()*9);
      path([...hills,1280,390],i?'#9eb1b1':'#bac6c1');
    }
    for(let i=0;i<54;i++){
      const x=rand()*1290, h=30+rand()**3*136, w=22+rand()*53;
      block(x,380-h,w,h,12,i%2?'#c4c9c0':'#d5d5c8','#97a9aa','#e8e1cc');
      for(let j=0;j<h-12;j+=9)rect(x+3,388-h+j,w-6,4,'#91a7ac88');
      if(i%3===0)rect(x+8,367-h,3,13,'#a7abaa');
    }
    function tree(x,y,r) {
      rect(x-3,y-r,6,r*1.6,'#695c4c');
      circle(x,y-r,r,'#384f45');
      for(let k=0;k<14;k++){
        const a=rand()*Math.PI*2;
        circle(x+Math.cos(a)*r*.69,y-r+Math.sin(a)*r*.69,r*(.29+rand()*.24),k%2?'#486754':'#5b7558');
      }
      circle(x-r*.28,y-r*1.36,r*.64,'#7e935e');
      circle(x-r*.56,y-r*1.54,r*.31,'#91a965');
    }
    rect(0,380,1280,350,gradient(380,345,'#b7956f','#dec19a'));
    for(let x=-15;x<1320;x+=24)tree(x,389,12+rand()*26);
    rect(0,385,1280,24,'#637073');
    for(let i=0;i<1280;i+=60)rect(i,396,32,2,'#f5e8cc');
    for(let i=0;i<4000;i++)rect(rand()*1280,412+rand()*260,rand()*8,rand()*3,i%2?'#8b59382a':'#f6dab74f');
    for(let i=0;i<1280;i+=44) {
      rect(i,404,43,22,'#a8ada5'); rect(i,404,3,22,steel);
    }
    // Tower crane. The trolley and hook move as the work advances.
    const crane='#db7521', hook=185+(week*113)%380;
    for(let i=98;i<510;i+=30){
      path([615,i,643,i,615,i+30,643,i+30,615,i],crane,3);
    }
    for(const x of [614,642])rect(x,93,5,420,crane);
    rect(614,93,2,411,gold);
    path([107,84,630,17,886,84,630,17,375,84],'#495963',2.2);
    path([606,88,630,17,654,88],crane,6);
    for(let i=76;i<916;i+=40)path([i,100,i+20,81,i+40,100],crane,3);
    rect(73,79,846,5,gold); rect(73,98,846,5,crane);
    rect(840,91,68,42,'#64605b');
    for(let i=0;i<4;i++)rect(838+i*17,89,14,41,'#a6a097');
    rect(574,95,43,36,'#f0a53a');rect(578,99,28,21,'#345567');
    rect(604,104,54,8,'#934827');
    rect(hook,103,2,49+week%3*12,steel);rect(hook+12,103,2,49+week%3*12,steel);
    rect(hook-3,148+week%3*12,20,11,orange);
    path([hook+7,157+week%3*12,hook+7,169+week%3*12,hook,169+week%3*12,hook,164+week%3*12],dark,3);
    // Slabs, openings, formwork and edge protection.
    function wing(x,n) {
      path([x,564,x+450,566,x+595,512,x+70,493],'#694c375e');
      block(x-9,base,408,14,92,'#d7c4a6','#776e63','#f1ddbd');
      for(let k=0;k<n;k++){
        const y=base-(k+1)*floor;
        rect(x,y,390,floor,gradient(y,floor,'#172b39','#50616a'));
        for(let j=0;j<6;j++){
          const a=x+65*j;
          rect(a+42,y+13,9,43,'#637378');
          path([a+13,y+52,a+35,y+36,a+65,y+36,a+65,y+57,a+13,y+57],'#8c8d81');
          block(a,y,12,61,8,'#ebdeca','#908e83','#f4e4cc');
          rect(a,y+11,12,8,'#bfae97');
          if(k+3<n) {
            rect(a+13,y+13,51,44,'#466775');
            path([a+13,y+13,a+47,y+13,a+23,y+57,a+13,y+57],'#79a2aa');
            rect(a+38,y+12,3,45,'#c8c6b8');
            rect(a+13,y+41,51,2,'#294a54');
          }
        }
        path([x+390,y,x+482,y-42,x+482,y+19,x+390,y+61],'#25363e');
        for(let j=0;j<4;j++)rect(x+388+j*28,y-j*13,9,62,'#a6a396');
        block(x-4,y,400,11,92,'#f0e1c7','#a29f92','#f7ebd6');
        for(let j=1;j<=7;j++)rect(x-4+j*50,y+1,1,10,'#c1b6a7');
        rect(x-5,y+10,401,2,'#927e65');
        if(k+2>=n){
          for(let j=0;j<=15;j++)rect(x+j*26,y+35,2,24,orange);
          rect(x,y+36,390,3,gold); rect(x,y+47,390,2,orange);
        }
      }
      const y=base-n*floor;
      for(let i=0;i<7;i++){
        const a=x+i*64;
        for(let j=0;j<3;j++)rect(a+j*5,y-24,2,24,'#824531');
        if((i+week)%4!==1)block(a,y-18,13,18,7,'#d7c7a9','#a08771','#eee1ba');
      }
      for(let j=0;j<4;j++)block(x+88+(week*19)%142,y-14-j*5,84,4,21,'#bd6433','#96552b','#ea9c4a');
      for(let j=0;j<9;j++)rect(x-4+j*50,y-17,3,17,orange);
      rect(x-5,y-17,403,3,orange);
      // Construction hoist.
      if(n){
        rect(x+48,y-16,39,n*floor+20,'#1f3a4966');
        for(let j=0;j<2;j++)rect(x+45+j*32,y-13,4,n*floor+16,steel);
        for(let i=base;i>y;i-=30)path([x+47,i,x+80,i-15,x+47,i-30],steel,3);
        const lift=y+12+((week*26)%(n*floor-39));
        rect(x+38,lift,51,31,orange);rect(x+42,lift+4,43,16,steel);
        for(let j=0;j<6;j++)rect(x+46+j*7,lift+4,2,16,gold);
      }
    }
    wing(left[0],levels[0]);wing(left[1],levels[1]);
    for(let i=0;i<6;i++)block(400,609-i*5,99,5,46,'#a96334','#89481e','#f7983e');
    for(let i=0;i<4;i++)block(895+i*51,583,46,36,26,'#ece2cb','#9b958a','#fff6ed');
    function truck(x,y) {
      path([x-8,y,x+189,y,x+222,y-22,x+40,y-30],'#543a3077');
      block(x+5,y-61,112,45,14,'#476474','#30404a','#849293');
      for(let i=0;i<10;i++)rect(x+9+i*11,y-59,3,41,'#334f5e');
      block(x+121,y-51,50,37,13,'#faf2db','#c7beac','#fdf8ec');
      rect(x+134,y-46,34,16,dark); rect(x+121,y-25,50,6,orange);
      rect(x,y-17,177,9,dark);
      for(const a of [22,51,145]){circle(x+a,y-8,13,'#202b30');circle(x+a,y-8,6,'#acb3b1');}
    }
    truck(123+week*63%606,613);
    rect(0,662,1280,75,'#525b60');
    for(let i=0;i<1280;i+=112)rect(i,701,62,4,'#eee5d8');
    for(let i=0;i<1280;i+=64){
      rect(i,614,63,53,'#344c55');
      rect(i,614,64,5,'#f1d5a0');
      rect(i,619,4,48,'#688187');
      for(let j=1;j<6;j++)rect(i+10*j,620,2,46,'#47636a');
    }
    for(let i=0;i<7;i++)block(507+i*49,651,48,27,11,i%2?'#f6efe0':orange,'#965838','#f8ce90');
    for (const x of [9,1266,1223,40])tree(x,691,63+rand()*56);
  }
  window.siteCamera={draw,left,floor,base};
}());
