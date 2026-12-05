/* Deterministic, print-safe SVG diagram factory. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const base = (body, viewBox="0 0 360 150") => {
    const v=viewBox.trim().split(/[ ,]+/).map(Number);
    const width=(v.length===4&&v[2]>0)?v[2]:360, height=(v.length===4&&v[3]>0)?v[3]:150;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}"><rect x="0" y="0" width="360" height="150" fill="#fff"/>${body}</svg>`;
  };
  const line=(x1,y1,x2,y2,extra="")=>{
    const match=extra.match(/stroke-width="([^"]+)"/);
    const width=match?match[1]:"2.4";
    const attrs=extra.replace(/stroke-width="[^"]+"/,"").trim();
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111" stroke-width="${width}" ${attrs}/>`;
  };
  const txt=(x,y,t,size=15)=>`<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" fill="#111" text-anchor="middle">${esc(t)}</text>`;
  function parse(raw){
    const [type,...parts]=raw.split("|"), p={};
    parts.forEach(x=>{const i=x.indexOf("=");if(i>0)p[x.slice(0,i).trim()]=x.slice(i+1).trim();});
    return {type:type.trim().toLowerCase(),p};
  }
  function make(raw){
    if(!raw)return null;
    const {type,p}=parse(raw); let b="", viewBox="0 0 360 150";
    if(type==="triangle"){
      const labels=(p.labels||"A,B,C").split(",");
      const a=(p.angles||"").split(",");
      b=`<path d="M180 18 L55 128 L305 128 Z" fill="none" stroke="#111" stroke-width="2.6"/>`;
      b+=txt(180,13,labels[0])+txt(42,145,labels[1])+txt(318,145,labels[2]);
      if(a.length===3)b+=txt(180,112,a[0]+"°",12)+txt(82,119,a[1]+"°",12)+txt(278,119,a[2]+"°",12);
      viewBox="25 0 310 150";
    } else if(type==="circle"){
      b=`<circle cx="180" cy="75" r="55" fill="none" stroke="#111" stroke-width="2.6"/>${line(125,75,235,75)}${line(180,20,180,130)}${txt(180,12,"O")}`;
      viewBox="100 0 160 150";
    } else if(type==="sequence"){
      const vals=(p.values||"1,2,3,?").split(",");
      const gap=7, w=Math.min(66,300/vals.length), total=vals.length*w+(vals.length-1)*gap, start=(360-total)/2;
      vals.forEach((v,i)=>{const x=start+i*(w+gap);b+=`<rect x="${x}" y="48" width="${w}" height="52" rx="4" fill="white" stroke="#111" stroke-width="2"/>`+txt(x+w/2,81,v,16);});
      viewBox="15 20 330 110";
    } else if(type==="coordinate"||type==="graph"){
      b+=`<defs><marker id="arr" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#111"/></marker></defs>`;
      b+=line(35,125,330,125,'marker-end="url(#arr)"')+line(55,137,55,15,'marker-end="url(#arr)"');
      b+=`<path d="M75 115 Q175 -35 300 110" fill="none" stroke="#111" stroke-width="2.8"/>`+txt(337,143,"x",12)+txt(42,13,"y",12);
      viewBox="20 0 330 150";
    } else if(type==="dice"){
      const die=(x,y,n)=>{let s=`<rect x="${x}" y="${y}" width="78" height="78" rx="7" fill="white" stroke="#111" stroke-width="2.4"/>`;const pts={1:[[39,39]],2:[[20,20],[58,58]],3:[[20,20],[39,39],[58,58]],4:[[20,20],[58,20],[20,58],[58,58]],5:[[20,20],[58,20],[39,39],[20,58],[58,58]],6:[[20,18],[20,39],[20,60],[58,18],[58,39],[58,60]]}[Math.max(1,Math.min(6,Number(n)||1))];pts.forEach(([a,b])=>s+=`<circle cx="${x+a}" cy="${y+b}" r="5.5" fill="#111"/>`);return s;};
      const ns=(p.values||"1,3,5").split(",").map(Number);
      ns.slice(0,3).forEach((n,i)=>b+=die(45+i*105,36,n));
      viewBox="25 20 310 110";
    } else if(type==="venn"){
      b=`<circle cx="150" cy="75" r="53" fill="none" stroke="#111" stroke-width="2.6"/><circle cx="210" cy="75" r="53" fill="none" stroke="#111" stroke-width="2.6"/>`+
        txt(125,80,p.left||"A",17)+txt(235,80,p.right||"B",17)+txt(180,80,p.middle||"AB",13);
      viewBox="85 5 190 140";
    } else if(type==="clock"){
      const time=(p.time||"4:00").split(":");
      const hour=(Number(time[0])||12)%12, minute=Math.max(0,Math.min(59,Number(time[1])||0));
      b=`<circle cx="180" cy="75" r="57" fill="white" stroke="#111" stroke-width="2.6"/>`;
      for(let i=1;i<=12;i++){const a=(i*30-90)*Math.PI/180;b+=txt(180+44*Math.cos(a),80+44*Math.sin(a),i,12);}
      const ma=(minute*6-90)*Math.PI/180, ha=((hour+minute/60)*30-90)*Math.PI/180;
      const mx=180+43*Math.cos(ma), my=75+43*Math.sin(ma), hx=180+29*Math.cos(ha), hy=75+29*Math.sin(ha);
      b+=line(180,75,mx,my,'stroke-width="2.2"')+line(180,75,hx,hy,'stroke-width="3.4"')+`<circle cx="180" cy="75" r="3.5" fill="#111"/>`;
      viewBox="105 0 150 150";
    } else if(type==="polygon"){
      const n=Math.max(3,Math.min(12,Number(p.sides)||5));
      const pts=Array.from({length:n},(_,i)=>`${180+62*Math.cos(2*Math.PI*i/n-Math.PI/2)},${75+62*Math.sin(2*Math.PI*i/n-Math.PI/2)}`).join(" ");
      b=`<polygon points="${pts}" fill="none" stroke="#111" stroke-width="2.8"/>`;
      viewBox="105 0 150 150";
    } else if(type==="fold"){
      b=`<rect x="85" y="20" width="190" height="110" fill="white" stroke="#111" stroke-width="2.6"/>${line(180,20,180,130,'stroke-dasharray="6 4"')}${line(85,75,275,75,'stroke-dasharray="6 4"')}`;
      viewBox="65 0 230 150";
    } else return null;
    return base(b,viewBox);
  }
  window.DiagramSVG={make};
})();
