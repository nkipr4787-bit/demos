// Scalable device drawings shared with the film. Each view has a 300 x 260 artboard.
(() => {
  const ink='#121316', edge='#344B54', cyan='#02D4FE', teal='#00667B', light='#DAF6FD', white='#FFF';
  const amber='#FFBA63', rust='#8E380B';
  function draw(ctx,kind,status='booked',progress=1) {
    ctx.save();
    ctx.lineJoin=ctx.lineCap='round';
    function box(x,y,w,h,r,fill,stroke,width=3) {
      ctx.beginPath();ctx.roundRect(x,y,w,h,r);
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
    }
    function line(d,colour=ink,width=6) {
      ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.stroke(new Path2D(d));
    }
    function dot(x,y,r,colour){
      ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=colour;ctx.fill();
    }
    function check(x,y,r){
      dot(x,y,r,cyan);
      ctx.save();ctx.translate(x,y);ctx.scale(r/42,r/42);
      line('M-19 0 L-5 14 L20 -14',ink,7);ctx.restore();
    }
    function calendar(x,y){
      box(x-46,y-48,92,90,12,white,ink,6);
      line('M'+(x-45)+' '+(y-21)+'h90',ink,5);
      for(const off of [-23,23])line('M'+(x+off)+' '+(y-57)+'v18',ink,7);
      check(x+1,y+10,24*progress);
    }
    if(kind==='mobile'){
      box(82,9,140,242,25,edge,ink,5);
      box(78,5,138,242,25,ink);
      box(86,14,122,224,18,white);
      box(122,19,50,10,5,ink);
      calendar(147,114);
      box(104,178,85*progress,7,3,teal);
      box(104,194,59*progress,7,3,teal);
      box(122,226,49,4,2,ink);
    }else if(kind==='api'){
      for(let j=2;j>=0;j--){
        const y=36+66*j+Math.round((1-progress)*j*17);
        box(40,y+5,220,62,13,edge,ink,5);
        box(36,y-2,220,60,12,white,ink,6);
        box(54,y+14,102,27,6,ink);
        for(let k=0;k<5;k++) box(63+18*k,y+21,9,13,2,k<3?cyan:edge);
        dot(198,y+27,7,teal);dot(228,y+27,7,ink);
      }
    }else if(kind==='panel'||kind==='desk'){
      if(kind==='desk'){
        box(128,187,44,49,3,edge,ink,5);
        box(82,230,136,12,6,ink);
      }
      const ok=status==='booked';
      box(22,47,260,176,17,edge,ink,5);
      box(16,41,260,176,17,ink);
      box(28,53,236,152,7,white);
      box(34,59,12,140,5,ok?cyan:amber);
      for(let j=0;j<3;j++){
        const y=84+41*j;
        box(64,y,64*progress,8,4,j?edge:teal);
        box(64,y+14,42*progress,5,2,'#90B5C2');
      }
      if(ok)check(197,128,44*progress);
      else{
        dot(197,128,44,amber);
        if(status==='free'){
          dot(197,128,30,white);
          line('M197 110 V129 L211 139',rust,6);
        }else line('M179 110 L215 146 M215 110 L179 146',rust,8);
      }
    }else if(kind==='log'){
      box(91,15,171,215,11,light,ink,6);
      box(78,29,171,215,11,white,ink,6);
      for(let j=0;j<4;j++){
        box(106,60+j*34,112*progress,9,4,teal);
      }
      box(16,112,157,112,10,cyan,ink,6);
      line('M24 124 L94 178 L165 124 M24 210 L68 167 M165 210 L121 167',ink,6);
      check(208,207,40);
    }
    ctx.restore();
  }
  window.drawDevice=draw;
})();
