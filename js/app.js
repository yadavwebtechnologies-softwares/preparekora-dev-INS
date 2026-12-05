(() => {
  const $=id=>document.getElementById(id);
  let questions=[],pages=[],pageIndex=0;
  const example=$("bulkInput").value;
  function parseBulk(src){
    const blocks=src.replace(/\r/g,"").split(/^\s*---+\s*$/m).map(x=>x.trim()).filter(Boolean);
    return blocks.map((block,i)=>{
      const lines=block.split("\n"), q={number:i+1,text:"",options:[],answer:"",diagram:""};
      const first=lines.find(x=>/^Q\d*\s*:/i.test(x));
      if(first)q.text=first.replace(/^Q\d*\s*:/i,"").trim();
      else q.text=lines.shift().trim();
      for(const line of lines){
        let m=line.match(/^([A-D])\s*:\s*(.*)$/i);if(m)q.options.push({label:m[1].toUpperCase(),text:m[2].trim()});
        m=line.match(/^ANSWER\s*:\s*(.*)$/i);if(m)q.answer=m[1].trim();
        m=line.match(/^DIAGRAM\s*:\s*(.*)$/i);if(m)q.diagram=m[1].trim();
      }
      return q;
    });
  }
  function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function mathText(s){return esc(s).replace(/\\\((.*?)\\\)/g,"$1").replace(/\$\$(.*?)\$\$/g,"$1");}
  function buildPages(){
    questions=parseBulk($("bulkInput").value);
    if(!questions.length)throw Error("No questions found. Check your bulk input.");
    questions.forEach((q,i)=>{q.number=i+1;if(!q.text)throw Error(`Question ${i+1} has no question text.`);if(q.options.length!==4)throw Error(`Question ${i+1} must have exactly four options (A–D).`);});
    const n=Number($("perPage").value);pages=[];for(let i=0;i<questions.length;i+=n)pages.push(questions.slice(i,i+n));
    pageIndex=0;renderPreview();
    $("pdfBtn").disabled=false;
    $("status").textContent=`Validated ${questions.length} questions across ${pages.length} fixed A4 page(s).`;
  }
  function renderPreview(){
    const n=Number($("perPage").value),rows=n/2, qs=pages[pageIndex]||[];
    $("previewMeta").textContent=`A4 portrait · ${n} fixed cells per page · 2 columns × ${rows} rows`;
    $("pageLabel").textContent=`Page ${pageIndex+1} / ${pages.length}`;
    $("prevPage").disabled=pageIndex===0;$("nextPage").disabled=pageIndex===pages.length-1;
    const paper=$("paper");paper.innerHTML="";
    const head=document.createElement("div");head.className="paper-header";head.innerHTML=`<span>${esc($("brand").value)}</span><span>MCQ PRACTICE</span><span>▦</span>`;paper.append(head);
    const title=document.createElement("div");title.className="paper-title";title.textContent=$("docTitle").value;paper.append(title);
    const grid=document.createElement("div");grid.className="question-grid";grid.style.setProperty("--rows",rows);paper.append(grid);
    for(let i=0;i<n;i++){
      const q=qs[i],cell=document.createElement("div");cell.className="qcell";
      if(q){
        const qt=document.createElement("div");qt.className="qtext";qt.textContent=`Q${q.number}. ${q.text}`;cell.append(qt);
        if(q.diagram){
          const svg=window.DiagramSVG.make(q.diagram);
          if(svg){
            const frame=document.createElement("div");frame.className="diagram-frame";
            const img=document.createElement("img");img.alt="Question diagram";
            img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
            frame.append(img);cell.append(frame);
          }else{
            const note=document.createElement("div");note.className="small-note";
            note.textContent="Unsupported diagram type: "+q.diagram;cell.append(note);
          }
        }
        const opts=document.createElement("div");opts.className="opts";q.options.forEach(o=>{const d=document.createElement("div");d.textContent=`${o.label}. ${o.text}`;opts.append(d)});cell.append(opts);
        if($("answerMode").value==="inline"&&q.answer){const a=document.createElement("div");a.className="ans";a.textContent="Ans: "+q.answer;cell.append(a)}
      }
      grid.append(cell);
    }
    const foot=document.createElement("div");foot.className="paper-footer";foot.innerHTML=`<span>${esc($("brand").value)}</span><span>${String(pageIndex+1).padStart(2,"0")} / ${String(pages.length).padStart(2,"0")}</span>`;paper.append(foot);
  }
  function svgFor(q){return q.diagram?window.DiagramSVG.make(q.diagram):null}
  function pdfText(s){return String(s??"").replace(/\\\((.*?)\\\)/g,"$1").replace(/\$\$(.*?)\$\$/g,"$1");}
  function exportPDF(){
    const n=Number($("perPage").value),rows=n/2,answerMode=$("answerMode").value;
    const pageW=595.28,pageH=841.89,margin=25,headerH=25,titleH=25,footerH=22;
    const contentTop=margin+headerH+titleH,contentH=pageH-margin-footerH-contentTop,cellW=(pageW-2*margin)/2,cellH=contentH/rows;
    const content=[];
    pages.forEach((qs,pi)=>{
      if(pi)content.push({text:"",pageBreak:"before",fontSize:1});
      content.push({text:$("brand").value,absolutePosition:{x:margin,y:margin},fontSize:8,bold:true});
      content.push({text:"MCQ PRACTICE",absolutePosition:{x:pageW-margin-75,y:margin},fontSize:7,alignment:"right"});
      content.push({canvas:[{type:"line",x1:margin,y1:margin+15,x2:pageW-margin,y2:margin+15,lineWidth:.6,lineColor:"#555555"}],absolutePosition:{x:0,y:0}});
      content.push({text:$("docTitle").value,absolutePosition:{x:margin,y:margin+19},width:pageW-2*margin,fontSize:9,bold:true,alignment:"center"});
      for(let j=0;j<n;j++){
        const q=qs[j];if(!q)continue;
        const col=j%2,row=Math.floor(j/2),x=margin+col*cellW+7,y=contentTop+row*cellH+7;
        const maxW=cellW-14;
        const qText=`Q${q.number}. ${pdfText(q.text)}`;
        content.push({text:qText,absolutePosition:{x,y},width:maxW,fontSize:7.4,bold:true,lineHeight:1.12});
        const textLineCount=Math.max(1,Math.min(3,Math.ceil(qText.length/58)));
        let yy=y+(textLineCount*9.2)+5;
        const svg=svgFor(q);
        if(svg){
          const vb=(svg.match(/viewBox="([^"]+)"/)||[])[1]||"0 0 360 150";
          const vbParts=vb.trim().split(/[ ,]+/).map(Number);
          const ratio=(vbParts.length===4&&vbParts[3]>0)?vbParts[2]/vbParts[3]:2.4;
          const maxImageW=maxW*.82;
          const maxImageH=Math.min(86,cellH*.44);
          const imageW=Math.min(maxImageW,maxImageH*ratio);
          const imageH=imageW/ratio;
          const pad=4, frameW=imageW+pad*2, frameH=imageH+pad*2;
          const dx=x+(maxW-frameW)/2;
          // PDF dimensions are in points: 0.75 pt is approximately one CSS pixel.
          content.push({canvas:[{type:"rect",x:dx,y:yy,w:frameW,h:frameH,r:3.75,lineWidth:.75,lineColor:"#b8b8b8",color:"#ffffff"}],absolutePosition:{x:0,y:0}});
          content.push({svg,width:imageW,height:imageH,absolutePosition:{x:dx+pad,y:yy+pad}});
          yy+=frameH+5;
        }
        const opts=q.options.map(o=>`${o.label}. ${pdfText(o.text)}`);
        const optionRows=[[{text:opts[0],fontSize:6.8},{text:opts[1],fontSize:6.8}],[{text:opts[2],fontSize:6.8},{text:opts[3],fontSize:6.8}]];
        content.push({table:{widths:["50%","50%"],body:optionRows},layout:"noBorders",absolutePosition:{x,y:yy},width:maxW});
        if(answerMode==="inline"&&q.answer)content.push({text:`Ans: ${q.answer}`,absolutePosition:{x,y:Math.min(contentTop+(row+1)*cellH-13,yy+29)},fontSize:6.5,bold:true});
        const bottom=contentTop+(row+1)*cellH;
        content.push({canvas:[{type:"line",x1:x-7,y1:bottom-2,x2:x+maxW+7,y2:bottom-2,lineWidth:.45,lineColor:"#999999"}],absolutePosition:{x:0,y:0}});
        if(col===0)content.push({canvas:[{type:"line",x1:pageW/2,y1:contentTop+row*cellH,x2:pageW/2,y2:bottom,lineWidth:.45,lineColor:"#999999"}],absolutePosition:{x:0,y:0}});
      }
      content.push({text:$("brand").value,absolutePosition:{x:margin,y:pageH-margin-7},fontSize:6,color:"#555555"});
      content.push({text:`${String(pi+1).padStart(2,"0")} / ${String(pages.length).padStart(2,"0")}`,absolutePosition:{x:pageW-margin-45,y:pageH-margin-7},fontSize:6,alignment:"right",color:"#555555"});
    });
    if(answerMode==="key"){
      content.push({text:"ANSWER KEY",pageBreak:"before",fontSize:14,bold:true,margin:[0,0,0,14]});
      pages.flat().forEach(q=>content.push({text:`Q${q.number}. ${q.answer||"Not provided"}`,fontSize:9,margin:[0,0,0,5]}));
    }
    const def={pageSize:"A4",pageOrientation:"portrait",pageMargins:0,compress:true,defaultStyle:{font:"Roboto",fontSize:8},content};
    $("status").textContent="Generating compact, text-searchable PDF…";
    pdfMake.createPdf(def).download("mcq-question-paper.pdf",()=>{$("status").textContent="PDF export started. Text remains selectable/searchable; diagrams are vector SVG, not scanned images.";});
  }
  $("createBtn").addEventListener("click",()=>{try{buildPages()}catch(e){$("pdfBtn").disabled=true;$("status").textContent=e.message}});
  $("pdfBtn").addEventListener("click",()=>{try{exportPDF()}catch(e){$("status").textContent="PDF error: "+e.message}});
  $("loadExample").addEventListener("click",()=>{$("bulkInput").value=example;$("status").textContent="Example loaded."});
  $("prevPage").addEventListener("click",()=>{pageIndex=Math.max(0,pageIndex-1);renderPreview()});
  $("nextPage").addEventListener("click",()=>{pageIndex=Math.min(pages.length-1,pageIndex+1);renderPreview()});
  $("perPage").addEventListener("change",()=>{if(questions.length){try{buildPages()}catch(e){$("status").textContent=e.message}}});
  $("brand").addEventListener("input",()=>{if(pages.length)renderPreview()});
  $("docTitle").addEventListener("input",()=>{if(pages.length)renderPreview()});
  $("answerMode").addEventListener("change",()=>{if(pages.length)renderPreview()});
})();
